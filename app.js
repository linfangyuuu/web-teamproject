//載入模組
require("dotenv").config();//將 .env 中的設定載入環境變數

const express = require("express");
const app = express();

const connectDB = require("./config/db");//	載入我們剛剛建立的資料庫連線函式

const authRoutes = require("./routes/authRoutes");// 載入我們剛剛建立的使用者註冊與登入路由模組
const exchangeRoutes = require("./routes/exchangeRoutes"); // require()	:載入其他 JavaScript 模組    ./	:從目前所在的資料夾開始尋找    routes/exchangeRoutes	:載入剛才建立的檔案

const notificationRoutes = require("./routes/notificationRoutes"); // 載入剛才完成的通知 Router

const commentRoutes = require("./routes/commentRoutes"); // 這樣 Express 就能使用剛才建立的留言 API

const User = require("./models/User");//載入 User Model，稍後會在啟動伺服器時確認 User 的索引已經初始化。

const createSessionMiddleware = require("./config/session");// 載入 session 設定模組
const sameOrigin = require("./middleware/sameOrigin");// 載入 sameOrigin 中介軟體，檢查請求的來源是否與伺服器相同

const fs = require("fs"); /* 載入 Node.js 的檔案系統(讀取、寫入、刪除檔案) */
const path = require("path"); /* 載入 Node.js 的檔案路徑處理模組 (組合資料夾及檔案的路徑)*/


const logger = (req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
};

const {
    startExchangeScheduler,
    runPendingExchanges
} = require("./services/exchangeScheduler");

const { timingSafeEqual } = require("node:crypto");

app.use(logger);
app.use(express.json({ limit: "30mb" }));
app.use(express.static("public")); /* 提供 public 內的 HTML、CSS、JS 檔案 */

app.use(logger);
app.post("/api/internal/exchange", async (req, res) => {

    const secret = process.env.EXCHANGE_CRON_SECRET;

    if (
        process.env.EXCHANGE_SCHEDULER_ENABLED !== "true" ||
        !secret
    ) {
        return res.status(503).json({
            success: false,
            message: "Exchange scheduler unavailable"
        });
    }

    const received = Buffer.from(
        req.get("Authorization") || ""
    );

    const expected = Buffer.from(`Bearer ${secret}`);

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
// 檢查修改資料的 API 請求來源
app.use("/api", sameOrigin);



// 解析 JSON 請求資料
app.use(express.json({ limit: "30mb" }));

// 建立 Session 管理機制
app.use("/api", createSessionMiddleware());

// 帳號相關 API
app.use("/api/auth", authRoutes);

// 註冊交換日記 Router
app.use("/api", exchangeRoutes);

// 註冊留言 Router
app.use("/api", commentRoutes);

// 註冊通知 Router
app.use("/api", notificationRoutes);

//停用朋友原本的未驗證日記 API
app.use("/api", (req, res) => {

    return res.status(503).json({
        success: false,
        message: "Diary API is being upgraded"
    });

});
// 提供前端靜態檔案
app.use(express.static("public"));


/* 讀取 JSON 的函式 */
function readJSON(filename) {
    const filePath = path.join(__dirname, "data", filename); /* __dirname :目前 app.js 所在的資料夾路徑    "data" :資料檔案所在的資料夾    filename :想要讀取的 JSON 檔案名稱    path.join()	:將多段路徑組合成完整路徑 */
    const data = fs.readFileSync(filePath, "utf8"); /* filePath：要讀取的檔案路徑    "utf8"：使用 UTF-8 編碼讀取文字，讓中文可以正常處理    data：儲存讀取出來的字串 */
    return JSON.parse(data); /* 將 JSON 轉換成 JavaScript 資料 */
}




/* 寫入 JSON 的函式 */
function writeJSON(filename, data) { /* filename :要寫入的 JSON 檔案名稱    data :要儲存的 JavaScript 資料 */
    const filePath = path.join(__dirname, "data", filename); /* 組合完整的檔案路徑 */
    const jsonData = JSON.stringify(data, null, 4); /* data :要轉換的資料    null :不額外篩選或替換資料    4 :使用四個空白進行縮排 */
    fs.writeFileSync(filePath, jsonData, "utf8"); /* fs.writeFileSync()	:同步寫入檔案    filePath :要寫入的檔案位置    jsonData :要寫入的 JSON 字串    "utf8" :使用 UTF-8 編碼，讓中文正常儲存 */
}




/* 取得今日日期 */
function getToday() {
    const today = new Date();
    let year = today.getFullYear();
    let month = String(today.getMonth() + 1).padStart(2, "0");
    let day = String(today.getDate()).padStart(2, "0"); /* 將數字轉換成字串 */
    return `${year}-${month}-${day}`;
}


app.get("/api/history", (req, res) => { /* 當瀏覽器向 /api/history 發出 GET 請求時就執行 */
    const userId = 1; /* 設定目前的使用者 */
    const selectedDate = req.query.date; /* 取得前端傳送過來的日期 */
    const diaries = readJSON("diaries.json"); /* 讀取日記資料 */

    const diary = diaries.find(function (item) { /* 搜尋符合條件的日記 */
        return item.userId === userId &&
               item.date === selectedDate;
    });

    if (diary === undefined) {
        res.json(null);
    } else {
        res.json(diary);
    }
});




app.get("/api/received-diary", (req, res) => { /* 建立取得交換日記的 GET 路由 */
    const userId = 1; /* 暫時設定目前登入者 */
    const exchangeDate = "2026-12-11"; /* 暫時設定測試用交換日期 */

    const exchanges = readJSON("exchanges.json"); /* 讀取交換紀錄 */
    const diaries = readJSON("diaries.json"); /* 讀取所有日記 */
    const users = readJSON("users.json"); /* 讀取使用者資料 */
    const comments = readJSON("comments.json"); /* 讀取所有留言 */

    
    const exchange = exchanges.find(function (item) { /* 逐筆搜尋交換紀錄 */

        return item.receiverId === userId && item.date === exchangeDate;
        /* 判斷接收日記的人是否為目前使用者且是否為指定日期的交換紀錄 */
        });

        if (exchange === undefined) {
            return res.json(null);
        }



        const diary = diaries.find(function (item) { /* 根據交換紀錄搜尋日記 */
            return item.id === exchange.diaryId;
        });


        const author = users.find(function (item) { /* 搜尋日記作者 */
            return item.id === diary.userId;
        });


        const diaryComments = comments.filter(function (item) { /* 搜尋日記下方的所有留言 */
            return item.diaryId === diary.id;
        });


        res.json({ /* 整合資料並回傳給前端 */
            exchangeId: exchange.id,
            id: diary.id,
            nickname: author.nickname,
            country: author.country,
            date: diary.date,
            content: diary.content,
            isRead: exchange.isRead,
            comments: diaryComments
        });

});




/* 建立標記已讀的 API */
app.post("/api/received-diary/read", (req, res) => {
    const userId = 1;
    const exchangeId = req.body.exchangeId; /* req.body.exchangeId :取得前端傳送過來的交換紀錄 ID */
    const exchanges = readJSON("exchanges.json"); /* 將所有交換紀錄讀取成 JavaScript 陣列 */
    const exchange = exchanges.find(function (item) { /* 尋找需要修改的交換紀錄 */
        return item.id === exchangeId && item.receiverId === userId; /* 交換紀錄 ID 正確且接收日記的人是目前使用者 */
    });

    if (exchange === undefined) {
        return res.status(404).json({
            success: false
        });
    }

    exchange.isRead = true;

    writeJSON("exchanges.json", exchanges); /* 將修改後的完整陣列寫回檔案 */
    res.json({
        success: true
    }); /* 通知前端已經成功修改資料 */
});




/* 新增日記留言 */
app.post("/api/comments", (req, res) => {

    const userId = 1;

    const diaryId = req.body.diaryId;
    const content = req.body.content; /* 取得使用者及留言資料 */

    /* 確認使用者收到過這篇日記 */
    const exchanges = readJSON("exchanges.json"); /* 將 comments.json 轉換成 JavaScript 陣列，之後利用陣列的方法新增資料 */

    const exchange = exchanges.find(function (item) {
        return item.receiverId === userId &&
               item.diaryId === diaryId;
    });

    if (exchange === undefined) {
        return res.status(403).json({ success: false });
    }

    const comments = readJSON("comments.json");

    /* 產生新的留言 ID */
    let newId = 1;

    for (let i = 0; i < comments.length; i++) {
        if (comments[i].id >= newId) {
            newId = comments[i].id + 1; /* 找出目前最大的留言 ID，再加上 1 */
        }
    }

    /* 建立新的留言物件 */
    const newComment = {
        id: newId,
        diaryId: diaryId,
        userId: userId,
        content: content
    };

    comments.push(newComment); /* 將留言加入陣列並儲存 */
    writeJSON("comments.json", comments);

    res.json({
        success: true
    });
});




/* 取得主頁訊息通知 */
app.get("/api/notifications", (req, res) => {

    const userId = 1;
    const today = getToday();
    const exchangeDate = "2026-12-11";

    const diaries = readJSON("diaries.json");
    const exchanges = readJSON("exchanges.json");
    const comments = readJSON("comments.json");
    const users = readJSON("users.json");

    
    /* 判斷今天是否已上傳日記 */
    /* 如果找到目前使用者今天的日記，isUploaded 就是 true，找不到，就是 false */
    const todayDiary = diaries.find(function (item) {
        return item.userId === userId && item.date === today;
    });

    const isUploaded = todayDiary !== undefined;


    /* 判斷是否收到交換日記 */
    const exchange = exchanges.find(function (item) {
        return item.receiverId === userId && item.date === exchangeDate;
    });

    const isReceived = exchange !== undefined;
    let isRead = false;

    if (isReceived === true) {
        isRead = exchange.isRead;
    }


    /* 搜尋目前使用者過去的日記 */
    const previousDiaries = diaries.filter(function (item) { /* 取得目前使用者所有過去的日記 */
        return item.userId === userId && item.date < today;
    });

    /* 依照日期由新到舊排序 */
    /* sort() :排序陣列    localeCompare() :比較字串。 */
    previousDiaries.sort(function (a, b) {
        return b.date.localeCompare(a.date);
    });

    /* 取得上一篇日記 */
    const previousDiary = previousDiaries[0];



    let previousComments = []; /* 儲存最後要回傳的留言 */

    if (previousDiary !== undefined) { /* 確認使用者有上一篇日記 */

        const diaryComments = comments.filter(function (item) { /* 搜尋所有屬於該篇日記的留言 */
            return item.diaryId === previousDiary.id && item.userId !== userId; /* item.userId !== userId :排除自己留下的留言 */
        });

        for (let i = 0; i < diaryComments.length; i++) {

            const commentUser = users.find(function (item) { /* users.find() :根據留言者 ID 搜尋使用者資料 */
                return item.id === diaryComments[i].userId;
            });

            /* previousComments.push() :將國家、暱稱、留言文字整合後加入陣列 */
            previousComments.push({
                nickname: commentUser.nickname,
                country: commentUser.country,
                content: diaryComments[i].content
            });
            
        }
    }


    /* 將三種通知回傳給前端 */
    res.json({
        isUploaded: isUploaded,
        isReceived: isReceived,
        isRead: isRead,
        previousComments: previousComments
    });

});



/* 上傳日記 */
app.post("/api/diaries", (req, res) => {

    const userId = 1;
    const today = getToday();

    const { content, drawing, photos } = req.body;

    // 檢查資料
    if (typeof content !== "string" ||
        typeof drawing !== "string" ||
        !Array.isArray(photos) ||
        photos.length > 5 ||
        !photos.every(photo => typeof photo === "string")) {

        return res.status(400).json({
            success: false
        });
    }

    const diaries = readJSON("diaries.json");

    // 尋找今天是否已經上傳過日記
    const diary = diaries.find(function (item) {
        return item.userId === userId &&
               item.date === today;
    });

    if (diary !== undefined) {

        // 更新今天的日記
        diary.content = content;
        diary.drawing = drawing;
        diary.photos = photos;

    } else {

        // 產生新的日記 ID
        let newId = 1;

        for (let i = 0; i < diaries.length; i++) {
            if (diaries[i].id >= newId) {
                newId = diaries[i].id + 1;
            }
        }

        // 建立新日記
        const newDiary = {
            id: newId,
            userId: userId,
            date: today,
            content: content,
            drawing: drawing,
            photos: photos
        };

        diaries.push(newDiary);
    }

    // 寫入 JSON 檔案
    writeJSON("diaries.json", diaries);

    res.json({
        success: true
    });
});

/* 取得指定日期的雙方日記 */
app.get("/api/diary-pair", (req, res) => {
    console.log("成功進入雙信紙 API");

    // 以下原本的程式碼全部保留
    const userId = 1;
    const date = req.query.date;

    const diaries = readJSON("diaries.json");
    const exchanges = readJSON("exchanges.json");
    const users = readJSON("users.json");

    // 自己的日記
    const myDiary = diaries.find(item =>
        item.userId === userId &&
        item.date === date
    );

    const myUser = users.find(item =>
        item.id === userId
    );

    // 當天收到的交換紀錄
    const exchange = exchanges.find(item =>
        item.receiverId === userId &&
        item.date === date
    );

    let receivedDiary = null;

    if (exchange) {
        receivedDiary = diaries.find(item =>
            item.id === exchange.diaryId
        );
    }

    // 加入作者資料
    function addAuthor(diary) {

        if (!diary) return null;

        const author = users.find(item =>
            item.id === diary.userId
        );

        return {
            ...diary,
            nickname: author?.nickname || "未知作者",
            country: author?.country || ""
        };
    }

    res.json({
        myNickname: myUser?.nickname || "我",
        mine: addAuthor(myDiary),
        received: addAuthor(receivedDiary)
    });
});

//MongoDB 成功連線之後，才開始接受前端的請求
const startServer = async () => {

    try {

        await connectDB();// 連線到 MongoDB

        await User.init();// 確認 User 的索引已經初始化，避免在註冊時發生 unique 索引錯誤
        
        const PORT = Number(process.env.PORT) || 3000;//設定伺服器監聽的埠號，優先使用環境變數 PORT，若沒有設定則預設為 3000
        //	啟動 Express 伺服器
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);//輸出訊息到終端機，告訴使用者伺服器已經啟動
            console.log("目前執行的檔案：" + __filename);
            console.log("新版日記伺服器已啟動");
            startExchangeScheduler();
        });

    } catch (error) {

        console.error("Server startup failed:", error.message);
        process.exit(1);

    }

};



startServer();


