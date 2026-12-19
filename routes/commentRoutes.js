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
                isRead: comment.isRead, // 將資料庫中留言的已讀狀態一起回傳給前端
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


// 將留言標記為已讀
router.patch("/comments/:commentId/read", requireAuth, async (req, res) => { // router.patch()	:建立處理 PATCH 請求的路由    "/comments/:commentId/read"	:定義留言已讀 API 路徑    :commentId	:接收網址中的留言 ID    requireAuth	:確認使用者已登入

    try
    {
        const userId = req.user._id; // 取得目前登入者的 ID
        const commentId = req.params.commentId; // 取得網址中的留言 ID


        // 驗證留言 ID 格式
        if (!mongoose.Types.ObjectId.isValid(commentId)) // 判斷留言 ID 是否符合 ObjectId 格式
        {
            return res.status(400).json({ // 表示客戶端提供的資料有誤
                success: false, // 操作失敗
                message: "Invalid comment ID"
            });
        }


        // 查詢留言是否存在
        const comment = await Comment.findById(commentId); // 根據留言的 _id 尋找對應留言

        if (!comment) // 判斷是否找不到留言
        {
            return res.status(404).json({ // 回傳找不到資源的 HTTP 狀態碼
                success: false,
                message: "Comment not found"
            });
        }


        // 確認目前登入者是否為日記作者
        const diary = await Diary.findOne({ // 尋找一筆符合所有條件的日記
            _id: comment.diaryId, // 必須是這筆留言所屬的日記
            userId: userId // 日記作者必須是目前登入者
        })
        .select("_id"); // 只取得日記 ID

        if (!diary) // 找不到符合條件的日記
        {
            return res.status(404).json({ // 拒絕此次操作
                success: false,
                message: "Comment not found"
            });
        }


        // 排除日記作者自己留下的留言
        if (comment.userId.equals(userId)) // 如果留言者就是目前登入者，使用 .equals() 可以比較兩個 ObjectId 所代表的 ID 值是否相同，而不是比較它們是否為同一個物件
        {
            return res.status(404).json({ // 拒絕此次操作
                success: false,
                message: "Comment not found"
            });
        }

        comment.isRead = true;// 將留言標記為已讀，此時只是修改 Node.js 記憶體中的留言物件，尚未真正更新 MongoDB
        await comment.save();// 將修改結果儲存至 MongoDB ，讓修改結果持續保存在資料庫中


        return res.status(200).json({
            success: true, // 表示已讀操作成功
            message: "Comment marked as read",
            comment: { // 將修改結果整理成物件
                id: comment._id, // 回傳被修改的留言 ID
                isRead: comment.isRead // 回傳修改後的已讀狀態
            }
        });


    }
    catch (error)
    {
        console.error("Comment read update failed:", error.name);

        return res.status(500).json({ // 發生伺服器錯誤時回傳 JSON
            success: false,
            message: "Server error"
        });
    }

});


module.exports = router; // 匯出 Router，讓 app.js 可以載入