
# Exchange API 技術文件

## 1. 功能介紹

Exchange API 負責處理使用者的交換日記相關功能。

目前已完成：

- 取得登入者收到的交換日記
- 指定日期查詢交換日記
- 預設查詢昨日交換日記
- 日期合法性驗證
- Session 登入身分驗證
- 使用者資料存取權限限制
- 日記及作者資料關聯查詢
- 統一 JSON 回傳格式
- 伺服器錯誤處理

---

## 2. 測試環境

測試伺服器：

http://localhost:3001

測試資料庫：

diaryExchangeInteractionTest

測試伺服器啟動指令：

```powershell
node scripts/startTestServer.js
```

若遇到 DNS 解析問題，可使用：

```powershell
node -e "require('node:dns').setServers(['8.8.8.8', '8.8.4.4']); require('./scripts/startTestServer.js')"
```

---

## 3. API 一覽表

| HTTP Method | API Path | 功能 | 是否需要登入 |
|---|---|---|---|
| GET | /api/received-diary | 取得收到的交換日記 | 是 |

---

## 4. 取得交換日記

### 4.1 API Endpoint

GET /api/received-diary

### 4.2 功能說明

取得目前登入者在指定日期收到的交換日記。

若未提供日期，則預設查詢台灣時間的昨日日期。

此 API 僅負責查詢資料，不會修改交換日記的已讀狀態。

### 4.3 身分驗證

此 API 必須先完成登入。

後端透過 requireAuth Middleware 驗證 Session，
並使用 req.user._id 作為目前登入者的使用者 ID。

使用者只能取得屬於自己的交換日記，
不可透過自行傳入 receiverId 查詢其他使用者的資料。

### 4.4 Query Parameters

| 參數 | 資料型態 | 必填 | 說明 |
|---|---|---|---|
| date | String | 否 | 查詢日期，格式為 YYYY-MM-DD |

若未提供 date，預設查詢昨日日期。

若提供不合法日期，則回傳 HTTP 400。

### 4.5 Request 範例

預設查詢昨日交換日記：

GET /api/received-diary

指定日期查詢：

GET /api/received-diary?date=2026-12-17

---

## 5. Response 格式

### 5.1 成功取得交換日記

HTTP Status Code：200 OK

```json
{
    "success": true,
    "exchange": {
        "id": "6b2543af66502a3da6137a21",
        "date": "2026-12-17",
        "isRead": false,
        "diary": {
            "id": "6b2543af66502a3da6137a19",
            "content": "Today I visited a beautiful park in Japan.",
            "drawing": null,
            "photos": [],
            "author": {
                "nickname": "Hana",
                "country": "日本",
                "language": "en"
            }
        }
    }
}
```

### 5.2 Response 欄位說明

| 欄位 | 資料型態 | 說明 |
|---|---|---|
| success | Boolean | API 是否執行成功 |
| exchange | Object / null | 交換日記資料 |
| exchange.id | String | 交換紀錄 ID |
| exchange.date | String | 日記日期 |
| exchange.isRead | Boolean | 是否已讀 |
| diary.id | String | 日記 ID |
| diary.content | String | 日記文字內容 |
| diary.drawing | String / null | 日記繪圖資料 |
| diary.photos | Array of String | 日記照片資料 |
| author.nickname | String | 作者暱稱 |
| author.country | String | 作者國家 |
| author.language | String | 作者語言 |

### 5.3 沒有交換日記

HTTP Status Code：200 OK

```json
{
    "success": true,
    "exchange": null
}
```

沒有交換紀錄屬於正常情況，因此仍回傳 HTTP 200。

---

## 6. Error Response

### 6.1 日期不合法

HTTP Status Code：400 Bad Request

```json
{
    "success": false,
    "message": "Invalid date"
}
```

### 6.2 尚未登入

HTTP Status Code：401 Unauthorized

```json
{
    "success": false,
    "message": "Authentication required"
}
```

### 6.3 關聯資料遺失

HTTP Status Code：500 Internal Server Error

```json
{
    "success": false,
    "message": "Exchange data is incomplete"
}
```

### 6.4 伺服器錯誤

HTTP Status Code：500 Internal Server Error

```json
{
    "success": false,
    "message": "Server error"
}
```

---

## 7. 資料庫關聯

Exchange Collection
    -> Diary Collection
        -> User Collection

Exchange 透過 diaryId 關聯 Diary。

Diary 透過 userId 關聯 User。

使用 Mongoose Populate 與 Nested Populate
取得交換日記及作者資料。

作者資料僅回傳 nickname、country、language，
不回傳密碼雜湊及其他不必要的使用者資訊。

---

## 8. 安全性設計

- 使用 Session 驗證登入身分。
- 使用 requireAuth Middleware 限制未登入者。
- 使用 req.user._id 查詢交換紀錄。
- 不信任使用者自行傳入的 receiverId。
- 驗證日期格式及日期合法性。
- 限制資料庫查詢及回傳欄位。
- 不向客戶端公開資料庫內部錯誤資訊。
- GET 請求不修改已讀狀態。

---

## 9. 測試紀錄

| 測試項目 | 測試結果 |
|---|---|
| 正常取得交換日記 | PASS |
| 查詢沒有交換紀錄的日期 | PASS |
| 預設日期查詢 | PASS |
| 指定日期查詢 | PASS |
| 不合法日期 | PASS |
| 不存在的日期 | PASS |
| 空字串日期 | PASS |
| 重複日期參數 | PASS |
| 未登入權限驗證 | PASS |
| test01 查詢 | PASS |
| test02 查詢 | PASS |
| test03 查詢 | PASS |
| test04 查詢 | PASS |
| test05 查詢 | PASS |
| test06 查詢 | PASS |
| 多帳號 Session 隔離 | PASS |
| 越權存取測試 | PASS |
| HTTP 200 | PASS |
| HTTP 400 | PASS |
| HTTP 401 | PASS |
| GET 不修改已讀狀態 | PASS |
| JavaScript 語法檢查 | PASS |
| 關聯資料遺失處理 | 已實作，待測試 |
| HTTP 500 | 待測試 |

---

## 10. 後續開發

- 交換日記已讀 API
- 留言查詢 API
- 新增留言 API
- 回覆留言 API
- 未讀通知 API
- 留言已讀 API
- 前端頁面與 API 串接
