const mongoose = require("mongoose");

const Diary = require("../models/Diary");
const Exchange = require("../models/Exchange");

const {
    getYesterdayDate,
    isValidDate,
    getDayStart,
    getSubmissionDeadline
} = require("../utils/date");

const {
    createPairings
} = require("../utils/pairing");


// 建立符合交換資格的查詢條件
function getEligibleDiaryFilter(date) {
    //找符合交換條件的日記
    const start = getDayStart(date);

    const deadline = getSubmissionDeadline(date);

    return {
        date: date,
        status: "submitted",
        submittedAt: {
            $gte: start,
            $lt: deadline
        }
    };

}


// 正式交換服務
async function runDailyExchange(date = getYesterdayDate()) {

    // 驗證日期
    if (!isValidDate(date)) {
        throw new Error("Invalid exchange date");
    }

    // 確認提交期間已結束
    const deadline = getSubmissionDeadline(date);
    //避免手動測試的時候不小心提早交換到當天的日記
    if (new Date() < deadline) {
        throw new Error("Submission period is not closed");
    }

    // 開始資料庫交易
    return await mongoose.connection.transaction(

        async (session) => {

            // 檢查是否已有交換紀錄
            const existingCount = await Exchange.countDocuments({
                date: date
            }).session(session);

            if (existingCount > 0) {

                return {
                    status: "existing_exchange",//回傳已有交換紀錄
                    date: date,
                    exchangedCount: existingCount
                };

            }

            // 建立交換資格條件
            const filter = getEligibleDiaryFilter(date);

            // 查詢所有符合資格的日記
            const diaries = await Diary.find(filter)
                .select("_id userId")//	只取得日記 ID 與作者 ID
                .session(session)//將查詢納入交易
                .lean();//將查詢結果回傳為普通 JavaScript 物件

            // 參與人數不足時停止交換
            if (diaries.length < 2) {

                return {
                    status: "insufficient_participants",
                    date: date,
                    participantCount: diaries.length,
                    exchangedCount: 0
                };

            }

            // 呼叫隨機配對演算法
            const pairings = createPairings(diaries);

            // 轉換成 Exchange Model 所需的格式
            //將配對結果轉換為資料庫文件
            const exchangeDocuments = pairings.map(pairing => {

                return {
                    diaryId: pairing.diaryId,
                    receiverId: pairing.receiverId,
                    date: date,
                    isRead: false//預設接收者尚未閱讀
                };

            });

            // 批次建立交換紀錄
            await Exchange.insertMany(
                exchangeDocuments,
                { session: session }
            );

            // 取得所有已交換的日記 ID
            const diaryIds = diaries.map(diary => diary._id);

            // 批次更新日記狀態
            const result = await Diary.updateMany(
                //...filter是 Spread Operator（展開運算子）
                //$in 用來檢查欄位的值是否位於指定陣列之中
                //只更新本次符合資格且已經被配對的日記
                {
                    ...filter,
                    _id: {
                        $in: diaryIds
                    }
                },
                //將日記狀態修改為 exchanged
                {
                    $set: {
                        status: "exchanged"
                    }
                },

                {
                    session: session,
                    runValidators: true
                }

            );

            // 確認更新數量正確(檢查更新數量)
            if (result.modifiedCount !== pairings.length) {

                throw new Error("Diary update count mismatch");//數量錯誤丟錯誤訊息

            }

            // 回傳交換結果
            return {
                status: "success",
                date: date,
                participantCount: diaries.length,
                exchangedCount: pairings.length
            };

        }

    );

}


// 匯出共用函式
module.exports = {
    getEligibleDiaryFilter,
    runDailyExchange
};