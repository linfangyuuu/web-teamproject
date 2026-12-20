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
    const resetMode = process.argv.includes("--reset"); // "--reset" :我們自訂的命令列參數
    const integrationMode = process.argv.includes("--integration");

    // 不允許整合測試模式執行測資重設，避免誤刪團隊測試資料
    //如果同時啟用了整合模式和重設模式，就拒絕執行。
    if (integrationMode && resetMode) {
        console.error("整合測試模式不允許使用 --reset");
        process.exitCode = 1;
        return;
    }
    console.log("是否啟用測資重設模式：", resetMode);

    //條件 ? 條件成立的值 : 條件不成立的值
    // 根據執行模式選擇對應的測試資料庫連線字串
    const testMongoURI = integrationMode
        ? process.env.MONGO_URI
        : process.env.TEST_MONGO_URI;

    // 根據執行模式設定允許連線的資料庫名稱
    const expectedDatabase = integrationMode
        ? "diaryExchangeIntegrationTest"
        : "diaryExchangeInteractionTest";
        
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

        if (mongoose.connection.name !== expectedDatabase) // mongoose.connection.name :目前連線的資料庫名稱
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

        const passwordHash = await bcrypt.hash("DiaryTest12345678", 10); // bcrypt.hash() :使用 bcrypt 產生密碼雜湊值    "DiaryTest12345678"	:測試帳號使用的原始密碼    10	:bcrypt 的成本因子（Salt Rounds）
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
                        language: user.language,
                        ...(resetMode ? { passwordHash: passwordHash } : {}) // 展開運算子    resetMode 為 true：產生包含新密碼雜湊值的物件。    resetMode 為 false：產生空物件
                   },
                   ...(resetMode ? {} : {
                        $setOnInsert: { // 只有在首次新增資料時，才設定指定欄位
                            passwordHash: passwordHash
                        }
                   })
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


        if (resetMode) // 判斷是否啟用 Reset 模式
        {
            console.log("\n===== 開始確認測資重設範圍 =====");

            const testUserIds = Array.from(userMap.values());

            console.log("需要重設的測試帳號數量：", testUserIds.length);
            console.log(testUserIds);


            // 取得這些帳號所擁有的日記
            const oldDiaries = await Diary.find({
                userId: { $in: testUserIds }
            }).select("_id");

            console.log("需要重設的舊日記數量：", oldDiaries.length);
            console.log(oldDiaries);


            // 將日記 ObjectId 轉換成陣列
            const oldDiaryIds = oldDiaries.map(diary => diary._id);

            console.log("舊日記 ObjectId 陣列：");
            console.log(oldDiaryIds);


            // 刪除舊留言 Comment
            const deletedComments = await Comment.deleteMany({
                diaryId: { $in: oldDiaryIds }
            });

            console.log("已刪除的舊留言數量：", deletedComments.deletedCount);


            // 刪除舊交換紀錄 Exchange
            const deletedExchanges = await Exchange.deleteMany({
                diaryId: { $in: oldDiaryIds }
            });

            console.log("已刪除的舊交換紀錄數量：", deletedExchanges.deletedCount);


            // 刪除舊日記 Diary
            const deletedDiaries = await Diary.deleteMany({
                _id: { $in: oldDiaryIds }
            });

            console.log("已刪除的舊日記數量：", deletedDiaries.deletedCount);
        
            
            // 輸出重設結果
            console.log(
                "本次刪除的測資總筆數：",
                deletedComments.deletedCount +
                deletedExchanges.deletedCount +
                deletedDiaries.deletedCount
            );

            console.log("舊測資清除完成，準備重新建立測資");

        }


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


        const testExchanges = [ // 建立陣列，儲存三筆交換測資
            {
                key: "exchange01", // 自訂交換紀錄編號，供後續 Map 使用
                diaryKey: "diary01",
                receiverUsername: "test02",
                date: yesterday, // 使用昨天的日期作為交換日記所屬日期
                isRead: true // 設定為已讀
            },
            {
                key: "exchange02",
                diaryKey: "diary02",
                receiverUsername: "test03",
                date: yesterday,
                isRead: true
            },
            {
                key: "exchange03",
                diaryKey: "diary03",
                receiverUsername: "test01",
                date: yesterday,
                isRead: false
            }
        ];


        console.log("預計建立的交換紀錄數量：", testExchanges.length);


        await Exchange.createCollection(); // 建立 Exchange Model 對應的 exchanges Collection
        await Exchange.createIndexes(); // 根據 Exchange Schema 建立索引

        console.log("Exchange Collection 及索引建立完成");
        const exchangeMap = new Map(); // 建立空的 Map，用來記錄交換紀錄的 ObjectId




 
        for (const exchange of testExchanges)
        {
            const diaryId = diaryMap.get(exchange.diaryKey); // diaryMap :前面已經建立的日記 Map    .get()	:根據 Key 取得對應的 Value    exchange.diaryKey	:目前這筆交換紀錄指定的日記編號
            const receiverId = userMap.get(exchange.receiverUsername); // exchange.receiverUsername	:目前交換紀錄指定的接收者帳號

            const savedExchange = await Exchange.findOneAndUpdate( // findOneAndUpdate() :尋找一筆符合條件的資料並更新
                {
                    diaryId: diaryId // 設定查詢條件，左邊的 diaryId 是 MongoDB 中的欄位名稱，右邊的 diaryId 是剛才從 diaryMap 取得的 ObjectId
                },
                { // 設定更新內容
                    $set: {
                        receiverId: receiverId,
                        date: exchange.date,
                        isRead: exchange.isRead
                    }
                },
                { // 設定操作選項
                    upsert: true, // 找不到資料就新增，找得到就更新
                    returnDocument: "after", // 回傳更新或新增後的 Document
                    runValidators: true // 對更新欄位執行 Mongoose Schema 驗證
                }
            );
            exchangeMap.set(exchange.key, savedExchange._id); // 將交換紀錄加入 Map
            console.log("測試交換紀錄建立或更新完成：", exchange.key);
        }

        console.log("Exchange Map 資料數量：", exchangeMap.size);


        const savedExchanges = await Exchange.find({
            _id: { $in: Array.from(exchangeMap.values()) }
        }).select("diaryId receiverId date isRead");

        console.log(savedExchanges);
        console.log("資料庫中的指定測試交換紀錄數量：", savedExchanges.length);


        // 儲存所有留言測資
        const testComments = [
            {
                key: "comment01",
                diaryKey: "diary01",
                username: "test02",
                content: "感覺是很愉快的一天！",
                isRead: false
            },
            {
                key: "comment02",
                diaryKey: "diary02",
                username: "test03",
                content: "That sounds like a wonderful day!",
                isRead: true
            }
        ];

        console.log("預計建立的留言數量：", testComments.length);

        
        await Comment.createCollection(); // Comment :前面匯入的 Comment Model    .createCollection()	:建立 Model 對應的 comments Collection（若尚未存在）
        await Comment.createIndexes(); // 根據 Comment Schema 定義的索引進行建立

        console.log("Comment Collection 及索引建立完成");
        const commentMap = new Map(); // 用來儲存留言測資名稱與真正的 MongoDB ObjectId


        for (const comment of testComments)
        {
            const diaryId = diaryMap.get(comment.diaryKey); // 取得日記 ObjectId
            const userId = userMap.get(comment.username); // 取得留言者 ObjectId

            const savedComment = await Comment.findOneAndUpdate( // findOneAndUpdate()	:尋找符合條件的一筆資料並更新
                {
                    diaryId: diaryId, // 查詢指定日記
                    userId: userId, // 查詢留言者
                    content: comment.content // 查詢指定留言文字
                },
                {
                    $set: {
                        isRead: comment.isRead // 只更新 isRead，因為其他三個欄位已經包含在查詢條件中
                    }
                },
                {   // 操作選項
                    upsert: true,
                    returnDocument: "after",
                    runValidators: true
                }
            );
            commentMap.set(comment.key, savedComment._id); // 將留言 ObjectId 儲存至 Map
            console.log("測試留言建立或更新完成：", comment.key);
        }


        // 查詢並驗證留言資料
        console.log("Comment Map 資料數量：", commentMap.size);

        const savedComments = await Comment.find({
            _id: { $in: Array.from(commentMap.values()) }
        }).select("diaryId userId content isRead");

        console.log(savedComments);
        console.log("資料庫中的指定測試留言數量：", savedComments.length);


        // 查詢四個 Collection 的總筆數
        const totalUsers = await User.countDocuments();
        const totalDiaries = await Diary.countDocuments();
        const totalExchanges = await Exchange.countDocuments();
        const totalComments = await Comment.countDocuments();


        // 統計已讀及未讀交換日記
        const readExchanges = await Exchange.countDocuments({ // Exchange.countDocuments()	:統計 Exchange Collection 的資料筆數    isRead: true	:只統計已讀資料
            isRead: true
        });

        const unreadExchanges = await Exchange.countDocuments({
            isRead: false
        });


        // 統計已讀及未讀留言
        const readComments = await Comment.countDocuments({
            isRead: true
        });

        const unreadComments = await Comment.countDocuments({
            isRead: false
        });


        const draftDiaries = await Diary.countDocuments({
            status: "draft"
        });

        const submittedDiaries = await Diary.countDocuments({
            status: "submitted"
        });

        const exchangedDiaries = await Diary.countDocuments({
            status: "exchanged"
        });


        console.log("\n===== 日記狀態統計 =====");

        console.log("草稿日記數量：", draftDiaries);
        console.log("已提交日記數量：", submittedDiaries);
        console.log("已交換日記數量：", exchangedDiaries);


        console.log("\n===== 交換日記已讀狀態統計 =====");

        console.log("已讀交換日記數量：", readExchanges);
        console.log("未讀交換日記數量：", unreadExchanges);


        console.log("\n===== 留言已讀狀態統計 =====");

        console.log("已讀留言數量：", readComments);
        console.log("未讀留言數量：", unreadComments);


        console.log("\n===== 測試資料庫總筆數 =====");

        console.log("User 總筆數：", totalUsers);
        console.log("Diary 總筆數：", totalDiaries);
        console.log("Exchange 總筆數：", totalExchanges);
        console.log("Comment 總筆數：", totalComments);

        console.log(
            "全部資料總筆數：",
            totalUsers + totalDiaries + totalExchanges + totalComments
        );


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