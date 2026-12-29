# 資料說明

[English](data.md) | 繁體中文

FinalStore 是靜態網站。GitHub Actions 每天更新 `data/catalog.json`，網站再用它產生所有頁面。安裝檔不會存放在這裡，也不會經過代理，下載連結一律指向原專案的 GitHub Release。

## 檔案

| 檔案 | 內容 | 怎麼更新 |
|---|---|---|
| `data/curated/<分類>.json` | 收錄的軟體、分類、平台、中英文介紹、可取代的產品 | 手動修改對應分類 |
| `data/products.json` | 可被取代的產品、別名、中英文用途 | 手動修改 |
| `data/catalog.json` | 頁面使用的完整資料 | `npm run ingest` 產生 |
| `data/stars.json` | 每日星數，用來計算 7 天增幅 | `npm run ingest` 產生 |
| `data/media-failures.json` | 各媒體連結失效的日期，以 UTC 為準 | 每日匯入時更新 |
| `data/aliases.json` | 舊名稱對應到目前的 repo，包含來源中使用的舊名稱 | 匯入時依 GitHub 重新導向更新 |
| `data/first-listed.json` | 首次收錄日期，移除後仍保留 | 匯入時只補缺漏 |
| `data/tags.json` | 標籤代號、中英文名稱和 GitHub 主題別名 | 手動維護 |
| `data/tag-supplements.json` | 專案缺少主題時，依實際功能補上的標籤代號 | 手動維護 |
| `data/guides.json` | hiwiki 專文標題、網址及對應的 repo | 手動核對 |
| `data/hellogithub.json`、`data/ruanyifeng.json` | 各期介紹的 repo，鍵為期數 | 匯入時只補新期數 |
| `data/openalternative.json` | 顯示名稱不同時，指定 OpenAlternative 的產品名稱。若同名但實為不同產品，填 `null` | 手動核對 |

型別定義在 [`lib/catalog/types.ts`](../lib/catalog/types.ts)，頁面只透過 [`lib/catalog/index.ts`](../lib/catalog/index.ts) 讀取資料。

## 雙語欄位

網站預設使用英文（`en`），也提供正體中文（`zh`）。同一筆資料須填寫兩種語言。原有欄位保留中文，英文欄位加上 `En`。

| 內容 | 正體中文 | 英文 | 英文寫法 |
|---|---|---|---|
| 名稱 | `name` | `nameEn` | 只有中文名稱的軟體才需填寫，用英文名或音譯 |
| 一句話介紹 | `tagline` | `taglineEn` | 12 至 70 個字元，說明能做什麼，句末不加標點，不與其他軟體重複 |
| 詳細介紹 | `summary` | `summaryEn` | 110 至 360 個字元，第一句寫出軟體名稱。有 `nameEn` 時用 `nameEn` |
| 產品用途 | `kind` | `kindEn` | 用幾個字概括，專有名詞以外用小寫，例如 `cloud photo library` |
| 標籤名稱 | `label` | `labelEn` | 第一個字母大寫，專有名詞保留原寫法，例如 `Note-taking`、`Markdown` |

英文欄位不含漢字，採美式拼字，避免宣傳用語與破折號。

匯入程式會把兩種語言都寫入 `data/catalog.json`。頁面讀取時，第一個參數指定語言，例如 `getApp("zh", "immich-app", "immich")`。傳給瀏覽器的資料只保留所選語言的介紹、用途和標籤。英文版略過含漢字的產品別名與 GitHub 簡介，也不列出 hiwiki 中文專文。期刊名稱依語言顯示，期數與連結不變。

## 分工與驗證

1. 從 [分類清單](../lib/catalog/types.ts) 選一個主要分類。編輯對應的 JSON 陣列，例如 `data/curated/ai.json`。每個項目的 `category` 必須與檔名相同。跨分類搬移時，請同步移除原本的項目。
2. 依專案官網或 README 核對名稱、授權、支援平台和功能。候選清單中的分類與平台僅供參考。若需新增可替代的產品，先在 `data/products.json` 建立唯一的 `slug`。
3. 先執行 `npm test`。合併各分類後，在環境變數設定具備公開專案讀取權限的 `GITHUB_TOKEN`，再由一人執行 `npm run ingest`。請勿將權杖寫入資料或版本庫。完成後再次執行測試並檢查產出差異。

## 螢幕截圖、影片、線上試用與指令範例

以下欄位皆可省略。請人工核對後填入分類檔，所有連結一律使用 HTTPS。

- `screenshots` 最多放四張不重複的截圖。只用作者公開發布的軟體實際操作畫面，優先選主畫面，有英文版時優先選英文版。請勿使用標誌、徽章、橫幅、模擬圖或生成圖片。
- 可使用 `raw.githubusercontent.com`、`user-images.githubusercontent.com`、`github.com/user-attachments/assets/`、`github.com/<owner>/<repo>/raw/` 或 `github.com/<owner>/<repo>/assets/`。截圖也可來自 `dl.flathub.org`、`*.mzstatic.com`、`f-droid.org/repo/`、`homepage` 欄位所填的官網網域或其子網域。
- `video` 請填官方影片的直接連結，限上述 GitHub 網域或官網網域的 MP4、WebM、MOV 檔。GitHub 使用者上傳的附件可省略副檔名。YouTube 網址限用 `https://www.youtube.com/watch?v=<11 個字元的影片 ID>`，不加其他參數。
- `demo` 請填官方線上試用網址，須可公開使用、免安裝，且位於 `github.com` 以外的網域。
- 從專案原文複製 `example.command` 和選填的 `example.output`。指令限一行，共 1 至 200 個字元。輸出最多 14 行，共不超過 1,200 個字元。不限語言，只有輸出可換行，不可包含其他控制字元。

執行 `npx tsx scripts/apply-media.ts` 即可離線更新目錄中的這些欄位，不需要權杖。每天匯入時會檢查所有連結，包括已隱藏的連結。YouTube 影片透過 oEmbed 檢查。只有收到 404、410、確認 YouTube 影片不存在，或圖片網址傳回 HTML 才算失效。累計三個不同的 UTC 日期失效就隱藏，下次檢查成功便恢復顯示。暫時出錯或未檢查的連結保留原紀錄。檢查程式不會修改分類檔。

## 來源與配對

- Awesome Selfhosted 以軟體資料檔中的原始碼網址配對。OpenAlternative 讀取其 GitHub 清單，忽略名稱中的大小寫、空格、點、底線與連字號。名稱不同或可能同名時，先到專案官網或 GitHub 核對，再維護名稱對應表。
- HelloGitHub 解析各期專案的跳轉網址。阮一峰週刊只自動採用工具、軟體或資源段落中，以 GitHub 專案首頁為標題連結的編號項目。只連到官網的介紹，可人工確認無誤後將 repo 補入該期。新聞、投稿者連結和順帶提到的專案不計。
- 每天只查兩份期刊的檔案清單，下載尚未收錄的期數。完整通過檢查後才更新該來源的快取。若舊刊更正，請核對原文並修訂對應期數。只存期數和小寫的 `owner/repo`，由檔名產生連結，不保存或改寫刊物內文。
- 每次配對都會查詢新舊 repo 名稱，相同連結只留一筆。不同期介紹同一專案可分別列出，統計推薦來源數時依來源去重。

## 更新規則

- 首批收錄日期取自首次列出該專案的 Git 提交，後續依臺灣日期記錄首次匯入。改名或合併時保留最早日期。
- 主要程式語言直接取自 GitHub。只採用對應表內的主題，每個專案至多六個標籤，合併同義詞，略過平台、程式語言與泛稱。沒有依據時可留空。
- 每批查詢 25 個專案，版本紀錄只取版本標籤、發布時間、連結和預覽版狀態。排除草稿並按發布時間由新到舊排列，至多十筆，包含 GitHub 指定的最新正式版。只有最新正式版會進一步查詢下載檔。

- 某個來源或某批資料抓取失敗時，沿用上一次的紀錄。缺少超過 10% 就中止，不會寫入。
- repo 改名會自動跟上，重複的會合併，已封存的會移除並留下原因。
- 抓回來的內容都當成不可信的文字，只接受 `https:` 網址，下載檔只接受 `github.com` 的 Release。
- 查不到的資料留空，不會估算。

## 收錄標準

- 必須使用開源授權，而且仍有人維護。
- 「可以取代」只寫在軟體真的能做到該產品主要用途時。
- 中英文介紹都要自己寫，依據是專案的 README，並說清楚它是什麼、能做什麼、有什麼限制。
- 不收盜版工具，或主要用途違法的軟體。
- 不複製 HelloGitHub 的介紹。它的授權禁止改作，這裡只記錄期數和連結。
