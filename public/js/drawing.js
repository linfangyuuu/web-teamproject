// 顯示日期
document.getElementById("diary-date").textContent =
    new Date().toLocaleDateString("zh-TW");

// 取得畫布
const canvas = document.getElementById("drawing-canvas");
const ctx = canvas.getContext("2d");

let drawing = false;
let tool = "text";
let penColor = "#000000";
let penSize = 3;
let history = [];

// 切換工具
function setTool(newTool) {
    tool = newTool;

    // 切換畫布操作狀態
    canvas.style.pointerEvents =
        tool === "text" ? "none" : "auto";

    canvas.style.cursor =
        tool === "text" ? "default" : "crosshair";

    // 移除所有工具的選取狀態
    document.getElementById("text-tool").classList.remove("active");
    document.getElementById("pen-tool").classList.remove("active");
    document.getElementById("eraser-tool").classList.remove("active");

    // 加入目前工具的選取狀態
    document.getElementById(tool + "-tool").classList.add("active");
}
// 文字工具
document.getElementById("text-tool").onclick = () => {
    setTool("text");
};

// 原子筆
document.getElementById("pen-tool").onclick = () => {
    setTool("pen");
};

// 橡皮擦
document.getElementById("eraser-tool").onclick = () => {
    setTool("eraser");
};

// 筆的顏色
document.getElementById("pen-color").oninput = (e) => {
    penColor = e.target.value;
};

// 筆尖粗細
document.getElementById("pen-size").oninput = (e) => {
    penSize = Number(e.target.value);
};

// 取得滑鼠座標
function getPosition(e) {
    const rect = canvas.getBoundingClientRect();

    return {
        x: (e.clientX - rect.left) *
            canvas.width / rect.width,
        y: (e.clientY - rect.top) *
            canvas.height / rect.height
    };
}

// 記錄畫布狀態
function saveHistory() {
    history.push(
        ctx.getImageData(0, 0, canvas.width, canvas.height)
    );

    if (history.length > 20) {
        history.shift();
    }
}

// 開始繪畫
canvas.addEventListener("pointerdown", (e) => {
    if (tool === "text") return;

    saveHistory();
    drawing = true;
    canvas.setPointerCapture(e.pointerId);

    const pos = getPosition(e);

    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.01, pos.y);
    draw(e);
});

// 繪畫功能
function draw(e) {
    if (!drawing) return;

    const pos = getPosition(e);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = penSize * 4;
    } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penSize;
    }

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
}

canvas.addEventListener("pointermove", draw);

// 停止繪畫
canvas.addEventListener("pointerup", () => {
    drawing = false;
});

canvas.addEventListener("pointercancel", () => {
    drawing = false;
});

// 復原
document.getElementById("undo-tool").onclick = () => {
    if (history.length > 0) {
        ctx.putImageData(history.pop(), 0, 0);
    }
};

// 清除手繪
document.getElementById("clear-canvas").onclick = () => {
    saveHistory();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
};

console.log("手繪功能載入成功");
// 儲存日記
// 上傳日記
// 上傳日記
document.getElementById("save-diary").onclick = async () => {

    const diaryData = {
        content: document.getElementById("diary-editor").innerText,
        drawing: canvas.toDataURL("image/png"),
        photos: photos
    };

    try {
        const response = await fetch("/api/diaries", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(diaryData)
        });

        // 檢查伺服器回應
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error("日記寫入失敗");
        }

    } catch (error) {
        console.error(error);
        alert("上傳失敗：" + error.message);
        return;
    }

    // 更新通知
    try {
        await updateMessages();
        alert("日記上傳成功！");

    } catch (error) {
        console.error(error);
        alert("日記已上傳，但通知更新失敗！");
    }
};

// 讀取已儲存的日記
function loadDiary() {
    const saved = localStorage.getItem("myDiary");

    if (saved) {
        const diaryData = JSON.parse(saved);
        photos = diaryData.photos || [];
        showPhotos();
        document.getElementById("diary-date").textContent =
            diaryData.date;

        document.getElementById("diary-editor").innerHTML =
            diaryData.content;

        const img = new Image();

        img.onload = () => {
            ctx.globalCompositeOperation = "source-over";
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
        };

        img.src = diaryData.drawing;
    }
}


setTool("text");
// 圖片相關設定
const photoInput = document.getElementById("photo-input");
const photoList = document.getElementById("photo-list");

const MAX_PHOTOS = 5;
let photos = [];

// 點擊上傳圖片
document.getElementById("upload-photo").onclick = () => {
    photoInput.click();
};

// 選擇圖片
photoInput.addEventListener("change", async () => {

    const files = Array.from(photoInput.files);

    if (photos.length + files.length > MAX_PHOTOS) {
        alert("最多只能上傳五張圖片！");
        photoInput.value = "";
        return;
    }

    photoInput.disabled = true;

    try {
        for (const file of files) {

            if (!file.type.startsWith("image/")) {
                continue;
            }

            const result = await readPhoto(file);
            photos.push(result);
        }

        showPhotos();

    } catch (error) {
        alert("圖片讀取失敗！");
        showPhotos();

    } finally {
        photoInput.value = "";
        photoInput.disabled = false;
    }
});

// 讀取圖片
// 讀取並壓縮圖片
function readPhoto(file) {
    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => {

            const img = new Image();

            img.onload = () => {

                const tempCanvas = document.createElement("canvas");
                const tempCtx = tempCanvas.getContext("2d");

                // 限制圖片最大尺寸
                const maxSize = 1200;

                const scale = Math.min(
                    1,
                    maxSize / img.width,
                    maxSize / img.height
                );

                tempCanvas.width = Math.max(1, Math.round(img.width * scale));
                tempCanvas.height = Math.max(1, Math.round(img.height * scale));

                tempCtx.fillStyle = "white";
                tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

                tempCtx.drawImage(
                    img,
                    0,
                    0,
                    tempCanvas.width,
                    tempCanvas.height
                );

                // 轉換成 JPEG，品質設定為 80%
                resolve(tempCanvas.toDataURL("image/jpeg", 0.8));
            };

            img.onerror = reject;
            img.src = reader.result;
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// 顯示圖片
function showPhotos() {

    photoList.innerHTML = "";

    photos.forEach((src, index) => {

        const item = document.createElement("figure");
        item.className = "photo-item";

        const img = document.createElement("img");
        img.src = src;
        img.alt = "日記照片 " + (index + 1);

        const button = document.createElement("button");
        button.className = "delete-photo";
        button.textContent = "×";

        // 刪除圖片
        button.onclick = () => {
            photos.splice(index, 1);
            showPhotos();
        };

        item.appendChild(img);
        item.appendChild(button);

        photoList.appendChild(item);
    });

    // 更新圖片數量
    document.getElementById("photo-count").textContent =
        photos.length;
}
// 載入今天已儲存的日記
async function loadTodayDiary() {

    const today = new Date();

    const date = `${today.getFullYear()}-${String(
        today.getMonth() + 1
    ).padStart(2, "0")}-${String(
        today.getDate()
    ).padStart(2, "0")}`;

    try {

        const response = await fetch(
            `/api/history?date=${date}`
        );

        if (!response.ok) {
            throw new Error("讀取日記失敗");
        }

        const diary = await response.json();

        if (!diary) return;

        // 還原文字
        document.getElementById("diary-editor").innerText =
            diary.content || "";

        // 還原手繪
        if (diary.drawing) {

            const img = new Image();

            img.onload = function () {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0);
            };

            img.src = diary.drawing;
        }

        // 還原照片
        photos.length = 0;

        if (Array.isArray(diary.photos)) {
            photos.push(...diary.photos);
        }

        showPhotos();

    } catch (error) {
        console.error("載入日記失敗：", error);
    }
}

// 網頁載入時執行
loadTodayDiary();
