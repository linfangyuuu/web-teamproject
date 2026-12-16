//載入需要測試的函式
const assert = require("node:assert/strict");

const {
    getTaipeiDate,
    getYesterdayDate,
    isValidDate,
    getDayStart,
    getSubmissionDeadline,
    canSubmitDiary
} = require("../utils/date");

//assert.equal(實際運算結果, 我們預期的結果)如果兩者相同，程式繼續執行，如果不同，程式會拋出 AssertionError，指出實際結果與預期結果不一致。用來測試函式的輸出是否符合預期
//測試一:台灣時區與跨午夜
assert.equal(
    getTaipeiDate(
        new Date("2026-12-16T15:59:59Z")
    ),
    "2026-12-16"
);

assert.equal(
    getTaipeiDate(
        new Date("2026-12-16T16:00:00Z")
    ),
    "2026-12-17"
);

console.log("Taipei date tests passed");

//測試二：昨天日期
assert.equal(
    getYesterdayDate(
        new Date("2026-12-17T00:00:00+08:00")
    ),
    "2026-12-16"
);

assert.equal(
    getYesterdayDate(
        new Date("2027-01-01T00:00:00+08:00")
    ),
    "2026-12-31"
);

assert.equal(
    getYesterdayDate(
        new Date("2028-03-01T00:00:00+08:00")
    ),
    "2028-02-29"
);

console.log("Yesterday date tests passed");

//測試三：日期格式與有效性
assert.equal(isValidDate("2026-12-16"), true);

assert.equal(isValidDate("2026-02-30"), false);//無效日期

assert.equal(isValidDate("2028-02-29"), true);//閏年

assert.equal(isValidDate("2027-02-29"), false);//非閏年

assert.equal(isValidDate("2026-13-01"), false);//月份不合法

assert.equal(isValidDate("2026-1-1"), false);//應為2026-01-01

console.log("Date validation tests passed");

//測試四：開始時間與截止時間
assert.equal(
    getDayStart("2026-12-16").toISOString(),
    "2026-12-15T16:00:00.000Z"
);

assert.equal(
    getSubmissionDeadline("2026-12-16").toISOString(),
    "2026-12-16T16:00:00.000Z"
);

console.log("Deadline calculation tests passed");

//測試五：提交期間的邊界
//當日剛開始
assert.equal(
    canSubmitDiary(
        "2026-12-16",
        new Date("2026-12-16T00:00:00+08:00")
    ),
    true
);
//截止前最後一毫秒
assert.equal(
    canSubmitDiary(
        "2026-12-16",
        new Date("2026-12-16T23:59:59.999+08:00")
    ),
    true
);
//剛好到達隔天午夜
assert.equal(
    canSubmitDiary(
        "2026-12-16",
        new Date("2026-12-17T00:00:00+08:00")
    ),
    false
);
//提前提交明天的日記
assert.equal(
    canSubmitDiary(
        "2026-12-17",
        new Date("2026-12-16T20:00:00+08:00")
    ),
    false
);

console.log("Submission boundary tests passed");

console.log("All date tests passed");