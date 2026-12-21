# web-
# 交換日記 Diary Exchange

## 一、專案簡介

<!-- 由負責專案簡介的組員補充 -->

## 二、主要功能

<!-- 由負責功能介紹的組員補充 -->

## 三、系統架構

本專案採用 Node.js 與 Express 建立網站伺服器，
前端透過 REST API 與後端進行資料交換，
並使用 MongoDB Atlas 作為雲端資料庫。

網站部署於 Render，並透過 Node-cron 與 GitHub Actions
執行每日自動日記交換及補交換機制。

### 系統架構圖

```mermaid
flowchart TD
    A["使用者瀏覽器"]

    subgraph Frontend["前端 Frontend"]
        B["HTML / CSS / JavaScript"]
        C["Canvas 手寫畫布"]
        D["i18n 中英文切換"]
        E["jsPDF / PDF.js"]
    end

    subgraph Render["Render 雲端伺服器"]
        F["Node.js + Express"]
        G["帳號及 Session 驗證"]
        H["日記管理 API"]
        I["日記交換服務"]
        J["留言及通知 API"]
        K["附件管理 API"]
        L["Node-cron 排程"]
        M["內部交換 API"]
        N["Mongoose"]
    end

    subgraph Atlas["MongoDB Atlas"]
        O["users"]
        P["diaries"]
        Q["exchanges"]
        R["comments"]
        S["sessions"]
        T["GridFS 附件儲存"]
    end

    U["GitHub Actions"]

    A <--> B
    B --- C
    B --- D
    C --- E
    B --- E

    B <-->|HTTPS / REST API| F

    F --> G
    F --> H
    F --> I
    F --> J
    F --> K
    F --> M

    L --> I
    M --> I
    U -->|HTTPS POST + Bearer Token| M

    G --> N
    H --> N
    I --> N
    J --> N

    N <--> O
    N <--> P
    N <--> Q
    N <--> R

    G <--> S
    K <--> T
```

### 技術選擇

| 類別 | 使用技術 | 用途 |
| --- | --- | --- |
| 前端 | HTML、CSS、JavaScript | 網頁介面及使用者操作 |
| 手寫功能 | HTML Canvas | 手寫日記及繪圖 |
| PDF 處理 | jsPDF、PDF.js | 手寫日記 PDF 產生及讀取 |
| 多語言 | 自建 i18n 翻譯機制 | 繁體中文及英文切換 |
| 後端 | Node.js、Express | 網頁伺服器及 REST API |
| 資料庫 | MongoDB Atlas、Mongoose | 資料儲存及資料模型管理 |
| 附件儲存 | MongoDB GridFS | 儲存照片及手寫 PDF |
| 密碼保護 | bcrypt | 使用者密碼雜湊 |
| 登入驗證 | express-session、connect-mongo | 登入狀態及 Session 儲存 |
| 請求限制 | express-rate-limit | 限制特定請求的頻率 |
| 環境設定 | dotenv | 載入環境變數 |
| 自動排程 | Node-cron、GitHub Actions | 每日交換及補交換 |
| 雲端部署 | Render | 網站伺服器部署 |
| 版本控制 | Git、GitHub | 團隊協作及 Pull Request |

### 每日日記交換流程

```mermaid
flowchart TD
    A["使用者撰寫日記"]
    B["儲存草稿 draft"]
    C["正式提交 submitted"]
    D["每日截止時間"]
    E["查詢過期且尚未交換的日記"]
    F["交換服務進行隨機配對"]
    G["建立交換紀錄"]
    H["日記狀態更新為 exchanged"]
    I["接收者收到未讀通知"]
    J["閱讀日記及留言"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
```

系統統一採用 Asia/Taipei 時區作為日記日期及交換截止時間的判斷依據。

Node-cron 設定為每日台灣時間凌晨 00:00 執行交換。
由於 Render 免費方案可能進入休眠，因此另外透過
GitHub Actions 於每日凌晨 00:05 呼叫內部交換 API，
作為額外的補交換機制。

伺服器啟動時也會檢查尚未完成交換的過期日記。
交換服務具有防止提前交換及重複交換的機制。

免費雲端服務及排程可能發生延遲，因此不保證交換工作
一定會在午夜整點完成。

## 四、環境設定與啟動步驟

### 4.1 開發環境

本專案已使用下列環境完成整合測試及雲端部署：

- Node.js v26.15.0
- npm v11.21.3（本機測試環境）
- MongoDB Atlas
- Git
- Visual Studio Code（建議使用）

### 4.2 下載專案

目前完整的雲端部署版本位於 deployment 分支。

```bash
git clone -b deployment https://github.com/linfangyuuu/web-teamproject.git
cd web-teamproject
```

### 4.3 安裝專案套件

使用 package-lock.json 安裝專案所需套件：

```bash
npm ci
```

主要套件包含：

- express
- mongoose
- dotenv
- bcrypt
- express-session
- connect-mongo
- express-rate-limit
- jspdf
- pdfjs-dist
- node-cron

### 4.4 設定環境變數

請在專案根目錄建立 `.env` 檔案。

Windows PowerShell：

```powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
}
```

macOS / Linux：

```bash
[ -f .env ] || cp .env.example .env
```

本機開發環境設定範例如下：

```env
PORT=3000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/diaryExchangeIntegrationTest?authSource=admin&retryWrites=true&w=majority
SESSION_SECRET=REPLACE_WITH_YOUR_GENERATED_SECRET
NODE_ENV=development
APP_ORIGIN=http://localhost:3000
EXCHANGE_SCHEDULER_ENABLED=false
EXCHANGE_CRON_SECRET=
```

請將 USERNAME、PASSWORD、CLUSTER_HOST 及資料庫名稱
替換為經授權使用的測試資料庫連線資訊。

| 環境變數 | 說明 |
| --- | --- |
| PORT | 本機 Express 伺服器連接埠 |
| MONGO_URI | MongoDB 資料庫連線網址 |
| SESSION_SECRET | Session Cookie 簽署金鑰 |
| NODE_ENV | 開發或正式執行環境 |
| APP_ORIGIN | 允許的網站請求來源 |
| EXCHANGE_SCHEDULER_ENABLED | 是否啟用自動交換排程 |
| EXCHANGE_CRON_SECRET | 外部排程 API 驗證金鑰 |

### 4.5 產生 Session 安全金鑰

可透過 Node.js 內建的 crypto 模組產生隨機金鑰：

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

將產生的金鑰填入 SESSION_SECRET。

請勿將真實資料庫帳號、密碼、Session 金鑰或排程金鑰
提交至 GitHub。

專案僅提供 `.env.example` 作為環境設定範本。

### 4.6 MongoDB Atlas 設定

1. 建立或取得專案專用的 MongoDB Atlas 資料庫。
2. 建立具有指定資料庫讀寫權限的資料庫帳號。
3. 將目前開發環境的 IP 加入 IP Access List。
4. 取得 MongoDB 連線網址。
5. 將連線網址填入 `.env` 的 MONGO_URI。
6. 確認使用測試資料庫，不要直接修改正式展示資料庫。

### 4.7 啟動本機伺服器

```bash
npm start
```

成功啟動後，終端機會顯示類似以下資訊：

```text
MongoDB connected successfully
Server is running on port 3000
Exchange scheduler is disabled
```

接著開啟瀏覽器並前往：

http://localhost:3000

即可使用交換日記網站。

本機開發期間建議關閉自動交換排程，
避免測試操作造成非預期的資料交換。

### 4.8 雲端部署

本專案使用 Render 部署 Node.js Express Web Service。

| 設定項目 | 設定內容 |
| --- | --- |
| Deployment Branch | deployment |
| Runtime | Node.js |
| Build Command | npm ci |
| Start Command | npm start |
| Database | MongoDB Atlas |
| NODE_ENV | production |

雲端環境變數透過 Render Environment Variables 管理，
不直接將正式環境的帳號、密碼及金鑰儲存在 GitHub。

每日交換排程的 GitHub Actions Workflow 位於預設分支 main，
使用獨立的 Bearer Token 呼叫雲端交換 API。

正式展示網址：

https://diary-exchange-demo.onrender.com

## 五、API 文件摘要

## 五、API 文件摘要（API Documentation）

本專案使用 Node.js 與 Express 建立 RESTful API，
前端透過 Fetch API 向後端發送 HTTP 請求，
並使用 Mongoose 存取 MongoDB Atlas 資料庫。
前後端主要以 JSON 格式進行資料交換。

### 5.1 帳號管理與身分驗證

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 建立使用者帳號 |
| POST | `/api/auth/login` | 使用者登入及 Session 驗證 |
| POST | `/api/auth/logout` | 使用者登出及清除 Session |
| GET | `/api/auth/me` | 取得目前登入的使用者資訊 |

### 5.2 日記管理

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| GET | `/api/diaries` | 取得今日的個人日記 |
| POST | `/api/diaries` | 建立或儲存日記草稿 |
| POST | `/api/diaries/submit` | 正式提交日記 |
| GET | `/api/diaries/history?date=YYYY-MM-DD` | 查詢指定日期的歷史日記 |

日記資料包含文字內容、手繪 PDF、照片、日期及提交狀態。
日記狀態分為 draft、submitted 及 exchanged。

### 5.3 日記交換

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| GET | `/api/received-diary` | 查詢收到的交換日記 |
| GET | `/api/received-diary?date=YYYY-MM-DD` | 查詢指定日期收到的交換日記 |
| PATCH | `/api/received-diary/:exchangeId/read` | 更新交換日記的已讀狀態 |

透過 Exchange Collection 記錄使用者之間的日記交換關係，
並根據目前登入者的身分取得對應的交換日記。

### 5.4 留言互動

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| GET | `/api/diaries/:diaryId/comments` | 查詢指定日記的留言 |
| POST | `/api/diaries/:diaryId/comments` | 新增日記留言 |
| PATCH | `/api/comments/:commentId/read` | 更新留言的已讀狀態 |

透過 Comment Collection 儲存留言內容、留言者、
對應的日記及已讀狀態，提供使用者之間的互動功能。

### 5.5 訊息通知

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| GET | `/api/notifications` | 取得目前登入者的通知資訊 |

通知包含今日尚未提交日記、新收到的交換日記及未讀留言。
前端根據 API 回傳的資料動態更新側邊欄通知。

### 5.6 附件管理

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| GET | `/api/attachments/:id` | 讀取指定的圖片或手繪 PDF |

使用 MongoDB GridFS 儲存圖片與手繪 PDF，
並透過附件 ID 查詢相對應的檔案。

### 5.7 自動交換排程

| Method | API Endpoint | 功能說明 |
| --- | --- | --- |
| POST | `/api/internal/exchange` | 觸發日記自動交換及補交換程序 |

本 API 提供 GitHub Actions 呼叫，
並使用 Bearer Token 驗證請求來源，
避免未經授權的使用者觸發交換程序。

### 5.8 RESTful API 與 CRUD 操作

| CRUD | HTTP Method | 專案應用 |
| --- | --- | --- |
| Create | POST | 註冊帳號、新增日記、建立留言 |
| Read | GET | 查詢使用者、日記、留言、通知與附件 |
| Update | PATCH | 更新交換日記及留言的已讀狀態 |

### 5.9 API 安全性設計

- 使用 bcrypt 進行密碼雜湊。
- 使用 express-session 管理登入狀態。
- 使用 connect-mongo 儲存 Session。
- 使用 requireAuth Middleware 驗證使用者身分。
- 使用 express-rate-limit 限制登入及註冊請求頻率。
- 使用 Same-Origin 機制檢查請求來源。
- 使用 Bearer Token 保護內部交換 API。
- 使用環境變數管理資料庫連線資訊及安全金鑰。

## 六、AI 工具使用說明

### 組員 B－AI 工具使用說明

#### 使用工具

- ChatGPT

#### 使用目的與方式

| 使用階段 | AI 輔助內容 |
| --- | --- |
| 功能規劃 | 協助分析交換日記、留言、訊息通知及已讀功能的需求與實作流程。 |
| 前端開發 | 協助撰寫及修改 HTML、CSS、JavaScript，並解釋 DOM 操作及事件監聽的原理。 |
| 後端開發 | 協助理解 Express 路由、RESTful API、Mongoose 資料查詢及前後端資料交換方式。 |
| 多語系功能 | 協助設計 i18n 翻譯機制，完成繁體中文及英文介面切換。 |
| 程式除錯 | 根據終端機錯誤訊息及瀏覽器畫面，分析錯誤原因並提供修改建議。 |
| 功能測試 | 協助規劃測試資料及測試流程，並透過 MongoDB Atlas 確認資料儲存及已讀狀態更新。 |
| GitHub 協作 | 協助理解 Git 分支管理、Commit、Push、Pull Request 及團隊程式碼整合流程。 |
| 文件撰寫 | 協助整理 API 文件摘要及程式功能說明。 |

#### AI 使用實際案例

在開發交換日記功能時，利用 ChatGPT 協助分析前端如何透過
Fetch API 向後端發送請求，取得交換日記及留言資料，
並於使用者閱讀後呼叫 PATCH API 更新已讀狀態。

在多語系功能的開發過程中，透過 ChatGPT 協助規劃翻譯字典，
使用 data-i18n 屬性標記需要翻譯的 HTML 元素，
並處理 JavaScript 動態產生的文字及提示訊息。

當程式發生錯誤時，將錯誤訊息提供給 AI 進行分析，
再依據專案原有架構修改程式，並於本機執行測試，
確認修改結果是否符合預期。

#### 人工驗證與反思

AI 主要作為開發過程中的學習與輔助工具。
對於 AI 提供的程式碼及修改建議，仍需自行閱讀、
理解並檢查是否符合原有專案架構。

透過 VS Code、瀏覽器開發者工具及 MongoDB Atlas
進行實際功能測試，確認前後端資料是否正確傳輸、
資料庫是否成功更新，以及網頁功能是否正常運作。

使用 AI 不僅能提升開發效率，也能幫助理解不熟悉的語法
及技術。然而，AI 提供的內容不一定完全正確，
因此仍須透過人工判斷、程式測試及組員間的 Code Review
確保專案品質。