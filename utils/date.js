const TIME_ZONE = "Asia/Taipei";//統一時區
const DAY_MS = 24 * 60 * 60 * 1000;//一天的毫秒數


//DateTimeFormat用來格式化日期及時間
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,//設定時區
    year: "numeric",//設定年份為四位數
    month: "2-digit",//設定月份為兩位數
    day: "2-digit"//設定日期為兩位數
});

//使用 Default Parameter（預設參數）
//如果呼叫函式時沒有傳入任何參數，就會自動使用 new Date()取得目前時間。如果有傳入 Date 物件，就會轉換指定的時間
//未來測試午夜交換時，不需要真的等待午夜，可以自行傳入指定時間。
function getTaipeiDate(date = new Date()) {
    //formatToParts() 會將日期轉換成一個由物件組成的陣列
    const parts = dateFormatter.formatToParts(date);
    //parts.find()尋找陣列中符合條件(目前元素的type是否為year)的第一個元素，並回傳該元素
    const year = parts.find(part => part.type === "year").value;

    const month = parts.find(part => part.type === "month").value;

    const day = parts.find(part => part.type === "day").value;
    //將年、月、日組合成字串，並回傳
    return `${year}-${month}-${day}`;

}

function getYesterdayDate(date = new Date()) {
    //將傳入的日期減去一天的毫秒數，得到昨天的日期
    //DAY_MS表示一天的毫秒數，date.getTime()取得傳入日期的毫秒數，兩者相減得到昨天的毫秒數，再用new Date()轉換成Date物件
    //Date 物件會自動處理跨月份及跨年份的時間運算
    const yesterday = new Date(date.getTime() - DAY_MS);
    return getTaipeiDate(yesterday);//呼叫getTaipeiDate()取得昨天的日期字串
}

//檢查日期字串是否符合格式 YYYY-MM-DD，並且是否為有效日期
function isValidDate(dateString) {
    //只允許字串，資料庫規定用YYYY-MM-DD字串儲存，若非string則回傳false
    if (typeof dateString !== "string") {
        return false;
    }
    //使用正則表達式檢查日期字串是否符合格式 YYYY-MM-DD
    //!將結果翻轉，^ 表示字串開頭，\d{4} 表示四位數的數字，- 表示連字號，\d{2} 表示兩位數的數字，$ 表示字串結尾
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }
    //將日期字串轉換成 Date 物件，並指定時區為 UTC，避免時區差異造成的日期錯誤
    const date = new Date(
        `${dateString}T00:00:00Z`
    );
    //當 Date 物件無法表示有效時間時，getTime() 會回傳 NaN。
    //Number.isNaN() 用來檢查是否為 NaN，若是則回傳 false，表示日期字串無效
    if (Number.isNaN(date.getTime())) {
        return false;
    }
    //再次檢查日期字串是否與 Date 物件轉換回來的字串相同，避免日期字串為 2023-02-30 這種不存在的日期
    //JavaScript 有些日期輸入會自動進位，例如 2023-02-30 會被轉換成 2023-03-02，如果兩者不同表示原本輸入的日期不合法
    return date.toISOString().slice(0, 10) === dateString;

}

//function getDayStart(dateString)取得指定日期
//取得當日開始時間
function getDayStart(dateString) {
    //確認日期是否合法
    if (!isValidDate(dateString)) {
        throw new Error("Invalid date");
    }
    //T00:00:00代表當天凌晨零點
    //+08:00代表時區為台北時間
    return new Date(
        `${dateString}T00:00:00+08:00`
    );
}

//取得日記上傳的截止時間
function getSubmissionDeadline(dateString) {
    //取得當天凌晨時間
    const start = getDayStart(dateString);

    return new Date(
        //將當天凌晨時間加上一天的毫秒數，得到截止時間(即隔天的00:00)
        start.getTime() + DAY_MS
    );

}

//判斷是否可以提交日記
//dataString:要提交的日記所屬日期
function canSubmitDiary(dateString, now = new Date()) {
    //確認日期是否合法
    if (!isValidDate(dateString)) {
        return false;
    }
    //取得當天凌晨時間
    const start = getDayStart(dateString);
    //取得日記上傳截止時間
    const deadline = getSubmissionDeadline(dateString);
    //要在start和deadline之間才可以提交日記
    return now >= start && now < deadline;

}

//將函式匯出，讓其他模組可以使用
module.exports = {
    getTaipeiDate,
    getYesterdayDate,
    isValidDate,
    getDayStart,
    getSubmissionDeadline,
    canSubmitDiary
};