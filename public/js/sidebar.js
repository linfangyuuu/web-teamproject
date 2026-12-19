/* 取得 HTML 中的訊息區 */
const writeReminder = document.getElementById("write-reminder"); /* 取得尚未上傳日記的 HTML 元素 */
const receivedReminder = document.getElementById("received-reminder"); /* 取得收到交換日記的 HTML 元素 */
const messageList = document.getElementById("message-list"); /* 取得顯示留言內容的 HTML 元素 */


/* 定義更新通知的函式 */
async function updateMessages() {
    const response = await fetch("/api/notifications");
    const data = await response.json();

    if (!response.ok || !data.success) { // response.ok	:判斷 HTTP 狀態碼是否為 200～299    data.success	:判斷後端是否成功處理請求
        console.log(data.message);
        return;
    }

    /* 尚未上傳日記的提醒 */
    if (data.needSubmitReminder === true) { /* 判斷是否顯示尚未上傳日記的提醒 */
        writeReminder.style.display = "block"; /* 使用 JavaScript 修改 HTML 元素的 CSS display 屬性，顯示 block 訊息區域 */
    } else {
        writeReminder.style.display = "none";/* 隱藏該訊息區域，且不占用版面空間 */
    }

    /* 收到交換日記的提醒 */
    if (data.unreadExchangeCount > 0) { /* 已收到交換日記且使用者尚未閱讀 */
        receivedReminder.style.display = "block";
        receivedReminder.textContent = `收到 ${data.unreadExchangeCount} 篇尚未閱讀的交換日記`;
    } else {
        receivedReminder.style.display = "none";
    }

    /* 顯示尚未閱讀的留言 */
    messageList.innerHTML = "";

    if (data.unreadComments.length === 0) {
        messageList.textContent = "目前沒有新留言";
    } else {
        for (let i = 0; i < data.unreadComments.length; i++) {
            
            let comment = document.createElement("p"); /* 建立一個新的段落元素 */
            let item = data.unreadComments[i]; /* 取得目前迴圈正在處理的留言物件 */
            
            comment.textContent =
                `${item.country}・${item.nickname}：${item.content}`; /* 將國家、暱稱、留言內容組合成一段文字 */

            messageList.appendChild(comment); /* 將建立好的段落加入主頁留言區 */
        }
    }
}

/* 網頁載入後，立即取得通知 */
updateMessages();


/* 使用者切換回主頁時，重新取得通知 */
window.addEventListener("focus", function () {
    updateMessages();
});


setInterval(updateMessages, 5000); /* 每隔固定時間 (5000 毫秒/ 5秒) 重複執行函式 */