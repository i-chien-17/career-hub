# Career Hub V0.3 瀏覽器 QA 腳本（P9）

P9 驗收時使用的 28 項端對端檢查，以真實瀏覽器操作 production build。
不屬於 `npm test`，也不使用任何測試框架或額外套件；只用 Node 內建模組，透過 Chrome DevTools Protocol（CDP）控制瀏覽器。

## 檔案

| 檔案 | 用途 |
|---|---|
| `run.mjs` | 建議的入口：以全新空白 profile 啟動無頭瀏覽器、執行測試、結束後關閉瀏覽器並刪除暫存 profile 與測試檔案 |
| `v03-qa.mjs` | 28 項檢查本體；可單獨對已啟動的瀏覽器執行 |
| `cdp.mjs` | 最小的 CDP 用戶端與頁面操作輔助函式 |

## 環境需求

- **Node.js 22 以上**：需要內建的 `fetch` 與 `WebSocket`（已在 Node 26 執行驗證）。
- **Chromium 系瀏覽器**：Microsoft Edge 或 Google Chrome。`run.mjs` 會在 Windows、macOS、Linux 的常見安裝路徑尋找；找不到時以 `--browser <路徑>` 或環境變數 `QA_BROWSER` 指定。
- **已啟動的 production build**：先在專案根目錄執行 `npm run build`，再執行 `npm run preview`（預設 `http://localhost:4173`）。腳本不會自行建置或啟動伺服器。
- **空白的瀏覽器 profile**：腳本從歡迎頁「Create Personal Workspace」開始，既有資料會讓測試失敗。`run.mjs` 每次都建立新的 profile；不要指向日常使用的瀏覽器。
- **英文介面**：檢查文字以英文為準（瀏覽器以 `--lang=en-US` 啟動），中文只在語言切換的檢查中使用。

## 執行方式

```bash
npm run build
npm run preview          # 另開一個終端機，保持執行

node scripts/qa/v0.3/run.mjs
# 其他選項：
node scripts/qa/v0.3/run.mjs --url http://localhost:4173 --port 9333 --browser "C:/Program Files/Google/Chrome/Application/chrome.exe"
```

單獨執行本體（瀏覽器需自行以 `--remote-debugging-port`、空白 `--user-data-dir`、`--lang=en-US` 啟動）：

```bash
node scripts/qa/v0.3/v03-qa.mjs 9333 http://localhost:4173 [工作資料夾]
```

每項檢查輸出一行 `PASS` 或 `FAIL`，最後輸出「通過數／總數」與 console 錯誤或警告數。全部通過且沒有 console 問題時結束碼為 0，否則為 1；參數錯誤或環境不符時為 2。

## 測試範圍（28 項）

| 代號 | 內容 |
|---|---|
| P0 | 透過介面建立 V0.3 資料：目標、里程碑、行動、收集箱項目、自建題目、內建題目收藏、含兩題的 Coffee Chat |
| J1–J5 | 備份往返：匯出為 schema 3 且包含所有 V0.3 集合與收藏；語言偏好與提示狀態不在備份中；匯入前確認；匯入後資料完全一致；還原的會談可正常顯示題目 |
| B（7 項） | 損壞的 V0.3 備份整筆拒絕且不改動資料：里程碑指向不存在的目標、未知的會談狀態、缺少會談日期、時間格式錯誤、題目沒有文字、目標 ID 重複、`javascript:` 網址 |
| I1–I4 | 個人與示範工作區隔離：示範看不到個人目標；示範中收藏不影響個人；重設示範資料不影響個人；切換語言兩次後兩個工作區資料逐字元相同 |
| E1–E9 | 錯誤情境：不存在的目標與會談連結；儲存空間已滿時的訊息、不寫入、釋出空間後可儲存；其他分頁修改資料時即時更新、開啟中的表單保留輸入並提示；個人資料無法讀取時顯示錯誤畫面、原始資料不變、提供下載與重設、修復後恢復正常 |
| M1–M2 | 手機寬度（375px）：11 個 V0.3 畫面與對話框沒有橫向捲動；題庫選擇視窗在對話框內捲動 |

## 已知限制與環境依賴

- **依賴介面文字與 CSS class**：檢查以英文按鈕文字、欄位標籤與部分 class（如 `.settings-import-error`、`.workspace-switcher`、`.picker-option`）定位元素。介面文案或結構變更時需同步更新腳本。
- **依賴示範資料與內建題庫內容**：I1 檢查示範目標「Understand how consulting teams work」；P0／J5 使用內建題目「How is success measured…」「What do people often misunderstand…」「How did you get to your current role…」。
- **儲存空間已滿與其他分頁修改為模擬**：E3 以覆寫 `Storage.prototype.setItem` 丟出 `QuotaExceededError` 模擬；E5／E6 以寫入 LocalStorage 並發出 `storage` 事件模擬另一個分頁。
- **時間相關**：日期以執行當下的本地日期計算，不依賴固定日期。
- **測試資料**：所有資料都在執行時以虛構內容產生；匯出的測試備份與損壞版本只寫入暫存工作資料夾，`run.mjs` 結束後會刪除。資料夾內不含任何個人資料或備份檔。
- **未納入 CI**：需要真實瀏覽器與已啟動的伺服器，因此不整合進 `npm test`。
- **只在 Windows 實際驗證**：P9 時以 Windows 11、Microsoft Edge、Node 26 執行通過；macOS／Linux 的瀏覽器路徑為常見預設值，尚未實測。
- **多個瀏覽器同時執行**：曾觀察到多個無頭瀏覽器同時執行時頁面卡住；請一次只執行一份。
