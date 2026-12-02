# 修復版本與放行狀態

日期：2026-12-02（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。本輪為修復審查版，未發布正式網站。

審查識別：0.1.0-ef-core-audit.20261202.1（未改 package.json，未建立正式 release）。本機工作分支 main，基準 commit 如上；修復審查分支為 fix/ef-core-audit-20261202，實際修復 commit 以該分支 HEAD 為準，基準 SHA 不是修復版 SHA。正式 main 尚未更新，沒有 deploy、正式 migration、RLS 或正式資料清理。既有 .gitignore、展示 HTML／demo／影片腳本未納入本輪修改。

## 變更

- 先保存研究結果再完成關卡／發獎；容量不足可重試並阻止更多遊戲。
- 保存失敗重試補齊歷史與獎勵；雲端先確認時保留 synced 標記。DCCS 最後一題保存失敗維持鎖定，SRT 保留實際 trainingLevel。
- 以兒童和 stage 隔離星星、進度、session 與已確定的推薦指派。
- 地圖 PM／CBT 每關固定負荷，下一關使用各任務既有適性結果；其他必要規則轉換保留。
- UCB 套用下一未完成 stage，修正快取、outcome 重試、歷史 1000 筆截斷及重玩冒領。
- 保留原森林／角色／三色熊掌／三顆星／手指，移除鎖頭，修復手機溢出。
- 顯示快取減少序列化與重複深拷貝；不藉刪研究資料換容量。

修改清單見 [changed-files.json](ef-core-evidence/changed-files.json)；重要既有檔差異見 [tracked-source.diff](ef-core-evidence/tracked-source.diff)。新增檔完整內容位於工作區，diff 不包含未追蹤檔。

## 已知限制與部署計畫

原裝置容量根因、真實 RLS、正式 schema 相符性、跨裝置恢復與完整多人資料庫負載尚待隔離驗收。六款完成／refresh／重玩閉環已在根路徑及 Pages 路徑執行，範圍見回歸報告；途中 Trial checkpoint 仍未全面保證。LocalStorage 無法保存的記憶體重試快照不得關閉頁面；小型容量探測不保證任意大結果可寫入。未做 IndexedDB 全面遷移或模糊舊資料自動歸戶。

P0 BLOCKED 不得部署。解除方式：提供可丟棄測試專案／本機 Supabase、必要 guardian 和 clinician 憑證與資源聲明，以既有 P0 工具驗證讀寫、唯一約束及 RLS，再完成原裝置與跨裝置驗收。不得拿正式憑證代替。使用者已授權修復與更新；修復先保存於審查分支／草稿 PR，該分支不觸發僅監聽 main 的 Pages 部署。全部必要驗收通過後，再依已授權的更新範圍發布。

## 回復

本輪沒有資料庫異動。若回復前端程式，先備份 outbox 與新增進度／指派 key，保留全部未傳研究資料；只還原本輪來源檔，不能 reset/clean 整個使用者工作區，不能移除既有展示或影片工作。新 outbox recommendation 屬附加本機 metadata，舊版仍能讀取 result；回復會失去新 outcome 補傳能力，需維護者先確認待傳狀態。
