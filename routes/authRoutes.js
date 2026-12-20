const express = require("express");//載入 Express 模組，並將其存放在 express 變數中
const bcrypt = require("bcrypt");//載入 bcrypt 模組，並將其存放在 bcrypt 變數中
const User = require("../models/User");//載入 User Model，並將其存放在 User 變數中

const router = express.Router();//建立獨立的 Router 物件


// 允許註冊的國家清單
const ALLOWED_COUNTRIES = [
    "Taiwan",
    "China",
    "Hong Kong",
    "Macao",
    "Singapore",
    "Malaysia",
    "Philippines",
    "Brunei",
    "Central Indonesia",
    "Western Australia",
    "Mongolia UTC+8",
    "Russia UTC+8"
];


const requireAuth = require("../middleware/requireAuth");//載入登入驗證 Middleware
const { rateLimit } = require("express-rate-limit");//使用物件解構取得請求頻率限制函式

// 設定請求頻率限制，限制每個 IP 在 15 分鐘內最多只能發送 20 次請求
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts"
    }
});

// 建立重新產生 Session 的輔助函式
function regenerateSession(req) {
    // 回傳一個代表未來執行結果的 Promise //(resolve, reject)成功及失敗時使用的函式
    return new Promise((resolve, reject) => {
        // 呼叫 req.session.regenerate() 重新產生 Session 和 Session ID，並在完成後執行回呼函式
        req.session.regenerate((error) => {
            // 如果發生錯誤，呼叫 reject() 讓 Promise 進入 rejected 狀態，並將錯誤物件傳遞出去
            if (error) {
                return reject(error);
            }
            // 如果沒有錯誤，呼叫 resolve() 讓 Promise 進入 fulfilled 狀態，表示重新產生 Session 成功
            resolve();

        });

    });

}
//	將目前的 Session 儲存到 Session Store
function saveSession(req) {
    return new Promise((resolve, reject) => {
        req.session.save((error) => {
            if (error) {
                return reject(error);
            }
            resolve();
        });
    });
}
//建立註冊路由
router.post("/register", authLimiter, async (req, res) => {

    try {
        //取得前端資料
        const {
            username,
            password,
            nickname,
            country = "",
            language = "zh-TW"
        } = req.body || {};//如果 req.body 為 undefined，則使用空物件作為預設值，避免解構賦值時出現錯誤 
        //檢查資料型別是否正確
        if (
            typeof username !== "string" ||//!=="string"判斷是否不是字串
            typeof password !== "string" ||
            typeof nickname !== "string" ||
            typeof country !== "string" ||
            typeof language !== "string"
        ) {
            //如果有任何一個欄位的型別不是字串，就回傳 400 錯誤
            return res.status(400).json({
                success: false,
                message: "Invalid registration data"
            });
        }
        //統一帳號、暱稱、國家欄位的格式
        const normalizedUsername = username.trim().toLowerCase();
        const normalizedNickname = nickname.trim();
        const normalizedCountry = country.trim();
        //檢查帳號、暱稱、國家欄位的長度
        if (
            normalizedUsername.length < 3 ||normalizedUsername.length > 30
        ) {
            return res.status(400).json({
                success: false,
                message: "Username must be 3 to 30 characters"
            });
        }

        if (
            normalizedNickname.length === 0 || normalizedNickname.length > 30
        ) {
            return res.status(400).json({
                success: false,
                message: "Nickname must be 1 to 30 characters"
            });
        }
        //檢查密碼長度
        if (
            Array.from(password).length < 10 || Buffer.byteLength(password, "utf8") > 72 //Buffer.byteLength() 方法會回傳字串的位元組長度，第二個參數指定編碼方式為 UTF-8
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 10 characters and at most 72 UTF-8 bytes"
            });
        }
        //檢查國家欄位長度
        if (!ALLOWED_COUNTRIES.includes(normalizedCountry)) { // includes() 會檢查使用者選擇的國家是否存在於允許清單。如果不存在，就拒絕註冊
            return res.status(400).json({
                success: false,
                message: "Invalid country or region"
            });
        }
        //檢查語言欄位是否為 "zh-TW" 或 "en" 
        //["zh-TW", "en"].includes("en");陣列裡面有 "en"，因此回傳 true。
        if (!["zh-TW", "en"].includes(language)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language"
            });
        }
        //檢查帳號是否已存在
        const existingUser = await User.exists({
            username: normalizedUsername
        });
        //如果帳號已存在，就回傳 409 錯誤
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }
        const passwordHash = await bcrypt.hash(password, 12);//使用 bcrypt 將密碼進行雜湊，12 是雜湊的成本因子，數值越大，雜湊運算越慢，但安全性越高
        const user = await User.create({
            username: normalizedUsername,//將帳號轉換為小寫，避免大小寫混淆
            passwordHash: passwordHash,//將雜湊後的密碼存入資料庫
            nickname: normalizedNickname,//將暱稱去除前後空白，避免使用者輸入空白字元
            country: normalizedCountry,//將國家去除前後空白，避免使用者輸入空白字元
            language: language//將語言存入資料庫

        });
        //回傳註冊成功訊息，並將使用者資訊回傳給前端
        return res.status(201).json({

            success: true,
            message: "Registration successful",

            user: {
                id: user._id.toString(),//將 ObjectId 轉換為字串，避免前端接收到 ObjectId 物件而無法使用
                username: user.username,//將帳號回傳給前端，避免前端接收到 ObjectId 物件而無法使用
                nickname: user.nickname,//將暱稱回傳給前端
                country: user.country,//將國家回傳給前端
                language: user.language//將語言回傳給前端
            }

        });
    } catch (error) {
        //如果發生錯誤，檢查錯誤類型，並回傳對應的錯誤訊息
        //如果錯誤碼是 11000，表示帳號已存在，回傳 409 錯誤
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }

        //如果錯誤名稱是 "ValidationError"，表示註冊資料無效，回傳 400 錯誤
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid registration data"
            });
        }
        //如果錯誤名稱是 "MongoServerError"，表示資料庫伺服器錯誤，回傳 500 錯誤
        console.error("Registration failed:", error.name, error.code);
        
        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }

});

//建立登入路由
router.post("/login", authLimiter, async (req, res) => {

    try {
        const { username, password } = req.body || {};
        if (
            typeof username !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid login data"
            });
        }
        const normalizedUsername = username.trim().toLowerCase();

        if (
            normalizedUsername.length < 3 ||
            normalizedUsername.length > 30 ||
            Array.from(password).length < 15 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid login data"
            });
        }
        //查詢使用者帳號，並選取密碼雜湊值欄位
        const user = await User.findOne({username: normalizedUsername}).select("+passwordHash");
        //如果使用者不存在，User.findOne() 會回傳 null，回傳 401 錯誤
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }
        //使用 bcrypt.compare() 比對使用者輸入的密碼與資料庫中的密碼雜湊值是否相符
        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );
        //如果密碼不相符，回傳 401 錯誤
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }
        /*密碼比對成功，重新產生 Session，並將使用者 ID 存入 Session 中*/
        //如果發生錯誤，檢查錯誤類型，並回傳對應的錯誤訊息
        await regenerateSession(req);
        //req.session.userId =設定目前登入者的識別編號 
        // //user._id.toString()將 MongoDB ObjectId 轉成字串
        req.session.userId = user._id.toString();
        //	等待 Session 儲存至 MongoDB
        await saveSession(req);
        // 回傳登入結果
        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id.toString(),
                username: user.username,
                nickname: user.nickname,
                country: user.country,
                language: user.language
            }
        });    
    //如果發生錯誤，檢查錯誤類型，並回傳對應的錯誤訊息    
    } catch (error) {
        
        console.error("Login failed:", error.name, error.code);//將錯誤名稱與錯誤碼輸出到終端機，方便除錯
        //回傳 500 錯誤，表示伺服器內部錯誤
        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
    

});
//使用 req.session.destroy() 刪除 Session
function destroySession(req) {

    return new Promise((resolve, reject) => {

        req.session.destroy((error) => {

            if (error) {
                return reject(error);
            }

            resolve();

        });

    });

}

//建立取得目前登入者資訊的 API
router.get("/me", requireAuth, (req, res) => {

    // 從 req.user 取得目前登入者
    const user = req.user;
    // 回傳使用者資料
     return res.status(200).json({
        success: true,
        user: {
            id: user._id.toString(),
            username: user.username,
            nickname: user.nickname,
            country: user.country,
            language: user.language
        }
    });
});
//建立登出路由
router.post("/logout", async (req, res) => {

    try {
        // 如果 req.session 存在，呼叫 destroySession() 刪除 Session
        if (req.session) {
            await destroySession(req);
        }
        // 清除瀏覽器端的 Session ID Cookie，設定 path、httpOnly、secure、sameSite 屬性
        //diary.sid 是我們在 config/session.js 中設定的 Session ID Cookie 名稱
        res.clearCookie("diary.sid", {
            path: "/",
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });
        // 回傳登出成功訊息
        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });

    } catch (error) {

        console.error("Logout failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });

    }

});

module.exports = router;//將 router 物件匯出，讓其他模組可以使用