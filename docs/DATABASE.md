//Ctrl + Shift + V 開啟預覽
# 交換日記網站資料庫設計

## 1. 基本資訊

- 資料庫系統：MongoDB
- ODM：Mongoose
- 正式開發資料庫名稱：diaryExchangeProject（預定）
- 文件識別編號：ObjectId
- 日期判斷時區：Asia/Taipei（UTC+8）

## 2. 設計原則

1. 根據正式專案需求重新設計資料結構。
2. 不匯入原本 JSON 檔案中的舊測試資料。
3. 使用 MongoDB 自動產生的 ObjectId，不額外建立數字流水號。
4. 使用 Schema 規範資料型態及驗證條件。
5. 避免不必要的重複資料。
6. 文字日記直接以 String 型態儲存。
7. 照片及手寫附件預計與一般日記文字資料分開儲存。
8. 密碼必須經過雜湊處理後才能儲存。
9. 匿名交換所需的使用者關聯只由後端管理。

## 3. Collection 規劃

| Collection | 對應 Model | 用途 |
|---|---|---|
| users | User.js | 儲存使用者帳號及個人設定 |
| diaries | Diary.js | 儲存文字、手寫日記及照片資訊 |
| exchanges | Exchange.js | 儲存匿名交換紀錄 |
| comments | Comment.js | 儲存匿名回覆及閱讀狀態 |

| Collection | 管理方式 | 用途 |
| :--- | :--- | :--- |
| `sessions` | `connect-mongo` | 儲存使用者登入狀態 |
## 階段五：Session 資料管理

使用 express-session 與 connect-mongo 管理登入狀態。

Session 資料儲存於 diaryExchangeProject 資料庫中的 sessions Collection，不另外建立 Mongoose Model。

### sessions Collection

| 欄位 | 說明 |
|---|---|
| _id | 套件自動產生的 Session ID |
| expires | Session 到期時間 |
| session | 序列化後的 Session 資料 |

實際欄位及格式由 connect-mongo 管理。

### Session 資料內容

- userId：目前登入使用者的 ObjectId 字串。
- cookie：Cookie 設定及相關資訊。
- 不重複儲存完整 User Document。
- 不儲存原始密碼或 passwordHash。

### Session 管理規則

- 登入成功後重新產生 Session ID。
- 登入狀態儲存至 MongoDB。
- 帳號切換時重新驗證帳號密碼並建立新的 Session。
- 登出時刪除對應的 Session。
- 過期 Session 由 connect-mongo 及 MongoDB TTL 機制清理。
- Cookie 有效期限暫定為 24 小時。
- Session Secret 透過 .env 設定，不提交 GitHub。

登入驗證 Middleware 根據 Session 中的 userId 查詢 User Model，並將驗證完成的資料設定至 req.user。

正式日記存取權限仍需由各 API 額外檢查，不可只依賴登入狀態。
## 4. 資料關聯

- 一位使用者可以撰寫多篇日記。
- 一位使用者可以收到不同日期的交換日記。
- 一篇日記最多分配給一位接收者。
- 一篇日記可以包含多筆回覆。
- 使用 ObjectId 建立不同 Collection 之間的參照關係。

## 5. Schema 詳細設計

### 5.1 User

| 欄位 | 型態 | 說明 |
|---|---|---|
| _id | ObjectId | 自動產生的使用者識別編號 |
| username | String | 登入帳號，唯一、必填、統一小寫 |
| passwordHash | String | 密碼雜湊值，必填，不預設查詢 |
| nickname | String | 使用者暱稱，必填 |
| country | String | 國家，預設空字串 |
| language | String | zh-TW 或 en，預設 zh-TW |
| createdAt | Date | 自動記錄註冊時間 |
| updatedAt | Date | 自動記錄資料更新時間 |
#### 階段四：帳號註冊與資料安全

- 使用 bcrypt 進行密碼雜湊，開發環境 cost factor 暫定為 12。
- passwordHash 為必填欄位，不儲存原始密碼。
- passwordHash 設定 select: false，一般查詢預設不取得此欄位。
- API 必須明確指定回傳欄位，不能僅依賴 select: false。
- username 長度限制為 3～30 字元，移除前後空白並統一小寫。
- 原始密碼不進行 trim 或大小寫轉換。
- 密碼至少 15 個 Unicode 字元，UTF-8 編碼後不得超過 72 bytes。
- nickname 長度限制為 1～30 字元。
- country 最多 50 字元，預設空字串。
- language 僅允許 zh-TW 或 en。
- username 使用唯一索引，防止重複帳號。
- 註冊時先透過 User.exists() 確認帳號是否存在。
- 同時處理 MongoDB 重複鍵錯誤 E11000，避免並行註冊造成資料重複。
- 使用 User.create() 建立正式使用者 Document。
- createdAt 及 updatedAt 由 Mongoose timestamps 自動管理。

本階段已開始使用正式的 users Collection，原本 users.json 測試資料尚未移除，但不再作為註冊帳號的儲存位置。
### 5.2 Diary

| 欄位 | 型態 | 說明 |
|---|---|---|
| _id | ObjectId | 日記識別編號 |
| userId | ObjectId | 參照 User，日記作者 |
| date | String | YYYY-MM-DD，日記所屬日期 |
| content | String | 文字內容，預設空字串 |
| drawing | String | 手寫附件識別名稱，預設 null |
| photos | String Array | 照片識別名稱，最多五張 |
| status | String | draft、submitted 或 exchanged |
| submittedAt | Date | 正式提交時間，預設 null |
| createdAt | Date | 建立時間 |
| updatedAt | Date | 更新時間 |

### 5.3 Exchange

| 欄位 | 型態 | 說明 |
|---|---|---|
| _id | ObjectId | 交換紀錄識別編號 |
| diaryId | ObjectId | 參照 Diary，被交換的日記 |
| receiverId | ObjectId | 參照 User，日記接收者 |
| date | String | 日記所屬日期 |
| isRead | Boolean | 是否已閱讀，預設 false |
| createdAt | Date | 交換紀錄建立時間 |
| updatedAt | Date | 更新時間 |

不重複儲存 senderId，透過 Diary.userId 查詢作者。

### 5.4 Comment

| 欄位 | 型態 | 說明 |
|---|---|---|
| _id | ObjectId | 留言識別編號 |
| diaryId | ObjectId | 參照 Diary |
| userId | ObjectId | 參照 User，留言者 |
| content | String | 留言內容，必填 |
| isRead | Boolean | 原始日記作者是否已閱讀 |
| createdAt | Date | 留言建立時間 |
| updatedAt | Date | 更新時間 |

不重複儲存 receiverId，透過 Diary.userId 找到日記作者。

## 6. 索引設計

| Collection | 索引欄位 | 唯一索引 | 用途 |
|---|---|---|---|
| users | username | 是 | 防止帳號重複 |
| diaries | userId + date | 是 | 每人每天一篇日記 |
| diaries | date + status | 否 | 加速午夜交換查詢 |
| exchanges | diaryId | 是 | 防止日記重複分配 |
| exchanges | receiverId + date | 是 | 每人每天最多收到一篇 |
| comments | diaryId + createdAt | 否 | 查詢及排序留言 |

所有 Collection 均使用 MongoDB 自動產生的 ObjectId 作為 _id。

## 資料庫設計補充

- 正式開發資料庫名稱：diaryExchangeProject。
- 採用資料參照與資料嵌入的混合設計。
- 不匯入舊 JSON 測資。
- 照片及手寫附件不直接儲存在一般 MongoDB Document。
- 日期歸屬以 Asia/Taipei 時區判斷。
- ObjectId 參照及 Schema 驗證不能取代 API 的權限驗證。
- 每日提交、交換狀態轉換及附件處理尚待實作。

## 6. 索引設計

待正式設計。

## 7. 測試資料

不使用原本 JSON 測試資料作為正式 MongoDB 資料。

後續建立 seedData.js，用於產生符合正式 Schema 的測試資料。
