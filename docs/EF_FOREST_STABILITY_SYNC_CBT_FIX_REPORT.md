# 蒐秘蜜 EF Forest：同步、白畫面與 CBT 音訊修復

日期：2026-12-09（Asia/Taipei）

本次直接修改程式，範圍限於可靠性、錯誤回復、同步通知與 CBT 音訊生命週期。沒有執行正式資料庫寫入、Schema／RLS 變更、歷史資料修補或 GitHub Pages 發布。原有研究總報告未修改。

## 1. 已重現的缺陷與證據界線

以下是程式碼與隔離測試確認的缺陷。沒有取得原問題發生當下的 iPad 堆疊或正式 Supabase 回應，因此不能宣稱所有正式站案例都已歸因於同一原因。

### 同步提示與 `error: null` 可以同時成立

`resultStorageRuntime.getDurableStorageState()` 的 `error`、`pendingWrites`、`finalSavesPending`、`nextRetryAt` 都屬於**本機 IndexedDB 寫入／遷移層**。雲端上傳由 `resultSync` 讀取持久 outbox，另存 `syncPhase`、`retryClass`、`lastErrorCode` 等欄位。舊 `getStorageDiagnostics()` 僅輸出前者，缺少雲端同步狀態。

所以 `pendingWrites: 0` 不是「沒有待上傳紀錄」，`error: null` 不是「已經同步」。`cacheCount` 與 `serviceWorkerCount` 原本又是整個 origin 的計數，不能據此判斷哪一個 worker 正在控制本站。

隔離 HTTP 測試讓伺服器實際接收一筆資料後切斷回應，重現：

```json
{
  "storageError": null,
  "pendingWrites": 0,
  "cloudPending": 1,
  "retryClass": "retryable_failed"
}
```

重開頁面後仍保有同一筆來源；再送同一 ID，後端合約模擬器仍只有一筆結果與一筆原始 Trial。403 測試也確認：本機保存正常，但上傳權限拒絕時必須保留紀錄並顯示真正的待同步狀態。

### 暫時性寫入競爭會被分類成永久失敗

`behavioralSync.syncGameResult()` 已有以主鍵及 revision 條件限制的 compare-and-set 更新。另一上傳先更新 revision 後，`.single()` 可能得到零列的 `406 / PGRST116`。舊 `syncRetryPolicy` 把這個 4xx 分類成 `permanent_failed`。

新程式只在主結果的寫入回應位置轉換為 `SyncWriteConflict`，重新讀取後有限次重試；並未把所有查詢的 PGRST116 都視為可重試，也未放寬原始答案、所有權、Trial 內容與數量的驗證。[PostgREST 官方單筆回應說明](https://docs.postgrest.org/en/latest/references/api/resource_representation.html#singular-or-plural) 記載零列單筆回應的 406／PGRST116 行為。

直接執行 Git HEAD 的舊重試函式與修復後函式，取得以下結果；另有資料庫合約測試驗證競爭後重送不新增重複 Trial：

| 輸入／情境 | 舊程式 | 修復後 |
| --- | --- | --- |
| 主結果零列 CAS 回應 406 | permanent_failed | retryable_failed |
| 503 第 100 次失敗 | retryable_failed | retry_exhausted |
| `TypeError: Cannot read properties of undefined` | retryable_failed | unexpected_failed |

舊程式對已知暫時性錯誤只有退避時間上限，沒有次數上限；也把所有 TypeError 當作可恢復傳輸錯誤。兩項皆已修正。

### 白畫面的可重現路徑

`App.js` 大量使用 React.lazy，包括六項任務與研究頁面；原入口只有 Suspense，沒有頂層 Error Boundary。讓動態 chunk 載入失敗或元件 render 拋出例外，可使整個 React 根節點無法繼續顯示。舊 HTML 若參照部署後已刪除的主 bundle，React 本身更無法啟動。

新增測試分別中斷主 bundle、動態 chunk 與觸發未處理 Promise。修復後三種情境皆有非空白回復畫面與手動「重新載入」，不會自動無限刷新。截圖位於 `artifacts/ef-stability/startup-recovery.png`、`chunk-recovery.png`。

目前 `src/`、`public/` 沒有應用程式的 Service Worker 註冊或 Background Sync 上傳流程。不能把使用者看到的 1 個 worker 直接認定為白畫面的原因。本次只處理本站部署範圍內、已知檔名的歷史 worker，沒有清除 origin 快取或研究資料庫。

### CBT 語音沒有在既有點擊解鎖同一實例

舊 `createCBTPracticeAudioPlayer.play()` 每段建立 `new Audio(...)`，在 useEffect 呼叫 play；開始按鈕只改變 phase。iOS 的使用者手勢需求不等於「頁面曾經點過」：媒體播放需由相應操作觸發，否則 play Promise 可拒絕。參考 [WebKit 官方政策](https://webkit.org/blog/6784/new-video-policies-for-ios/)。

單元測試注入 NotAllowedError，可重現流程停在提示、必須點 Chicken 的情況。本次使用既有開始按鈕立即播放靜音 PCM，之後練習與正式提示沿用**同一個 Audio 元素**。真實 Chromium 媒體播放測試確認首次進入、再次進入可自動開始既有旁白，離頁不留下旁白播放；這仍不是 iPad Safari 的實機驗證。

CBT 本身使用 HTMLAudioElement，沒有 AudioContext；因此此路徑沒有 suspended AudioContext 可恢復，不另加入另一套解碼／計時引擎。

## 2. 修復後的同步與資料保護

1. 保留既有 acquisition/result/behavioral Trial ID、每筆持久 outbox、帳號擁有權、revision 比對與不可改寫原始答案的保護。
2. 保留 `reliableFetch` 的每個請求 20 秒期限，包含 response body。傳輸層不自行重送不確定是否完成的寫入，由 outbox 的冪等流程接手。
3. 503、逾時、原生 fetch 連線失敗、429 等錯誤依約 30／60／120／240 秒基準加 jitter，單輪最多 5 次嘗試。尊重 Retry-After；達上限為 `retry_exhausted`，不變成權限失敗。
4. 手動重試或真實 offline→online 事件可啟動新一輪有限次恢復；週期計時、focus、visibility 與單純重開頁面不重設已用完的預算。401 等登入失效等待重新驗證；403／資料驗證失敗保留來源供管理者處理。未知執行錯誤另標為 unexpected_failed，不以連線文案掩蓋。
5. 只在主結果及完整研究階層確認、Trial 數量及內容回讀驗證通過後，才寫入 synced 歷史與移除對應 outbox revision。部分成功、遺失回應或帳號切換中的舊回應，均不可當作已同步。
6. 不在登出、換帳號、版本更新、重新載入或快取退役時刪除未同步資料。未修改現有帳號隔離與記錄恢復架構。
7. 同步 UI 改用指定文案：暫時不穩、伺服器確認成功、真正權限／資料失敗分開呈現；登入失效、未知程式錯誤、重試耗盡另有明確提示。通知可關閉，成功提示 6 秒後收起；測驗區維持原有 quiet 模式。
8. 診斷新增 `sync.pending`、`sync.syncFailures`、HTTP 狀態、分類、最後嘗試與下一次時間；不再只顯示本機 migration 狀態，也不再讓過時的記憶體失敗索引決定目前雲端狀態。

## 3. 白畫面、更新與資源回收

- 頂層 AppErrorBoundary 捕捉 render／lazy chunk 例外；全域觀察 error 與 unhandledrejection，執行錯誤文案與連線異常分開。
- 主 bundle 尚未啟動時，HTML 仍可顯示初始載入與資源失敗回復畫面。沒有背景自動刷新。
- 已啟動應用程式的重新載入，先重試及等待本機保存；若仍有失敗／未提交工作，維持頁面並提示處理，不直接丟掉記憶體中的重試來源。已落盤待傳資料保留在 IndexedDB。
- `service-worker.js`／`sw.js` 為退役腳本，沒有 fetch 快取處理、clients.claim、快取／IndexedDB 刪除或強制導頁。入口僅 unregister 本站精確 scope 及已知腳本，不動其他專案。舊 controller 可暫留原分頁，但不強制中斷正在進行的測驗。
- 延續 CRA 內容雜湊資源與 `/ef-game/site` basename。遇到已刪除的舊 chunk 提供一次由使用者決定的重新載入；不在背景將正在執行的測驗替換成新版本。Service Worker scope／controller 的影響需按 [官方生命週期說明](https://developer.chrome.com/docs/workbox/service-worker-lifecycle) 判讀。
- CBT 影片錯誤有「重試影片」與原有跳過／下一步操作；離頁 pause、移除來源並 load 釋放媒體資源。點擊音效也做對應清理。
- 診斷記錄含種類、時間、app/build 版本、經白名單處理的路由、bundle 檔名與行列位置、音訊錯誤名稱／媒體錯誤代碼。限制筆數，不儲存訊息原文、完整 URL、query、個資、答案或權杖。

## 4. CBT 流程不變的範圍

- 既有開始遊戲／開始練習點擊負責初始化，沒有新增必須點 Chicken 的步驟。
- 提示按照原 phase 播放；同一元素切換來源，取消舊 callback，避免重疊、晚到的解鎖結果與已離頁的回呼繼續推進流程。
- 保留點 Chicken 重聽；阻擋／載入錯誤時顯示最少操作的「點一下啟用語音」。不無限重試，不在語音失敗時假裝播放完成。
- 原練習序列、正式刺激、題數、升降級、答題截止時間及 cue ended 後才開啟作答的條件不變。訓練端沿用既有答題提示，不新增額外規則提示或正式刺激。

## 5. 實際修改檔案

| 用途 | 檔案 |
| --- | --- |
| 雲端錯誤、重試與持久 metadata | `src/lib/behavioralSync.js`、`src/utils/syncRetryPolicy.js`、`src/utils/resultSync.js`、`src/utils/resultStore.js` |
| 同步通知與診斷 | `src/components/ResultSyncStatus.jsx`、`src/utils/storageDiagnostics.js` |
| 回復畫面、入口與安全紀錄 | `src/components/AppErrorBoundary.jsx`、`src/utils/pageRecovery.js`、`src/utils/runtimeDiagnostics.js`、`src/index.js`、`public/index.html` |
| 歷史快取 worker 退役 | `public/service-worker.js`、`public/sw.js` |
| CBT 音訊與媒體生命週期 | `src/utils/cbtPracticeAudio.js`、`src/components/CBTPractice.jsx`、`src/components/CBTAssessmentStage.jsx`、`src/pages/TestPage_CBT.jsx`、`src/pages/TrainingPage_CBT.jsx` |
| 新增單元／回歸測試 | `src/components/AppErrorBoundary.test.jsx`、`src/utils/pageRecovery.test.js`、`src/utils/runtimeDiagnostics.test.js`、`src/utils/cbtPracticeAudio.test.js` |
| 更新既有測試與媒體 fixture | `src/components/ResultSyncStatus.test.jsx`、`src/utils/syncRetryPolicy.test.js`、`src/utils/resultSync.test.js`、`src/lib/database.test.js`、`src/pages/cbtPractice.test.jsx`、`src/pages/cbtProtocolTiming.test.jsx`、`src/temporaryGameTesting/AssessmentVersions.test.jsx`、`src/utils/trainingPersistence.integration.test.js`、`src/setupTests.js` |
| 可重跑隔離瀏覽器測試 | `scripts/ef-stability-browser.cjs`、`scripts/ef-stability-sync-browser.cjs` |
| 交付說明與證據索引 | 本文件、`docs/ef-stability-verification-2026-12-09.json` |

未改動既有 `.gitignore`、demo／錄影片等使用者工作。

## 6. 驗證與實機驗收

可重跑命令（PowerShell）：

```powershell
$env:CI='true'
npm test -- --watchAll=false --runInBand
$env:PUBLIC_URL='/ef-game/site'
$env:GENERATE_SOURCEMAP='false'
npm run build
npm run check:assets
npm run check:deploy
node scripts/ef-stability-browser.cjs
node scripts/ef-stability-sync-browser.cjs
```

瀏覽器腳本使用既有 `scripts/p0-storage-browser-deps.cjs` 所載入的 playwright-core 與已安裝 Edge；沒有新增應用程式相依套件。同步腳本使用真實 IndexedDB、實際斷網事件、重開頁面及 loopback HTTP 合約模擬器；不代表正式 Supabase 或 RLS 已通過驗收。正式建置的媒體測試沒有 mock Audio，使用實際檔案及 Chromium 手勢政策。

| 使用者要求 | 本次可執行的補充驗證 | 實際 iPad／正式後端驗收 |
| --- | --- | --- |
| 單台 iPad 連續操作，不白畫面 | 回復畫面、CBT 連續 phase／正式計時回歸 PASS | **BLOCKED**：沒有實體 iPad |
| 兩台 iPad 不同帳號 | 2 個隔離 browser context、本機帳號隔離與自動同步 PASS | **BLOCKED**：非兩台 iPad／正式帳號 |
| 四台 iPad 不同帳號 | 4 個隔離 context、HTTP 合約上傳與資料不互寫 PASS | **BLOCKED**：非四台 iPad／正式帳號 |
| 遊戲中短暫斷網 | IndexedDB 保存與來源完整性 PASS | **BLOCKED**：iPad Safari |
| 連線恢復 | 真實 browser offline→online 自動上傳 PASS | **BLOCKED**：正式 Supabase／iPad |
| 重複發送相同紀錄 | 遺失 ACK 重送、穩定 ID、主資料／Trial 回讀與不重複 PASS | **BLOCKED**：正式資料庫重送驗收 |
| 遊戲中重新整理 | 斷網 reload 後重開仍可上傳相同來源 PASS | **BLOCKED**：iPad Safari |
| 舊版快取重新開啟 | 已知 scope worker 更新退役、快取及 IDB 保留、新分頁載入 PASS | **BLOCKED**：受影響 iPad 的原快取狀態 |
| CBT 首次進入 | 實際 Chromium 自動播放 PASS | **BLOCKED**：iPad Safari |
| CBT 再次進入 | 同一隔離 profile 再次進入自動播放 PASS | **BLOCKED**：iPad Safari |
| CBT 快速切換頁面 | 舊語音、timer、callback 取消與媒體停止 PASS | **BLOCKED**：iPad Safari |
| 連續進行 CBT | 既有 cue 自動銜接及原答題時限回歸 PASS | **BLOCKED**：iPad Safari 長時間操作 |
| 正式評測回歸 | 六項既有規則、計時、計分、研究資料與推薦測試，見下方總結果 | **BLOCKED**：部署後實機完整施測 |

最終結果：**140 個 Jest 套件、1,175 個測試及 4 個快照全數 PASS；API 33／33、RAG 79／79 PASS；12 項隔離瀏覽器案例 PASS**。CI 嚴格建置、資源引用、部署大小／LFS／source map 檢查及 diff whitespace 檢查皆 PASS。部署產物 256.57 MiB。詳細結果與程式檔案 SHA-256 見 `ef-stability-verification-2026-12-09.json`；其中最後 40 項針對性回歸是全套測試的重疊子集，不重複加總。PASS 僅限該檔標示的執行環境。

## 7. 研究資料、部署與剩餘限制

- 沒有修改六項任務規則、Trial 欄位定義、刺激序列、計分、反應時間公式、題數、難度、升降級、UCB1、RAG 或正式／訓練區隔。既有正式評測測試仍作為回歸依據。新增 retry metadata 不是研究 Trial 欄位。
- 沒有修改 SQL 或 IndexedDB schema version，無需資料庫遷移。本次未執行任何正式資料庫操作，原始研究資料未被本次工作更動；正式 RLS 與實際權限狀態仍待連線驗證。
- **需要重新部署 GitHub Pages**，才會讓正式站取得修復與退役 worker。既有 workflow 已使用 `/ef-game/site` 建置並包含 public 檔案；本次未 push 或發布，也未用大量編譯產物覆寫已追蹤的 `site/`。
- 本環境無法取得正式站 HTML／worker 回應；網路讀取失敗，不可把本機測試說成正式站驗收。
- 不提供整站離線快取。完全離線時重新整理可能無法取得 HTML／JS；恢復連線後重新開啟，持久紀錄仍可同步。這與「待傳資料不因重新整理消失」分開驗證。
- 本機保存可抵抗一般導頁與重開，但瀏覽器儲存遭使用者清除、作業系統強制回收／裝置遺失、寫入尚未提交時斷電等情境，仍不能保證未上傳資料可恢復。沒有清快取解決問題的操作。
- 未知 scriptURL／其他 scope 的 worker 不自動移除；目前提供的 origin 計數不足以認定其來源。若實機仍失敗，應先保留新增的安全診斷與該裝置的控制 worker 資訊。
- iOS 版本、背景恢復、音量／站點政策及低記憶體強制終止仍需實機驗收；本次沒有宣稱已證明排除 iPad 記憶體壓力造成的系統級終止。

證據來源：Git HEAD 舊函式直接重現、Jest 測試、隔離 HTTP／IndexedDB 測試，以及正式 build 的 Chromium 實際資源與媒體測試。`artifacts/ef-stability/` 是本機可重跑產物，精簡摘要保存在本文件旁的 JSON。
