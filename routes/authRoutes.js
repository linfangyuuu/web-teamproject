const express = require("express");//載入 Express 模組，並將其存放在 express 變數中
const bcrypt = require("bcrypt");//載入 bcrypt 模組，並將其存放在 bcrypt 變數中
const User = require("../models/User");//載入 User Model，並將其存放在 User 變數中

const router = express.Router();//建立獨立的 Router 物件
router.post("/register", async (req, res) => {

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
        if (normalizedCountry.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Country must not exceed 50 characters"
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

module.exports = router;//將 router 物件匯出，讓其他模組可以使用