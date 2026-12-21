# web-
# 交換日記 Diary Exchange


## 一、專案簡介

平時撰寫日記、記錄日常生活有時較為枯燥，而喜歡分享生活的人也不一定有合適的平台可以交流。由於市面上較少專門提供交換日記功能的網站，因此我們決定自行開發一個交換日記平台。

本專案希望透過文字、手繪圖畫及照片，讓使用者記錄並分享自己的日常生活，透過日記交換與留言互動，增加生活交流的樂趣，並促進不同文化之間的交流。

## 二、主要功能

| 功能 | 功能說明 |
| --- | --- |
| 會員管理 | 提供帳號註冊、登入、登出及身分驗證。 |
| 文字日記 | 撰寫日記、儲存草稿及正式提交日記。 |
| 手繪功能 | 提供畫筆、橡皮擦、顏色選擇、筆刷粗細、復原及清除畫布等工具。 |
| 照片上傳 | 每篇日記最多可上傳五張照片。 |
| 日記交換 | 透過自動配對機制交換使用者提交的日記。 |
| 歷史日記 | 透過日曆查看個人及收到的交換日記，並顯示作者暱稱與國家。 |
| 留言互動 | 在收到的交換日記下方留言及提供回饋。 |
| 通知功能 | 顯示日記交換、留言通知及已讀狀態。 |
| 雙語介面 | 提供繁體中文及英文介面。 |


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

<!-- 由負責後端 API 文件的組員補充 -->


## 六、AI 工具使用說明

本專案使用 ChatGPT 作為輔助學習與開發工具，
協助組員理解程式邏輯、技術概念及相關開發流程。

主要使用方式如下：

- 協助理解前後端架構及資料傳輸流程。
- 協助分析錯誤訊息及提供修正方向。
- 提供程式碼優化與功能改善建議。
- 協助理解資料庫操作及 API 運作原理。
- 協助理解 Git 與 GitHub 版本控制流程。

開發過程中，組員依照專案需求參考 AI 提供的建議，
並透過實際操作、程式碼檢查及功能測試，
確認系統功能是否符合預期。
