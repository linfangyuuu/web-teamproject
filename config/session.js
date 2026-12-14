//Session（工作階段）的核心功能，是讓伺服器「記住你是誰」以及「維持你的登入狀態」
const session = require("express-session"); // 載入載入 Session 管理模組
const mongoStoreModule = require("connect-mongo");
const MongoStore = mongoStoreModule.default || mongoStoreModule; //載入 MongoDB Session Store，.default 是取得套件的預設匯出物件

// 建立 Session 中介軟體(Middleware)的函式
function createSessionMiddleware() {

     // 確認有設定安全的 Session Secret
    if (
        !process.env.SESSION_SECRET ||
        Buffer.byteLength(process.env.SESSION_SECRET, "utf8") < 32 ||
        process.env.SESSION_SECRET === "replace_with_your_random_secret"
    ) {
        throw new Error("Invalid SESSION_SECRET");
    }

    //根據設定建立並回傳 Middleware
    return session({
        
        name: "diary.sid",// 設定 Session ID Cookie 的名稱
        secret: process.env.SESSION_SECRET,//使用.env 檔案中的 SESSION_SECRET 來簽署 Session ID Cookie 的秘密金鑰
        resave: false,//沒有修改就不會重新儲存 Session，避免不必要的寫入操作
        saveUninitialized: false,//尚未建立有效登入資料時(訪客)，不儲存空白 Session
        //設定 Session Store
        store: MongoStore.create({
            mongoUrl: process.env.MONGO_URI,//使用.env 檔案中的 MONGO_URI 來連線到 MongoDB
            collectionName: "sessions" //指定 Session Collection 名稱"Sessions"，預設為"sessions"，可以自訂名稱
        }),
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        }

    });
    
}
module.exports = createSessionMiddleware;