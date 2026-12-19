const express = require("express");

const Diary = require("../models/Diary"); // 操作日記資料
const Exchange = require("../models/Exchange"); // 操作交換紀錄
const Comment = require("../models/Comment"); // 操作留言資料

const requireAuth = require("../middleware/requireAuth"); // 驗證使用者是否登入

const { getTaipeiDate } = require("../utils/date"); // 從日期工具中取出取得台灣日期的函式

const router = express.Router(); // 建立獨立的 Router


router.get("/notifications", requireAuth, async (req, res) => { // requireAuth	:先驗證使用者是否登入

    try
    {
        const userId = req.user._id; // 取得目前登入者的 MongoDB ID
        const today = getTaipeiDate(); // 取得台灣今天的日期


        // 查詢尚未閱讀的交換日記
        const unreadExchanges = await Exchange.find({ // Exchange.find()	:找出所有符合條件的交換紀錄
            receiverId: userId, // 接收者必須是目前登入者
            isRead: false // 只查詢尚未閱讀的紀錄
        })
        .sort({ date: -1 }) // 由大到小排序交換紀錄
        .populate({ // 取得交換紀錄對應的日記
            path: "diaryId", // 指定要展開的參照欄位
            select: "userId date", // 只取得日記作者 ID、日期，以及預設包含的 _id
            populate: { // 取得日記作者資料
                path: "userId", // 日記作者
                select: "nickname country" // 取得作者暱稱、國家，以及預設包含的 _id
            }
        });


        // 查詢目前登入者的所有日記
        const myDiaries = await Diary.find({ // 等待 MongoDB 查詢符合條件的日記
            userId: userId // 日記作者必須是目前登入者
        })
        .select("_id"); // 只取得日記 ID，減少不必要的資料傳輸

        const diaryIds = myDiaries.map(diary => diary._id); // .map()	:逐一轉換陣列中的元素    diary => diary._id	:從每篇日記取出 _id


        // 查詢自己日記中的未讀留言
        const unreadComments = await Comment.find({
            diaryId: { $in: diaryIds }, // 只要留言所屬的日記 ID 存在於 diaryIds 中，就符合查詢條件
            userId: { $ne: userId }, // 代表留言者 ID 不等於目前登入者 ID
            isRead: false // 只查詢尚未閱讀的留言
        })
        .sort({ createdAt: -1 }) // 依留言建立時間排序，讓最新建立的留言顯示在最上方
        .populate({ // 取得留言者資料
            path: "userId",
            select: "nickname country"
        })
        .populate({ // 取得被留言的日記日期
            path: "diaryId",
            select: "date"
        });


        // 查詢目前登入者今天的日記
        const todayDiary = await Diary.findOne({ //尋找一筆符合條件的日記
            userId: userId,
            date: today
        })
        .select("status"); // 只取得日記狀態及預設包含的 _id


        // 判斷今天是否尚未提交日記
        const needSubmitReminder = !todayDiary || todayDiary.status === "draft"; //  沒有找到今日的日記或今日的日記仍然是草稿


        // 整理未讀交換日記通知
        const exchangeNotifications = unreadExchanges // const exchangeNotifications	:儲存整理後的交換日記通知    unreadExchanges	:原本從 MongoDB 查詢到的資料
        .filter(exchange => exchange.diaryId && exchange.diaryId.userId) // .filter(...) :排除找不到對應日記或作者的紀錄
        .map(exchange => ({ // 將每筆交換紀錄轉換成新的物件
            exchangeId: exchange._id, // 取得交換紀錄 ID
            diaryId: exchange.diaryId._id,
            date: exchange.date,
            nickname: exchange.diaryId.userId.nickname,
            country: exchange.diaryId.userId.country,
            message: `你收到一篇來自${exchange.diaryId.userId.country} ${exchange.diaryId.userId.nickname} 的日記！` // 利用樣板字串組合通知文字
        }));


        // 整理未讀留言通知
        const commentNotifications = unreadComments // const commentNotifications	:儲存整理後的留言通知    unreadComments	:原本查詢到的未讀留言
        .filter(comment => comment.diaryId && comment.userId)
        .map(comment => ({
            commentId: comment._id, // 取得留言 ID
            diaryId: comment.diaryId._id, // 取得被留言的日記 ID
            date: comment.diaryId.date,
            nickname: comment.userId.nickname,
            country: comment.userId.country,
            content: comment.content,
            message: `${comment.userId.nickname} 在你的日記留下了留言！`
        }));


        return res.status(200).json({
            success: true,
            date: today, // 回傳目前的台灣日期

            needSubmitReminder: needSubmitReminder, // 將剛才的布林值回傳給前端，讓前端知道是否需要顯示未提交日記提醒

            unreadExchangeCount: exchangeNotifications.length, // 計算整理後的未讀交換日記數量
            unreadCommentCount: commentNotifications.length, // 計算整理後的未讀留言數量

            unreadExchanges: exchangeNotifications, // 回傳經過 filter() 與 map() 整理後的未讀交換通知
            unreadComments: commentNotifications // 回傳經過 filter() 與 map() 整理後的未讀留言通知

        });
    }
    catch (error)
    {
        console.error("Notification query failed:", error.name);

        return res.status(500).json({
            success: false, // 表示請求失敗
            message: "Server error"
        });
    }

});

module.exports = router;