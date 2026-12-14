//Ctrl + Shift + V 開啟預覽
# 交換日記網站 API 文件

## 1. 文件說明

本文件用於記錄交換日記網站的前後端 API 溝通規格，將隨著後端開發進度持續更新。

目前狀態：規劃階段，尚未完成正式 API 實作。

## 2. 基本設定

- 後端框架：Node.js + Express.js
- 資料庫：MongoDB
- 資料庫操作工具：Mongoose
- 本機伺服器：http://localhost:3000
- API 路徑前綴：/api
- 一般文字資料傳輸格式：JSON
- 檔案傳輸格式：暫定 multipart/form-data
- 時區：Asia/Taipei（UTC+8）
- 使用者及日記識別編號：MongoDB ObjectId

## 3. 預計開發的 API 功能

| 功能分類 | 功能 | 開發狀態 |
|---|---|---|
| 帳號管理 | 註冊帳號 | 尚未實作 |
| 帳號管理 | 登入帳號 | 尚未實作 |
| 帳號管理 | 登出帳號 | 尚未實作 |
| 帳號管理 | 取得目前登入者資訊 | 尚未實作 |
| 帳號管理 | 修改語言設定 | 尚未實作 |
| 日記管理 | 建立日記 | 待重構 |
| 日記管理 | 查詢日記 | 待重構 |
| 日記管理 | 修改日記 | 待重構 |
| 日記管理 | 刪除草稿 | 尚未實作 |
| 日記管理 | 正式提交日記 | 尚未實作 |
| 檔案管理 | 上傳照片 | 待重構 |
| 檔案管理 | 儲存手寫日記 | 待重構 |
| 日記交換 | 取得收到的匿名日記 | 待重構 |
| 日記交換 | 標記日記為已讀 | 待重構 |
| 匿名回覆 | 新增回覆 | 待重構 |
| 匿名回覆 | 查詢收到的回覆 | 待重構 |
| 訊息通知 | 取得通知 | 待重構 |

## 4. 正式 API 規格

待各項功能完成後，逐步補充以下資訊：

- API 名稱
- HTTP Method
- API Path
- Request Body
- Response Body
- HTTP Status Code
- 是否需要登入
- 使用範例
### 使用者註冊

- 功能：建立新的使用者帳號。
- HTTP Method：POST
- API Path：/api/auth/register
- Content-Type：application/json
- 是否需要登入：否
- 是否自動登入：否

#### Request Body

| 欄位 | 型態 | 必填 | 說明 |
|---|---|---|---|
| username | String | 是 | 3～30 字元，統一小寫並移除前後空白 |
| password | String | 是 | 至少 15 個 Unicode 字元，最多 72 UTF-8 bytes |
| nickname | String | 是 | 1～30 字元 |
| country | String | 否 | 最多 50 字元，預設空字串 |
| language | String | 否 | zh-TW 或 en，預設 zh-TW |

Request 範例：

```json
{
    "username": "amy01",
    "password": "MyDiaryPassword2026",
    "nickname": "Amy",
    "country": "Taiwan",
    "language": "zh-TW"
}
```

#### Response：註冊成功

HTTP Status：201 Created

```json
{
    "success": true,
    "message": "Registration successful",
    "user": {
        "id": "675c1234567890abcdef1234",
        "username": "amy01",
        "nickname": "Amy",
        "country": "Taiwan",
        "language": "zh-TW"
    }
}
```

#### Response：註冊失敗

```json
{
    "success": false,
    "message": "Username already exists"
}
```

| HTTP Status | 說明 |
|---|---|
| 201 | 註冊成功 |
| 400 | 輸入資料格式或驗證條件錯誤 |
| 409 | 登入帳號已存在 |
| 500 | 伺服器內部錯誤 |

### 使用者登入

- HTTP Method：POST
- API Path：/api/auth/login
- Content-Type：application/json
- 是否需要登入：否
- 驗證方式：username、password
- 登入狀態：Session + HttpOnly Cookie

#### Request Body

| 欄位 | 型態 | 必填 |
|---|---|---|
| username | String | 是 |
| password | String | 是 |

範例：

```json
{
    "username": "amy01",
    "password": "MyDiaryPassword2026"
}
```

#### Response：登入成功

HTTP 200

```json
{
    "success": true,
    "message": "Login successful",
    "user": {
        "id": "ObjectId字串",
        "username": "amy01",
        "nickname": "Amy",
        "country": "Taiwan",
        "language": "zh-TW"
    }
}
```

登入成功後，伺服器透過 Set-Cookie 設定 diary.sid。

| HTTP Status | 說明 |
|---|---|
| 200 | 登入成功 |
| 400 | 登入資料格式錯誤 |
| 401 | 帳號或密碼錯誤 |
| 403 | 請求來源不正確 |
| 429 | 請求次數過多 |
| 500 | 伺服器錯誤 |

### 取得目前登入者

- HTTP Method：GET
- API Path：/api/auth/me
- 是否需要登入：是
- Request Body：無

HTTP 200 回傳範例：

```json
{
    "success": true,
    "user": {
        "id": "ObjectId字串",
        "username": "amy01",
        "nickname": "Amy",
        "country": "Taiwan",
        "language": "zh-TW"
    }
}
```

未登入或 Session 無效時回傳 HTTP 401。

### 使用者登出

- HTTP Method：POST
- API Path：/api/auth/logout
- Request Body：無
- 功能：刪除伺服器端 Session 並清除 Cookie。

HTTP 200 回傳範例：

```json
{
    "success": true,
    "message": "Logout successful"
}
```

### 帳號切換

不另外建立帳號切換 API。

使用 POST /api/auth/login 重新驗證欲切換的帳號。成功後重新產生 Session ID，切換目前登入身分。

一般帳號或密碼驗證失敗時，原本的登入狀態保持不變。

### 通用登入驗證及安全規格

- Session Cookie 名稱：diary.sid。
- Cookie 有效期限：24 小時。
- 使用 HttpOnly 及 SameSite=Lax。
- 正式 HTTPS 環境使用 Secure Cookie。
- 前端不需要自行取得或儲存 Session ID。
- 修改資料的 API 請求必須符合 APP_ORIGIN 同源設定。
- 註冊與登入共用每 IP 15 分鐘 20 次請求限制。
- 未通過登入驗證的受保護 API 回傳 HTTP 401。
- 前端自行提供的 userId 不作為登入身分的依據。
- 舊 JSON 日記 API 暫時停用並回傳 HTTP 503，待正式 API 逐步替換。

#### 注意事項

- API 回傳的 user.id 為 MongoDB ObjectId 的字串表示。
- 不回傳原始密碼或密碼雜湊值。
- 註冊完成後不會自動建立登入狀態。
- 前端應依據 HTTP Status Code 及 success 欄位判斷結果。
- message 目前為英文，前端可依介面語言提供對應提示。
- 上述帳號、密碼及 ObjectId 均為測試範例。

## 5. 安全性原則

- 不直接回傳使用者密碼或密碼雜湊值。
- 不公開匿名日記作者的登入帳號及內部使用者 ID。
- 使用者只能存取具有閱讀或修改權限的日記。
- 使用者身分由後端登入驗證機制確認。