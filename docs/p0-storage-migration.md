# P0 舊資料遷移與恢復

資料庫：`ef-game:results:v1`，schema version 1。入口：`migrateLegacyResultStorage()`。

## 提交流程

1. 在 migration Web Lock 內列出已知 EF keys；缺少 Web Locks 時使用 IDB lease。
2. 讀取原始字串、舊 marker、資料自身歸屬及類型。擁有者矛盾、僅部分可知、泛用 currentChild 等缺乏證據的來源，不套用目前登入者。
3. 以原字串 digest 建立 immutable recovery record；相同來源／內容重試使用相同 ID。
4. 在 transaction 寫入 payload 與相關索引。等待 transaction complete，不只相信某個 put request。
5. 重新讀取提交後原字串，驗證完整字串與 Trial 計數，再記錄 migration verified。
6. 僅已知 owner、可解析、非衝突資料，且原 key 與 owner marker 在驗證後仍相同，才移除對應來源；其餘保留原位置與 recovery。

移除還限於可辨識的 EF result／namespace 來源。currentChild、trainingSettings 等舊泛用名稱可能跨專案撞名，即使複製驗證成功仍保留其 native 來源；用量中的「其他專案」是依已知 key 模式估計，不能精確鑑別所有泛用 key 的專案來源。

原始 JSON 字串保存在 recovery；canonical history／Outbox 參照原內容，不轉換研究 Trial。舊 `efGameResults` 中未具備完整雲端驗證的 normalized acquisition 也建立 pending Outbox，不因已有顯示歷史而漏傳。

## 衝突、中斷與異常

- 損毀、未知 owner、衝突皆保留，不自動認領、覆蓋或清除。
- 較新紀錄不被舊紀錄取代；migration 期間來源被改寫時不刪新值。
- 沒有可信時間的舊資料只能建立尚不存在的索引，不能以本次搬移時間偽裝成較新結果；有時間的 metadata 先正規化時區再比較。
- Transaction abort 不產生成功標記；重開頁面由仍存在的來源及 digest 恢復。
- 已提交尚未刪來源時關閉頁面，重跑不重複建立 recovery。
- 孩童快照共用 payload reference；確認前不刪來源、不刪其他孩童快照；恢復失敗保留快照。
- 收到舊分頁 Web Storage 寫入時合併觸發遷移，不直接當成目前帳號的可見資料。

## 容量與保存承諾

不使用 localStorage.clear／sessionStorage.clear。不同專案 native keys 不刪除。未知、未傳、未完成與未確認衝突資料不參與 LRU。摘要 LRU 與原始 payload 分離。

IndexedDB 也可能拒絕寫入。失敗時保留既有耐久資料與舊來源，阻擋保存成功畫面及未確認進度。瀏覽器拒絕所有耐久寫入時，最新尚未提交操作不能宣稱可在關閉後恢復；必須提示暫停及聯絡管理者，不能用清空來源或記憶體 fallback 掩蓋限制。

## 管理者診斷

`getStorageDiagnostics()` 僅輸出用量、筆數、分類、migration、錯誤代碼與階段；不輸出人物、token、Email、API Key、key 值或 Trial。未知歸屬需人工佐證後獨立恢復，不提供一鍵認領目前帳號。

同一 acquisition 已保存 completed 後，延遲的 checkpoint 或 interrupted recovery 不得將狀態降回未完成。
