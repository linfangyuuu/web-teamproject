const express = require("express");
const mongoose = require("mongoose");
const Exchange = require("../models/Exchange"); // 讓我們可以操作 MongoDB 中的交換紀錄
const requireAuth = require("../middleware/requireAuth"); // 載入登入驗證 Middleware
require("../models/Diary"); // 載入並註冊 Diary Model，確保 Mongoose 執行 populate() 時可以找到它
require("../models/User");

const {
    getYesterdayDate,
    isValidDate
} = require("../utils/date"); // require("../utils/date")	:載入之前建立的日期工具模組    { getYesterdayDate }	:使用解構賦值，取得指定函式    getYesterdayDate()	:取得台灣時區的昨天日期    isValidDate()	:驗證日期是否合法

const router = express.Router(); // 建立獨立的路由模組


// 建立第一個 GET API
router.get("/received-diary", requireAuth, async (req, res) => {
// router.get()	:建立使用 GET 方法的 API    "/received-diary"	:設定 API 路徑    requireAuth	:執行登入驗證，通過後才會繼續執行    (req, res) =>	:建立處理 HTTP 請求的箭頭函式

    try
    {
        const userId = req.user._id; // 取得目前經過 requireAuth 驗證的使用者 ObjectId ， ID 來自伺服器驗證過的登入身分，而不是前端自行傳入的資料
        const date = req.query.date === undefined
            ? getYesterdayDate()
            : req.query.date; // req.query.date	:取得網址中的 date 參數    === undefined	:判斷是否沒有提供 date 參數    ? getYesterdayDate()	:沒有提供日期時，使用昨天    : req.query.date	:有提供日期時，使用指定日期


        if (typeof date !== "string" || !isValidDate(date))
        {
            return res.status(400).json({ // res.status(400)	:表示客戶端提供了錯誤參數
                success: false, // 表示此次請求失敗
                message: "Invalid date" // 提供日期錯誤訊息
            });
        }


        const exchange = await Exchange.findOne({
            receiverId: userId,
            date: date
        }).select("_id diaryId date isRead") // .select() 是 Mongoose 提供的欄位選取方法，又稱為 Projection（投影），可以指定查詢結果需要包含哪些欄位
            .populate({ // .populate() :設定查詢選項
            path: "diaryId", // path 用來指定需要填入關聯資料的欄位
            select: "_id userId content drawing photos", //  _id	:後續留言功能需要日記 ID    userId	:第二層 populate 需要作者 ID    content	:日記文字內容    drawing	:日記繪圖    photos	:日記圖片
            populate: { // 取得 Diary Document 後，還需要繼續查詢該 Document 內部的關聯資料
                path: "userId", // 取得日記作者
                select: "nickname country language" // select 用來指定需要取得的欄位，多個欄位名稱之間使用空格分隔
            }
        });


        if (!exchange) // 判斷是否沒有查詢到交換紀錄
        {
            return res.status(200).json({ // res.status(200)	:表示查詢請求正常完成    success: true	:API 執行成功    exchange: null	:表示沒有收到交換日記
                success: true,
                exchange: null
            });
        }


        if (!exchange.diaryId || !exchange.diaryId.userId) // !exchange.diaryId	:判斷是否找不到對應的日記    \|\|	:邏輯 OR，只要其中一個條件成立即可    !exchange.diaryId.userId	:判斷是否找不到日記作者
        {
            console.error("Exchange related data is missing"); // 在伺服器終端機記錄資料異常

            return res.status(500).json({ // res.status(500)	:表示伺服器端資料發生異常
                success: false, // 表示此次 API 執行失敗
                message: "Exchange data is incomplete"
            });
        }


        const diary = exchange.diaryId;
        const author = diary.userId;


        return res.status(200).json({ // res.status(200)	:設定 HTTP 狀態碼為成功
            success: true, // 表示 API 執行成功
            exchange: {
                id: exchange._id, // 取得交換紀錄 ID，並重新命名為 id
                date: exchange.date,
                isRead: exchange.isRead, // 取得閱讀狀態

                diary: {
                    id: diary._id,
                    content: diary.content,
                    drawing: diary.drawing,
                    photos: diary.photos,

                    author: {
                        nickname: author.nickname,
                        country: author.country,
                        language: author.language
                    }
                }
            }
        });
    }
    catch (error)
    {
        console.error("Exchange query failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }

});



// 將交換日記標記為已讀
router.patch("/received-diary/:exchangeId/read", requireAuth, async (req, res) => {

    try
    {
        const userId = req.user._id; // 取得目前登入者 ID
        const exchangeId = req.params.exchangeId; // 取得網址中的 Exchange ID


        // 驗證 Exchange ID 格式，不合法就回傳 HTTP 400
        if (!mongoose.Types.ObjectId.isValid(exchangeId))
        {
            return res.status(400).json({
                success: false,
                message: "Invalid exchange ID"
            });
        }


        // 查詢並更新交換紀錄
        const exchange = await Exchange.findOneAndUpdate(
            {
                _id: exchangeId, // ID 符合指定的交換紀錄
                receiverId: userId // 接收者是目前登入的使用者
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                new: true, // 回傳更新後的 Document
                runValidators: true // 執行 Schema 驗證規則
            }
        );


        // 確認是否找到符合條件的交換紀錄，如果沒有找到符合 _id 和 receiverId 的資料，就回傳 404
        if (!exchange)
        {
            return res.status(404).json({
                success: false,
                message: "Exchange not found"
            });
        }


        return res.status(200).json({
            success: true,
            message: "Exchange marked as read",
            exchange: {
                id: exchange._id,
                isRead: exchange.isRead
            }
        });

    }
    catch (error)
    {
        console.error("Exchange read update failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }

});



module.exports = router;