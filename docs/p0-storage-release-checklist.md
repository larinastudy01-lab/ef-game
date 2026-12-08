# P0 發布檢核與回復

狀態：**已獲本輪發布授權，沿用既有 GitHub Pages workflow**。2026-12-08 已回報本機修正及下列未完成驗證項目後，使用者再次明確要求更新指定正式網址。本次依該最新指示發布；未完成項目仍為 BLOCKED，不代表完整裝置驗收通過。

| 項目 | 狀態 |
|---|---|
| 原生容量問題重現與程式證據 | PASS |
| production build，/ef-game/site | PASS；check:assets／check:deploy PASS |
| 完整回歸 | PASS：121 suites／1065 tests／4 snapshots；最終來源證據見 jest-final-full.json |
| 遷移與帳號／孩童隔離 | PASS：Chrome／Edge 隔離資料與原生交易測試 |
| desktop 完整 build 首頁 | PASS：fresh、滿額 local／session、真正失敗警示 |
| 六遊戲兩模式完成、結果、Trial、重載、中斷 | PASS：Chrome／Edge 合成資料；媒體與雲端使用隔離替身 |
| 雲端完整性 | PASS：既有 Jest／隔離 contract；未以正式 DB 做端到端驗證 |
| Android Chrome／iPad Safari 實機 | BLOCKED |
| 真正 IndexedDB 配額耗盡 | BLOCKED；交易回滾與分類另以注入測試 |
| 歷史 Service Worker 部署更新 | BLOCKED：缺少舊 worker 與受影響裝置；未清除使用者快取 |
| 正式資料庫測試寫入 | 0；未修改 Schema、RLS |
| 來源／其他專案清理 | 僅確認安全的對應來源；不清空、不刪未知歸屬與其他專案 |
| 長期原始版本回收 | 保守保留；未實作未參照 raw payload GC，不宣稱無限容量 |

## 發布方案

依最新發布授權，只提交 `docs/p0-storage-changed-files.json` 所列修正，推送 `main` 並沿用既有 Pages workflow。發布前核對 49 個來源檔案 SHA-256 與最終測試證據完全一致；遠端基準為 `928a74d9e4447f9cdbd1f66640720a8c4b719994`。保留本輪 evidence；差異不得納入 `.env`、使用者既有 `.gitignore` 修改、其他工作、正式資料或生成的測試 profile。

發布後核對 Actions build／deploy 結果、正式站 `/ef-game/site/version.json` 的完整 commit、HTML 主程式路徑與主程式 SHA-256。正式站只做靜態資源唯讀驗證，不執行正式資料庫測試寫入；本機測試證據不會因發布而改列為實機通過。

## 回復方案

未發布前保留程式與證據，不觸碰正式瀏覽器。已啟用 IDB 的版本不能只退回不認識 IDB 的舊 bundle，否則新紀錄暫時無法顯示／同步。若日後必須回復 UI，需保留同版 IDB reader、migration metadata、Outbox 與安全同步，暫停新 acquisition 入口並發布修正版。不得降版刪庫、清空 browser storage 或把整份歷史塞回接近滿額的 localStorage。

部署結果以本次提交對應的 GitHub Actions 執行紀錄及正式站 `version.json` 為準。既有 `artifacts/p0-storage/verification-summary.json` 保留發布前本機驗證快照，不回寫為完整驗收 PASS。
