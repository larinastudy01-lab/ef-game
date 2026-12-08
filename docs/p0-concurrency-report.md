# 蒐秘蜜 P0 併發、生命週期與保存可靠性

本輪基準：`2a096e7000cf42fb6c8e5d5cd0d19acd63544406`。本機修正與隔離驗證已完成；**正式平台驗收 BLOCKED，沒有推送、部署或正式資料庫測試寫入**。使用者已指定先使用本機隔離資料庫，平台差異保留 BLOCKED。

## 已確認的問題與證據

| 問題 | 原因與影響 | 證據／修正 |
|---|---|---|
| 重複完成建立新結果 | `createTestAttempt.complete()` 將 attempt 清空；第二次完成會再次 begin，產生新 Result、Session、Trial ID。PM 既有完成路徑有重複呼叫機會。 | `artifacts/p0-concurrency-recorder-before.json`；完成結果凍結並重用，明確 begin 才開新局。 |
| 完成後又被標為中斷 | 原有單調性檢查只檢查當前 Outbox。ACK 刪除 Outbox 後，延遲的離頁／恢復寫入可以重新建立 interrupted 項目。 | `terminal-state-before.json`：lateInterruptedOutbox=1；`terminal-state-after.json`：0。交易內同時檢查 History 完成憑證。 |
| 真正中斷後的遲到完成 | 原本 interrupt 清空 attempt，異步完成回呼仍可自動 begin 另一份結果。 | 所有真正中斷保留私有 terminal snapshot；遲到 complete 取得相同 ID 的 interrupted 原稿，只有顯式 begin 才開新局。單元測試保護輸入與回傳物件不會改寫私有快照。 |
| 同 ID 的衝突覆寫 | 已同步的完成結果再次收到不同 Trial，原先可覆寫本機 History 的主要索引。舊 immutable payload 仍在，但目前索引不再指向正確原稿。 | before：originalTrialsPreserved=false；after：原稿及衝突稿均保留，回報 ResultIntegrityConflict，不覆寫原稿。 |
| 推薦失敗阻擋原始 ACK | 原始雲端驗證之後仍 await `completeActiveRecommendation()`；失敗會保留原始 Outbox，再次完整同步。同時本機完成副作用也呼叫推薦更新。 | 新版在同一 IDB 交易確認原稿並另存推薦工作；推薦故障、重載、恢復時不新增原稿寫入。未修改 UCB1 計算。 |
| 過多保存與等待 | 心跳重新處理完整 JSON／刷新所有歷史；傳輸沒有自身取消期限。大量 Trial 比對使用重複線性搜尋，整批寫入增加單一請求負擔。 | 心跳只更新 lease metadata；雲端工作先等待已排入的本機提交；每請求 20 秒 AbortController；Trial 比對改索引、每批 200 筆，保留完整讀回驗證。 |
| 效果重播與真正離頁混淆 | Effect cleanup 直接中斷，開發環境的重播會誤停仍使用同一 recorder 的元件。 | 共用 lifecycle hook 用 microtask 確認是否真的卸載；pagehide 非 BFCache 仍立即中斷。此項**不能用來解釋 production 實機故障**，React 重播為開發期行為。 |
| 本機失敗後隱藏的遊戲仍可能計時 | 原本只遮住 mounted 遊戲，保存失敗後原有計時器仍可能跑完。 | 確認本機失敗時截住該局並卸載，保留 runtime 的精確寫入工作；全部重試提交完才顯示已保留、提供返回地圖重新開始。沒有自動接續受影響的正式局。 |
| 失敗期間重複排入復原工作 | 復原定時器在 durable error／已有待提交工作時仍重建 interrupted recovery。實際建置 UI 的 120 秒故障期間 queue 從 5 增至 9。 | `actual-ui-storage-concurrency-before.json`；改為 error、not ready 或 pendingWrites 時不另排 recovery，重試原有精確工作。 |
| 重試心跳蓋過停止紀錄 | 心跳重試以重試當下刷新 metadata.updatedAt；既有 keepNewest 判斷會略過先前已排入的 interrupted 停止紀錄，之後被恢復程序錯記為 browser_closed。 | `actual-ui-storage-before-heartbeat-fix.json`；in_progress→completed／interrupted 的終態轉移優先於 lease 時間戳，且 boundary 提前卸載時仍按 storage_failed 停止。原生交易回歸 heartbeatInterruptionPreserved=true。 |
| 暫停畫面擋住診斷 | 儲存說明 z-index 低於暫停遮罩，真正故障時無法點開。 | before 的 diagnosticsAccessible=false；說明面板提高至遮罩上方，仍保持原遊戲停止。 |
| 獎勵去重不耐久 | 舊去重只依賴顯示鏡像中的有限 rewardedResults 清單，與獎勵寫入沒有同一交易的永久憑證。 | 既有 metadata store 內以 owner／child／result 建憑證，與 economy mirror 同交易提交；顯示去重清單移除後重播也不再增幣。獎勵公式不變。 |
| 資料庫關聯限制不足 | repository 原 RLS 僅驗 Participant 所有權，未完整限制 Session→來源結果與 Derivation→原始 Trial 的個案關聯。 | 普通真實 JWT 的兩項跨個案負向探測原先允許（探測交易均回滾）；套用既有 `02`／`03` guarded SQL 後拒絕，合法對照仍通過。正式政策是否相同未知。 |
| PM 錯誤事件數與 DB 約束衝突 | 真實 PM 正式頁面產生 2 Trial、6 錯誤事件，rebuild 的 `error_count <= total_trials` 以 HTTP 400／23514 拒收。錯誤事件可以一題多次，不能為配合 DB 減掉錯誤或更改計分。 | `actual-ui-pm-count-constraint-before.json`：completed、SYNC_FAILED，原稿仍在；新增限本次隔離 DB 的 `06-error-event-count.draft.sql`，只移除這項語意不相容上限。`error-event-count-compatibility.json`：2／6 原值、全部 raw 與 summary 不變，負數／correct_count>Trial 仍拒絕，其他 constraints／RLS／indexes 不變。正式適用性 BLOCKED。 |

正式兩台裝置事件沒有提供該次 HTTP／錯誤碼／資料庫日誌，因此不能斷言以上哪一條就是該次事件的唯一根因。沒有把 Supabase Healthy 狀態、推測的 429 或本機測試當作正式根因證明。

## 修改前後流程

原流程：checkpoint／心跳 → 完整正規化與 Outbox → 完成可再次 begin → 雲端原稿／研究階層 → 推薦更新 → 刪除 Outbox。推薦失敗會重走原稿；刪除 Outbox 後缺少完成狀態保護。

新流程：

```mermaid
flowchart TD
  A[開始：固定 owner、child、Result 與行為 ID] --> B[Trial checkpoint 提交 IndexedDB]
  B --> C[完成一次：凍結 acquisition]
  C --> D[COMPLETED_LOCAL / PENDING_SYNC]
  D --> E[背景同步原稿與研究階層]
  E -->|完整 Trial、所有權與階層驗證| F[同交易：History SYNCED、移除原始 Outbox、另存推薦工作]
  E -->|401 / 403 / 409 / 429 / 5xx / timeout| G[SYNC_FAILED：保留完整 Outbox、退避重試]
  G --> E
  F --> H[推薦工作獨立重試，沿用既有 UCB1 與 outcome CAS]
  B -->|本機交易真正失敗| I[STORAGE_FAILED：停止該局、保留工作與原稿]
  I --> J[重試全部本機提交後，返回地圖重新開始]
  F --> K[History 完成憑證拒絕延遲中斷與重複上傳；衝突隔離保留]
```

維持 IDB database／schema version 1，沿用現有 object stores，沒有新增應用程式套件或變更正式 DB Schema。推薦工作及獎勵憑證使用既有 metadata，payload 共用 immutable reference。

## 修改檔案

完整清單見 [本輪檔案 manifest](p0-concurrency-changed-files.json)。依功能分組：

- `useTestAttempt`、`useResultAcquisitionIdentity`、新增 `useAttemptLifecycle`：穩定終態快照、心跳、真正卸載與儲存暫停。
- `resultStore`、`resultStorageRuntime`、`resultManager`、`economyManager`：交易終態保護、衝突保留、原稿 ACK／推薦工作、耐久獎勵去重；獎勵公式維持原樣。
- `resultSync`、`behavioralSync`、`supabaseClient`、新增 `reliableFetch`、`authErrors`：獨立推薦同步、分批與完整讀回、請求取消、錯誤分類。
- `ResultStorageBoundary`、`ResultSyncStatus`、`storageDiagnostics`、新增 `reliabilityDiagnostics`：安全停止、可操作診斷與匿名事件。
- 五個測試檔、新增九個隔離驗證腳本、調整現有測試 driver 的虛擬時鐘等待、一份限本次隔離 DB 的計數相容 SQL 草稿，以及本報告／操作文件／manifest。

`database.js`、`accessVerification.js`、`onlineRecommendation.js` 已追蹤檢查並沿用；未更改其所有權、權限與 UCB1 演算法。`TestPage_*` 六頁均由 `useTestAttempt` 經 `saveUnifiedResult` 進入共用層；`TrainingPage_*` 六頁經 `useResultAcquisitionIdentity` 使用同層。沒有修改遊戲頁面。

檔案對照另外正規化 CRLF／LF 後比對 84 個受保護的遊戲頁面、分析／推薦、API、Supabase 與套件檔案，全部與基準相同；證據 `protected-protocols.json`。使用者原有 `.gitignore` 修改及無關未追蹤素材未納入本輪。

| 狀態 | 實作依據 |
|---|---|
| IN_PROGRESS | session.status=in_progress、localStatus、activeTabId／live lock |
| COMPLETED_LOCAL | 完成 payload transaction 與讀回成功；localStatus=COMPLETED_LOCAL |
| PENDING_SYNC | syncPhase=PENDING_SYNC、原始 Outbox 保留 |
| SYNCING | 實際 worker 與 syncPhase；原稿同步與推薦工作分別追蹤 |
| SYNCED | 原始階層、owner／child、Trial 筆數及內容驗證完成後的交易 ACK |
| SYNC_FAILED | 持久化 syncPhase／syncErrorCode，完整原稿仍留 Outbox；不視為 interrupted |
| INTERRUPTED | 真正離頁、關閉、重新開始或本機故障強制停止；BFCache pagehide 只做心跳 |
| STORAGE_FAILED | 原生 IDB／保存工作失敗；有重試、沒有提前宣稱保存成功 |

既有 session.status／Trial 格式維持不變；上述大寫狀態放在本機 metadata／同步狀態中，不更動研究資料的列結構。

## 所有權與 ID 完整性

- Result ID 保持既有 UUID 產生方式；Session、Task Session、Trial ID 固定於 acquisition，重複完成不重建。
- 本機索引仍為 owner／child／result，分頁選取狀態獨立；未知舊資料不自動認領。
- 上傳保留 expectedOwnerId、server user、guardian／patient 與完整 hierarchy 驗證。RLS、FK、Unique 都保留。
- 已完成的 History 是交易內的終態保護。不同 Trial 的同 ID 寫入保留 recovery conflict，報錯等待查核。
- 正常雲端失敗只變更同步狀態；不觸發遊戲中斷或本機容量警示。

## 診斷

新增 `reliabilityDiagnostics.js`：最多 200 筆記憶體事件；只允許匿名 device／attempt、六遊戲碼、模式、階段、白名單 API path、HTTP status、SQLSTATE／PGRST code、IDB DOM error name、duration、retry、sync status、timestamp。

不收集原始 ID、家長／幼兒姓名、Email、Token、API key、完整 URL query、錯誤 message／details 或作答內容。裝置 ID 在少量 localStorage 可用時沿用；滿額／禁止時使用當次記憶體別名。Attempt 別名不承諾跨重載不變。登入失效、雲端失敗、本機保存失敗各有不同訊息；診斷不直接寫入正式伺服器。

## 驗證結果

詳細命令與環境見 [測試操作文件](p0-concurrency-testing.md)。以下為最終版證據彙整，不以先前使用模擬 API 的 browser-concurrency.json 代替。

<!-- P0_RESULTS_START -->
**本機隔離驗證 PASS；正式平台 BLOCKED；正式測試寫入 0；尚未部署。**

五負載各 46 情境，共 1748 Result／41952 Trial。六遊戲與兩模式皆覆蓋 A–J、HTTP 故障、推薦故障重載及獎勵重播。最終成功率指所有 acquisition 完成保存、恢復與完整性驗證，包含預定的中斷案例。

正常基線 API（排除故障、離線、延遲及逾時情境）：

| 人數 | 成功 Result / Trial | 最終成功率 | API Median / P95 / Maximum (ms) | Timeout | Error Rate |
|---:|---:|---:|---:|---:|---:|
| 1 | 46 / 1104 | 100% | 6 / 279 / 417 | 0 | 0.000% |
| 2 | 92 / 2208 | 100% | 5 / 350 / 482 | 0 | 0.000% |
| 5 | 230 / 5520 | 100% | 7 / 369 / 564 | 0 | 0.000% |
| 10 | 460 / 11040 | 100% | 75 / 452 / 1030 | 0 | 0.000% |
| 20 | 920 / 22080 | 100% | 106 / 883 / 4377 | 0 | 0.000% |

所有情境 API（刻意注入的錯誤與逾時照實計入）：

| 人數 | 全部 API Requests | Median / P95 / Maximum (ms) | Timeout（刻意注入） | Error Rate（含預期故障） |
|---:|---:|---:|---:|---:|
| 1 | 1217 | 5 / 283 / 20008 | 2 | 1.561% |
| 2 | 2374 | 6 / 358 / 20013 | 4 | 0.885% |
| 5 | 5845 | 7 / 377 / 20012 | 10 | 0.462% |
| 10 | 11630 | 75 / 485 / 20014 | 20 | 0.318% |
| 20 | 23200 | 104 / 950 / 20012 | 40 | 0.246% |

API duration 為 gateway 收到請求至 upstream headers／取消，nearest-rank percentile。不是整局遊戲時間或正式平台 SLA。相同新隔離 DB 保留各輪合成歷史，不清空重建以取得結果。

| 人數 | 同步／復原／完整讀回整輪 Median / P95 / Maximum (ms) |
|---:|---:|
| 1 | 2015 / 11877 / 22502 |
| 2 | 3008 / 12266 / 22795 |
| 5 | 3787 / 13291 / 23810 |
| 10 | 6033 / 15833 / 26474 |
| 20 | 10902 / 21027 / 31866 |

- 實際產品建置 UI：正常 117 Result／2529 Trial（1／2／5／10／20 人）；關頁重開 67 Result／491 Trial；儲存故障 23 Result／43 Trial（後兩者 1／2／20 人）。合計 207 Result／3063 Trial，全部使用真實本機服務。
- 正常流程沒有誤標中斷；UI 的 22 次關頁及 3 次儲存停止均為預定中斷，保留原 ID 與已持久化 Trial 前綴。三個儲存故障佇列分別 3→3、3→3、2→2，診斷可點擊，停止原因均為 storage_failed。
- 合併全部管線與 UI 證據：1955 Result／45015 Trial；Result、Session、Trial ID 跨套件唯一性均 PASS，重複 0。跨帳號混淆、已持久化 Trial 遺失、重複獎勵及正常遊戲誤標中斷均 0。
- 原始行為、全部衍生 Trial 與所有權／Session／Task 關聯逐筆讀回一致。推薦重試不重寫已驗證原稿；永久獎勵 receipt 在顯示去重清單移除後仍有效。
- 單元／整合回歸：124 suites、1086 tests、4 snapshots PASS。正式建置、資源引用、256.52 MiB 部署產物檢查 PASS；不是已部署。
- 本機真實 RLS 4 項正負向、錯誤事件計數相容與負數控制、終態／衝突／心跳回歸均 PASS。84 個受保護檔案與基準一致。

機器證據：`artifacts/p0-concurrency/final-verification.json`、`real-database-matrix.json`、三份 `actual-ui*-matrix.json`、`rls-after.json`、`error-event-count-compatibility.json`、`terminal-state-after.json`、`jest-final-full.json`、`protected-protocols.json`。保留原始 FAIL／before 證據，不將其改標 PASS。

<!-- P0_RESULTS_END -->

Native Auth 為既有 Windows 適配的 v2.197.0 工具，PostgreSQL 17.11、PostgREST 16.5，loopback、全新 database、真實普通 JWT。不是原裝整套 Supabase；Kong、Storage、Realtime 與正式硬體／平台容量未驗等價。RLS 正負向與 PostgreSQL statement_timeout 另有真實資料庫證據。

故障分類：HTTP 401／403／409／429／5xx 為明示代理注入；API 1／3／5／10 秒延遲作用在首筆結果寫入；真實 browser transport timeout 為延遲超過 20 秒後取消請求。資料庫故障為隔離 trigger 回傳 57014，另以實際 pg_sleep 與 statement_timeout 驗證 PostgreSQL 取消。IDB 故障為原生交易路徑中注入 put 失敗，不宣稱實體磁碟配額耗盡。

合成 acquisition 矩陣的 24 Trial 僅為傳輸資料，不是正式評測題數。實際六遊戲 UI 另使用既有 drivers、原畫面與 handler；時間與 Audio ended 由測試控制，不代表實體媒體／裝置驗收。

## 正式環境與尚未解除的風險

1. **正式 Schema／RLS／實際兩裝置事件 BLOCKED**：沒有獨立標準 Supabase 測試專案與最新正式 catalog／事件 trace。既有兩份 RLS SQL 及新增的錯誤事件計數相容草稿只套用本次新隔離 DB；正式沒有 DDL、資料測試寫入或清除。若正式仍有同一 error_count 上限，PM 的多錯誤事件結果仍會被拒收；原稿會保留待同步，但必須先完成正式 catalog 核對及安全的相容處理，才能宣稱解除該阻擋。
2. **Android／iPad 實機 BLOCKED**：獨立 Browser Context 代表儲存隔離，不能冒充實機或正式服務併發。
3. **真正 IDB 配額耗盡及歷史 Service Worker BLOCKED**：未清除使用者快取、資料或未上傳紀錄。
4. 原始 immutable 版本與衝突保守保留，沒有新增 raw GC，長期離線容量仍有限。
5. 本機故障停止的正式局須由地圖重新開始，沒有把隱藏期間的計時視為可繼續的有效評測。
6. 原生測試程序曾以 Windows `0xC0000409` 結束；未把未完成的 20 人負載列為 PASS。改用各負載獨立程序、分檔證據及 watchdog 後重跑，最終以彙整證據為準。

## 回滾與發布

本輪尚未發布。保留工作樹、測試證據及 `.tmp/p0-concurrency` 的合成 fixture；不得將私有設定、測試 JWT、`.env`、瀏覽器 profile、使用者既有 `.gitignore` 與無關素材加入提交。

測試完成後，已依執行檔、連接埠與 cluster 身分核對，僅停止本輪自建的 PostgreSQL／Auth／PostgREST。三個連接埠已關閉，合成資料與證據保留；沒有停止使用者其他程序。證據 `fixture-stop.json`。

若日後發布後需要回復 UI，保留本版 IDB reader、終態保護、原始同步及獨立推薦工作 reader；既有基準版雖識別 IDB v1，卻不處理新 metadata 推薦工作，不宜直接整包降版。優先修補程式並保留所有 raw／Outbox／History／recovery／receipt。不得降版刪庫、清空 Web Storage、把 Trial 塞回 localStorage，或移除 RLS 防護作為回滾。

本機採用的 RLS 關聯限制不應為恢復可用性而放寬。正式套用須先確認最新 catalog 與既有關聯是否一致；既有 guarded SQL 遇到不一致資料會拒絕，不會自行修寫或刪除研究資料。

錯誤事件計數草稿也不能藉由截斷錯誤數或刪除資料回滾；一旦已有合法 error_count>total_trials 的結果，重新加回舊上限會失敗。應保留原值及非負約束，以相容程式處理。此草稿限本輪 native fixture 身分，未準備或執行正式版 migration。

## 官方參考

[React StrictMode](https://react.dev/reference/react/StrictMode) 說明開發期 Effect 重播；[Playwright isolation](https://playwright.dev/docs/browser-contexts) 說明獨立 Context；[Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser) 說明 server user 驗證；[PostgREST errors](https://docs.postgrest.org/en/v13/references/errors.html) 說明 HTTP 與 PostgreSQL 錯誤碼需分別記錄。版本與實測差異以本輪機器證據為準。
