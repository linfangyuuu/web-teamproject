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
