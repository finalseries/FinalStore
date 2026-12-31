# FinalStore

[English](README.md) · 正體中文

找得到、也用得上的開源軟體，附英文與正體中文介紹。網站：[英文](https://finalseries.github.io/FinalStore/)、[正體中文](https://finalseries.github.io/FinalStore/zh/)。

可依平台、用途和常見商用產品尋找替代方案，也可以在「探索」逐一瀏覽，查看收錄來源、專案授權、版本與下載檔。連結直接指向 GitHub，本站不保存、代理或鏡像安裝檔。

[FinalStore 原始碼](https://github.com/finalseries/FinalStore) 採用 [GNU Affero General Public License 第 3 版](LICENSE)（AGPL-3.0-only）。第三方程式碼和推薦資料各有授權，詳見 [NOTICE.md](NOTICE.md)。

## 本機開發

使用 Node.js 24 或更新版本與 npm。Windows PowerShell 若阻擋 npm 指令稿，請改用 `npm.cmd`。

```sh
npm ci
npm run dev
```

網站預設在 http://localhost:3000 啟動。正式建置前，將 `NEXT_PUBLIC_SITE_URL` 設為網站的完整網址。Next.js 使用靜態匯出、結尾斜線與未經伺服器最佳化的圖片。執行 `npm run build` 後，將 `out/` 放到能提供目錄首頁的靜態主機即可。建置使用已提交的目錄，無須提供 GitHub 權杖。

## 部署

推送到 `main` 後，[deploy.yml](.github/workflows/deploy.yml) 會建置網站並發布到 GitHub Pages。每天的資料更新成功後也會自動重新發布。網址和子路徑取自 repo 的 Pages 設定，更換網域後重新執行一次即可。

### 用 Docker 架在自己的主機

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://store.example.com -t finalstore .
docker run -d -p 8080:8080 finalstore
```

網址結尾不要加斜線，更換網址後需重新建置。建置時需要連線到 npm 和 Google Fonts。執行時只由 nginx 提供靜態檔案，無須設定 GitHub 權杖。

### 登入（選用）

登入預設關閉，自行架設的網站不會連到任何人的帳號伺服器。無論有沒有開啟，訪客選的語言和收藏都存在自己的瀏覽器。

要開啟時，在建置階段設定 `NEXT_PUBLIC_ACCOUNT_URL`：Docker 用建置參數，`deploy.yml` 用 repo 變數，fork 不會繼承這個變數。該網站需提供 [lib/account.ts](lib/account.ts) 用到的 `/app-login` 頁面和 `/api/app-login/` 介面，並由它決定哪些網址可以使用。帳號只會保存語言。

## 兩種語言

英文是主要語言，網址沒有前綴。正體中文放在 `/zh/`。兩邊共用 `components/pages/` 裡的頁面，`app/(en)` 和 `app/(zh)` 只負責指定語言。介面文字在元件裡成對寫成 `t("English", "中文")`，共用的名稱放在 `lib/labels.ts`。

## 更新資料

```powershell
$env:GITHUB_TOKEN = gh auth token
try { npm.cmd run ingest } finally { Remove-Item Env:GITHUB_TOKEN }
```

在其他環境可透過程序的 `GITHUB_TOKEN` 環境變數提供能讀取公開儲存庫的權杖。不要將權杖寫進專案。排程工作每天台灣時間 05 時 17 分執行，通過測試與建置後才提交資料。GitHub Actions 需要寫入內容的權限，站址可用儲存庫變數 `NEXT_PUBLIC_SITE_URL` 設定。工作流程未設定發布目的地。

- `data/curated/` 依用途分檔，保存經 AI 協助篩選的專案和中英文介紹。新增時請參考專案 README，核對平台、授權和核心用途。GitHub 無法辨認授權時，僅可在核對專案授權文件後手動補上 `license`。部分專案另提供商業模組，目錄只介紹開源部分。
- `data/products.json` 保存商用產品名稱、用途和搜尋別名。以 `alternativeTo` 連到用途相符的產品，不代表檔案格式、價格或全部功能相同。
- `screenshots` 只放專案 README 裡可直接檢視的 GitHub 圖片網址，最多四張。優先使用能看見主要操作畫面的靜態圖，避免徽章、贊助宣傳和個人相片。圖片由原站提供，可能隨專案異動。
- 匯入時從 Awesome Selfhosted 的 YAML、最近十二期 HelloGitHub 和 OpenAlternative 清單比對推薦紀錄。OpenAlternative 只以入選軟體名稱比對清單連結。沒有命中時不會補造推薦紀錄。來源說明見 [NOTICE.md](NOTICE.md)。
- GitHub GraphQL 每批最多 25 個專案，碰到資源限制會分批重試。更名後以新名稱合併，對照表保存在 `data/aliases.json`。封存項目會列出移除原因。來源讀取失敗時沿用該來源的舊紀錄，專案查詢失敗則保留原有項目。缺漏超過一成時中止更新。
- `data/stars.json` 只保留最近 30 個 UTC 日期的實際觀測值。缺少七天前的紀錄時，不顯示週增量。通過驗證後才以暫存檔原子替換 `data/catalog.json`。
- 下載檔依名稱判斷平台、架構與格式，優先推薦安裝版。無法判斷的架構標為未知。只有 GitHub 回報的 SHA-256 才會顯示。沒有可辨識安裝檔時，請參考原專案的發行說明。

欄位、更新規則和收錄標準見 [docs/data.zh-TW.md](docs/data.zh-TW.md)。

## 檢查

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

CI 在推送與合併請求執行上述檢查。測試涵蓋檔案分類、推薦紀錄、部分失敗、更名與合併、歷史星號、搜尋、兩種語言的資料是否混用，以及介紹文字重複檢查。
