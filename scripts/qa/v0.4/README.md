# Career Hub V0.4 瀏覽器 QA 腳本（P9）

V0.4 各階段（P2–P9）的端對端檢查，以真實瀏覽器操作 production build；另含 V0.3 → V0.4 升級測試。
不屬於 `npm test`，不使用測試框架或額外套件；只用 Node 內建模組，透過 Chrome DevTools Protocol（CDP）控制瀏覽器。

`scripts/qa/v0.3/` 保留 V0.3 結束時的原樣。其中 J1 檢查要求備份為 schema 3，在 V0.4 會失敗（V0.4 匯出為 schema 4），屬預期結果；V0.4 回歸請使用本資料夾的 `v03` 套件（只改 J1，其餘相同）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `run.mjs` | 入口：依序執行指定套件；每個套件都以全新空白 profile 啟動無頭瀏覽器，結束後關閉並刪除暫存 profile 與工作資料夾 |
| `upgrade.mjs` | 升級測試入口（U0–U12）：自行提供 V0.3.0 與 V0.4 兩份 build，不需要 preview 伺服器 |
| `v03-qa.mjs` | V0.3 回歸（28 項），J1 改為 schema 4 |
| `p2-qa.mjs`–`p8-qa.mjs` | V0.4 P2–P8 各功能的流程檢查 |
| `p9-qa.mjs` | P9 全頁巡檢（V1–V12） |
| `cdp.mjs` | 最小的 CDP 用戶端與頁面操作輔助函式（與 V0.3 相同） |
| `sweep.mjs` | 全頁巡檢的共用檢查（未翻譯的字典 key、未填入的 `{參數}`、`undefined`／`NaN`、找不到頁面、橫向捲動） |
| `browser.mjs` | 共用：命令列參數、尋找瀏覽器、瀏覽器啟動參數 |
| `static-server.mjs` | 升級測試用的靜態伺服器（含單頁應用的路徑回退） |

## 環境需求

- **Node.js 22 以上**：需要內建的 `fetch` 與 `WebSocket`（已在 Node 26 執行驗證）。
- **Chromium 系瀏覽器**：Microsoft Edge 或 Google Chrome。會在 Windows、macOS、Linux 的常見安裝路徑尋找；找不到時以 `--browser <路徑>` 或環境變數 `QA_BROWSER` 指定。
- **英文介面的空白 profile**：腳本自行建立，從歡迎頁「Create Personal Workspace」開始；中文只在語言切換的檢查中使用。不要指向日常使用的瀏覽器。
- **網路**：只有 P8 的 S7 需要（開啟外部回報表單）；其餘檢查不連外。

## 執行方式

在專案根目錄：

```bash
npm run build
npm run preview          # 另開一個終端機，保持執行（預設 http://localhost:4173）

node scripts/qa/v0.4/run.mjs                    # 全部套件：v03, p2–p9
node scripts/qa/v0.4/run.mjs --suite p7,p9      # 指定套件
# 其他選項：--url http://localhost:4173 --port 9333 --browser "<瀏覽器路徑>"
```

每項檢查輸出一行 `PASS` 或 `FAIL`，每個套件最後輸出「通過數／總數」與 console 錯誤或警告數，`run.mjs` 最後列出各套件結果。全部通過時結束碼為 0，否則為 1；參數錯誤或環境不符時為 2。

### 升級測試（V0.3 → V0.4）

需要 V0.3.0 的 build。不改動目前的工作目錄，可在暫存資料夾準備（V0.3.0 與 V0.4 的套件相同，只差版本號，可共用 `node_modules`）：

```bash
mkdir ../ch-v030 && git archive v0.3.0 | tar -x -C ../ch-v030
# 讓 ../ch-v030 使用本專案的 node_modules（Windows：mklink /J ..\ch-v030\node_modules node_modules；其他系統：ln -s），或在該資料夾執行 npm ci
(cd ../ch-v030 && npx vite build)

npm run build
node scripts/qa/v0.4/upgrade.mjs --v03-dist ../ch-v030/dist
# 其他選項：--v04-dist dist --http-port 4174 --port 9334 --browser "<瀏覽器路徑>"
```

腳本以同一個瀏覽器 profile、同一個網址先開 V0.3.0，再換成 V0.4，模擬使用者原地升級；結束後刪除暫存 profile 與匯出的測試檔。

## 測試範圍

| 套件 | 項數 | 內容 |
|---|---:|---|
| `v03` | 28 | V0.3 回歸：備份往返、損壞備份、個人／示範隔離、錯誤情境、手機寬度（詳見 `scripts/qa/v0.3/README.md`） |
| `p2` | 24 | 知識分類：產業、公司、職務；文章與職缺連結；重複提示；刪除後清除連結 |
| `p3` | 26 | 資源目錄：必填與網址驗證、重複網址提示、篩選、連結、刪除 |
| `p4` | 32 | 聯絡人與 Coffee Chat 強化：連結與快照、後續行動、加入職涯藍圖、收集箱建立聯絡人 |
| `p5` | 21 | 面試準備：題目與回答、Checklist、面試心得、刪除職缺後保留 |
| `p6` | 21 | 職涯藍圖強化：Action 欄位、受阻、`completedAt`、Checklist、SMART、倒推檢視、週回顧 |
| `p7` | 25 | AI Prompt 與 AI 規劃：資料區段、JSON 驗證、預覽編輯與排序、單次寫入、只附加不取代 |
| `p8` | 17 | 側邊欄分組與高度、Dashboard 卡片、回報入口、Markdown 匯出、行事曆匯出 |
| `p9` | 12 | 全頁巡檢：個人（空白）與示範、中英文、1280px 與 375px，每頁以網址直接開啟；不存在的紀錄與路徑；隔離；console |
| `upgrade` | 13 | V0.3.0 → V0.4：不改寫既有資料、所有 V0.3 紀錄與欄位不變、首次修改存為 schema 4、示範資料更新、V0.3 備份匯入、V0.4 往返、損壞備份整份拒絕 |

## 已知限制

- **依賴介面文字與 CSS class**：以英文按鈕文字、欄位標籤與部分 class 定位元素；介面文案或結構變更時需同步更新腳本。
- **依賴示範資料**：多項檢查使用示範資料的特定紀錄（例如面試準備「Harborview second round」）。
- **模擬情境**：儲存空間已滿以覆寫 `Storage.prototype.setItem` 模擬；其他分頁修改以寫入 LocalStorage 並發出 `storage` 事件模擬。
- **外部表單**：P8 的 S7 接受 Google 先導向登入頁（未登入的訪客），只確認新分頁開往該表單。
- **時間相關**：日期以執行當下的本地日期計算。
- **測試資料**：全部為執行時產生的虛構內容；匯出檔只寫入暫存資料夾並在結束後刪除。
- **瀏覽器自行開啟的頁面**：全新的 Edge profile 有時會自行開啟內部頁面（例如 `edge://sync-confirmation-dialog/`）。本資料夾的 `cdp.mjs` 一律新開一個分頁來操作，不受影響；`scripts/qa/v0.3/` 的 `cdp.mjs` 會接上清單中的第一個頁面，遇到這種情況可能卡住，重跑即可。
- **未納入 CI**：需要真實瀏覽器與已啟動的伺服器。
- **只在 Windows 實際驗證**：V0.4 P9 以 Windows 11、Microsoft Edge、Node 26 執行通過；macOS／Linux 的瀏覽器路徑為常見預設值，尚未實測。
