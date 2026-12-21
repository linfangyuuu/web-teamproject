const author = document.getElementById("diary-author"); /* 取得作者資訊的顯示區域 */
const date = document.getElementById("diary-date"); /* 取得日期顯示區域 */
const content = document.getElementById("diary-content"); /* 取得日記內容顯示區域 */

const diaryDrawing = document.getElementById("diary-drawing");
const diaryPhotos = document.getElementById("diary-photos");

const diaryComments = document.getElementById("diary-comments"); /* 顯示所有留言 */
const commentSection = document.getElementById("comment-section"); /* 控制整個評論區是否顯示 */


const commentInput = document.getElementById("comment-input"); /* 取得使用者輸入留言的 textarea */
const sendComment = document.getElementById("send-comment"); /* 取得送出留言的 button */

let currentDiaryId = null; /* 記錄目前正在閱讀哪一篇日記 */



/* 將交換日記標記為已讀 */
async function markAsRead(exchangeId) {
    const response = await fetch(`/api/received-diary/${exchangeId}/read`, { // await fetch(...)	:向後端發送請求，等待伺服器回應    ${exchangeId}	:將交換紀錄 ID 插入 API 網址
        method: "PATCH" // 修改既有交換紀錄的已讀狀態
    });

    const result = await response.json(); // 將後端回傳資料轉換成 JavaScript 物件
    console.log(result);
}




/* 取得日記的函式 */
async function loadReceivedDiary() {

    const params = new URLSearchParams(window.location.search); // window.location.search	:取得目前網頁網址中的查詢參數    new URLSearchParams()	:建立可以操作網址參數的物件
    const selectedDate = params.get("date"); // 取得網址中的 date 參數

    let url = "/api/received-diary";

    if (selectedDate !== null) { // 判斷使用者是否有指定日期
        url += `?date=${encodeURIComponent(selectedDate)}`; // encodeURIComponent()	:將參數轉換成適合放在網址中的格式
    }

    const response = await fetch(url); // 向後端請求指定日期的日記
    const data = await response.json();

    if (!response.ok || !data.success) {
        translateElement(content, "diaryReadFailed");
        commentSection.style.display = "none";
        return;
    }

    const receivedDiary = data.exchange;


    /* 判斷是否收到交換日記 */
    if (receivedDiary === null) {
        translateElement(content, "noReceivedDiary");
        commentSection.style.display = "none";
        return;
    }


    currentDiaryId = receivedDiary.diary.id; /* 送出留言時便知道要將留言儲存在哪篇日記下方 */

    translateCountryElement(
        author,
        receivedDiary.diary.author.country,
        `・${receivedDiary.diary.author.nickname}`
    );
    content.removeAttribute("data-i18n"); // 避免語言切換時，使用者撰寫的日記被翻譯提示覆蓋
    content.textContent = receivedDiary.diary.content;

    /* 顯示交換日記的手寫內容 */
    await renderReceivedDrawing(receivedDiary.diary.drawing);

    /* 顯示交換日記的照片 */
    renderReceivedPhotos(receivedDiary.diary.photos);


    commentSection.style.display = ""; // 恢復留言區原本的顯示設定

    await loadComments(currentDiaryId);

    /* 判斷日記是否尚未閱讀，如果尚未閱讀，呼叫 markAsRead() */
    if (receivedDiary.isRead === false) {
        await markAsRead(receivedDiary.id);
    }

}


/* 顯示交換日記的手寫內容 */
/* 確認是否有手寫附件 */
async function renderReceivedDrawing(fileId) { // 接收手寫 PDF 的附件 ID

    diaryDrawing.removeAttribute("data-i18n"); // 清除原本的手寫內容

    diaryComments.removeAttribute("data-i18n");
    diaryComments.removeAttribute("data-i18n"); // 清除之前的翻譯標記，避免覆蓋留言正文
    diaryComments.innerHTML = ""; // 清除畫面上原本的留言
    diaryComments.innerHTML = "";

    if (!fileId) { // 判斷該篇日記是否沒有手寫附件
        return;
    }

    let loadingTask; // 儲存 PDF 載入工作

    /* 取得 PDF */
    try {
        const pdfjs = await import("/vendor/pdfjs/pdf.mjs");

        pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.mjs"; // GlobalWorkerOptions.workerSrc :設定負責處理 PDF 的背景工作程式

        const response = await fetch(
            `/api/attachments/${encodeURIComponent(fileId)}` // encodeURIComponent(fileId)	:將附件 ID 轉換成適合網址使用的格式
        );

        if (!response.ok) { // 判斷附件是否取得失敗
            throw new Error("手寫讀取失敗"); // 產生錯誤並進入 catch
        }

        const data = await response.arrayBuffer(); // 將 PDF 轉換成二進位資料

        loadingTask = pdfjs.getDocument({ data }); // 建立 PDF 載入工作

        const pdf = await loadingTask.promise; // 等待 PDF 讀取完成
        const page = await pdf.getPage(1); // 	取得 PDF 第一頁
        const viewport = page.getViewport({ scale: 1.5 }); // 計算放大 1.5 倍後的頁面尺寸

        /* 將 PDF 繪製到網頁 */
        const canvas = document.createElement("canvas"); // 	建立畫布

        canvas.style.maxWidth = "100%";
        canvas.width = Math.ceil(viewport.width); // Math.ceil() :將尺寸無條件進位成整數
        canvas.height = Math.ceil(viewport.height);

        diaryDrawing.appendChild(canvas); // 將畫布加入手寫顯示區

        await page.render({ // 將 PDF 頁面繪製到畫布
            canvas: canvas,
            canvasContext: canvas.getContext("2d"), // canvasContext	:指定使用二維畫布繪製
            viewport: viewport // 指定繪製尺寸
        }).promise;

      /* 錯誤處理及資源釋放 */
    } catch (error) {
        console.error(error);
        diaryDrawing.textContent = "手寫內容載入失敗"; // 在網頁顯示載入失敗提示

    } finally {
        if (loadingTask) { // 確認是否曾建立 PDF 載入工作
            await loadingTask.destroy(); // 釋放 PDF 使用的資源
        }
    }
}


/* 顯示交換日記的照片 */
function renderReceivedPhotos(photos) { // 接收日記的照片 ID 陣列

    diaryPhotos.innerHTML = ""; // 清除原本顯示的照片

    for (const photo of photos || []) { // 逐筆取得照片 ID，若沒有照片則使用空陣列

        const img = document.createElement("img"); // 建立圖片元素

        img.src = `/api/attachments/${encodeURIComponent(photo)}`; // img.src	:透過受保護的附件 API 取得圖片    encodeURIComponent(photo)	:將照片 ID 轉換成適合放入網址的格式

        img.style.maxWidth = "100%"; // 避免圖片超出顯示區域
        img.style.display = "block"; // 讓每張照片獨立顯示
        img.style.marginTop = "10px"; // 設定照片上方間距

        diaryPhotos.appendChild(img); // 將照片加入網頁
    }
}


/* 取得日記下方的所有留言 */
async function loadComments(diaryId) {

    const response = await fetch(`/api/diaries/${diaryId}/comments`); // fetch(...)	:呼叫之前完成的留言 GET API
    const data = await response.json(); // 解析後端回傳的資料

    diaryComments.innerHTML = ""; // 清除畫面上原本的留言

    if (!response.ok || !data.success) { // 判斷 HTTP 請求是否失敗及後端是否成功執行
        translateElement(diaryComments, "commentReadFailed");
        return;
    }

    const comments = data.comments; // 取得留言陣列

    if (comments.length === 0) { // 判斷是否沒有留言
        translateElement(diaryComments, "noDiaryComments");

    } else {
        for (let i = 0; i < comments.length; i++) {

            let comment = document.createElement("p"); // 建立新的段落元素
            let item = comments[i]; // 取得目前正在處理的留言

            translateCountryElement(
                comment,
                item.user.country,
                `・${item.user.nickname}：${item.content}`
            );

            diaryComments.appendChild(comment);
        }
    }
}

loadReceivedDiary();




/* 送出留言 */
sendComment.addEventListener("click", async function () {
    let commentText = commentInput.value.trim(); /* .value：取得 textarea 裡面使用者輸入的內容    .trim()：移除字串前後多餘的空白    commentText：儲存整理後的留言文字 */

    if (commentText === "" || currentDiaryId === null) { /* 避免送出空白留言 */
        return;
    }

    const response = await fetch(`/api/diaries/${currentDiaryId}/comments`, { // await fetch(...)	:向後端發送請求並等待回應    ${currentDiaryId}	:將目前正在閱讀的日記 ID 插入網址
        method: "POST", // 新增一筆留言
        headers: {
            "Content-Type": "application/json" // 告知後端傳送的資料為 JSON 格式
        },

        body: JSON.stringify({ // body	:設定要傳送的資料    JSON.stringify()	:將 JavaScript 物件轉換成 JSON 字串
           content: commentText // 傳送使用者輸入的留言內容
        })
    });

    const result = await response.json(); /* 將後端回傳的 JSON 解析成 JavaScript 物件 */

    if (response.ok && result.success === true) {
        commentInput.value = ""; /* 清空留言輸入框 */
        await loadComments(currentDiaryId); // 重新取得所有留言
    } else {
        alert(result.message || "留言送出失敗");
    }
});
