# P0 儲存架構與資料清冊

## 修改前後

舊版以全域 Web Storage 結果別名供同步讀者使用，帳號切換時複製整份歷史並移除原鍵。新版將耐久資料放在 `ef-game:results:v1` IndexedDB；原始字串使用 SHA-256 定址並共用 payload reference，帳號／孩童／結果 ID 建立邏輯隔離。帳號切換先立即清空讀取投影並撤銷可讀狀態，再載入新帳號索引，不複製整份 Web Storage 歷史。

`resultStore.js` 管理交易、完成事件與提交後驗證。`resultStorageRuntime.js` 管理遷移、帳號 generation、分頁識別、同步讀取投影與有序寫入。既有 game storage adapters 接入新儲存；獨立遊戲測試模式仍使用其原有測試記憶體，不接觸正式 acquisition。

同步讀取投影不是保存證明。Outbox 交易完成前，完成畫面由 `ResultStorageBoundary` 隱藏並顯示保存狀態；成就、獎勵及統一顯示快取排在 acquisition 之後。失敗工作保留順序，後續進度不會越過失敗的 acquisition 交易提交。後端拒絕寫入時不改用記憶體宣稱保存成功。

## 儲存分層

| 類別／舊 key | 新儲存位置與用途 | 原始 Trial | 保留／清理原則 |
|---|---|---|---|
| `efGameResultOutbox:` | IDB `outbox`、`pending` 共用原始 payload | 完整 | 雲端完整驗證與必要推薦更新後才移除待傳索引 |
| 測驗中／中斷紀錄 | IDB `pending`、`interrupted` | 完整 | 不按顯示上限刪除；關閉後恢復最後已提交 checkpoint |
| `efGameResults` | IDB `history` 每個 resultId 一筆；保留原 200 筆顯示上限 | 完整 | 顯示上限不截斷研究來源 |
| `result:`、各遊戲 TestResult／TrainingResult／latest | IDB `mirrors` 的索引與共用 payload | 依原格式完整 | 同字串共用 payload；較舊投影不取代較新結果 |
| `efGameResultMirrorArchive:` | IDB `recovery` 與遷移索引 | 原字串完整 | 未驗證與未知歸屬不自動清理 |
| `efGameResultMirrorConflict:` | IDB `recovery`，標記 conflict | 原字串完整 | 不覆蓋、不自動刪除 |
| 進度、完成旗標、推薦指派、經濟／徽章 | IDB 帳號／孩童相關 mirrors | 通常無；舊版可能內嵌歷史 | 排在 acquisition 保存後；不作為唯一研究來源 |
| 當前孩童／個案、分頁狀態 | IDB 分頁索引；sessionStorage 僅留小型 tab index | 無 | 不借用前一分頁／帳號的授權 |
| 設定、聲音偏好、服務網址 | 保留既有少量 Web Storage 設定 | 無 | 不擴大為 Trial 儲存；不清除其他專案設定 |
| Auth | 既有 Supabase SDK 專案命名鍵 | 無 | 不改登入協定，不將 token 放入診斷 |
| 圖片、影片、音效 | 靜態檔案與原有 HTTP cache；Cache Storage 僅限靜態用途 | 無 | 本次不引入 Service Worker 或媒體離線下載 |
| 可重建摘要 | IDB `displayCache` | 禁止存 Trial | 僅 cloudVerified 摘要可用 LRU；100 筆／256 KiB |

另有 `migration`、`metadata`、`payloads`。結果 metadata 包含 resultId、sessionId、gameResultId、ownerId、childId、syncStatus、schemaVersion、updatedAt；舊資料不確定的欄位維持 null，不虛構 ID。

## 帳號與孩童隔離

- Outbox 與結果投影只返回目前 owner；登出後不載入上一個 owner。
- 未知擁有者不因目前登入者而自動綁定，也不自動上傳。
- 帳號 generation 在非同步載入前撤銷舊視圖；過期工作不能安裝到另一帳號。
- 當前孩童選擇按分頁區分；遊戲別名按 child scope 區分。Web Lock 避免複製分頁借用相同 tab ID；沒有 Web Locks 時使用新分頁識別，優先避免混用。
- 正式測驗以 begin 時的 metadata 固定歸屬；訓練使用 `useResultAcquisitionIdentity`。不更動 Trial 欄位、題目、評分或 UCB1 計算。
- 六項訓練在原本產生 Trial 的位置提交同一份 Trial 的 checkpoint，結束時沿用同一 resultId／behavioral IDs；中斷以最後已提交 checkpoint 恢復。心跳不呼叫評分或發獎。BFCache pagehide 僅 checkpoint，真正離開才標記中斷。
- 已開始的 acquisition 即使帳號切換仍寫入原 owner；新帳號讀取投影不載入它。原頁畫面在帳號邊界遮蔽，重新選擇孩童後才進入新流程。必要推薦指派隨 Outbox 保留。
- 此為應用邏輯隔離，不替代 RLS，也不宣稱路徑形成獨立安全 Origin。

## 雲端同步

保留既有 `saveGameResultToCloud`／research hierarchy 驗證。完成條件含 game result ID、guardian、patient、expected／verified Trial 數、researchHierarchy verified，以及必要 recommendation outcome。條件成立且 revision 仍一致，才在 IDB 同一交易更新 history、移除待傳索引。部分成功、不同 revision、錯誤歸屬或數量不符皆保留來源。

同分頁單一 worker；跨分頁使用 Web Locks，缺少時採 IDB lease。自動重試退避為 30 秒至 5 分鐘；手動重試可立即執行。診斷區分 Web Storage、IndexedDB、權限、遷移、帳號隔離、網路與同步錯誤。

未改變資料的 checkpoint 心跳重用相同 normalized payload，只更新 Outbox revision／updatedAt。實測 1000 Trial、10 次心跳不新增完整 Trial blob；有實際新資料才建立新版本，不靠刪除未驗證來源騰出空間。

## 讀寫來源與保存屬性

逐一來源、key 表達式、讀／寫／移除操作與行號見 `p0-storage-inventory.json`；僅掃描程式，不讀正式資料。修改檔案總表見 `p0-storage-changed-files.json`。

| 類別 | 主要寫入者 → 讀取者 | 已同步／可重建／原始資料 | 重複與期限 |
|---|---|---|---|
| Outbox／pending | resultManager、useTestAttempt、訓練 checkpoint → resultSync | 未驗證前皆不可遺失，不能靠顯示快取重建 | 同內容共用 payload；無 TTL，完整驗證後移除待傳索引 |
| interrupted | recorder／recoverInterruptedResults → 同步 worker、恢復檢查 | 包含最後已提交原始 Trial，非一般快取 | 無自動 TTL；不受 200 筆顯示上限影響 |
| history | 完成、migration、ack → resultManager、家長／醫療結果讀者 | syncStatus 逐筆記錄，原始研究來源保留 | owner＋resultId 一筆索引，與 Outbox 相同字串共用 blob |
| 最新結果／遊戲別名 | 六遊戲、resultManager → 對應 ResultPage、clinicalApi | 原格式可能含完整 Trial，未驗證不得當作可刪快取 | 相同字串共用 blob；不同格式保留，不改 Trial schema |
| 完成狀態／進度 | TestFlowManager、trainingStageProgress、遊戲 → 地圖、入口 | 通常為衍生狀態，不能取代原始 acquisition | 按 owner／child 保存，不刪別人的進度 |
| 帳號／孩童選擇 | ChildSelectPage、activePatientStorage → 入口、遊戲 | 身分索引，授權仍需伺服器驗證 | owner／tab 分開，未知舊索引不綁定目前登入者 |
| legacy archive／conflict | 舊 writers → migration／人工恢復 | 未知、衝突、損毀不可自動刪除 | digest 冪等，保持原字串，無 TTL |
| displayCache | 完整 cloud ack → 可重建摘要索引 | 僅 cloudVerified，無 Trial | 每帳號最多 100 筆／256 KiB，LRU |

未實施原始資料 GC：無引用的舊 payload 版本也保守保留。這避免未驗證資料被誤清理，但不能宣稱 IndexedDB 無限容量或本輪已完成所有舊版本的長期回收。未來回收須另有逐筆雲端完整性證據與受保護 reference 檢查，不能以空間不足擴大刪除。
