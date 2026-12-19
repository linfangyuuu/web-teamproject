require("dotenv").config(); // 將 .env 中的環境變數載入 process.env，讓程式可以取得 TEST_MONGO_URI
const mongoose = require("mongoose");
const testMongoURI = process.env.TEST_MONGO_URI; // 將測試資料庫連線網址儲存在 testMongoURI 變數中


// 檢查是否有設定測試資料庫
if (!testMongoURI) // 判斷是否沒有設定測試資料庫連線網址
{
    console.error("尚未設定 TEST_MONGO_URI");
    process.exit(1); // 終止目前 Node.js 程式，並回傳失敗狀態
}


// 建立測試伺服器啟動函式
async function startTestServer()
{
    try
    {
        console.log("開始確認測試資料庫");

        await mongoose.connect(testMongoURI, {
            autoCreate: false, // 停用自動建立 Collection
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });

        console.log("目前連線的資料庫：", mongoose.connection.name);


        // 資料庫安全檢查
        if (mongoose.connection.name !== "diaryExchangeInteractionTest")
        {
            await mongoose.disconnect();

            console.error("資料庫名稱錯誤，停止啟動測試伺服器");
            process.exitCode = 1; // 設定失敗狀態
            return;
        }
        console.log("測試資料庫安全檢查通過");


        await mongoose.disconnect(); // 關閉剛才用來檢查資料庫名稱的連線
        process.env.MONGO_URI = testMongoURI; // 暫時將網站資料庫連線網址替換成測試資料庫網址
        process.env.SESSION_SECRET = process.env.TEST_SESSION_SECRET || ""; // process.env.TEST_SESSION_SECRET	:取得測試專用的 Session Secret    process.env.SESSION_SECRET =	:暫時覆蓋目前 Node.js 程序的 Session Secret    \|\| ""	:如果沒有設定測試金鑰，就使用空字串，讓原本的驗證阻止伺服器啟動
        process.env.PORT = "3001"; // 指定測試伺服器使用 Port 3001
        process.env.APP_ORIGIN = "http://localhost:3001";
        process.env.NODE_ENV = "development"; // 使用開發環境設定，讓本機 HTTP 可以使用登入 Cookie

        process.env.EXCHANGE_SCHEDULER_ENABLED = "false";
        process.env.EXCHANGE_CRON_SECRET = "";


        console.log("準備啟動測試伺服器");


        require("../app");

    }
    catch (error)
    {
        console.error("測試資料庫連線失敗：", error.name);
        console.error("錯誤訊息：", error.message);

        await mongoose.disconnect();

        process.exitCode = 1; // 將程式結束狀態設定為失敗
    }
}

startTestServer();