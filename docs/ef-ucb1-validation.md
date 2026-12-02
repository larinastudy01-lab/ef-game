# UCB1 驗證

更新日期：2026-12-03（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。

原 UCB1 保留：平均 reward + sqrt(2 × ln(total pulls) / arm pulls)。未探索 arm 優先選取，避免除以零；每次完成的 observation 增加一次 pull。balanced reward 的版本與 0～1 尺度不變。沒有新增輪流、隨機、連續推薦限制或人工結果。

修復項目：所有已選任務作為候選；推薦綁定目前未完成 stage；已完成 stage 的識別碼與任務不被下一次推薦改寫；結果 stage／recommendation ID 不符時不能冒領下一關。快取需匹配已授權 participant、候選 task、session 及 stage。跨分頁 Web Locks 與相同請求 Promise 去重，快取持久化後可重開恢復。

Outcome 同時保存於 outbox 的 decision 快照並可重試；重複成功回覆須核對相同 source_result_id，不能重算別次 attempt。歷史以 1000 筆分頁完整 hydration，避免只讀最早 1000 筆；未改為最近 N 筆或遺忘策略。每個 PostgREST 請求 12 秒逾時並中止，auth 等待也會結束；完整流程包含數次請求，不能將單請求期限描述成整體 12 秒 SLA。

任務內難度使用 task-specific 既有 analyzer 的結果，動作邊界只准該 task 的指定等級。這修正舊版以另一 task 的 global difficulty 約束推薦的錯誤；公式與 reward 不變。RAG／OpenAI 不在依賴鏈中。

測試：離線 144 次決策（候選 1／2／3／6，各 36 次）；[逐次分數 JSON](ef-core-evidence/ucb-decisions.json)。adapter 另完成六任務 36 次 outcome、20 個同時請求、超過 1000 筆歷史、失去回覆重試、候選／session／登入失效及重玩綁定驗證。這是推薦 adapter 的模擬 transport。另已執行真實 native DB 整合 28 項，25 PASS／3 FAIL；RLS 跨個案關聯缺口見 database-integration.json。

開發模式 sessionStorage 設定 ef_recommendation_diagnostics=1 才會發送 ef-recommendation-diagnostics 事件，含 session、候選、pulls、平均 reward、bonus、score、選取、資料時間、耗時與 cache=false；不輸出姓名／原始 participant ID，不呈現在幼兒介面。未探索 score 以 null 表示，離線 JSON 則標 untried。快取命中目前不另產生診斷事件；完整 cache telemetry 尚待補足，不能把沒有事件解讀成沒有推薦。
