# P0 隔離併發測試操作

本文件僅適用本次建立的 loopback 原生服務。不要以正式 Supabase URL、正式帳號或既有幼兒資料替換設定。本輪沒有部署，正式平台差異維持 BLOCKED。結果與限制見 [調查報告](p0-concurrency-report.md)。

## 環境與資料界線

- Windows、Node、現有 npm dependencies，及既有 `scripts/p0-storage-browser-deps.cjs` 的隔離 Playwright loader。
- 原生工具：PostgreSQL 17.11、PostgREST 16.5、Windows 適配 Auth v2.197.0。不是標準完整 Supabase stack。
- 工具預設位於 `.tmp/p0c2/tools/native-windows`，官方 Storage SQL fixture 位於 `.tmp/p0c4/official-storage`；可分別用 `EF_P0_NATIVE_TOOLS`、`EF_P0_STORAGE_SQL` 指定。缺少工具會直接失敗，不自動改連正式服務。
- `p0-concurrency-db.cjs init` 建立新 `p0conc_<random>` 資料庫及 `%TEMP%/ef-p0-concurrency-*` data directory。每次存取檢查 host、port、database、data directory；不讀取正式環境變數。
- `.tmp/p0-concurrency/runtime-private.json`、`accounts-private.json`、瀏覽器 profiles、服務設定與日誌包含合成測試密碼／JWT，**不可提交、發布或貼到聊天**。
- `artifacts/p0-concurrency` 的彙總報告不包含帳號、JWT、幼兒資料或答案；個別失敗截圖只來自本輪合成 UI。保留原始故障證據，不以後來 PASS 覆蓋 before 報告。
- 每個 BrowserContext 獨立 Cookie、LocalStorage、SessionStorage、IndexedDB；不共用 storageState。測試結束只關閉自建 Context，沒有清除真實使用者的瀏覽器儲存。

## 初始化（僅新 fixture）

```powershell
node scripts/p0-concurrency-db.cjs init
node scripts/p0-concurrency-db.cjs seed
node scripts/p0-concurrency-rls.cjs
```

若 `runtime-private.json` 或測試帳號檔案已存在，init／seed 會拒絕覆蓋。不要刪除設定來重建。Windows 管理沙箱可能阻止 pg_ctl 啟動；先辨明是否為工具執行限制，不能更改資料庫目標繞過。

RLS 腳本必須在新的、尚未套用關聯補強的 fixture 執行一次。它先用普通真實 JWT 執行 security-invoker 負向與正向探測，子交易全部回滾，再**僅對新隔離 DB**套用 repository 已有、未修改的：

- `scripts/p0/sql/02-derivation-binding.draft.sql`
- `scripts/p0/sql/03-session-source-binding.draft.sql`

`rls-before.json` 的兩項負向 FAIL 是重現證據；`rls-after.json` 的四項 PASS 是本機補強驗證。再次執行會失去原始 before 的語意，應使用新 fixture 或另外命名證據。正式 catalog 未核對，沒有將這兩份 SQL 套到正式 DB。

## 原始資料管線矩陣

```powershell
node scripts/p0-concurrency-store-regression.cjs --after
node scripts/p0-concurrency-matrix.cjs --loads=20,1,2,5,10
```

每負載以全新 Node／Edge 程序執行，避免長時間 native runner 資源累積；各輪 180 秒 watchdog。已完成負載會立即分檔保存，不將未完成程序算為成功。可用 `--loads=5` 單獨重跑；彙整必須確認所有負載的 source hashes 完全一致。

矩陣透過產品原始 recorder、normalizer、IndexedDB、同步 worker、普通 Auth JWT、PostgREST、PostgreSQL 及 RLS。各 acquisition 為 24 Trial 的傳輸 fixture，**不是正式測驗題數**。覆蓋六遊戲、正式／訓練兩模式與以下情境：

| 情境 | 驗證 |
|---|---|
| A | 同時普通密碼登入，獨立 Context |
| B、C、D、J | 同遊戲／混合遊戲同時完成；完整讀回每筆 raw、derivation、所有權與階層關聯 |
| E、F | 單台離線／重新登入，其他裝置正常；恢復後同步 |
| G | 首筆寫入增加 1／3／5／10 秒延遲；另外 25 秒 stall 觸發真實 fetch 20 秒取消後恢復 |
| H | 隔離資料庫 trigger 暫時拋 57014 後恢復；另用真實 statement_timeout／pg_sleep 驗證取消 |
| I | 原生 IDB put 路徑注入 QuotaExceededError，保留精確工作並重試 |
| 其他 | 401／403／409／429／500／503 代理注入；推薦失敗跨重載恢復不重寫原稿；重複完成與獎勵重播 |

HTTP 錯誤與延遲是**明示故障注入**，不是聲稱正式服務發生該錯誤。正常 Auth／API／DB 回應都來自真實本機服務，沒有使用舊 browser-concurrency.json 的 API mocks。注入 IDB 錯誤不代表真實硬碟耗盡。

每輪最終須無原始 Outbox、無本機儲存錯誤。每筆驗證 Result／Session／Task／Trial 的唯一性、全部 raw／derived 內容、外帳號可見筆數為 0，以及 expectedTrialCount=verifiedTrialCount。推薦可獨立 pending，原始資料不因此重傳。

最終版以 60 秒內的明確終態輪詢等待背景 worker，並保留每輪 180 秒 watchdog；不以三次 150ms 輪詢取代完成確認。先前 20 人 3 秒延遲的 pending=1 失敗保存在 `outbox-poll-before.json`，該輪不列 PASS，也不在沒有內容查核前推斷為 Trial 遺失。等待後仍 pending 或儲存錯誤即 FAIL，成功判準沒有放寬。

## 產品建置與實際遊戲 UI

```powershell
$env:CI='true'
$env:GENERATE_SOURCEMAP='false'
$env:PUBLIC_URL='/ef-game/site'
$env:REACT_APP_GIT_COMMIT='local-p0-concurrency'
npm run build
npm run check:assets
npm run check:deploy
node scripts/p0-concurrency-ui-matrix.cjs --loads=1,2,5,10,20
node scripts/p0-concurrency-ui-matrix.cjs --loads=1,2,20 --interrupt
node scripts/p0-concurrency-ui-matrix.cjs --loads=1,2,20 --storage-failure
```

UI 與原始管線矩陣**不可同時執行**：共用這 20 個合成帳號及隔離故障控制表。每負載仍使用全新 Context，儲存不共用。每份 UI 證據記錄 build asset manifest 的 SHA-256；不要混合不同建置的結果。

UI harness 只讀 `.env.production` 的公開 Supabase URL 作攔截比對；所有該 URL 請求在真正出站前，轉送到 `127.0.0.1` Auth／PostgREST；其他外部 HTTP／WebSocket 全數阻擋。登入憑證由真實本機 Auth 產生。`productionNetworkRequestsSent=0`、`productionTestWrites=0`。

新 fixture 的 rebuild Schema 會先阻擋真實 PM 正式結果的「2 Trial／6 錯誤事件」。以 `node scripts/p0-concurrency-ui.cjs --loads=1 --case=pm:test` 重現，預期初次 HTTP 400／23514，completed 原稿仍在本機。保存 before 證據後執行 `node scripts/p0-concurrency-counts.cjs`：使用剛才合成 UI 原稿、普通 JWT 重現失敗，只在本次 fixture 套用 `scripts/p0/sql/06-error-event-count.draft.sql`，再驗證全部 summary／Trial 原值、負數及 correct_count 上限、RLS／其他 constraints／indexes。SQL 本身冪等；證據腳本必須在尚有該約束的 fixture 執行一次，不能覆蓋原始 before。完成後再執行完整 UI／管線矩陣。沒有降低錯誤次數來配合約束，也沒有更改遊戲評分。正式約束相符性 BLOCKED。

使用既有六遊戲 drivers 操作產品畫面與原 handler，沒有修改正式規則、題數或計分。虛擬時間及 Audio ended 事件加速測試；不能當作實機時序與媒體驗收。完成後檢查結果頁、同 ID 重載、全部 raw／derived 回讀、訓練獎勵 receipt。

兩項 harness 校正另留 before 證據：JSONB 比對先套用實際 JSON wire serialization，避免把物件中 omitted `undefined` 誤報成資料遺失；影片等待時推進測試時鐘，允許原有 timeout／轉場完成。沒有替換產品資料、API response 或遊戲判定。

`--interrupt` 在首筆持久化 Trial 後關閉單台頁面，再於相同 Context 重開，必須使用同 Result ID 保留原 Trial prefix；其他 Context 繼續完成。`--storage-failure` 額外檢查暫停畫面、診斷可點擊、120 秒失敗期間 queue 不增長、重試全部提交後才顯示返回地圖。異常局標記 storage_failed 後重新開始，不續接隱藏時鐘的正式測驗。

## 單元與協定測試

```powershell
$env:CI='true'
npm test -- --watchAll=false --runInBand --json --outputFile=artifacts/p0-concurrency/jest-final-full.json
```

新增測試覆蓋 terminal snapshot、重複完成、真正卸載後遲到回呼、Effect replay、storage 停止、診斷隱私、傳輸取消及 UI 狀態。既有六遊戲協定／刺激時序與 UCB1 測試仍須通過。測試替身單元測試的 PASS 不等於真實資料庫矩陣 PASS。

## 指標定義

- Success Rate：每負載最終完成完整性驗證的 acquisition／該負載預定 acquisition；中斷案例依預定 interrupted 狀態驗證成功。
- Median／P95／Maximum：gateway 收到請求至 upstream response headers／取消的毫秒 duration，nearest-rank percentile，另分正常基線與全部故障情境。不是使用者整局遊戲耗時、完整 response body 傳輸時間、正式服務容量或效能 SLA。
- Timeout Count：已確認由 20 秒計時器取消的 transport fault，或 duration≥20 秒／HTTP 504。gateway 收到請求晚於瀏覽器開始計時，不能只用 gateway duration≥20 秒來漏算。全部情境包含刻意測試的 timeout；正常基線排除故障、離線、延遲與 timeout。
- Error Rate：status≥400 或傳輸取消 status=0／該群組請求。故障注入造成的預期錯誤仍計入，不能隱藏成 0%。
- Round duration：從同時開始至全部保存、復原及完整性讀回，另於最終報告彙整。

## 停止及回滾

```powershell
node scripts/p0-concurrency-db.cjs stop
```

只停止設定中且核對 executable 的自建 Auth／PostgREST，以及 data directory 身分已驗證的 PostgreSQL；**保留測試資料與證據**。不可使用通殺 Node、Postgres、Edge 的指令，也不可刪除正式／使用者的 browser data。

程式修復回滾限制見調查報告：新版推薦工作與獎勵 receipt 不應藉由刪除儲存或整包降版處理。正式平台 catalog、實體兩裝置、真實配額／既有 Service Worker 的未驗證項目維持 BLOCKED。
