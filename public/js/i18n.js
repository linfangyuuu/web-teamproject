const translations = {
    "zh-TW": {
        siteName: "交換日記",
        register: "註冊",
        login: "登入",
        logout: "登出",
        registerTitle: "註冊帳號",
        loginTitle: "登入帳號",
        username: "帳號",
        nickname: "暱稱",
        password: "密碼",
        country: "國家／地區",
        language: "介面語言",
        selectCountry: "請選擇國家／地區",
        history: "查看過往日記",
        receivedDiary: "今日交換到的日記",
        exchangeDiary: "交換日記",
        myDiary: "我的日記",
        notifications: "訊息通知",
        writeReminder: "今天尚未上傳日記",
        receivedReminder: "收到一篇新的交換日記",
        unreadComments: "未讀留言",
        noComments: "目前沒有新留言",
        diaryPhotos: "日記照片",
        toolbar: "工具欄",
        textTool: "文字輸入",
        penTool: "原子筆",
        eraserTool: "橡皮擦",
        penColor: "筆的顏色",
        penSize: "筆尖粗細",
        undo: "復原",
        clearCanvas: "清除手繪",
        uploadPhoto: "上傳圖片",
        saveDraft: "儲存草稿",
        submitDiary: "正式提交",
        hello: "你好",
        registerSuccess: "註冊成功，請登入！",
        registerFailed: "註冊失敗",
        loginFailed: "登入失敗",
        logoutFailed: "登出失敗",
        logoutConfirm: "確定要登出嗎？尚未儲存的日記可能會遺失。",
        authFailed: "登入狀態讀取失敗",
        user: "使用者",
        sunday: "日",
        monday: "一",
        tuesday: "二",
        wednesday: "三",
        thursday: "四",
        friday: "五",
        saturday: "六"
    },

    "en": {
        siteName: "Exchange Diary",
        register: "Sign Up",
        login: "Log In",
        logout: "Log Out",
        registerTitle: "Create an Account",
        loginTitle: "Log In to Your Account",
        username: "Username",
        nickname: "Nickname",
        password: "Password",
        country: "Country / Region",
        language: "Interface Language",
        selectCountry: "Select a country / region",
        history: "Diary History",
        receivedDiary: "Received Diary",
        exchangeDiary: "Exchange Diary",
        myDiary: "My Diary",
        notifications: "Notifications",
        writeReminder: "You have not submitted today's diary",
        receivedReminder: "You received a new diary",
        unreadComments: "Unread Comments",
        noComments: "No new comments",
        diaryPhotos: "Diary Photos",
        toolbar: "Toolbar",
        textTool: "Text",
        penTool: "Pen",
        eraserTool: "Eraser",
        penColor: "Pen Color",
        penSize: "Pen Size",
        undo: "Undo",
        clearCanvas: "Clear Drawing",
        uploadPhoto: "Upload Photos",
        saveDraft: "Save Draft",
        submitDiary: "Submit Diary",
        hello: "Hello",
        registerSuccess: "Registration successful. Please log in!",
        registerFailed: "Registration failed",
        loginFailed: "Login failed",
        logoutFailed: "Logout failed",
        logoutConfirm: "Log out? Unsaved diary changes may be lost.",
        authFailed: "Failed to check login status",
        user: "User",
        sunday: "Sun",
        monday: "Mon",
        tuesday: "Tue",
        wednesday: "Wed",
        thursday: "Thu",
        friday: "Fri",
        saturday: "Sat"
    }
};


Object.assign(translations["zh-TW"], {
    attachmentFailed: "附件讀取失敗",
    unsupportedImage: "不支援的圖片格式",
    drawingAttachmentFailed: "手繪附件讀取失敗",
    loginRequired: "請先登入",
    diaryReadFailed: "日記讀取失敗",
    diaryLoadFailed: "載入日記失敗",
    unreadExchanges: "篇尚未閱讀的交換日記",
    loading: "讀取中...",
    noDiary: "未上傳日記",
    commentReadUpdateFailed: "留言已讀更新失敗",
    receivedComments: "收到的留言",
    commentReadFailed: "留言讀取失敗",
    noDiaryComments: "目前沒有留言",
    drawingReadFailed: "手繪讀取失敗",
    drawingLoadFailed: "手繪載入失敗",
    noReceivedDiary: "目前尚未收到交換日記，請稍後再查看。",
    commentSendFailed: "留言送出失敗",
    comments: "留言",
    commentPlaceholder: "請輸入留言",
    sendComment: "送出留言",
    year: "年",
    month: "月",
    day: "日"
});

Object.assign(translations["en"], {
    attachmentFailed: "Failed to load attachment",
    unsupportedImage: "Unsupported image format",
    drawingAttachmentFailed: "Failed to load drawing attachment",
    loginRequired: "Please log in first",
    diaryReadFailed: "Failed to read diary",
    diaryLoadFailed: "Failed to load diary",
    unreadExchanges: "unread exchanged diaries",
    loading: "Loading...",
    noDiary: "No diary submitted",
    commentReadUpdateFailed: "Failed to mark comment as read",
    receivedComments: "Received Comments",
    commentReadFailed: "Failed to load comments",
    noDiaryComments: "No comments yet",
    drawingReadFailed: "Failed to read drawing",
    drawingLoadFailed: "Failed to load drawing",
    noReceivedDiary: "No exchanged diary yet. Please check again later.",
    commentSendFailed: "Failed to send comment",
    comments: "Comments",
    commentPlaceholder: "Write a comment",
    sendComment: "Send Comment",
    year: "",
    month: "",
    day: ""
});


const countryNames = {
    "Taiwan": "台灣",
    "China": "中國",
    "Hong Kong": "香港",
    "Macao": "澳門",
    "Singapore": "新加坡",
    "Malaysia": "馬來西亞",
    "Philippines": "菲律賓",
    "Brunei": "汶萊",
    "Central Indonesia": "印尼（中部）",
    "Western Australia": "澳洲（UTC+8 地區）",
    "Mongolia UTC+8": "蒙古（UTC+8 地區）",
    "Russia UTC+8": "俄羅斯（UTC+8 地區）"
};

let currentLanguage = localStorage.getItem("language") === "en" ? "en" : "zh-TW"; // 記錄目前介面語言    localStorage.getItem()	:讀取之前選擇的語言

function t(key) { // 根據目前語言取得翻譯
    return translations[currentLanguage][key] ?? key;
}

function setLanguage(language) { // 執行語言切換
    currentLanguage = language === "en" ? "en" : "zh-TW";

    localStorage.setItem("language", currentLanguage); // 保存語言設定

    document.documentElement.lang = currentLanguage; // 更新 HTML 語言屬性

    document.querySelectorAll("[data-i18n]").forEach(element => { // "querySelectorAll("[data-i18n]")	:找出所有需要翻譯的 HTML 元素
        element.textContent = t(element.dataset.i18n); // element.textContent	:替換畫面文字    element.dataset.i18n	:取得元素的翻譯索引
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => { // 翻譯輸入框的 placeholder，但不會清除使用者已經輸入的留言
        element.placeholder = t(element.dataset.i18nPlaceholder);
    });

    document.querySelectorAll("#register-country option").forEach(option => {
        if (option.value) {
            option.textContent = translateCountry(option.value);
        }
    });

    const languageSelect = document.getElementById("register-language"); // 通知其他 JS 檔案重新顯示動態內容

    if (languageSelect) {
        languageSelect.value = currentLanguage;
    }

    // 保存原本的國家名稱與留言內容，切換語言時只翻譯國家
    document.querySelectorAll("[data-country]").forEach(element => {
        element.textContent =
            translateCountry(element.dataset.country) +
            element.dataset.countryText;
    });

    document.dispatchEvent(new Event("languagechange"));
}

document.addEventListener("DOMContentLoaded", () => { // DOMContentLoaded	:網頁載入完成後套用語言
    setLanguage(currentLanguage);
});

window.addEventListener("storage", event => { // storage	:同步不同分頁的語言設定
    if (event.key === "language") {
        setLanguage(event.newValue);
    }
});


function translateCountry(country) { // 翻譯作者顯示的國家名稱
    if (currentLanguage === "zh-TW") { // 查詢對應的中文國家名稱
        return countryNames[country] || country || "";
    }

    return country || "";
}

function translateElement(element, key) { // 翻譯動態建立的 HTML 元素
    element.dataset.i18n = key; // 	加入翻譯標記，讓之後切換語言時也能更新
    element.textContent = t(key); // 	立即顯示目前語言的文字
}


Object.assign(translations["zh-TW"], {
    saveFailed: "儲存失敗",
    saveSuccess: "草稿儲存成功！",
    submitConfirm: "提交後將無法修改日記，確定提交嗎？",
    submitFailed: "提交失敗",
    submitSuccess: "日記提交成功！",
    photoLimit: "最多只能上傳五張圖片！",
    photoReadFailed: "圖片讀取失敗！",
    exchangePartner: "交換對象",
    noHistoryReceived: "當天沒有收到交換日記。",
    noHistoryMine: "當天尚未上傳日記。",
    readFailed: "讀取失敗",
    diaryOf: "的日記",
    commentsTitle: "評論與留言",
    commentPlaceholder: "寫下你想對日記作者說的話……"
});

Object.assign(translations["en"], {
    saveFailed: "Failed to save diary",
    saveSuccess: "Draft saved successfully!",
    submitConfirm: "You cannot edit your diary after submission. Submit now?",
    submitFailed: "Failed to submit diary",
    submitSuccess: "Diary submitted successfully!",
    photoLimit: "You can upload up to five photos!",
    photoReadFailed: "Failed to load photos!",
    exchangePartner: "Exchange Partner",
    noHistoryReceived: "No exchanged diary was received on this day.",
    noHistoryMine: "No diary was submitted on this day.",
    readFailed: "Failed to load",
    diaryOf: "'s Diary",
    commentsTitle: "Comments",
    commentPlaceholder: "Write something to the diary author..."
});


function translateCountryElement(element, country, text) {
    element.dataset.country = country || "";
    element.dataset.countryText = text;

    element.textContent =
        translateCountry(country) + text;
}


translations["zh-TW"].selectDate = "請選擇日期";
translations["en"].selectDate = "Please select a date";