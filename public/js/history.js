const yearSelect = document.getElementById("year"); /* 儲存年份下拉選單的 HTML 元素 */
const monthSelect = document.getElementById("month");
const daySelect = document.getElementById("day");

const diaryResult = document.getElementById("diary-result"); /* 儲存顯示歷史日記的 HTML 元素 */

const today = new Date();


/* 動態產生年份選單 */
for (let i = 2020; i <= today.getFullYear(); i++) { /* 從 2020 年建立到目前的年份選項 */
    let option = document.createElement("option"); /* 建立一個新的下拉選項 */
    option.value = i; /* 選項實際儲存的年份 */
    option.textContent = `${i} ${t("year")}`.trim();
    yearSelect.appendChild(option); /* 預設選擇目前的年份 */
}

yearSelect.value = today.getFullYear();



/* 動態產生月份選單 */
for (let i = 1; i <= 12; i++) {
    let option = document.createElement("option");
    option.value = i;
    option.textContent = `${i} ${t("month")}`.trim();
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
        option.textContent = `${i} ${t("day")}`.trim();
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
let historyRequest = 0;

async function searchDiary() {
    const request = ++historyRequest;
    const year = yearSelect.value;
    const month = monthSelect.value.padStart(2, "0");
    const day = daySelect.value.padStart(2, "0");
    const selectedDate = `${year}-${month}-${day}`;

    translateElement(diaryResult, "loading");

    try {
        const response = await fetch(
            `/api/diaries/history?date=${selectedDate}`
        );

        if (response.status === 401) {
            throw new Error(t("loginRequired"));
        }

        if (!response.ok) {
            throw new Error(t("diaryReadFailed"));
        }

        const result = await response.json();

        if (request !== historyRequest) return;

        const diary = result.mine;

        diaryResult.removeAttribute("data-i18n");
        diaryResult.innerHTML = "";

        if (!diary) {
            translateElement(diaryResult, "noDiary");
            return;
        }

        /* 顯示我的日記標題 */
        const diaryTitle = document.createElement("h3");
        translateElement(diaryTitle, "myDiary");
        diaryResult.appendChild(diaryTitle);
        /* 顯示日記文字 */

        const content = document.createElement("p");
        content.textContent = diary.content || "";
        content.style.whiteSpace = "pre-wrap";
        diaryResult.appendChild(content);

        /* 顯示手繪 */
        if (diary.drawing) {
            const canvas = document.createElement("canvas");
            canvas.style.maxWidth = "100%";
            diaryResult.appendChild(canvas);

            renderHistoryDrawing(diary.drawing, canvas);
        }

        /* 顯示照片 */
        for (const photo of diary.photos || []) {
            const img = document.createElement("img");
            img.src = `/api/attachments/${encodeURIComponent(photo)}`;
            img.style.maxWidth = "100%";
            img.style.display = "block";
            img.style.marginTop = "10px";

            diaryResult.appendChild(img);
        }


        /* 顯示日記收到的留言 */
        await loadHistoryComments(diary._id, request); // loadHistoryComments()	:呼叫剛才建立的留言讀取函式    diary._id	:傳入目前查詢的日記 ID    request	:傳入本次查詢編號，避免快速切換日期時顯示錯誤的留言

    } catch (error) {
        if (request !== historyRequest) return;
        diaryResult.removeAttribute("data-i18n");
        diaryResult.textContent = error.message; // 避免翻譯標記覆蓋日記正文、圖片及手繪畫布
        console.error(error);
    }
}


/* 將留言標記為已讀 */
async function markCommentAsRead(commentId) {

    const response = await fetch(`/api/comments/${commentId}/read`, {
        method: "PATCH" // 修改既有留言的已讀狀態
    });

    const result = await response.json(); // 解析後端回傳的資料

    if (!response.ok || !result.success) { // 判斷更新是否失敗
        console.log(result.message || t("commentReadUpdateFailed"));
        return;
    }

    console.log(result);
}


/* 讀取歷史日記的留言 */
/* 向後端取得留言 */
async function loadHistoryComments(diaryId, request) { // 建立非同步函式，接收日記 ID 及查詢編號

    const response = await fetch(`/api/diaries/${diaryId}/comments`);
    const data = await response.json();

    if (request !== historyRequest) return; // 避免舊的查詢結果覆蓋目前選擇的日期

    /* 建立留言顯示區域 */
    const section = document.createElement("section"); // 動態建立留言區域

    const title = document.createElement("h3"); // 建立留言區標題
    translateElement(title, "receivedComments");
    section.appendChild(title); // 將標題放入留言區

    /* 判斷留言讀取是否成功 */
    if (!response.ok || !data.success) { // 判斷 HTTP 請求是否失敗且後端是否執行失敗
        const message = document.createElement("p"); // 建立錯誤提示段落
        translateElement(message, "commentReadFailed");
        section.appendChild(message); // 將提示放入留言區
        diaryResult.appendChild(section); // 將留言區加入歷史日記畫面
        return;
    }

    /* 逐筆顯示留言 */
    const comments = data.comments; // 取得留言陣列

    if (comments.length === 0) { // 判斷是否沒有留言
        const message = document.createElement("p");
        translateElement(message, "noDiaryComments");
        section.appendChild(message);

    } else {
        for (let i = 0; i < comments.length; i++) {

            let comment = document.createElement("p"); // 為每則留言建立段落
            let item = comments[i]; // 取得目前正在處理的留言

            translateCountryElement(
                comment,
                item.user.country,
                `・${item.user.nickname}：${item.content}`
            );

            section.appendChild(comment); // 將留言加入留言區
        }
    }

    diaryResult.appendChild(section); // 將完整留言區顯示在日記下方


    /* 將已顯示的未讀留言標記為已讀 */
    for (let i = 0; i < comments.length; i++) {
        if (request !== historyRequest) return; // 如果使用者已切換日期，就停止處理

        if (comments[i].isRead === false) { // 判斷這則留言是否尚未閱讀
            await markCommentAsRead(comments[i].id); // await markCommentAsRead(...) :呼叫後端 API 更新已讀狀態    comments[i].id :取得該則留言的 ID
        }
    }

}


/* 讀取手繪 PDF */
async function renderHistoryDrawing(fileId, canvas) {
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

        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1.5 });

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({
            canvas: canvas,
            canvasContext: canvas.getContext("2d"),
            viewport: viewport
        }).promise;

    } catch (error) {
        console.error(error);

        const message = document.createElement("p");
        translateElement(message, "drawingLoadFailed");
        canvas.replaceWith(message);

    } finally {
        if (loadingTask) {
            await loadingTask.destroy();
        }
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


// 三個迴圈分別更新年份、月份及日期的顯示文字，不改變目前選擇的日期，也不重新呼叫歷史日記 API
document.addEventListener("languagechange", function () {
    for (const option of yearSelect.options) {
        option.textContent = `${option.value} ${t("year")}`.trim();
    }

    for (const option of monthSelect.options) {
        option.textContent = `${option.value} ${t("month")}`.trim();
    }

    for (const option of daySelect.options) {
        option.textContent = `${option.value} ${t("day")}`.trim();
    }
});