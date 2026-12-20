// 顯示台灣日期
function renderDiaryDate() {
    document.getElementById("diary-date").textContent =
        new Date().toLocaleDateString(currentLanguage, { // currentLanguage :決定日期的顯示語言
            timeZone: "Asia/Taipei" // 固定使用台灣時區
        });
}

renderDiaryDate();

document.addEventListener("languagechange", renderDiaryDate); // languagechange :負責在切換語言時重新顯示日期。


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
// 防止重複操作
let diaryBusy = false;

// 儲存草稿
// 將手繪畫布轉換成 PDF
function createDrawingPDF() {
    const { jsPDF } = window.jspdf;
    const pixels = ctx.getImageData(
        0, 0, canvas.width, canvas.height
    ).data;

    let hasDrawing = false;

    for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 0) {
            hasDrawing = true;
            break;
        }
    }

    if (!hasDrawing) {
        return null;
    }
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [canvas.width, canvas.height],
        hotfixes: ["px_scaling"]
    });

    const image = canvas.toDataURL("image/png");

    pdf.addImage(
        image,
        "PNG",
        0,
        0,
        canvas.width,
        canvas.height
    );

    return pdf.output("datauristring").replace(
        /^data:application\/pdf[^,]*,/,
        "data:application/pdf;base64,"
    );
}
async function saveDiary() {
    const diaryData = {
        content: document.getElementById("diary-editor").innerText,
        drawing: createDrawingPDF(),
        photos: photos
    };

    const response = await fetch("/api/diaries", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(diaryData)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(t("saveFailed"));
    }
}

// 儲存草稿按鈕
document.getElementById("save-diary").onclick = async () => {
    if (!diaryReady || diaryLocked || diaryBusy || photoInput.disabled) return;

    diaryBusy = true;
    setDiaryEditable(false);

    try {
        await saveDiary();
        alert(t("saveSuccess"));
    } catch (error) {
        alert(t("saveFailed") + ": " + error.message);
    } finally {
        diaryBusy = false;
        setDiaryEditable(diaryReady && !diaryLocked);
    }
};

// 正式提交按鈕
document.getElementById("submit-diary").onclick = async () => {
    if (!diaryReady || diaryLocked || diaryBusy || photoInput.disabled) return;

    if (!confirm(t("submitConfirm"))) {
        return;
    }

    diaryBusy = true;
    setDiaryEditable(false);

    try {
        // 先儲存最新內容
        await saveDiary();

        // 再正式提交
        const response = await fetch("/api/diaries/submit", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(t("submitFailed"));
        }

        diaryLocked = true;
        alert(t("submitSuccess"));

    } catch (error) {
        alert(t("submitFailed") + ": " + error.message);
    } finally {
        diaryBusy = false;
        setDiaryEditable(diaryReady && !diaryLocked);
    }
};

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
        alert(t("photoLimit"));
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
        alert(t("photoReadFailed"));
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
        img.alt = t("diaryPhotos") + " " + (index + 1);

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
// 日記是否允許修改
let diaryReady = false;
let diaryLocked = false;

// 設定日記操作狀態
function setDiaryEditable(enabled) {
    document.getElementById("diary-editor").contentEditable =
        String(enabled);

    const buttons = [
    "text-tool", "pen-tool", "eraser-tool",
    "pen-color", "pen-size", "undo-tool",
    "clear-canvas", "upload-photo", "save-diary",
    "submit-diary"
    ];

    buttons.forEach(id => {
        document.getElementById(id).disabled = !enabled;
    });

    photoInput.disabled = !enabled;

    if (!enabled) {
        setTool("text");
    }

    document.querySelectorAll(".delete-photo").forEach(button => {
    button.disabled = !enabled;
    button.style.display = enabled ? "" : "none";
    });
}

// 從 GridFS 讀取附件
async function loadAttachment(id) {
    const response = await fetch(
        `/api/attachments/${encodeURIComponent(id)}`
    );

    if (!response.ok) {
        throw new Error(t("attachmentFailed"));
    }

    const blob = await response.blob();

    if (!["image/jpeg", "image/png"].includes(blob.type)) {
        throw new Error(t("unsupportedImage"));
    }

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

// 載入 PDF 並還原手繪畫布
async function restoreDrawing(fileId) {
    const pdfjs = await import("/vendor/pdfjs/pdf.mjs");

    pdfjs.GlobalWorkerOptions.workerSrc =
        "/vendor/pdfjs/pdf.worker.mjs";

    const response = await fetch(
        `/api/attachments/${encodeURIComponent(fileId)}`
    );

    if (!response.ok) {
        throw new Error(t("drawingAttachmentFailed"));
    }

    const data = await response.arrayBuffer();

    const loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;
    try {
        const page = await pdf.getPage(1);

        const original = page.getViewport({ scale: 1 });

        const viewport = page.getViewport({
            scale: canvas.width / original.width
        });

        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        await page.render({
            canvas: canvas,
            canvasContext: ctx,
            viewport: viewport,
            background: "rgba(0,0,0,0)"
        }).promise;

    } finally {
        await loadingTask.destroy();
    }
}

// 載入今天的日記
async function loadTodayDiary() {
    diaryReady = false;
    setDiaryEditable(false);

    try {
        const response = await fetch("/api/diaries");

        if (response.status === 401) {
            throw new Error(t("loginRequired"));
        }

        if (!response.ok) {
            throw new Error(t("diaryReadFailed"));
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(t("diaryReadFailed"));
        }

        const diary = result.diary;

        if (diary) {
            document.getElementById("diary-editor").innerText =
                diary.content || "";

            if (diary.drawing) {
                await restoreDrawing(diary.drawing);
            }

            photos = await Promise.all(
                (diary.photos || []).map(loadAttachment)
            );

            showPhotos();

            diaryLocked = diary.status !== "draft";
        }

        diaryReady = true;
        setDiaryEditable(!diaryLocked);

    } catch (error) {
        console.error(error);
        alert(t("diaryLoadFailed") + ": " + error.message);
        setDiaryEditable(false);
    }
}

// 網頁載入時執行
loadTodayDiary();