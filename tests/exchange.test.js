require("dotenv").config();

const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange");

const connectExchangeTestDB =
    require("../config/exchangeTestDB");

const {
    runDailyExchange
} = require("../services/exchangeService");


async function main() {

    try {

        // 連線至專用測試資料庫
        await connectExchangeTestDB();

        await Diary.init();	//等待日記 Model 初始化
        await Exchange.init();//等待交換 Model 初始化

        // 避免在已有資料的環境建立重複測資
        if (
            await Diary.countDocuments() > 0 ||
            await Exchange.countDocuments() > 0
        ) {
            throw new Error("Test database is not empty");
        }

        const date = "2026-12-14";

        // 建立六篇測試日記
        const diaries = await Diary.insertMany([

            {
                userId: new mongoose.Types.ObjectId(),
                date: date,
                content: "Test A",
                status: "submitted",
                submittedAt: new Date("2026-12-14T20:00:00+08:00")
            },

            {
                userId: new mongoose.Types.ObjectId(),
                date: date,
                content: "Test B",
                status: "submitted",
                submittedAt: new Date("2026-12-14T21:00:00+08:00")
            },

            {
                userId: new mongoose.Types.ObjectId(),
                date: date,
                content: "Test C",
                status: "submitted",
                submittedAt: new Date("2026-12-14T23:59:59+08:00")
            },

            {
                userId: new mongoose.Types.ObjectId(),
                date: date,
                content: "Test D",
                status: "draft"
            },

            {
                userId: new mongoose.Types.ObjectId(),
                date: date,
                content: "Test E",
                status: "submitted",
                submittedAt: new Date("2026-12-15T00:00:00+08:00")
            },

            {
                userId: new mongoose.Types.ObjectId(),
                date: "2026-12-13",
                content: "Test F",
                status: "submitted",
                submittedAt: new Date("2026-12-13T20:00:00+08:00")
            }

        ]);

        // 測試一：正式交換
        const result = await runDailyExchange(date);

        assert.equal(result.status, "success");
        assert.equal(result.participantCount, 3);
        assert.equal(result.exchangedCount, 3);

        console.log("Exchange service tests passed");


        // 測試二：驗證交換紀錄
        const exchanges = await Exchange.find({
            date: date
        }).lean();

        assert.equal(exchanges.length, 3);
        //建立作者對照表
        const ownerMap = new Map();
        const receivers = new Set();
        const sentDiaries = new Set();

        for (const diary of diaries.slice(0, 3)) {

            ownerMap.set(
                diary._id.toString(),
                diary.userId.toString()
            );

        }

        const participants = new Set(ownerMap.values());

        for (const exchange of exchanges) {

            const diaryId = exchange.diaryId.toString();
            const receiverId = exchange.receiverId.toString();

            assert.equal(ownerMap.has(diaryId), true);//確認被交換的日記具有交換資格
            assert.equal(participants.has(receiverId), true);//確認接收者也屬於符合資格的參與者
            //取得日記的原作者，並確認原作者與接收者不是同一個人
            assert.notEqual(
                ownerMap.get(diaryId),
                receiverId
            );

            assert.equal(receivers.has(receiverId), false);
            assert.equal(sentDiaries.has(diaryId), false);
            assert.equal(exchange.isRead, false);

            receivers.add(receiverId);
            sentDiaries.add(diaryId);

        }

        console.log("Exchange record tests passed");


        // 測試三：確認日記狀態
        for (let i = 0; i < diaries.length; i++) {

            const diary = await Diary.findById(
                diaries[i]._id
            );

            if (i < 3) {

                assert.equal(diary.status, "exchanged");

            } else if (i === 3) {

                assert.equal(diary.status, "draft");

            } else {

                assert.equal(diary.status, "submitted");

            }

        }

        console.log("Diary status tests passed");


        // 測試四：重複執行交換
        const secondResult = await runDailyExchange(date);

        assert.equal(
            secondResult.status,
            "existing_exchange"
        );

        assert.equal(
            await Exchange.countDocuments({ date: date }),
            3
        );

        console.log("Duplicate exchange tests passed");


        // 測試五：只有一人提交日記
        const singleResult =
            await runDailyExchange("2026-12-13");

        assert.equal(
            singleResult.status,
            "insufficient_participants"
        );

        assert.equal(singleResult.participantCount, 1);
        assert.equal(singleResult.exchangedCount, 0);

        console.log("Single participant tests passed");


        // 測試六：沒有人提交日記
        const emptyResult =
            await runDailyExchange("2026-12-12");

        assert.equal(
            emptyResult.status,
            "insufficient_participants"
        );

        assert.equal(emptyResult.participantCount, 0);
        assert.equal(emptyResult.exchangedCount, 0);

        console.log("Empty participant tests passed");


        // 測試七：非法日期
        await assert.rejects(
            () => runDailyExchange("2026-02-30"),
            /Invalid exchange date/
        );

        console.log("Invalid date tests passed");


        // 所有測試通過
        console.log("All exchange service tests passed");

    } catch (error) {

        console.error("Test failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log("Database disconnected");

    }

}

main();
