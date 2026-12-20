const mongoose = require("mongoose");//載入 Mongoose模組存在mongoose變數中

//建立連線函式
const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");
    
    // 顯示目前連線的資料庫名稱，避免整合測試時連錯資料庫
    console.log("Database:", mongoose.connection.name);
};

//匯出函式讓其他 JavaScript 檔案可以使用我們剛剛建立的 connectDB 函式
module.exports = connectDB;