//載入環境變數
require("dotenv").config();

const mongoose = require("mongoose");

const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange");
// 連線至專用測試資料庫
const connectExchangeTestDB =
    require("../config/exchangeTestDB");

const {
    getYesterdayDate
} = require("../utils/date");

const {
    runDailyExchange
} = require("../services/exchangeService");


async function main() {

    try {
        // 判斷是否使用整合測試模式
        const integrationMode =
            process.argv.includes("--integration");

        // 整合測試必須明確指定交換日期
        if (
            integrationMode &&
            (!process.argv[2] || process.argv[2] === "--integration")
        ) {
            throw new Error("Integration mode requires an exchange date");
        }

        // 載入測試資料庫連線函式
        await connectExchangeTestDB(integrationMode);

        await Diary.init();//等待日記 Model 初始化
        await Exchange.init();//等待交換 Model 初始化
        //process.argv[2]取得終端機傳入的日期
        const date = process.argv[2] || getYesterdayDate();

        console.log("Exchange date:", date);

        const result = await runDailyExchange(date);//儲存交換結果

        console.log(result);

    } catch (error) {

        console.error("Exchange failed:", error.message);

        process.exitCode = 1;

    }
     //不論成功或失敗皆會執行
    finally {

        await mongoose.disconnect();

        console.log("Database disconnected");

    }

}

main();