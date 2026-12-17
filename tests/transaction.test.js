//一、理解測試原理
//假設我們在資料庫建立一筆資料，數值為 100。
//第一次交易將它修改成 200，並成功提交。
//第二次交易將它修改成 300，但是我們刻意製造錯誤，讓交易失敗。
//最後資料庫應該仍然是 200。

require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");


// 建立專用測試 Schema
const testSchema = new mongoose.Schema({

    value: Number

});


// 建立專用測試 Model
const TransactionTest = mongoose.model(
    "TransactionTest",
    testSchema,
    "transaction_tests"
);


async function main() {

    // 記錄本次測試文件的 ID
    let testId = null;

    try {

        // 確認測試環境
        const uri = process.env.EXCHANGE_TEST_MONGO_URI;

        if (!uri || process.env.NODE_ENV !== "development") {

            throw new Error("Invalid test environment");

        }

        // 連線至 Atlas
        await mongoose.connect(uri);

        // 確認資料庫名稱正確
        assert.equal(
            mongoose.connection.name,
            "diaryExchangeCoreTest"
        );

        // 初始化測試 Model
        await TransactionTest.init();

        console.log("Atlas connected successfully");


        // 建立初始測試資料
        const testData = await TransactionTest.create({

            value: 100

        });

        testId = testData._id;

        console.log("Initial value:", testData.value);


        // 測試一：Transaction Commit
        await mongoose.connection.transaction(

            async (session) => {

                await TransactionTest.updateOne(

                    { _id: testId },

                    { $set: { value: 200 } },

                    { session: session }

                );

            }

        );

        // 確認交易已成功提交
        const committedData = await TransactionTest.findById(testId);

        assert.equal(committedData.value, 200);

        console.log("Commit test passed:", committedData.value);


        // 測試二：Transaction Rollback
        await assert.rejects(

            async () => {

                await mongoose.connection.transaction(

                    async (session) => {

                        await TransactionTest.updateOne(

                            { _id: testId },

                            { $set: { value: 300 } },

                            { session: session }

                        );

                        // 刻意製造錯誤
                        throw new Error("Simulated failure");

                    }

                );

            },

            /Simulated failure/

        );

        // 確認失敗的交易沒有修改資料
        const rollbackData = await TransactionTest.findById(testId);

        assert.equal(rollbackData.value, 200);

        console.log("Rollback test passed:", rollbackData.value);

        console.log("All transaction tests passed");

    } catch (error) {

        console.error("Transaction test failed:", error.name);

        process.exitCode = 1;

    } finally {

        try {

            // 只清除本次新增的測試文件
            if (testId !== null) {

                await TransactionTest.deleteOne({
                    _id: testId
                });

                console.log("Test data cleaned up");

            }

        } finally {

            // 關閉資料庫連線
            await mongoose.disconnect();

            console.log("Database disconnected");

        }

    }

}

main();
