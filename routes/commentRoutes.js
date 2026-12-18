const express = require("express");
const mongoose = require("mongoose");

const Comment = require("../models/Comment"); // 查詢及新增留言
const Diary = require("../models/Diary"); // 確認日記存在及日記作者身分
const Exchange = require("../models/Exchange"); // 確認使用者是否收到指定日記

const requireAuth = require("../middleware/requireAuth"); // 驗證目前登入者身分

const router = express.Router(); // 建立獨立的留言路由模組

router.get("/diaries/:diaryId/comments", requireAuth, async (req, res) => { // "/diaries/:diaryId/comments"	:設定留言查詢的路徑    requireAuth	:確認使用者是否已登入

    try {

        const userId = req.user._id; // 取得目前登入的使用者 ID
        const diaryId = req.params.diaryId; // 取得網址中的日記 ID


        if (!mongoose.Types.ObjectId.isValid(diaryId)) { // mongoose.Types.ObjectId.isValid(diaryId)	:檢查 diaryId 是否為有效的 ObjectId

            return res.status(400).json({ // res.status(400)	:表示客戶端傳送的資料有誤
                success: false,
                message: "Invalid diary ID"
            });
        }


        const diary = await Diary.findById(diaryId) // Diary：使用 Diary Model    findById()：根據 MongoDB 的 _id 查詢日記
            .select("_id userId"); // 只取得_id：日記 ID    userId：日記作者 ID

        if (!diary) { // 如果資料庫找不到這篇日記，就回傳 404

            return res.status(404).json({
                success: false,
                message: "Diary not found"
            });
        }


        // 確認日記作者
        const isAuthor = diary.userId.equals(userId);


        // 確認是否為交換日記接收者
        const exchange = await Exchange.findOne({
            diaryId: diaryId,
            receiverId: userId
        });

        const isReceiver = !!exchange; // 雙重否定運算子 !! ，將查詢結果轉換成 Boolean


        // 檢查是否具有權限
        if (!isAuthor && !isReceiver) { // 不是作者也不是接收者才會拒絕存取

            return res.status(404).json({ // 回傳 404 避免讓無權限的使用者得知某篇日記是否存在
                success: false,
                message: "Diary not found"
            });
        }

        const comments = await Comment.find({
            diaryId: diaryId // 只取得指定日記底下的留言
        }).sort({ createdAt: 1 }) // 依照留言建立時間，由最早到最新排列
          .populate({ // 取得留言者所關聯的 User 資料
              path: "userId", // 指定要填入關聯資料的欄位
              select: "nickname country language" // 只取得暱稱、國家、語言
          });

        // 整理 API 回傳格式
        return res.status(200).json({
            success: true,
            comments: comments.map(comment => ({ // map() 可以逐一讀取陣列中的元素，並將每筆資料轉換成新的格式
                id: comment._id,
                content: comment.content,
                createdAt: comment.createdAt,

                user: {
                    nickname: comment.userId.nickname,
                    country: comment.userId.country,
                    language: comment.userId.language
                }
            }))
        });

    } catch (error) {

        console.error("Comment query failed:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});



// 新增留言 API
router.post("/diaries/:diaryId/comments", requireAuth, async (req, res) => {

    try
    {
        const userId = req.user._id; // 取得目前登入者 ID
        const diaryId = req.params.diaryId; // 取得網址中的日記 ID
        const content = req.body.content; // 取得前端傳入的留言內容


        // 驗證 Diary ID
        if (!mongoose.Types.ObjectId.isValid(diaryId))
        {
            return res.status(400).json({
                success: false,
                message: "Invalid diary ID"
            });
        }


        // 確認日記是否存在
        const diary = await Diary.findById(diaryId)
            .select("_id userId");

        if (!diary)
        {
            return res.status(404).json({
                success: false,
                message: "Diary not found"
            });
        }


        // 確認目前使用者是否為日記作者
        const isAuthor = diary.userId.equals(userId);


        // 確認目前使用者是否為交換日記接收者
        const exchange = await Exchange.findOne({
            diaryId: diaryId,
            receiverId: userId
        });

        const isReceiver = !!exchange;


        // 確認是否具有留言權限
        if (!isReceiver)
        {
            return res.status(404).json({
                success: false,
                message: "Diary not found"
            });
        }


        // 驗證留言內容
        if (
            typeof content !== "string" ||
            content.trim().length === 0 ||
            content.trim().length > 2000
        )
        {
            return res.status(400).json({
                success: false,
                message: "Invalid comment content"
            });
        }


        // 建立留言
        const comment = await Comment.create({
            diaryId: diaryId,
            userId: userId,
            content: content.trim()
        });


        // 回傳新增成功結果
        return res.status(201).json({
            success: true,
            message: "Comment created successfully",
            comment: {
                id: comment._id,
                content: comment.content,
                createdAt: comment.createdAt,
                user: {
                    nickname: req.user.nickname,
                    country: req.user.country,
                    language: req.user.language
                }
            }
        });

    }
    catch (error)
    {
        console.error("Comment creation failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }

});


module.exports = router; // 匯出 Router，讓 app.js 可以載入