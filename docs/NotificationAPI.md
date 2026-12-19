# Notification API（通知與留言已讀功能）

## 1. 功能介紹

本功能負責交換日記網站的通知查詢及留言已讀管理，提供以下三種通知：

- 今日尚未提交日記提醒。
- 尚未閱讀的交換日記通知。
- 尚未閱讀的留言通知。

通知資料直接透過 Diary、Exchange、Comment 及 User Model 查詢，不另外建立 Notification Model，避免重複儲存資料及已讀狀態不一致。

## 2. API 總覽

| Method | Endpoint | 功能 | 需要登入 |
|---|---|---|---|
| GET | `/api/notifications` | 查詢目前使用者的通知 | 是 |
| PATCH | `/api/comments/:commentId/read` | 將留言標記為已讀 | 是 |
| PATCH | `/api/received-diary/:exchangeId/read` | 將交換日記標記為已讀（沿用既有 API） | 是 |

## 3. 查詢通知

### GET /api/notifications

根據目前登入的使用者，查詢所有未讀交換日記、未讀留言及今日未提交日記提醒。

### Request

不需要額外提供 Request Body 或使用者 ID。

後端透過登入 Session 取得目前使用者身分。

### Response Example（HTTP 200）

以下 ID、日期及內容為格式示意。

```json
{
    "success": true,
    "date": "2026-12-19",
    "needSubmitReminder": true,
    "unreadExchangeCount": 1,
    "unreadCommentCount": 1,
    "unreadExchanges": [
        {
            "exchangeId": "6b2543af66502a3da6137a21",
            "diaryId": "6b2543af66502a3da6137a19",
            "date": "2026-12-17",
            "nickname": "Hana",
            "country": "日本",
            "message": "你收到一篇來自日本 Hana 的日記！"
        }
    ],
    "unreadComments": [
        {
            "commentId": "6b2543b066502a3da6137a22",
            "diaryId": "6b2543af66502a3da6137a17",
            "date": "2026-12-17",
            "nickname": "小晴",
            "country": "台灣",
            "content": "感覺是很愉快的一天！",
            "message": "小晴 在你的日記留下了留言！"
        }
    ]
}
```

### Response 欄位說明

| 欄位 | 型態 | 說明 |
|---|---|---|
| success | Boolean | API 是否執行成功 |
| date | String | 台灣今日日期 |
| needSubmitReminder | Boolean | 是否需要顯示未提交提醒 |
| unreadExchangeCount | Number | 未讀交換日記數量 |
| unreadCommentCount | Number | 未讀留言數量 |
| unreadExchanges | Array | 未讀交換日記通知 |
| unreadComments | Array | 未讀留言通知 |
| exchangeId | String | 交換紀錄 ID |
| commentId | String | 留言紀錄 ID |
| diaryId | String | 對應的日記 ID |
| nickname | String | 日記作者或留言者暱稱 |
| country | String | 日記作者或留言者國家 |
| content | String | 留言內容 |
| message | String | 通知顯示文字 |

通知陣列中的 date 為該篇日記的日期。

沒有未讀通知時，對應的通知陣列為空陣列，數量為 0。

### 未提交日記提醒判斷方式

| 今日日記狀態 | needSubmitReminder |
|---|---|
| 尚未建立日記 | true |
| draft | true |
| submitted | false |
| exchanged | false |

日期統一使用 Asia/Taipei 時區。

### 查詢規則

- 只查詢目前登入者收到的未讀交換日記。
- 只查詢目前登入者所擁有日記中的未讀留言。
- 排除日記作者自己留下的留言。
- 交換通知依日記日期由新到舊排序。
- 留言通知依留言建立時間由新到舊排序。
- 排除缺少關聯日記或使用者資料的通知紀錄。
- GET 查詢不會修改 isRead 狀態。

## 4. 留言標記為已讀

### PATCH /api/comments/:commentId/read

將指定留言的 isRead 修改為 true。

### Request Parameters

| 參數 | 說明 |
|---|---|
| commentId | 要標記為已讀的留言 ID |

不需要額外提供 Request Body。

### Response Example（HTTP 200）

```json
{
    "success": true,
    "message": "Comment marked as read",
    "comment": {
        "id": "6b259896713a7d1f9c874579",
        "isRead": true
    }
}
```

### 權限限制

- 必須登入。
- 留言 ID 必須符合 MongoDB ObjectId 格式。
- 留言必須存在。
- 只有被留言的日記作者可以執行已讀操作。
- 留言者及其他使用者無法修改已讀狀態。
- 作者自己留下的留言不提供已讀操作。
- 重複標記同一筆留言仍可成功，已讀狀態維持 true。

## 5. 交換日記標記為已讀

沿用既有 API：

PATCH `/api/received-diary/:exchangeId/read`

只有交換日記接收者可以將該筆交換紀錄標記為已讀。

詳細規格請參考 ExchangeAPI.md 及 exchangeRoutes.js。

## 6. HTTP 狀態碼

| HTTP Status | 說明 |
|---|---|
| 200 | 查詢或更新成功 |
| 400 | 留言 ID 格式錯誤 |
| 401 | 尚未登入 |
| 404 | 留言不存在或沒有操作權限 |
| 500 | 伺服器執行錯誤 |

## 7. 前端串接方式

1. 使用者登入後，呼叫 GET /api/notifications。
2. 根據 needSubmitReminder 決定是否顯示未提交日記提醒。
3. 根據 unreadExchanges 顯示交換日記通知。
4. 根據 unreadComments 顯示留言通知。
5. 使用者成功開啟並閱讀對應內容後，呼叫對應的 PATCH API。
6. PATCH 成功後，重新呼叫 GET /api/notifications 更新通知內容及數量。

前端應使用相對 API 路徑，並保留登入 Session。

通知文字及留言內容應以純文字方式顯示，避免直接將使用者輸入插入 HTML。

## 8. 測試環境

- Database：diaryExchangeInteractionTest
- Test Server：http://localhost:3001
- 測試帳號：test01、test02、test03
- 測試工具：PowerShell Invoke-RestMethod

## 9. 通知 API 測試結果

| 編號 | 測試項目 | 結果 |
|---|---|---|
| T01 | 未登入查詢通知 | Pass |
| T02 | 已登入查詢通知 | Pass |
| T03 | 有未讀交換日記 | Pending |
| T04 | 沒有未讀交換日記 | Pass |
| T05 | 有未讀留言 | Pass |
| T06 | 沒有未讀留言 | Pass |
| T07 | 排除自己發出的留言 | Pass |
| T08 | 今天尚未建立日記 | Pass |
| T09 | 今天的日記為草稿 | Pending |
| T10 | 今天已提交日記 | Pending |
| T11 | 不同使用者的資料隔離 | Pass |
| T12 | 重複查詢不影響已讀狀態 | Pass |

## 10. 留言已讀 API 測試結果

| 編號 | 測試項目 | 結果 |
|---|---|---|
| P01 | 未登入標記已讀 | Pass |
| P02 | 留言 ID 格式錯誤 | Pass |
| P03 | 留言不存在 | Pass |
| P04 | 留言者嘗試標記已讀 | Pass |
| P05 | 其他使用者嘗試標記已讀 | Pass |
| P06 | 作者標記自己的留言 | Pass |
| P07 | 日記作者成功標記已讀 | Pass |
| P08 | 未讀留言數量從 3 變成 2 | Pass |
| P09 | 重複標記同一筆留言 | Pass |
| P10 | 未讀留言數量維持 2 | Pass |

## 11. 測試總結與後續工作

目前功能測試結果：

- 通知 API：9 / 12。
- 留言已讀 API：10 / 10。
- 合計：19 / 22。

Pass 表示目前手動測試回傳結果符合預期。

尚未完成的三項通知測試將於後續整合測試階段補測。

HTTP 狀態碼的完整核對、異常關聯資料及 HTTP 500 錯誤情境仍待補充驗證。

後續將通知 API 與首頁側邊欄、交換日記頁面及歷史日記頁面進行整合。