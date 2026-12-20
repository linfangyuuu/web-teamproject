const express = require("express");
const router = express.Router();

const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange");
const User = require("../models/User");
const requireAuth = require("../middleware/requireAuth");

const {
    getTaipeiDate,
    isValidDate,
    canSubmitDiary
} = require("../utils/date");

const { uploadFile, deleteFile } = require("../services/gridfsService");
const { MAX_PHOTOS, parseAttachment } = require("../utils/attachment");

// 清理不再使用的附件
async function cleanupFiles(ids) {
    for (const id of ids.filter(Boolean)) {
        try {
            await deleteFile(id);
        } catch (error) {
            console.error("Attachment cleanup failed");
        }
    }
}

// 查詢自己的日記
router.get("/", requireAuth, async (req, res) => {
    try {
        const userId = req.user._id;
        const date = req.query.date || getTaipeiDate();

        if (!isValidDate(date) || date > getTaipeiDate()) {
            return res.status(400).json({
                success: false,
                message: "Invalid date"
            });
        }

        const diary = await Diary.findOne({ userId, date });

        return res.json({
            success: true,
            diary
        });

    } catch (error) {
        console.error(error.name);
        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// 新增及修改日記
router.post("/", requireAuth, async (req, res) => {
    const uploadedIds = [];
    let saved = false;

    try {
        const userId = req.user._id;
        const date = getTaipeiDate();
        const { content, drawing, photos } = req.body || {};

        // 檢查文字內容
        if (typeof content !== "string" || content.length > 20000) {
            return res.status(400).json({
                success: false,
                message: "Invalid content"
            });
        }

        // 檢查照片數量
        if (!Array.isArray(photos) || photos.length > MAX_PHOTOS) {
            return res.status(400).json({
                success: false,
                message: "Invalid photos"
            });
        }

        // 檢查截止時間
        if (!canSubmitDiary(date)) {
            return res.status(403).json({
                success: false,
                message: "Deadline exceeded"
            });
        }

        // 查詢原本的日記
        const oldDiary = await Diary.findOne({ userId, date });

        // 已提交的日記禁止修改
        if (oldDiary && oldDiary.status !== "draft") {
            return res.status(409).json({
                success: false,
                message: "Diary is locked"
            });
        }

        // 驗證附件格式及大小
        let drawingFile;
        let photoFiles;

        try {
            drawingFile = drawing
                ? parseAttachment(drawing, "drawing")
                : null;

            photoFiles = photos.map(photo =>
                parseAttachment(photo, "photo")
            );

        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // 上傳手寫附件
        let drawingId = null;

        if (drawingFile) {
            drawingId = await uploadFile(
                drawingFile.buffer,
                "drawing",
                drawingFile.contentType,
                userId
            );

            uploadedIds.push(drawingId);
        }

        // 上傳照片
        const photoIds = [];

        for (const photo of photoFiles) {
            const id = await uploadFile(
                photo.buffer,
                "photo",
                photo.contentType,
                userId
            );

            photoIds.push(id);
            uploadedIds.push(id);
        }

        // 上傳完成後再次檢查期限
        if (!canSubmitDiary(date)) {
            return res.status(403).json({
                success: false,
                message: "Deadline exceeded"
            });
        }

        const diaryData = {
            content,
            drawing: drawingId,
            photos: photoIds
        };

        let diary;

        // 已有草稿就更新，沒有就新增
        if (oldDiary) {
            diary = await Diary.findOneAndUpdate(
                {
                    _id: oldDiary._id,
                    userId,
                    date,
                    status: "draft",
                    updatedAt: oldDiary.updatedAt
                },
                { $set: diaryData },
                { new: true, runValidators: true }
            );
        } else {
            diary = await Diary.create({
                userId,
                date,
                status: "draft",
                ...diaryData
            });
        }

        if (!diary) {
            return res.status(409).json({
                success: false,
                message: "Diary changed or locked"
            });
        }

        saved = true;

        // 儲存成功後清除舊附件
        if (oldDiary) {
            await cleanupFiles([
                oldDiary.drawing,
                ...oldDiary.photos
            ]);
        }

        return res.json({
            success: true,
            message: "Diary saved successfully",
            diary
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Diary already exists or is locked"
            });
        }

        console.error(error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });

    } finally {
        // 儲存失敗就清理新上傳的附件
        if (!saved) {
            await cleanupFiles(uploadedIds);
        }
    }
});

// 正式提交日記
router.post("/submit", requireAuth, async (req, res) => {
    try {
        const userId = req.user._id;
        const now = new Date();
        const date = getTaipeiDate(now);

        if (!canSubmitDiary(date, now)) {
            return res.status(403).json({
                success: false,
                message: "Deadline exceeded"
            });
        }

        const diary = await Diary.findOneAndUpdate(
            { userId, date, status: "draft" },
            {
                $set: {
                    status: "submitted",
                    submittedAt: now
                }
            },
            { new: true, runValidators: true }
        );

        if (!diary) {
            return res.status(409).json({
                success: false,
                message: "No available draft"
            });
        }

        return res.json({
            success: true,
            message: "Diary submitted successfully",
            diary
        });

    } catch (error) {
        console.error(error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// 查詢歷史日記
router.get("/history", requireAuth, async (req, res) => {
    try {
        const userId = req.user._id;
        const date = req.query.date;

        if (!isValidDate(date) || date > getTaipeiDate()) {
            return res.status(400).json({
                success: false,
                message: "Invalid date"
            });
        }

        const mine = await Diary.findOne({
            userId,
            date
        });

        const exchange = await Exchange.findOne({
            receiverId: userId,
            date
        });

        let received = null;
        let receivedNickname = null;
        let receivedCountry = null;

        if (exchange) {
            received = await Diary.findOne({
                _id: exchange.diaryId,
                date,
                status: "exchanged"
            }).select("userId date content drawing photos");

            if (received) {
                const author = await User.findById(received.userId)
                    .select("nickname country");

                if (author) {
                    receivedNickname = author.nickname;
                    receivedCountry = author.country;
                }

                received = received.toObject();
                delete received.userId;
            }
        }

        return res.json({
            success: true,
            myNickname: req.user.nickname,
            myCountry: req.user.country,
            receivedNickname,
            receivedCountry,
            mine,
            received
        });

    } catch (error) {
        console.error(error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

module.exports = router;