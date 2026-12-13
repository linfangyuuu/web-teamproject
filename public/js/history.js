const yearSelect = document.getElementById("year"); /* 儲存年份下拉選單的 HTML 元素 */
const monthSelect = document.getElementById("month");
const daySelect = document.getElementById("day");

const diaryResult = document.getElementById("diary-result"); /* 儲存顯示歷史日記的 HTML 元素 */

const today = new Date();


/* 動態產生年份選單 */
for (let i = 2020; i <= today.getFullYear(); i++) { /* 從 2020 年建立到目前的年份選項 */
    let option = document.createElement("option"); /* 建立一個新的下拉選項 */
    option.value = i; /* 選項實際儲存的年份 */
    option.textContent = `${i} 年`;
    yearSelect.appendChild(option); /* 預設選擇目前的年份 */
}

yearSelect.value = today.getFullYear();



/* 動態產生月份選單 */
for (let i = 1; i <= 12; i++) {
    let option = document.createElement("option");
    option.value = i;
    option.textContent = `${i} 月`;
    monthSelect.appendChild(option);
}

monthSelect.value = today.getMonth() + 1;




/* 更新日期的函式 */
function updateDays() {

    /* 取得目前下拉選單的值 */
    let year = Number(yearSelect.value); /* 目前選擇的年份 */
    let month = Number(monthSelect.value); /* 目前選擇的月份 */
    let oldDay = Number(daySelect.value); /* 記錄更新之前選擇的日期 */
    let totalDays = new Date(year, month, 0).getDate(); /* 計算該月的總天數 */

    daySelect.innerHTML = ""; /* 清除舊的日期選項 */

    for (let i = 1; i <= totalDays; i++) {
        let option = document.createElement("option");
        option.value = i;
        option.textContent = `${i} 日`;
        daySelect.appendChild(option);
    }

    if (oldDay > totalDays) { /* 判斷原本的日期是否超過新月份的天數 */
        daySelect.value = totalDays; /* 日期超過，改成該月最後一天 */
    } else if (oldDay > 0) {
        daySelect.value = oldDay;
    }
}

updateDays();

daySelect.value = today.getDate(); /* 預設選擇今天 */




/* 查詢日記的函式 */
async function searchDiary() {

    let year = yearSelect.value;
    let month = monthSelect.value.padStart(2, "0");
    let day = daySelect.value.padStart(2, "0");
    let selectedDate = `${year}-${month}-${day}`;

    const response = await fetch(`/api/history?date=${selectedDate}`); /* /api/history :後端建立的 API 路由    ?date= :傳遞名為 date 的查詢參數 */

    const diary = await response.json(); /* 讀取伺服器回傳的 JSON 內容，並將它解析成 JavaScript 資料 */

    if (diary === null) {
        diaryResult.textContent = "未上傳日記";
    } else {
        diaryResult.textContent = diary.content;
    }
}





/* 事件監聽 */
yearSelect.addEventListener("change", function () {/* 下拉選單使用 change 事件，當使用者改變選項時觸發 */
    updateDays();
    searchDiary();
});

monthSelect.addEventListener("change", function () {
    updateDays();
    searchDiary();
});

daySelect.addEventListener("change", function () {
    searchDiary();
});

searchDiary();