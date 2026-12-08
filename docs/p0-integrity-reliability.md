# 蒐秘蜜 0.1.2｜同步、音訊及醫療端完整性修復

本次基準為已上線的 0.1.1（`c05ce7242cdc4274f84e0c3d28b04eab56609d2a`）。所有自動化寫入均在原有本機隔離 PostgreSQL／Auth／PostgREST fixture，未對正式資料庫測試、改寫歷史紀錄或執行 migration。正式平台日誌與實體 iPad 不在本環境可操作範圍。

## 一、可證實的原因與不能推定的部分

1. `ResultSyncStatus.jsx` 原本先判斷 `initialized`，之後才判斷 `syncing`；因此正在上傳也會顯示「已暫存」。這是可由元件測試重現的顯示缺陷，不能據此推斷雲端故障。
2. `resultSync.js` 原本只在記憶體保存重試時間。重新開頁會遺失退避；未加入 jitter／Retry-After，也未區分永久錯誤。403、資料格式與來源衝突可能反覆觸發上傳。新版將分類、次數、期限與安全錯誤碼寫入既有 IDB metadata，保留不可變原稿。
3. `reliableFetch.js` 原本在 fetch 取得 HTTP 標頭後解除計時器；成功回應的本文傳輸若停滯，就沒有 20 秒上限。新版將實際傳輸的 AbortController 保持至本文讀取完成；不以 Promise.race 留下未取消的寫入。
   另外，已安裝的 PostgREST SDK 會清空用戶端傳輸失敗的 code／name。新版辨識其 HTTP 0／固定逾時訊息為暫時性錯誤；不保存該訊息或 stack，避免反覆逾時被誤歸為永久未知錯誤。
4. `professionalStatus.js` 的「待確認」是完成／題次品質待確認；「來源待確認」是重複來源鍵；「品質檢查通過」是顯示層題次品質檢查。三者原本都不代表雲端完整性。醫療端原本未另外檢查主紀錄的 `syncState` 與 Session／Task／Trial 關聯，且歷史讀取未分頁，可能在主紀錄已建立、階層尚未寫齊時呈現品質通過，或因單次讀取上限遺漏舊資料。
5. 醫療端原本靠 focus／pageshow／visibility 與手動刷新；持續可見時不會定期更新，已開啟的詳情也可能保留舊物件。新版加入可見時每分鐘刷新、online 刷新、同時一個讀取、卸載／帳號切換取消及已選紀錄更新；草稿不被刷新覆蓋。
6. ARI 的原始失敗鏈已於 0.1.1 修復並保留：開始前實際下載／解碼、原始手勢啟用單一播放器、由原生 `playing` 事件開始 RT；播放前有限重試，部分播放失敗不重播計分，技術中斷保留已完成 Trial。本次不再改寫刺激或正式流程，只統一匿名診斷的版本及裝置／Session 對應。

**不能證實**：四台實體 iPad 中兩台失敗的確切 exception、當時 HTTP／資料庫錯誤、共用 Wi-Fi 壅塞、正式 Supabase 方案／限流或 RLS 是否造成事故。沒有當時裝置及伺服器證據，不能宣稱存在共同根因，也不能把本機修復視為已治癒該實機事故。

## 二、提示來源

| 訊息 | 來源／觸發 | 正確解讀 |
|---|---|---|
| 聲音未能播放，本次評測已中斷 | `TestPage_ARI.jsx` 正式音訊技術中斷分支；詳見 0.1.1 音訊報告 | 不可記為幼兒錯答或完整成績 |
| 測驗紀錄已暫存，連線後將自動同步 | `ResultSyncStatus.jsx` 本機尚有未確認資料／離線 | 本機持久化與雲端確認分開 |
| 待確認 | `professionalStatus.js` 題次／完成品質判定 | 不等於同步失敗 |
| 品質檢查通過 | 同上；既有題次顯示品質檢查 | 不等於雲端完整、臨床正常或研究假設成立 |
| 來源待確認 | 同上；來源鍵重複 | 保留原始資料，人工核對，不自動去重 |
| 資料不足 | `professionalFormatters.js`、各既有指標／研究品質頁 | 缺少有效分母或欄位；不補零 |
| 資料異常 | `ClinicianDashboard.jsx` 個案清單的 `danger` 篩選按鈕；另有新增個案表單的年齡／頭像驗證訊息 | 目前 `patientDataStatus` 將來源與品質疑慮列 warning，因此此篩選可能無符合個案；不能解讀成同步失敗或臨床異常 |

## 三、修復前後流程

修復前：遊戲 Trial → 本機不可變原稿 → 背景上傳 → 記憶體退避重試；醫療端讀主紀錄及原始題次品質，未獨立查核雲端完整性。

修復後：

```text
作答／既有 RT → 持久化 checkpoint／完成原稿
  → owner-scoped outbox（穩定 Result／Session／Trial ID、revision）
  → pending → syncing
     ├─ retryable_failed：持久化 exponential backoff＋獨立 jitter＋Retry-After
     ├─ auth_required：保留原稿，驗證登入／Token 更新後恢復
     ├─ permanent_failed：保留原稿，停止自動重試，修復後手動重試
     └─ 主紀錄＋完整階層及原始內容讀回驗證
          → synced／owner-scoped server confirmation
          → 獨立推薦更新工作（失敗不重傳已確認原始階層）

醫療端分頁讀取 main → 讀 Session → Task → Trial ID／來源鍵及題數
  → 獨立雲端完整性狀態＋既有題次品質狀態
  → 未完成／技術中斷／缺漏／未驗證／舊版來源不明保留查看
  → 僅完整性已確認者可進入有效正式評測及跨次比較候選
```

實際 schema 是 `game_results` 主紀錄被 `behavioral_sessions.source_result_id` 引用，再到 `behavioral_task_sessions`、`behavioral_trials`、derivations。現有寫入已依 FK 建立父項，Trial 每批 200；最後主紀錄的 verified 標記在完整讀回後才更新。本次沿用此機制，醫療端不再只憑主紀錄的完成狀態當作正式有效。

本機儲存失敗仍由既有安全邊界暫停；雲端暫時失敗不延後刺激或把遊戲標記 interrupted。正式任務不顯示背景同步控制；家長區顯示四類狀態、本機待同步數及手動重試。無法從伺服器推知其他裝置的未上傳數量。

## 四、隔離與一致性

- 不同帳號以 owner 分區，幼兒、acquisition、Session／Result／Trial 關聯及 revision 比較保留；切換帳號不重新綁定前一帳號原稿。
- 同帳號的不同裝置／分頁可建立不同 attempt；每筆持久化工作只以其 acquisition 身分上傳，沒有共用「目前 Session」資料列互相覆蓋。若登入失效則等待重新驗證，不將網路或權限錯誤當成認知表現。
- 重傳使用穩定識別碼及來源讀回；伺服器已提交但 ACK 遺失仍須再次驗證後才能移除 outbox。獎勵 receipt、原始結果與推薦更新的既有冪等性不變。
- 醫療端原始題次、分數與品質門檻不改；舊版來源不明資料仍可詳細查看及匯出，但不自動宣稱為完整有效正式評測。Excel 與報告另外顯示雲端完整性及技術中斷原因。
- 研究雲端 adapter 對每筆資料提供同步來源資訊；分析入口將未驗證的主紀錄重建備援、未完成及舊版來源列入既有品質待查清單。原始讀取與資料庫紀錄保留，特徵公式、UCB1 與 RAG 架構不變。
- 不使用 Safari BackgroundSync；靠目前頁面的 online／focus／visibility、排程及家長手動重試恢復。
- 匿名診斷僅保留 allowlist：裝置別名、版本、平台版本、Session／Result／Trial／Request 別名、API 路徑類別、狀態、錯誤碼、耗時、佇列／重試數與時間。沒有姓名、帳號、Token、完整 URL、SQL 訊息或作答內容。API 聚合統計在有界記憶體內，沒有新增遠端傳送。

## 五、測試與效能結果

最終數值及來源雜湊以 `artifacts/p0-integrity/verification.json`、`concurrency.json`、`boundaries.json`、`performance-before.json`、`performance-after.json` 為準。各輪失敗調查檔另存，不能當成 PASS。完整測試矩陣與最後部署證據在定稿時附於本節。

<!-- P0_INTEGRITY_RESULTS_START -->
完整 Jest **134 組／1145 項／4 份快照 PASS**；API 33、RAG 79、CI 嚴格建置、素材及部署包檢查 PASS。兩份 ARI 候選 UI 各 20 題、3 星、單一原生播放器，未對正式資料庫寫入。

| Context | 輪數 | 已完整同步的合成紀錄 | 同步成功率 | API Median／P95／Max（ms） | Timeout | Error rate（含注入） |
|---:|---:|---:|---:|---|---:|---:|
| 1 | 1 | 13 | 100% | 6／358／493 | 0 | 0.000% |
| 2 | 1 | 14 | 100% | 10／465／791 | 0 | 0.000% |
| 4 | 3 | 152 | 100% | 6／389／20004 | 4 | 0.348% |
| 8 | 1 | 24 | 100% | 50／392／726 | 0 | 0.000% |
| 10 | 1 | 30 | 100% | 70／427／965 | 0 | 0.000% |
| 20 | 1 | 60 | 100% | 100／859／3138 | 0 | 0.000% |

矩陣 293 筆合成結果／7032 筆 Trial，污染、持久化遺失、重複 Result／Session／Trial／獎勵均 0。刻意 IDB 寫入故障導致的 3 次技術性中斷已保留，沒有偽裝成正式完成；其他正常流程誤標中斷 0。額外驗證 401／403／429、已提交但 ACK 遺失及醫療端 missing_records → verified；未授權幼兒可見 0。

同工作量（4 Context × 3 輪 × 24 題合成資料）比較：API 共 300 → 300 請求；Median 6 → 6 ms，P95 363 → 363 ms。四次 worker 執行的永久 403 請求 4 → 1；本文延遲測試 21013 ms（原先未依期限取消）→ 20016 ms／RequestTimeout。原始資料仍可恢復上傳。

API 表為隔離 proxy 至回應標頭的耗時，包含刻意延遲，並非純 SQL 時間或正式服務容量。PostgreSQL 非同步累計計數器、各 Context Long Task 原始數值另列 performance-before／after.json；不能用單次批次變動宣稱資料庫變快或已證明刺激無延遲。真正實體 iPad／正式平台項目仍為 **BLOCKED**。
<!-- P0_INTEGRITY_RESULTS_END -->

並行測試使用獨立 Context，隔離 Cookie／LocalStorage／SessionStorage／IndexedDB，透過真實 Auth JWT、PostgREST、原生 PostgreSQL RLS 與真實 IndexedDB。每筆 24 題是資料傳輸測試用合成紀錄，**不是正式評測題數，也不是六項完整遊戲 UI 的實機驗收**。HTTP 故障與網路延遲由隔離 proxy 注入，資料庫 57014 為本機資料庫實際拋出；不得混稱正式服務自然故障。

## 六、BLOCKED 與人工四台 iPad 三輪步驟

**BLOCKED**：實體 iPad Safari／WebKit、自動播放政策的實機差異、實際喇叭輸出、背景返回、共用 Wi-Fi 的真實負載；正式 Supabase Auth／RLS／constraint／connection pool／限流／日誌與本機 fixture 的差異；當時個案的真正未上傳狀況及舊紀錄人工來源確認。自動化原生 Edge 音訊與 Context 並行不等同實體 iPad。

1. 先在獨立測試專案建立四個合成家長、四位合成幼兒與有明確授權的測試醫療帳號；不以正式研究幼兒測試性寫入。記下版本、iPadOS／Safari、網路條件及四個匿名裝置代碼。
2. 第 1 輪清除**測試站**音訊快取，四台各自登入不同帳號，使用原始「開始」操作同時進入 ARI 正式模式，確認聲音準備好才開始；核對每次聲音實際出聲及完整正式題數。保留匿名診斷。
3. 第 2 輪暖快取重測；其中一台暫時斷網，其他三台繼續。核對本機完成、待同步數、恢復網路後補傳，以及醫療端刷新後完整性改變。不可清除未上傳紀錄。
4. 第 3 輪四台再測，交錯登入更新、背景／返回前景及不同任務。技術中斷必須保留先前有效題，不重播部分呈現的正式試次計分，不產生正式完成成績。
5. 由隔離資料庫依 Result／Session 關聯查核全部 Trial、來源鍵、計分摘要、無跨帳號污染、無重複結果／Trial／獎勵、無已持久化資料遺失。記錄成功率、median／P95／max、timeout、HTTP／DB 錯誤及中斷原因。三輪四台正常條件全部完成才可簽核實機項目。

## 七、Migration、回滾與部署前檢查

**本次沒有正式資料庫 migration**，沒有 DDL／RLS 變更。新增的是既有 IDB v1 stores 的 metadata 欄位及 owner-scoped 確認時間，不修改原稿／Trial 結構；不需升 IDB schema 或清除資料。現有獨立 recommendation jobs 與 receipt 保留。

回滾以本次程式提交的反向提交／先前已知版本經 GitHub Pages workflow 發佈，不 reset 使用者工作目錄、不刪 IDB／Web Storage、不刪原稿或尚未同步紀錄。0.1.1 會忽略新增退避欄位並恢復舊重試／顯示缺陷；因此若只回滾 UI，應保留新版 outbox reader／retry policy 以繼續處理永久錯誤與 Retry-After。沒有資料庫回滾操作。

部署前逐項檢查：

- [x] 完整 Jest、API、RAG 既有測試及 CI 嚴格建置通過，素材與部署包檢查通過。
- [x] 1／2／4／8／10／20 Context、四 Context 三輪、冷暖快取、HTTP／DB／IDB／重複提交及醫療端補傳前後證據齊全。
- [x] 伺服器已提交／ACK 遺失、Token 更新、帳號切換與完整瀏覽器程序重啟的 pending 原稿均可恢復。
- [x] 六項核心 protocol／計分／RT／適性／UCB1／RAG／素材及 schema 未變，正式資料庫測試寫入 0。
- [ ] 實體 iPad 四台三輪與正式平台驗證：**BLOCKED**，尚未取得實機簽核，不宣稱 P0 事故完全排除。
- [x] 僅 stage 本次清單，保留工作區原有 demo 與 `.gitignore` 變更；版本／CHANGELOG／回滾提交與部署 commit 可追蹤。
- [ ] 上線後唯讀比對 version.json、HTML 指向 JS 及 bundle SHA；不以正式受試者進行測試寫入。

重跑命令請先確認本機 fixture 的 guard，依序執行，避免測試共用故障注入表互相干擾：

```powershell
node scripts/p0-concurrency-db.cjs restart
node scripts/p0-integrity-concurrency.cjs
node scripts/p0-integrity-boundaries.cjs
$env:EF_P0_BASELINE_REF='c05ce7242cdc4274f84e0c3d28b04eab56609d2a'
node scripts/p0-integrity-performance.cjs
Remove-Item Env:EF_P0_BASELINE_REF
node scripts/p0-integrity-performance.cjs
node scripts/p0-concurrency-rls.cjs
node scripts/p0-concurrency-db.cjs stop
```

官方行為依據：[Supabase abortSignal](https://supabase.com/docs/reference/javascript/using-modifiers-abortsignal)、[分頁 range](https://supabase.com/docs/reference/javascript/range)、[PostgREST 錯誤與 Retry-After](https://docs.postgrest.org/en/stable/references/errors.html)、[PostgreSQL 錯誤碼](https://www.postgresql.org/docs/18/errcodes-appendix.html)。程式層的 PASS 不證明音訊回饋對幼兒實際行為無影響。
