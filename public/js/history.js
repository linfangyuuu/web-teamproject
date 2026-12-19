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
let historyRequest = 0;

async function searchDiary() {
    const request = ++historyRequest;
    const year = yearSelect.value;
    const month = monthSelect.value.padStart(2, "0");
    const day = daySelect.value.padStart(2, "0");
    const selectedDate = `${year}-${month}-${day}`;

    diaryResult.textContent = "讀取中...";

    try {
        const response = await fetch(
            `/api/diaries/history?date=${selectedDate}`
        );

        if (response.status === 401) {
            throw new Error("請先登入");
        }

        if (!response.ok) {
            throw new Error("日記讀取失敗");
        }

        const result = await response.json();

        if (request !== historyRequest) return;

        const diary = result.mine;

        diaryResult.innerHTML = "";

        if (!diary) {
            diaryResult.textContent = "未上傳日記";
            return;
        }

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

    } catch (error) {
        if (request !== historyRequest) return;
        diaryResult.textContent = error.message;
        console.error(error);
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
            throw new Error("手繪讀取失敗");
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
        message.textContent = "手繪載入失敗";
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