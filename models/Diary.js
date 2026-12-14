const mongoose = require("mongoose");//載入 Mongoose 模組存在 mongoose 變數中

const diarySchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,//指定欄位型別為 ObjectId
        ref: "User",//指定這個欄位參照 User Model
        required: true //每篇日記必須有作者
    },
    date: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/
    },
    //日記文字內容
    content: {
        type: String,
        default: "",
        maxlength: 20000//限制日記內容最多 20000 個字元
    },

    drawing: {
        type: String,
        default: null
    },
    photos: {
        type: [String],
        default: [],
        //限制最多只能上傳五張照片
        validate: {
            //自訂驗證函式，photos 參數是陣列，回傳值為布林值
            validator: function (photos) {
                return photos.length <= 5;
            },
            message: "最多只能上傳五張照片"
        }
    },
    //日記狀態，草稿、已提交、已交換
    status: {
        type: String,
        enum: ["draft", "submitted", "exchanged"],
        default: "draft"
    },
    //日記提交時間
    submittedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true//自動產生 createdAt 與 updatedAt 欄位，並在 Document 建立與更新時自動更新這兩個欄位
});

diarySchema.index(
    { userId: 1, date: 1 },//1表示升冪排序，-1 表示降冪排序
    { unique: true }//限制同一個使用者在同一天只能有一篇日記
);
    
diarySchema.index(
    { date: 1, status: 1 }
);

const Diary = mongoose.model("Diary", diarySchema);
module.exports = Diary;