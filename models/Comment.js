const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({

    diaryId: {
        type:mongoose.Schema.Types.ObjectId,//指定欄位型別為 ObjectId
        ref:"Diary",// 參照 Diary
        required: true// 必填
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,// ObjectId
        ref:"User",// 參照 User
        required:true// 必填
    },

    content: {
        type:String,// String
        required:true,// 必填
        trim:true,// 移除前後空白
        maxlength:2000// 最多 2000 個字元
    },

    isRead: {
        type:Boolean,// Boolean
        default:false// 預設 false
    }

}, {
    timestamps: true
});

// 建立 Model
const Comment = mongoose.model("Comment", commentSchema);

// 匯出 Model
module.exports = Comment;