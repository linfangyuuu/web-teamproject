require("dotenv").config(); // 載入 dotenv 套件

const mongoose = require("mongoose"); // 載入 MongoDB 資料庫操作工具
const bcrypt = require("bcrypt"); // 載入密碼雜湊工具

const User = require("../models/User"); // 取得使用者 Model
const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange"); // ../ :回到上一層資料夾    models/	:進入 Model 所在的資料夾
const Comment = require("../models/Comment");


const {
    getTaipeiDate, // 取得今天或指定時間的台灣日期
    getYesterdayDate, // 取得昨天的日期
    getDayStart // 取得指定日期的凌晨時間
} = require("../utils/date"); // 載入上一層資料夾中的日期工具



async function seedData()
{
    console.log("開始建立測試資料");

    const testMongoURI = process.env.TEST_MONGO_URI; // process.env	:儲存環境變數的物件    .TEST_MONGO_URI	:取得指定的測試資料庫連線字串
    if (!testMongoURI) // 判斷是否已設定連線字串
    {
        console.log("尚未設定測試資料庫連線字串");
        return;
    }

    console.log("已取得測試資料庫連線設定");


    try
    {
        await mongoose.connect(testMongoURI, { // testMongoURI :從 .env 取得的連線字串
            autoCreate: false, // 暫時禁止 Mongoose 自動建立 Collection
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB Atlas 連線成功");
        console.log("目前資料庫：", mongoose.connection.name);

        if (mongoose.connection.name !== "diaryExchangeInteractionTest") // mongoose.connection.name :目前連線的資料庫名稱
        {
            console.log("錯誤：目前不是指定的測試資料庫");
            process.exitCode = 1; // process.exitCode = 1 :將程式結束狀態設定為失敗
            return;
        }

        console.log("測試資料庫安全檢查通過");

        const testUsers = [ // 使用 Array 儲存測試帳號
        {
            username: "test01",
            nickname: "小雨",
            country: "台灣",
            language: "zh-TW"
        },
        {
           username: "test02",
            nickname: "小晴",
            country: "台灣",
            language: "zh-TW"
        },
        {
            username: "test03",
            nickname: "Hana",
            country: "日本",
            language: "en"
        },
        {
            username: "test04",
            nickname: "Yuki",
            country: "日本",
            language: "en"
        },
        {
            username: "test05",
            nickname: "Emma",
            country: "美國",
            language: "en"
        },
        {
            username: "test06",
            nickname: "Alex",
            country: "英國",
            language: "en"
        }
    ];

    console.log("預計建立的使用者數量：", testUsers.length);

    const passwordHash = await bcrypt.hash("test1234", 10); // bcrypt.hash() :使用 bcrypt 產生密碼雜湊值    "test1234"	:測試帳號使用的原始密碼    10	:bcrypt 的成本因子（Salt Rounds）
    console.log("測試帳號密碼雜湊完成");


    await User.createCollection(); // 明確建立 User Model 對應的 Collection
    await User.createIndexes(); // 根據 User Schema 建立索引

    console.log("User Collection 及索引建立完成");

    const userMap = new Map();
    for (const user of testUsers)
    {
        const savedUser = await User.findOneAndUpdate( // User :使用 User Model    findOneAndUpdate()	:查詢一筆資料並進行更新
            { username: user.username }, // 左邊的 username 是 MongoDB 中的欄位名稱，右邊的 user.username 是目前迴圈取得的帳號
            {
                $set: {
                    nickname: user.nickname,
                    country: user.country,
                    language: user.language
               },
               $setOnInsert: { // 只有在首次新增資料時，才設定指定欄位
                   passwordHash: passwordHash
                }
            },
            {
                upsert: true, // 找不到符合條件的資料時，自動新增
                returnDocument: "after", // 回傳新增或更新後的 Document
                runValidators: true // 對更新操作啟用 Mongoose 欄位驗證
            }
        );
        userMap.set(user.username, savedUser._id); // userMap	:前面建立的 Map    .set()	:新增或更新 Key 與 Value    user.username	:Key：使用者帳號    savedUser._id	:Value：資料庫回傳的 ObjectId
        console.log("測試帳號建立或更新完成：", user.username);
    }

    console.log("User Map 資料數量：", userMap.size);


    const savedUsers = await User.find({ // User.find()	:查詢符合條件的使用者
        username: { $in: testUsers.map(user => user.username) } // $in	:查詢欄位值是否包含於指定陣列中    testUsers.map()	:將使用者物件陣列轉換為帳號陣列    user => user.username	:Arrow Function，回傳每個使用者的帳號
    }).select("username nickname country language"); // .select()	:指定需要取得的欄位

    console.log(savedUsers); // savedUsers	:儲存查詢結果
    console.log("資料庫中的指定測試帳號數量：", savedUsers.length); // savedUsers.length	:取得查詢到的使用者數量


    const now = new Date();
    const today = getTaipeiDate(now); // 將目前時間傳入組員提供的 getTaipeiDate()，取得台灣時區的日期字串
    const yesterday = getYesterdayDate(now); // 呼叫組員提供的函式，自動取得昨天的日期
    const twoDaysAgo = getYesterdayDate(getDayStart(yesterday)); // 完全沿用組員的日期工具，不需要自己處理月份、年份及跨日問題


    const yesterdaySubmittedAt = new Date(
        getDayStart(yesterday).getTime() + 20 * 60 * 60 * 1000
    ); // getDayStart(yesterday) :取得昨天凌晨 00:00 的 Date 物件    .getTime() :將 Date 物件轉換成毫秒數    20 * 60 * 60 * 1000 :將 20 小時轉換成毫秒
       // yesterdaySubmittedAt 代表昨天晚上八點的提交時間

    const todaySubmittedAt = now;


    console.log("今天日期：", today);
    console.log("昨天日期：", yesterday);
    console.log("前天日期：", twoDaysAgo);

    console.log("昨天提交時間：", yesterdaySubmittedAt);
    console.log("今天提交時間：", todaySubmittedAt);


    const testDiaries = [
        {
            key: "diary01", // 測資的自訂識別名稱，供後續 Map 使用
            username: "test01", // 指定這篇日記的作者
            date: yesterday, // 使用剛才計算的昨天日期
            content: "今天的天氣很好，和朋友一起出去散步。",
            status: "exchanged", // 模擬已完成交換的日記
            submittedAt: yesterdaySubmittedAt // 設定昨天晚上八點為提交時間
        },
        {
            key: "diary02",
            username: "test02",
            date: yesterday,
            content: "今天去了圖書館，讀了一本很有趣的書。",
            status: "exchanged",
            submittedAt: yesterdaySubmittedAt
        },
        {
            key: "diary03",
            username: "test03",
            date: yesterday,
            content: "Today I visited a beautiful park in Japan.",
            status: "exchanged",
            submittedAt: yesterdaySubmittedAt
        },
        {
            key: "diary04",
            username: "test04",
            date: yesterday,
            content: "I spent the afternoon studying at a cafe.",
            status: "submitted",
            submittedAt: yesterdaySubmittedAt
        },
        {
            key: "diary05",
            username: "test05",
            date: yesterday,
            content: "Today was a busy day.",
            status: "draft",
            submittedAt: null
        },
        {
            key: "diary06",
            username: "test01",
            date: today,
            content: "今天的日記還沒有寫完。",
            status: "draft",
            submittedAt: null
        },
        {
            key: "diary07",
            username: "test02",
            date: today,
            content: "今天完成了很多事情，覺得很開心。",
            status: "submitted",
            submittedAt: todaySubmittedAt
        },
        {
            key: "diary08",
            username: "test06",
            date: twoDaysAgo,
            content: "I listened to music and relaxed at home.",
            status: "draft",
            submittedAt: null
        }
    ];


    console.log("預計建立的日記數量：", testDiaries.length);


    await Diary.createCollection(); // 在目前連線的 Atlas 測試資料庫建立 diaries Collection（若尚未存在）
    await Diary.createIndexes(); // 根據 Diary Schema 的設定建立索引

    console.log("Diary Collection 及索引建立完成");


    const diaryMap = new Map(); // 記錄每篇測試日記的自訂編號及其真正的 MongoDB ObjectId

    for (const diary of testDiaries)
    {
        const userId = userMap.get(diary.username); // userMap.get(diary.username)	:根據帳號查詢對應的 ObjectId

        const savedDiary = await Diary.findOneAndUpdate(
            {
                userId: userId, // test01 對應的 ObjectId
                date: diary.date // 目前這篇測試日記所屬的日期
            },
            {
                $set: {
                    content: diary.content, // 日記文字內容
                    status: diary.status, // draft、submitted 或 exchanged
                    submittedAt: diary.submittedAt // 提交時間或 null
                }
            },
            {
                upsert: true, // 找不到日記就新增，找得到就更新
                returnDocument: "after", // 對更新欄位執行 Mongoose Schema 驗證
                runValidators: true // 回傳新增或更新後的 Document
            }
        );

        diaryMap.set(diary.key, savedDiary._id); // diaryMap :剛才建立的 Map    .set()	:新增或更新 Map 中的資料    diary.key	:自訂的日記編號，例如 diary01    savedDiary._id	:MongoDB 回傳的日記 ObjectId

        console.log("測試日記建立或更新完成：", diary.key);
    }

    console.log("Diary Map 資料數量：", diaryMap.size);


    const savedDiaries = await Diary.find({ // Diary.find()	:使用 Diary Model 查詢日記
        _id: { $in: Array.from(diaryMap.values()) } // $in	:查詢 _id 包含在指定陣列中的 Document    Array.from()	:將 Map 的 Value 迭代器轉換成陣列    diaryMap.values() :取得 Map 中所有的 Value，也就是日記 ObjectId
    }).select("userId date content status submittedAt");

    console.log(savedDiaries); // 顯示查詢到的日記
    console.log("資料庫中的指定測試日記數量：", savedDiaries.length);


    }
    catch (error)
    {
        console.log("資料庫連線或檢查失敗");
        console.log("錯誤類型：", error.name);
        console.log("錯誤訊息：", error.message);
        console.log("錯誤代碼：", error.code);
        process.exitCode = 1;
    }
    finally
    {
        await mongoose.disconnect();
        console.log("資料庫連線已關閉");
    }

}

seedData();