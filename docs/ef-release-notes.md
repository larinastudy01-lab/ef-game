# 修復版本與放行狀態

更新日期：2026-12-03（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。

審查識別：0.1.0-ef-core-audit.20261203.2（未改 package.json，未建立正式 release）。本機工作分支 main，基準 commit 如上；修復審查分支為 fix/ef-core-audit-20261202，實際修復 commit 以該分支 HEAD 為準，基準 SHA 不是修復版 SHA。網站依使用者 2026-12-03 最新指示先發布；正式部署 SHA 與完成狀態以 Pages workflow 及線上核對為準。正式資料庫沒有 migration、RLS 修改或資料清理。既有 .gitignore、展示 HTML／demo／影片腳本未納入本輪修改。

## 變更

- 先保存研究結果再完成關卡／發獎；容量不足可重試並阻止更多遊戲。
- 保存失敗重試補齊歷史與獎勵；雲端先確認時保留 synced 標記。DCCS 最後一題保存失敗維持鎖定，SRT 保留實際 trainingLevel。
- 以兒童和 stage 隔離星星、進度、session 與已確定的推薦指派。
- 地圖 PM／CBT 每關固定負荷，下一關使用各任務既有適性結果；其他必要規則轉換保留。
- UCB 套用下一未完成 stage，修正快取、outcome 重試、歷史 1000 筆截斷及重玩冒領。
- 保留原森林／角色／三色熊掌／三顆星／手指，移除鎖頭，修復手機溢出。
- 顯示快取減少序列化與重複深拷貝；不藉刪研究資料換容量。
- 真實 DB 驗收後，結果同步改用既有 ensure_research_participant RPC；權限、網路與登入錯誤保留待傳，只有 RPC 缺少時使用舊 RLS 路徑。

修改清單見 [changed-files.json](ef-core-evidence/changed-files.json)；重要既有檔差異見 [tracked-source.diff](ef-core-evidence/tracked-source.diff)。新增檔完整內容位於工作區，diff 不包含未追蹤檔。

## 已知限制與部署計畫

原裝置容量根因、正式 schema 相符性、跨裝置恢復與完整多人資料庫負載仍待驗。新建 native DB 真實整合為 25／28 PASS；舊 SSG CHECK 與兩條跨個案關聯 RLS 測試失敗，詳見回歸報告。六款完成／refresh／重玩閉環已在根路徑及 Pages 路徑執行，範圍見回歸報告；途中 Trial checkpoint 仍未全面保證。LocalStorage 無法保存的記憶體重試快照不得關閉頁面；小型容量探測不保證任意大結果可寫入。未做 IndexedDB 全面遷移或模糊舊資料自動歸戶。

原全數 P0 放行條件尚未通過。使用者 2026-12-03 最新明確指示先更新指定正式網址，因此本次先發布網站修復；此授權及未通過項目均留存，不表示資料庫驗收完成。資料庫候選草稿仍須在確認正式 schema 與影響範圍後獨立處理。

## 回復

本輪沒有資料庫異動。若回復前端程式，先備份 outbox 與新增進度／指派 key，保留全部未傳研究資料；只還原本輪來源檔，不能 reset/clean 整個使用者工作區，不能移除既有展示或影片工作。新 outbox recommendation 屬附加本機 metadata，舊版仍能讀取 result；回復會失去新 outcome 補傳能力，需維護者先確認待傳狀態。
