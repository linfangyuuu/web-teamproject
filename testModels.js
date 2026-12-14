// 載入環境變數設定檔
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const User = require("./models/User");
const Diary = require("./models/Diary");
const Exchange = require("./models/Exchange");
const Comment = require("./models/Comment");

// 測試 Mongoose Model 是否能夠正確初始化
async function testModels() {

    try {

        await connectDB();// 連線到 MongoDB
        // 初始化所有 Model
        // await Model.init()可以讓我們等待初始化完成，確認相關索引沒有因資料重複等問題而建立失敗
        await User.init();
        await Diary.init();
        await Exchange.init();
        await Comment.init();
        // 測試日記照片數量驗證
        const invalidDiary = new Diary({
            userId: new mongoose.Types.ObjectId(),
            date: "2026-12-14",
            photos: [
                "1.jpg",
                "2.jpg",
                "3.jpg",
                "4.jpg",
                "5.jpg",
                "6.jpg"
            ]
        });

    const validationError = invalidDiary.validateSync();

    if (validationError) {
        console.log(validationError.errors.photos.message);
    } else {
        throw new Error("照片數量驗證失敗：六張照片不應通過");
    }
        console.log("All models initialized successfully");

    } catch (error) {

        console.error(error.message);
        process.exitCode = 1;

    } finally {
        // 關閉 MongoDB 連線
        await mongoose.disconnect();

    }

}

testModels();