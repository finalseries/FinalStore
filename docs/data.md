# 資料說明

FinalStore 是靜態網站。GitHub Actions 每天更新 `data/catalog.json`，網站再用它產生所有頁面。安裝檔不會存放在這裡，也不會經過代理，下載連結一律指向原專案的 GitHub Release。

## 檔案

| 檔案 | 內容 | 怎麼更新 |
|---|---|---|
| `data/curated.json` | 收錄的軟體、分類、平台、中文介紹、可取代的產品 | 手動修改 |
| `data/products.json` | 可被取代的產品、別名、用途 | 手動修改 |
| `data/catalog.json` | 頁面使用的完整資料 | `npm run ingest` 產生 |
| `data/stars.json` | 每日星數，用來計算 7 天增幅 | `npm run ingest` 產生 |
| `data/aliases.json` | 改名的 repo | `npm run ingest` 產生 |

型別定義在 [`lib/catalog/types.ts`](../lib/catalog/types.ts)，頁面只透過 [`lib/catalog/index.ts`](../lib/catalog/index.ts) 讀取資料。

## 更新規則

- 某個來源或某批資料抓取失敗時，沿用上一次的紀錄。缺少超過 10% 就中止，不會寫入。
- repo 改名會自動跟上，重複的會合併，已封存的會移除並留下原因。
- 抓回來的內容都當成不可信的文字，只接受 `https:` 網址，下載檔只接受 `github.com` 的 Release。
- 查不到的資料留空，不會估算。

## 收錄標準

- 必須使用開源授權，而且仍有人維護。
- 「可以取代」只寫在軟體真的能做到該產品主要用途時。
- 中文介紹要自己寫，依據是專案的 README，並說清楚它是什麼、能做什麼、有什麼限制。
- 不收盜版工具，或主要用途違法的軟體。
- 不複製 HelloGitHub 的介紹。它的授權禁止改作，這裡只記錄期數和連結。
