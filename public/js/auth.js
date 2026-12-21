const loginBtn = document.getElementById("login-btn");
const registerBtn = document.getElementById("register-btn");
const logoutBtn = document.getElementById("logout-btn");
const authUser = document.getElementById("auth-user");
let greetingUser = null; // 儲存目前登入的使用者資訊，供語言切換時更新問候語
const loginDialog = document.getElementById("login-dialog");
const registerDialog = document.getElementById("register-dialog");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");


const registerLanguage = document.getElementById("register-language"); // 取得註冊視窗的語言下拉選單。

registerLanguage.addEventListener("change", function () { // change 監聽使用者是否改變選項
    setLanguage(this.value); // this.value 取得 zh-TW 或 en ，呼叫 setLanguage()，網頁中所有翻譯標記立即切換
});


/* 開啟登入及註冊視窗 */
loginBtn.onclick = () => {
    document.getElementById("login-error").textContent = "";
    loginDialog.showModal();
};

registerBtn.onclick = () => {
    document.getElementById("register-error").textContent = "";
    registerDialog.showModal();
};

/* 關閉視窗 */
document.getElementById("close-login").onclick = () => {
    loginDialog.close();
};

document.getElementById("close-register").onclick = () => {
    registerDialog.close();
};

/* 檢查登入狀態 */
async function checkAuth() {
    try {
        const response = await fetch("/api/auth/me");

        if (response.status === 401) {
            greetingUser = null; // 清除原本的登入使用者資訊
            authUser.hidden = true;
            authUser.hidden = true;
            logoutBtn.hidden = true;
            loginBtn.hidden = false;
            registerBtn.hidden = false;
            return;
        }

        if (!response.ok) {
            throw new Error(t("authFailed"));
        }

        const result = await response.json();
        const user = result.user || result;

        setLanguage(user.language); // user.language 是後端從 MongoDB 取得的使用者語言設定，即使使用者換一台電腦登入，也能自動套用註冊時選擇的語言

        greetingUser = user; // 記錄目前登入的使用者資訊
        updateAuthGreeting(); // 根據目前語言顯示問候語
        authUser.hidden = false;
        logoutBtn.hidden = false;
        loginBtn.hidden = true;
        registerBtn.hidden = true;

    } catch (error) {
        console.error(error);
        greetingUser = null; // 登入狀態檢查失敗時清除使用者資訊
        authUser.textContent = t("authFailed");
        authUser.textContent = t("authFailed");
        authUser.hidden = false;
    }
}

/* 登入功能 */
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const errorMessage = document.getElementById("login-error");
    const submitBtn = loginForm.querySelector("button[type='submit']");

    errorMessage.textContent = "";
    submitBtn.disabled = true;

    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(result.message || t("loginFailed"));
        }

        loginForm.reset();
        loginDialog.close();

        location.reload();

    } catch (error) {
        errorMessage.textContent = error.message;
    } finally {
        submitBtn.disabled = false;
    }
});


/* 註冊功能 */
registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const errorMessage = document.getElementById("register-error");
    const submitBtn = registerForm.querySelector("button[type='submit']");

    errorMessage.textContent = "";
    submitBtn.disabled = true;

    try {
        const username = document.getElementById("register-username").value.trim();
        const nickname = document.getElementById("register-nickname").value.trim();
        const password = document.getElementById("register-password").value;
        const country = document.getElementById("register-country").value;
        const language = document.getElementById("register-language").value;

        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                nickname,
                password,
                country,
                language
            })
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(result.message || t("registerFailed"));
        }

        registerForm.reset();
        setLanguage(language);
        registerDialog.close();

        alert(t("registerSuccess"));

        document.getElementById("login-username").value = username;
        loginDialog.showModal();

    } catch (error) {
        errorMessage.textContent = error.message;
    } finally {
        submitBtn.disabled = false;
    }
});


/* 登出功能 */
logoutBtn.onclick = async function () {
    if (!confirm(t("logoutConfirm"))) return;

    logoutBtn.disabled = true;

    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error(t("logoutFailed"));
        }

        location.reload();

    } catch (error) {
        alert(error.message);
    } finally {
        logoutBtn.disabled = false;
    }
};


const languageBtn = document.getElementById("language-btn"); // 取得首頁語言按鈕
// 根據目前介面語言更新使用者問候語
function updateAuthGreeting() {
    if (greetingUser) {
        authUser.textContent =
            `${t("hello")}，${greetingUser.nickname || greetingUser.username || t("user")}`;
    }
}
function updateLanguageButton() { // 更新按鈕顯示文字
    languageBtn.textContent =
        currentLanguage === "zh-TW" ? "EN" : "中";
}

languageBtn.addEventListener("click", function () {
    const nextLanguage = currentLanguage === "zh-TW" ? "en" : "zh-TW"; // 判斷要切換成哪一種語言

    setLanguage(nextLanguage); // 執行全頁語言切換
});

document.addEventListener("languagechange", function () { // 語言改變時同步更新按鈕
    updateLanguageButton();
    updateAuthGreeting(); // 語言改變時同步更新使用者問候語
});

updateLanguageButton();


/* 網頁開啟時檢查登入狀態 */
checkAuth();