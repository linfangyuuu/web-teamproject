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