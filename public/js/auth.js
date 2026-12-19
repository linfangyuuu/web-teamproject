const loginBtn = document.getElementById("login-btn");
const registerBtn = document.getElementById("register-btn");
const logoutBtn = document.getElementById("logout-btn");
const authUser = document.getElementById("auth-user");

const loginDialog = document.getElementById("login-dialog");
const registerDialog = document.getElementById("register-dialog");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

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
            authUser.hidden = true;
            logoutBtn.hidden = true;
            loginBtn.hidden = false;
            registerBtn.hidden = false;
            return;
        }

        if (!response.ok) {
            throw new Error("無法取得登入狀態");
        }

        const result = await response.json();
        const user = result.user || result;

        authUser.textContent = `你好，${user.nickname || user.username || "使用者"}`;
        authUser.hidden = false;
        logoutBtn.hidden = false;
        loginBtn.hidden = true;
        registerBtn.hidden = true;

    } catch (error) {
        console.error(error);
        authUser.textContent = "登入狀態讀取失敗";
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
            throw new Error(result.message || "登入失敗");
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

    const username = document.getElementById("register-username").value.trim();
    const nickname = document.getElementById("register-nickname").value.trim();
    const password = document.getElementById("register-password").value;

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                nickname,
                password,
                country: "",
                language: "zh-TW"
            })
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(result.message || "註冊失敗");
        }

        registerForm.reset();
        registerDialog.close();

        alert("註冊成功，請登入！");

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
    if (!confirm("確定要登出嗎？尚未儲存的日記可能會遺失。")) return;

    logoutBtn.disabled = true;

    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error("登出失敗");
        }

        location.reload();

    } catch (error) {
        alert(error.message);
    } finally {
        logoutBtn.disabled = false;
    }
};

/* 網頁開啟時檢查登入狀態 */
checkAuth();