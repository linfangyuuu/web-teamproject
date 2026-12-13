const today = new Date(); /* 建立包含目前日期及時間的物件 */

let year = today.getFullYear(); /* 取得目前年份 */
let month = today.getMonth(); /* 取得目前月份，範圍為 0～11，因此要顯示實際月份時，需要使用 month + 1 */

console.log(year);
console.log(month);
console.log(today.getDate()); /* 取得今天是幾號 */




/* 動態產生日期 */
function renderCalendar() {

    const title = document.getElementById("calendar-title");
    const days = document.getElementById("calendar-days");

    title.textContent = `${year} 年 ${month + 1} 月`;

    days.innerHTML = ""; /* 清除原本的日期格子，避免重複產生 */

    let firstDay = new Date(year, month, 1).getDay(); /* 取得當年、當月第一天是星期幾 */
    let totalDays = new Date(year, month + 1, 0).getDate(); /* 取得當月總天數，代表下個月的第 0 天，也就是這個月的最後一天 */

    for (let i = 0; i < firstDay; i++) { /* 產生第一天之前的空白格子  */
        let blank = document.createElement("div");
        days.appendChild(blank); /* 將空白格子加入日曆 */
    }

    for (let i = 1; i <= totalDays; i++) { /* 從 1 號產生到當月最後一天 */
        let day = document.createElement("div");
        day.textContent = i;
        days.appendChild(day);
    // 點日期
    day.classList.add("calendar-day");

    const selectedDate =
        `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;

            // 取得今天的日期
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);

        // 取得目前月曆格子的日期
        const cellDate = new Date(year, month, i);

        // 判斷是否為未來日期
        if (cellDate > todayDate) {

            day.classList.add("future-day");

        } else {

            day.addEventListener("click", function () {
                openHistory(selectedDate);
            });

        }

        /* 標記今天 */
        if (year === today.getFullYear() &&
        month === today.getMonth() &&
        i === today.getDate()) {

        day.classList.add("today");
}
    }
}

renderCalendar();




/* 切換上一個月 */
document.getElementById("prev-month").addEventListener("click", function () {

    month--;

    if (month < 0) { /* 判斷是否從一月往前切換，若是，便跑回12月去減 1 */
        month = 11;
        year--;
    }

    renderCalendar();
});




/* 切換下一個月 */
document.getElementById("next-month").addEventListener("click", function () {

    month++;

    if (month > 11) { /* 判斷是否從十二月往後切換，若是，便跑回1月去加 1 */
        month = 0;
        year++;
    }

    renderCalendar();
});
// 目前查看的日期
let historyDate;
let historyRequest = 0;

// 日期格式轉換
function formatHistoryDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}

// 開啟歷史日記
function openHistory(date) {

    historyDate = new Date(date + "T00:00:00");

    const dialog = document.getElementById("history-dialog");

    if (!dialog.open) {
        dialog.showModal();
    }

    loadHistoryPair();
}

// 讀取雙方日記
async function loadHistoryPair() {

    const date = formatHistoryDate(historyDate);
    const request = ++historyRequest;

    document.getElementById("history-date").textContent = date;

    document.getElementById("next-day").disabled =
        date >= formatHistoryDate(new Date());

    document.getElementById("received-author").textContent = "";
    document.getElementById("my-author").textContent = "";

    document.getElementById("received-paper").textContent = "讀取中...";
    document.getElementById("my-paper").textContent = "讀取中...";

    try {

        const response = await fetch(
            "/api/diary-pair?date=" + date
        );

        if (!response.ok) {
            throw new Error("讀取失敗");
        }

        const data = await response.json();

        if (request !== historyRequest) return;

        // 左邊：交換日記
        showHistoryPaper(
            "received-paper",
            "received-author",
            data.received,
            "交換對象",
            "當天沒有收到交換日記。"
        );

        // 右邊：自己的日記
        showHistoryPaper(
            "my-paper",
            "my-author",
            data.mine,
            data.myNickname,
            "當天尚未上傳日記。"
        );

    } catch (error) {

        if (request !== historyRequest) return;

        console.error(error);

        document.getElementById("received-paper").textContent =
            "讀取失敗";

        document.getElementById("my-paper").textContent =
            "讀取失敗";
    }
}

// 顯示單張信紙
function showHistoryPaper(
    paperId, authorId, diary, defaultName, emptyMessage
) {

    const paper = document.getElementById(paperId);
    const author = document.getElementById(authorId);

    paper.innerHTML = "";

    author.textContent =
        (diary?.nickname || defaultName) + " 的日記";

    if (!diary) {
        paper.textContent = emptyMessage;
        return;
    }

    // 文字內容
    const content = document.createElement("p");
    content.className = "history-text";
    content.textContent = diary.content || "";
    paper.appendChild(content);

    // 手繪筆跡
    if (diary.drawing) {
        const img = document.createElement("img");
        img.className = "history-drawing";
        img.src = diary.drawing;
        img.alt = "手繪筆跡";
        paper.appendChild(img);
    }

    // 日記照片
    const photoArea = document.createElement("section");
    photoArea.className = "history-photo-list";

    if (Array.isArray(diary.photos)) {

        diary.photos.forEach(src => {
            const img = document.createElement("img");
            img.src = src;
            img.alt = "日記照片";
            photoArea.appendChild(img);
        });
    }

    paper.appendChild(photoArea);
}

// 前一天
document.getElementById("prev-day").onclick = () => {

    historyDate.setDate(historyDate.getDate() - 1);
    loadHistoryPair();
};

// 後一天
document.getElementById("next-day").onclick = () => {

    if (formatHistoryDate(historyDate) >=
        formatHistoryDate(new Date())) return;

    historyDate.setDate(historyDate.getDate() + 1);
    loadHistoryPair();
};

// 關閉視窗
document.getElementById("close-history").onclick = () => {

    document.getElementById("history-dialog").close();
};