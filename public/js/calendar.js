// 取得台灣目前日期
function getTaipeiToday() {
    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Taipei",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    return new Date(date + "T00:00:00");
}
const today = getTaipeiToday();
let year = today.getFullYear(); /* 取得目前年份 */
let month = today.getMonth(); /* 取得目前月份，範圍為 0～11，因此要顯示實際月份時，需要使用 month + 1 */

console.log(year);
console.log(month);
console.log(today.getDate()); /* 取得今天是幾號 */




/* 動態產生日期 */
function renderCalendar() {

    const title = document.getElementById("calendar-title");
    const days = document.getElementById("calendar-days");

    title.textContent = new Intl.DateTimeFormat(currentLanguage, { // Intl.DateTimeFormat()	:根據指定語言格式化日期    currentLanguage	:目前網站使用的語言
        year: "numeric", // 顯示完整年份
        month: "long" // 顯示完整月份名稱
    }).format(new Date(year, month, 1)); // format()	:將日期轉換成文字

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
        const todayDate = getTaipeiToday();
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
        date >= formatHistoryDate(getTaipeiToday());

    document.getElementById("received-author").textContent = "";
    document.getElementById("my-author").textContent = "";

    translateElement(
        document.getElementById("received-paper"), "loading"
    );

    translateElement(
        document.getElementById("my-paper"), "loading"
    );

    try {

        const response = await fetch(
            "/api/diaries/history?date=" + date
        );

        if (!response.ok) {
            throw new Error(t("readFailed"));
        }

        const data = await response.json();

        if (request !== historyRequest) return;

        // 左邊：交換日記
        showHistoryPaper(
            "received-paper",
            "received-author",
            data.received,
            data.receivedNickname || t("exchangePartner"),
            "noHistoryReceived",
            data.receivedCountry
        );

        // 右邊：自己的日記
        showHistoryPaper(
            "my-paper",
            "my-author",
            data.mine,
            data.myNickname || "自己",
            "noHistoryMine",
            data.myCountry
        );

    } catch (error) {

        if (request !== historyRequest) return;

        console.error(error);

        translateElement(
            document.getElementById("received-paper"), "readFailed"
        );

        translateElement(
            document.getElementById("my-paper"), "readFailed"
        );
    }
}

// 顯示單張信紙
function showHistoryPaper(
    paperId, authorId, diary, defaultName, emptyMessage, country
) {

    const paper = document.getElementById(paperId);
    const author = document.getElementById(authorId);

    paper.removeAttribute("data-i18n"); // 清除之前的翻譯標記，避免覆蓋日記正文
    paper.innerHTML = ""; // 清除上一次顯示的日記

    const nickname = diary?.nickname || defaultName; // 取得作者暱稱
    const countryName = diary?.country || country; // 取得作者國家

    author.textContent = diary && countryName
        ? `${nickname} (${countryName})` + t("diaryOf")
        : nickname + t("diaryOf"); // 根據目前語言顯示日記標題

    if (!diary) {
        translateElement(paper, emptyMessage); // 顯示沒有日記時的翻譯提示
        return;
    }

    // 文字內容
    const content = document.createElement("p");
    content.className = "history-text";
    content.textContent = diary.content || "";
    paper.appendChild(content);

    // 手繪筆跡
    if (diary.drawing) {
        const drawingCanvas = document.createElement("canvas");
        drawingCanvas.className = "history-drawing";
        drawingCanvas.style.maxWidth = "100%";

        paper.appendChild(drawingCanvas);

        renderHistoryPDF(diary.drawing, drawingCanvas);
}

    // 日記照片
    const photoArea = document.createElement("section");
    photoArea.className = "history-photo-list";

    if (Array.isArray(diary.photos)) {

        diary.photos.forEach(src => {
            const img = document.createElement("img");
            img.src = `/api/attachments/${encodeURIComponent(src)}`;
            img.alt = t("diaryPhotos");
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
// 顯示歷史日記的 PDF 手繪
async function renderHistoryPDF(fileId, targetCanvas) {
    let pdf;
    let loadingTask;

    try {
        const pdfjs = await import("/vendor/pdfjs/pdf.mjs");

        pdfjs.GlobalWorkerOptions.workerSrc =
            "/vendor/pdfjs/pdf.worker.mjs";

        const response = await fetch(
            `/api/attachments/${encodeURIComponent(fileId)}`
        );

        if (!response.ok) {
            throw new Error(t("drawingReadFailed"));
        }

        const data = await response.arrayBuffer();

        loadingTask = pdfjs.getDocument({ data });
        pdf = await loadingTask.promise;

        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1.5 });

        targetCanvas.width = Math.ceil(viewport.width);
        targetCanvas.height = Math.ceil(viewport.height);

        await page.render({
            canvas: targetCanvas,
            canvasContext: targetCanvas.getContext("2d"),
            viewport: viewport
        }).promise;

    } catch (error) {
        console.error(error);

        const message = document.createElement("p");
        translateElement(message, "drawingLoadFailed");
        targetCanvas.replaceWith(message);

    } finally {
        if (loadingTask) await loadingTask.destroy();
    }
}


/* 讓日曆即時切換語言 */
document.addEventListener("languagechange", function () {
    renderCalendar(); // 重新顯示目前月份

    if (document.getElementById("history-dialog").open) { // 判斷歷史日記視窗是否開啟
        loadHistoryPair(); // 如果視窗正在開啟，重新取得並顯示雙方日記
    }
});