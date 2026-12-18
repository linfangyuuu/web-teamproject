//載入剛才安裝的排程套件，讓我們可以指定程式執行時間
const cron = require("node-cron");
//載入日記 Model
const Diary = require("../models/Diary");
//使用解構賦值，從 date.js 取得我們之前撰寫的台灣日期函式。
const { getTaipeiDate } = require("../utils/date");
//載入正式交換函式
const { runDailyExchange } = require("./exchangeService");

//建立查詢待交換日期的函式
async function getPendingExchangeDates() {

    const today = getTaipeiDate();
    //distinct()只會回傳符合條件的 date 欄位，而且會自動去除重複值。
    const dates = await Diary.distinct("date", {
        status: "submitted",
        date: {
            $lt: today //只處理已經過了提交截止時間的日期
        }
    });

    return dates.sort();//將查詢到的日期由早到晚排序 //系統會優先補執行較早漏掉的交換
}

//建立批次交換函式
async function processPendingExchanges() {

    const dates = await getPendingExchangeDates();//取得所有可能尚未完成交換的日期。

    const results = [];//建立空陣列，用來儲存每個日期的交換結果。
    //逐一取得陣列中的日期
    for (const date of dates) {

        const result = await runDailyExchange(date);//執行正式交換服務 //等待目前日期的交換完成後，才繼續處理下一個日期。

        results.push(result);//將本次交換結果加入陣列

        console.log("[Exchange]", date, result);
    }

    return results;
}

//避免排程同時執行
let runningExchange = null;//紀錄目前是否存在正在執行的交換工作。

function runPendingExchanges() {
    //如果目前沒有進行中的工作，才開始新的交換
    if (runningExchange === null) {

        runningExchange = processPendingExchanges()
            .finally(() => {
                runningExchange = null;//Promise 的 finally() 無論成功或失敗都會執行
            });
    }

    return runningExchange;
}


//建立每日午夜排程
function startExchangeScheduler() {
    //環境變數判斷
    if (process.env.EXCHANGE_SCHEDULER_ENABLED !== "true") {

        console.log("Exchange scheduler is disabled");

        return;
    }

    const execute = async () => {

        try {

            const results = await runPendingExchanges();

            console.log("Exchange check completed:", results);

        } catch (error) {

            console.error("Daily exchange failed:", error.message);
        }
    };
    //0 0 * * *:每天午夜執行
    cron.schedule("0 0 * * *", execute, {
        timezone: "Asia/Taipei", //指定台灣時區
        noOverlap: true //避免同一排程工作重疊
    });

    console.log("Daily exchange scheduler started (Asia/Taipei)");

    execute();//啟動補救機制

}

//匯出函式
module.exports = {
    getPendingExchangeDates,
    runPendingExchanges,
    startExchangeScheduler
};