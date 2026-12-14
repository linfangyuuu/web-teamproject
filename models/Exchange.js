
const mongoose = require("mongoose");
/*裡面定義的是每一筆資料有什麼「欄位」，以及單一欄位自己的規則。*/
const exchangeSchema = new mongoose.Schema({

    // 被交換的日記
    diaryId: {
        type: mongoose.Schema.Types.ObjectId,//指定欄位型別為 ObjectId
        ref: "Diary",//指定這個欄位參照 Diary Model
        required: true,
        unique: true
    },

    // 日記接收者
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",//指定這個欄位參照 User Model
        required: true
    },

    // 日記所屬日期
    date: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },

    // 接收者是否已閱讀
    isRead: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true//自動產生 createdAt 與 updatedAt 欄位，並在 Document 建立與更新時自動更新這兩個欄位
});

/*當限制條件需要同時綁定「兩個以上的欄位」時，就沒辦法只寫在單一欄位裡面，必須拉到外面用 .index() 來設定*/
// 每位使用者每天最多收到一篇日記
exchangeSchema.index(
    { receiverId: 1, date: 1 },
    { unique: true }
);

const Exchange = mongoose.model(
    "Exchange",
    exchangeSchema
);

module.exports = Exchange;//提供其他程式使用 Exchange Model
