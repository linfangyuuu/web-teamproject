const author = document.getElementById("diary-author"); /* 取得作者資訊的顯示區域 */
const date = document.getElementById("diary-date"); /* 取得日期顯示區域 */
const content = document.getElementById("diary-content"); /* 取得日記內容顯示區域 */

const diaryComments = document.getElementById("diary-comments"); /* 顯示所有留言 */
const commentSection = document.getElementById("comment-section"); /* 控制整個評論區是否顯示 */


const commentInput = document.getElementById("comment-input"); /* 取得使用者輸入留言的 textarea */
const sendComment = document.getElementById("send-comment"); /* 取得送出留言的 button */

let currentDiaryId = null; /* 記錄目前正在閱讀哪一篇日記 */



/* 將交換日記標記為已讀 */
async function markAsRead(exchangeId) { /* 接收交換紀錄 ID */
    const response = await fetch("/api/received-diary/read", {
        method: "POST", /* 指定 HTTP 方法為 POST */

        headers: {
            "Content-Type": "application/json" /* 告訴後端傳送的是 JSON 格式 */
        },

        body: JSON.stringify({ /* body :設定要傳送的資料內容    JSON.stringify() :將 JavaScript 物件轉換成 JSON 字串 */
            exchangeId: exchangeId
        })
    });

    const result = await response.json();
    console.log(result);
}




/* 取得日記的函式 */
async function loadReceivedDiary() {
    const response = await fetch("/api/received-diary");
    const data = await response.json();

    if (!response.ok || !data.success) {
        content.textContent = data.message || "日記讀取失敗";
        commentSection.style.display = "none";
        return;
    }

    const receivedDiary = data.exchange;


    /* 判斷是否收到交換日記 */
    if (receivedDiary === null) {
        content.textContent = "今日尚未收到交換日記";
        commentSection.style.display = "none";
        return;
    }


    currentDiaryId = receivedDiary.id; /* 送出留言時便知道要將留言儲存在哪篇日記下方 */

    author.textContent = `${receivedDiary.country}・${receivedDiary.nickname}`;
    date.textContent = receivedDiary.date;
    content.textContent = receivedDiary.content;

    diaryComments.innerHTML = ""; /* 清除原本的留言內容 */

    /* 判斷有沒有留言 */
    if (receivedDiary.comments.length === 0) {
        diaryComments.textContent = "目前沒有留言";

    } else {
        for (let i = 0; i < receivedDiary.comments.length; i++) {
            let comment = document.createElement("p");
            comment.textContent = receivedDiary.comments[i].content; /* 取得第 i 筆留言的文字 */
            diaryComments.appendChild(comment); /* 將段落加入留言顯示區域 */

        }
    }

    /* 判斷日記是否尚未閱讀，如果尚未閱讀，呼叫 markAsRead() */
    if (receivedDiary.isRead === false) {
        await markAsRead(receivedDiary.exchangeId);
    }

}

loadReceivedDiary();




/* 送出留言 */
sendComment.addEventListener("click", async function () {
    let commentText = commentInput.value.trim(); /* .value：取得 textarea 裡面使用者輸入的內容    .trim()：移除字串前後多餘的空白    commentText：儲存整理後的留言文字 */
    
    if (commentText === "" || currentDiaryId === null) { /* 避免送出空白留言 */
        return;
    }

    const response = await fetch("/api/comments", { /* 發送 POST 請求 */
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            diaryId: currentDiaryId,
            content: commentText
        })
    });

    const result = await response.json(); /* 將後端回傳的 JSON 解析成 JavaScript 物件 */
    
    if (result.success === true) {
        commentInput.value = ""; /* 清空留言輸入框 */
        await loadReceivedDiary(); /* 重新向後端取得整篇日記及所有留言，因此新留言會立即出現在畫面上，不需要手動重新整理網頁 */
    }
});