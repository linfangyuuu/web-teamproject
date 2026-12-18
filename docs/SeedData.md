# Seed Data 測試資料使用說明

## 1. 功能目的

建立交換日記網站所需的測試資料，供後續交換日記查詢、已讀狀態、留言、通知及小日曆等功能進行開發與測試。

## 2. 測試資料庫

- 資料庫名稱：diaryExchangeInteractionTest
- 資料庫服務：MongoDB Atlas
- 環境變數：TEST_MONGO_URI

程式執行前會確認資料庫名稱，避免誤操作正式資料庫。

請自行設定測試資料庫連線網址，不可將包含帳號及密碼的 .env 檔案上傳至 GitHub。

## 3. 執行方式

### 一般模式

`node scripts/seedData.js`

利用 Upsert 建立或更新測試資料，適合同一天重複建立初始測資。

### Reset 模式

`node scripts/seedData.js --reset`

保留測試使用者帳號，刪除指定測試帳號的舊日記及其相關留言、交換紀錄，再根據目前日期重新建立測資。

刪除順序：

Comment → Exchange → Diary

注意：Reset 也會刪除這些測試帳號手動建立的日記及其相關紀錄。

## 4. 測試帳號

| 帳號 | 暱稱 | 國家 | 語言 |
|---|---|---|---|
| test01 | 小雨 | 台灣 | zh-TW |
| test02 | 小晴 | 台灣 | zh-TW |
| test03 | Hana | 日本 | en |
| test04 | Yuki | 日本 | en |
| test05 | Emma | 美國 | en |
| test06 | Alex | 英國 | en |

新建測試帳號的預設密碼皆為 test1234，資料庫使用 bcrypt 儲存密碼雜湊值。

## 5. 測試資料數量

| Model | 數量 |
|---|---:|
| User | 6 |
| Diary | 8 |
| Exchange | 3 |
| Comment | 2 |
| Total | 19 |

## 6. 日記狀態

| 狀態 | 數量 |
|---|---:|
| draft | 3 |
| submitted | 2 |
| exchanged | 3 |

## 7. 交換日記測試情境

| 日記作者 | 接收者 | 是否已讀 |
|---|---|---|
| test01 | test02 | true |
| test02 | test03 | true |
| test03 | test01 | false |

## 8. 留言測試情境

| 留言者 | 日記作者 | 留言是否已讀 |
|---|---|---|
| test02 | test01 | false |
| test03 | test02 | true |

test01 同時具有未讀交換日記及未讀留言，可用於通知功能測試。

## 9. 日期設定

使用 Asia/Taipei 時區，根據執行時間建立今天、昨天及前天的測試日記。

## 10. 測試結果

- 資料庫名稱安全檢查：通過
- 同日重複執行筆數測試：通過
- Reset 刪除及重建測試：通過
- ObjectId 關聯測試：通過
- 已讀及未讀狀態統計：通過
- 模擬跨日執行測試：通過
- 恢復真實日期測資：通過

## 11. 使用限制

- 本程式僅供測試資料庫使用。
- 跨日建立測資時，建議使用 Reset 模式。
- 一般模式可能覆寫既有測資的內容及已讀狀態。
- Reset 不會刪除測試使用者帳號。
- Reset 尚未使用 Transaction，執行失敗時可能需要重新建立測資。
- 不可於正式資料庫執行測資重設功能。