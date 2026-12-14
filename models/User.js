const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: {
    type: String,
    required: true,//不允許缺少帳號
    unique: true,//	建立唯一索引，防止帳號重複
    trim: true,//去除前後空白
    lowercase: true,//將帳號轉換為小寫
    minlength: 3,//最少 3 個字元
    maxlength: 30//最多 30 個字元
    },
    passwordHash: {
    type: String,//密碼雜湊值
    required: true,
    select: false //不會在查詢結果中顯示密碼雜湊值
    },
    nickname: {
    type: String,
    required: true,
    trim: true,//去除前後空白
    maxlength: 30
    },
    country: {
        type: String,
        default: "",//預設為空字串
        trim: true,//去除前後空白
        maxlength: 50
    },
    language: {
        type: String,
        enum: ["zh-TW", "en"],
        default: "zh-TW"
    }
    //}, {結束欄位物件，開始 Schema 額外設定
    }, {
    timestamps: true
});
// 建立 User Model
const User = mongoose.model("User", userSchema);

// 匯出 Model
module.exports = User;

// Mongoose 會在建立 Document 時自動產生 ObjectId