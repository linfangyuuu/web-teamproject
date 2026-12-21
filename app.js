// ==================== 載入模組 ====================

require("dotenv").config();//將 .env 中的設定載入環境變數

const express = require("express");
const app = express();
// 正式雲端環境設定，信任前方的反向代理伺服器
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

const connectDB = require("./config/db");// 載入我們剛剛建立的資料庫連線函式


// ==================== 載入 Router ====================

const authRoutes = require("./routes/authRoutes");// 載入我們剛剛建立的使用者註冊與登入路由模組

const exchangeRoutes = require("./routes/exchangeRoutes"); // 載入交換日記查詢及已讀 API

const commentRoutes = require("./routes/commentRoutes"); // 載入留言查詢、新增及已讀 API

const notificationRoutes = require("./routes/notificationRoutes"); // 載入主頁通知 API

const diaryRoutes = require("./routes/diaryRoutes");// 載入日記相關 API

const attachmentRoutes = require("./routes/attachmentRoutes");// 載入附件相關 API


// ==================== 載入 Model ====================

const User = require("./models/User");//載入 User Model，稍後會在啟動伺服器時確認 User 的索引已經初始化。


// ==================== 載入 Middleware ====================

const createSessionMiddleware = require("./config/session");// 載入 session 設定模組

const sameOrigin = require("./middleware/sameOrigin");// 載入 sameOrigin 中介軟體，檢查請求的來源是否與伺服器相同


// ==================== Node.js 內建模組 ====================

const path = require("path"); /* 載入 Node.js 的檔案路徑處理模組 (組合資料夾及檔案的路徑)*/

const { timingSafeEqual } = require("node:crypto");// 載入安全字串比對函式，用來驗證排程密碼


// ==================== 載入交換排程服務 ====================

const {
    startExchangeScheduler,
    runPendingExchanges
} = require("./services/exchangeScheduler");


// ==================== Logger ====================

// 記錄每次收到的 HTTP 請求方法及網址
const logger = (req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
};

app.use(logger);


// ==================== 內部交換 API ====================

// 提供 GitHub Actions 呼叫的交換 API
// 此 API 使用獨立的 Bearer 密碼驗證
// 必須放在 sameOrigin Middleware 之前
app.post("/api/internal/exchange", async (req, res) => {

    const secret = process.env.EXCHANGE_CRON_SECRET;

    // 確認是否已啟用交換排程，以及是否設定排程密碼
    if (
        process.env.EXCHANGE_SCHEDULER_ENABLED !== "true" ||
        !secret
    ) {
        return res.status(503).json({
            success: false,
            message: "Exchange scheduler unavailable"
        });
    }

    // 取得呼叫端提供的 Authorization Header
    const received = Buffer.from(
        req.get("Authorization") || ""
    );

    // 建立正確的 Bearer 密碼格式
    const expected = Buffer.from(`Bearer ${secret}`);

    // 確認密碼長度及內容是否正確
    if (
        received.length !== expected.length ||
        !timingSafeEqual(received, expected)
    ) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        });
    }

    try {

        // 執行所有已截止但尚未完成的日記交換
        const results = await runPendingExchanges();

        return res.json({
            success: true,
            results: results
        });

    } catch (error) {

        console.error("Exchange API failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Exchange execution failed"
        });
    }
});


// ==================== 一般 API Middleware ====================

// 檢查修改資料的 API 請求來源
app.use("/api", sameOrigin);

// 解析 JSON 請求資料
app.use(express.json({ limit: "30mb" }));

// 建立 Session 管理機制
app.use("/api", createSessionMiddleware());


// ==================== 正式 API ====================

// 帳號相關 API
app.use("/api/auth", authRoutes);

// 註冊交換日記 Router
app.use("/api", exchangeRoutes);

// 註冊留言 Router
app.use("/api", commentRoutes);

// 註冊通知 Router
app.use("/api", notificationRoutes);

// 註冊日記 Router
app.use("/api/diaries", diaryRoutes);

// 註冊附件 Router
app.use("/api/attachments", attachmentRoutes);


// ==================== 未定義的 API ====================

// 所有未符合上述正式路由的 API 請求，統一回傳 404
app.use("/api", (req, res) => {

    return res.status(404).json({
        success: false,
        message: "API not found"
    });

});


// ==================== 前端靜態資源 ====================

// 提供前端靜態檔案
app.use(express.static("public")); /* 提供 public 內的 HTML、CSS、JS 檔案 */

// 提供前端 PDF 套件
app.use("/vendor/jspdf",
    express.static(path.join(__dirname, "node_modules/jspdf/dist"))
);

app.use("/vendor/pdfjs",
    express.static(path.join(__dirname, "node_modules/pdfjs-dist/build"))
);


// ==================== 啟動伺服器 ====================

//MongoDB 成功連線之後，才開始接受前端的請求
const startServer = async () => {

    try {

        await connectDB();// 連線到 MongoDB

        await User.init();// 確認 User 的索引已經初始化，避免在註冊時發生 unique 索引錯誤

        const PORT = Number(process.env.PORT) || 3000;//設定伺服器監聽的埠號，優先使用環境變數 PORT，若沒有設定則預設為 3000

        // 啟動 Express 伺服器
        app.listen(PORT, () => {

            console.log(`Server is running on port ${PORT}`);//輸出訊息到終端機，告訴使用者伺服器已經啟動

            console.log("目前執行的檔案：" + __filename);

            console.log("新版日記伺服器已啟動");

            // 啟動每日午夜交換排程及伺服器啟動補救機制
            startExchangeScheduler();

        });

    } catch (error) {

        console.error("Server startup failed:", error.message);

        process.exit(1);

    }

};

startServer();