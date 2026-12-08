# 蒐秘蜜 0.1.1：ARI 音訊與多裝置資料可靠性

2026-12-08（Asia/Taipei）。基準版本 `59f85d450cfbd8ad873e8a3b7f4a15c8fc57a5bf`。

本次修復包含 ARI 播放器，以及先前尚未發佈、與本次資料隔離／保存需求直接相關的 P0 修正。沒有修改正式資料庫、歷史研究原稿、六項任務規則、計分、適性難度、UCB1 或 RAG。完整交付檔案見 `ari-audio-changed-files.json`。

## 1. 根因與證據的界線

- 錯誤訊息出自 `src/pages/TestPage_ARI.jsx` 的正式評測畫面。原程式每題在 500ms 計時器內 `new Audio(trial.soundSrc)`，僅設定 `preload="auto"`。`play().catch(fail)`、`onerror` 與 4 秒啟動逾時都進入同一 `fail()`，立即 checkpoint／interrupt；錯誤物件及 MediaError code 被丟棄。沒有必要下載／解碼完成檢查，也未對每個新播放器啟用播放權限。
- 修改前隔離回歸 `ari-audio-before.json` **FAIL**：注入尚未播放的 `NotAllowedError`，實際收到一次 `interrupt("audio_playback_failed")`，確認安全恢復條件尚未區分。
- 原生 Edge 的頁面計時器在無手勢時實際得到 `NotAllowedError`，點擊準備按鈕後能以同一播放器成功播放。沒有以 mocked `play()` 作為這項證據。Playwright `evaluate()` 可能賦予手勢，因此拒絕探測刻意在頁面自己的計時器執行。
- 正式站 pig、sheep、cow、monkey、cat、dog 六個公開素材皆為 HTTP 200、`audio/mp3`，內容 SHA-256 與 repository 原檔一致。這是本次檢查的結果，不能回推四台 iPad 故障當時的連線狀態。
- 正式建置的兩份 ARI 題組各完成 20 題：原生載入／解碼／播放、每頁一個播放器、3 星、零 pageerror。測試環境無 Service Worker 註冊；原始碼亦沒有註冊 Service Worker。未取得實機舊 SW／快取資料，沒有清除任何使用者的瀏覽器資料。
- 四台實體 iPad 當時的 Promise rejection、iPadOS／Safari 版本及媒體錯誤紀錄尚未取得，**實機事件的唯一根因仍為 BLOCKED**。目前證據支持修正啟用、準備、重試與錯誤分類缺口，不能宣稱已證明那兩台 iPad 都因網路或 autoplay 失敗。

多裝置保存方面，原已確認的缺口包括重複 complete 建立新 ID、ACK 後遲到中斷覆蓋完成狀態、推薦更新失敗阻擋原始資料 ACK、儲存失敗時遊戲仍計時，以及不可耐久的獎勵去重。詳見既有 `p0-concurrency-report.md` 的逐項 before／after 證據。StrictMode cleanup 重播是開發期缺口，不能當作正式 iPad 事件根因。

## 2. 修復後程式與流程

原流程：開始／練習 → 每題建立新 Audio → 延遲 play → playing 才起算 RT → 任意拒絕或 4 秒等待 → 一律中斷。

新流程：

1. 「進入遊戲」及「開始挑戰」的原始 click 堆疊直接呼叫 `AudioContext.resume()` 與同一 HTMLAudioElement 的靜音啟用，不先 await。
2. 下載正式題組兩個動物音檔，驗 HTTP／MIME，等待 `decodeAudioData` 完成。必要準備失敗時保留在準備頁，不 begin、不消耗題組輪替、不開始 Trial。
3. 同一 route-owned 播放器依序播放旁白及刺激，透過取消 token／AbortSignal 排除被取代或卸載的非同步工作。任務頁原有 BGM 停用規則保留；正式評測沒有訓練干擾聲。
4. 刺激仍在原有 500ms 前置等待後播放。**RT 仍以 HTMLAudioElement 的 playing 事件為零點**；答題期限、題數、刺激分布、判定、Trial 欄位與計分皆不變。
5. 聲音尚未開始且媒體時間未前進：Abort／Network／啟動 Timeout 最多自動重試 2 次。NotAllowed 不以計時器盲重播，提供最多 2 次重新點擊啟用的機會。播放已開始或媒體時鐘已前進時，禁止當作普通重試。
6. 部分播放錯誤、真正背景切換或持續失敗：取消後續計時，當題只寫入 session 的 `audioPlaybackFailure` 技術資訊，不加入答錯／漏答 Trial，不補題、不產生正式完成成績；已完成 Trial 前綴用既有 recorder 持久化並等待補傳。
7. 日常訓練原有的分級重播、提示及干擾規則保留，沒有把正式評測恢復按鈕加入可正常作答的題目。

音訊快取：記憶體內合併同 URL 的下載／解碼工作，播放使用 Blob URL；CacheStorage `ef-game:ari-audio:v1` 使用建置內容雜湊 URL 作版本鍵，最多 64 個音訊項目，只修剪自己的媒體 cache。快取不可用或額滿時保留記憶體播放能力；不刪除 IndexedDB、其他 cache、Cookie 或待同步結果。離開頁面取消下載及播放、釋放 Blob URL、關閉 decoder context。

## 3. 保存與隔離

保留 owner／child／session／result／trial 關聯與完整讀回驗證。既有 IDB stores 中的 immutable payload、outbox、history、metadata 憑證分工保持；沒有新增正式 DB schema。

- 本機 commit → COMPLETED_LOCAL／PENDING_SYNC；離線或 API 失敗維持原稿，雲端 worker 有冪等重試。
- SYNCING → 全部原始 Trial 與 hierarchy 完整驗證 → SYNCED；推薦更新另有耐久工作，失敗不重寫原稿。
- 真正 IDB 失敗 → STORAGE_FAILED，停止該局、保留原寫入工作並提供重試；雲端失敗／登入失效分開顯示。
- 完成憑證防止完成結果退回 interrupted；同 ID 衝突保留兩稿並回報；獎勵憑證與 economy mirror 同交易，避免重播增幣。公式及推薦演算法沒有變更。

本機 fixture 是真實 PostgreSQL 17.11／PostgREST 16.5／Auth 2.197.0，**不是標準完整 Supabase，也不是正式平台**。它保留先前經隔離驗證的 RLS 關聯限制及錯誤事件計數相容設定；正式平台是否具有相同政策／約束未知，維持 BLOCKED。SQL 草案不會由本次網頁部署執行。

## 4. 診斷

`ariAudioDiagnostics.js` 保存最多 160 個裝置本機技術事件，包含匿名裝置 ID、解析後瀏覽器／OS 版本、session／trial 的匿名別名、刺激 ID、AudioContext 狀態、載入耗時、請求／playing 時間、錯誤名稱、標準化錯誤訊息、MediaError code、HTTP status、重試次數、queued／durable／failed 保存狀態、中斷原因及時間。

錯誤文字採白名單標準化，避免瀏覽器／第三方錯誤字串夾帶 URL、Token 或個資；不保存原始任意錯誤內容、答案、幼兒／帳號識別、密碼或 Token。Session／Trial 別名用於同裝置事件關聯，不是資料庫原始 ID。診斷使用獨立隨機源，不消耗遊戲的 Math.random。診斷儲存失敗不能造成遊戲中斷。

技術中斷畫面提供「下載音訊診斷」；既有儲存資訊也會包含音訊事件。沒有自動上傳診斷。實機重測若仍失敗，請保留當次診斷檔供查核，不清空瀏覽器資料。

## 5. 驗證結果

正式驗收數字由 `artifacts/ari-audio/verification.json` 彙總，下列原始產物可稽核：

- `public-assets.json`：六個正式公開音檔 HTTP／MIME／SHA-256；只讀，零正式 DB 連線。
- `compiled-ui.json`：正式建置、原生音訊 API、兩份題組各 20 題與 3 星；隔離 QA 記憶體、零 API 寫入。
- `concurrency.json`：1／2／4／8／10 個獨立 Browser Context；4 個 Context 三輪。不同帳號登入、同／不同任務、同時音訊與提交、每輪冷／暖快取、單裝置離線與重新登入、1 秒素材延遲、3 秒 API 延遲、真實 DB 故障恢復、IDB 寫入失敗恢復、重複完成／獎勵驗證。API／DB／IDB 故障為隔離注入，成功後均查回真正 DB 的全部 Trial／衍生值／所有權。
- ARI 單元／元件整合測試：啟用與 decode gate、三類安全重試、NotAllowed 手勢恢復、部分播放、逾時上限、遲到 rejection、卸載、背景切換；真實 runtime 搭配原生 API doubles 的兩份題組各 20 題、200ms 合成 RT、100% 正確及 3 星。原本各頁練習／規則測試使用可控媒體 mock，沒有當成實體音訊證據。
- 全專案 Jest、asset check、正式 CI build、部署大小檢查；精確數量以彙總報告為準。
- 普通帳號 JWT 的本機 RLS 正／負向測試通過，跨個案 Session 來源及 Trial 衍生關聯均拒絕。

負載資料使用每結果 24 筆**合成傳輸 fixture**，不代表修改 ARI 的正式 20 題，也不是受試者評測資料。完整正式題組由獨立的 20 題 UI／計分測試驗證。API error rate 包含故意注入的可恢復錯誤，不能當成服務自然故障率。

<!-- ARI_RESULTS_START -->

本次最終結果：Jest **131 suites／1131 tests／4 snapshots PASS**；正式 CI 建置、素材引用及 256.54 MiB 部署檢查 PASS。兩份正式 ARI UI 各 20 題、3 星、原生播放且每頁僅一個 Audio 物件。

本機隔離負載結果：**264 Result、6336 Trial**，跨帳號混淆、持久化 Trial 遺失、Result／Session／Trial ID 重複及重複獎勵皆為 0。每輪冷快取每裝置僅下載 2 個刺激；重建播放器後暖快取下載 0 個；4 Context 已完成三輪。

| Context 數 | 輪數 | API Median / P95 / Maximum（ms） | Timeout | Error rate（含故障注入） |
|---:|---:|---:|---:|---:|
| 1 | 1 | 11 / 414 / 3007 | 0 | 0.485% |
| 2 | 1 | 6 / 354 / 3012 | 0 | 0.246% |
| 4 | 3 | 6 / 377 / 3020 | 0 | 0.124% |
| 8 | 1 | 47 / 364 / 3073 | 0 | 0.062% |
| 10 | 1 | 63 / 393 / 3021 | 0 | 0.050% |

以上 API 指標為 loopback fixture，含刻意注入的 DB 故障；不代表正式平台容量或故障率。實體 iPad／正式平台差異維持 **BLOCKED**。

<!-- ARI_RESULTS_END -->

## 6. PASS／FAIL／BLOCKED 的解讀

修正前有刻意保留的 FAIL，不能改寫為 PASS。修正後本機／瀏覽器／隔離 DB 的 PASS 只適用對應程式碼與環境。

**BLOCKED**：原始四台 iPad 的確切事件根因、實體 iPad Safari／WebKit 的媒體政策與實際出聲、背景返回後 iPad 音訊輸出、正式 Supabase RLS／約束／連線池／限流／伺服器日誌差異。自動化平台不能證明實體喇叭有出聲，也不能替代三輪四台實體 iPad 重測。幼兒行為前導驗證仍未進行。

## 7. 回滾

程式回滾以本次修復提交的反向提交並走原 GitHub Pages workflow；不 reset 使用者工作目錄、不清空 IDB／Web Storage、不刪除尚未上傳的原始資料。新增 metadata 工作與憑證屬既有 store 的加法欄位；若只回滾舊 UI，仍需保留新版 outbox reader／推薦工作 reader，避免舊版忽略待處理工作。資料庫不需要回滾，因為沒有正式 migration。

## 8. 重跑與官方依據

在已建立並核對的本機隔離 fixture 執行（私有測試設定不納入 Git）：

```powershell
node scripts/p0-concurrency-db.cjs restart
node scripts/ari-audio-concurrency.cjs
node scripts/ari-audio-ui.cjs
node scripts/ari-audio-public-assets.cjs
node scripts/p0-concurrency-rls.cjs
```

`ari-audio-ui.cjs` 需要先完成 `PUBLIC_URL=/ef-game/site` 的正式建置。結束後用 `node scripts/p0-concurrency-db.cjs stop` 停止自有 fixture，保留測試資料；測試腳本有 loopback／cluster／資料庫識別檢查，不讀正式 `.env` 做 DB 連線。

[WebKit iOS 媒體手勢規則](https://webkit.org/blog/6784/new-video-policies-for-ios/) 說明 play 必須直接來自使用者操作；[WebKit autoplay 說明](https://webkit.org/blog/7734/auto-play-policy-changes-for-macos/) 說明播放拒絕需處理，且權限可能依播放器元素授予。這些文件支援修復設計，不能代替本次實機證據。
