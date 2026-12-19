const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange");
const requireAuth = require("../middleware/requireAuth");
const { getBucket } = require("../services/gridfsService");

router.get("/:id", requireAuth, async (req, res) => {
    try {
        const fileId = req.params.id;
        const userId = req.user._id;

        // 檢查附件 ID
        if (!/^[a-f0-9]{24}$/i.test(fileId)) {
            return res.sendStatus(404);
        }

        // 尋找附件所屬的日記
        const diary = await Diary.findOne({
            $or: [
                { drawing: fileId },
                { photos: fileId }
            ]
        });

        if (!diary) {
            return res.sendStatus(404);
        }

        // 判斷是否為日記作者
        let allowed = diary.userId.equals(userId);

        // 判斷是否為交換日記的接收者
        if (!allowed && diary.status === "exchanged") {
            allowed = Boolean(await Exchange.exists({
                diaryId: diary._id,
                receiverId: userId
            }));
        }

        // 沒有權限就拒絕存取
        if (!allowed) {
            return res.sendStatus(404);
        }

        const bucket = getBucket();
        const objectId = new mongoose.Types.ObjectId(fileId);

        const file = await bucket.find({
            _id: objectId
        }).next();

        if (!file) {
            return res.sendStatus(404);
        }

        const contentType = file.metadata?.contentType;

        if (!["image/jpeg", "image/png", "application/pdf"].includes(contentType)) {
            return res.sendStatus(404);
        }

        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Length", file.length);
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        if (contentType === "application/pdf") {
            res.setHeader("Content-Disposition", "attachment; filename=drawing.pdf");
        }

        const stream = bucket.openDownloadStream(objectId);

        stream.on("error", () => {
            res.destroy();
        });

        stream.pipe(res);

    } catch (error) {
        console.error(error.name);

        if (!res.headersSent) {
            res.sendStatus(500);
        } else {
            res.destroy();
        }
    }
});

module.exports = router;