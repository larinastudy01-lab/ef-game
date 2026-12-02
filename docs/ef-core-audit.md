# EF 核心稽核

日期：2026-12-02（Asia/Taipei）。基準 `main` / `70a233b91283d412a00ba627e9b94e68e34ef067`。
GitHub Pages workflow run 45638866044 成功部署相同 SHA；尚未以正式網站 bundle 核對。
未提交的 `.gitignore`、展示 HTML、demo、demo-video 與影片腳本均為既有工作，不納入修復。
未找到適用的 AGENTS.md。使用 CLI/Jest/Playwright，未使用 Computer Use。

## 修改前流程盤點

| 功能 | 實際來源與狀態 |
|---|---|
| 六項正式評測 | `src/pages/TestPage_{SRT,PM,CBT,DCCS,ARI,LB}.jsx`；`useTestAttempt` 保存逐題快照；各 `*Protocol`、`*AssessmentConfig`、`*Scoring` 定義研究規則 |
| 日常訓練 | `TrainingPage_*.jsx`；GameMenuPage 提供 `level`、`stage` query 及 trainingAssignment |
| 適性難度 | `src/ai/*TrainingAnalyzer.js`，各任務獨立門檻；`aiDifficultyEngine` 是較舊共通建議器，不能替代任務分析器 |
| UCB1 | `onlineRecommendation` → ensure_research_participant RPC → recommendation_decisions → UCBPolicy → decisionLog |
| Reward/pulls | `rewards.calculateReward`，balanced v1；每筆已完成 recommendation_decisions 經 policy.update 重建 counts/values/total |
| 結果與 Trial | resultManager.normalizeGameResult/saveUnifiedResult → resultSync.queueGameResult → database.saveGameResultToCloud → behavioralSync 階層與驗證 |
| 離線待傳 | localStorage `efGameResultOutbox:<resultId>`；每筆 revision；Web Locks 多頁同步；成功驗證階層後才移除 |
| Session | useTestAttempt 的穩定識別；地圖 sessionStorage `ef_game_training_menu_session` 原先未按兒童分開 |
| 星星/地圖 | GameMenuPage 讀 stage key；六項遊戲另有互不一致的 legacy writer；綠黃灰熊掌與 mouse 原素材 |
| AI/RAG | `src/api/clinical-assistant.mjs`、parent-assistant、model-provider；與 UCB1 模組無生成式 API 依賴 |
| DB/schema/RLS | src/lib/database.js；supabase/migrations；本輪不執行 migration 或正式寫入 |

## 修改前發現與重現設計

| ID | 優先 | 步驟與預期 | 原始實作／根因 | 影響 |
|---|---|---|---|---|
| EF-01 | P0 | 注入 QuotaExceededError，應保留待傳且不完成關卡 | PM/CBT/LB/DCCS/SRT 部分先寫進度或吞掉統一儲存失敗；resultManager 先發獎勵後 queue | 假完成、資料風險 |
| EF-02 | P0 | 地圖 PM level 2 完成多題，負荷應固定至關卡結束 | getTrainingMemorySpanPlan 將 minMemory..maxMemory 都放同一關；level 1 當前設定只有 2，不能證明幼兒裝置曾在第一關出現 2..5 | 訓練負荷 |
| EF-03 | P0 | 完成 UCB 推薦後回地圖，應保留已完成 stage 並推薦下一個 | dailyTrainingStages 永遠只替換 index 0；新 decision 可改變已完成 stageId | 推薦與進度 |
| EF-04 | P0 | 本機顯示快取寫入失敗，UCB outcome 仍可重試 | completeActiveRecommendation 在 saveDisplayCache 後，失敗會略過；結果待傳不包含獨立補傳 outcome 閉環 | pulls 停滯 |
| EF-05 | P0 | SRT/ARI 完成後星星準確顯示 | SRT 寫 child 前綴地圖讀未前綴；ARI 無相同 stage writer | 地圖不更新 |
| EF-06 | P0 | 切換兒童/重新開瀏覽器，應隔離並恢復 | map session 只存 sessionStorage；舊 stage keys 無 child；不能只憑警告認定容量根因 | 隔離/恢復 |
| EF-07 | P1 | 灰熊掌不疊鎖頭 | GameMenuPage 明確渲染 emoji 鎖頭及 CSS | 視覺 |
| EF-08 | P1 | 推薦請求逾時可重試 | onlineRecommendation 無逾時；讀最早 1000 筆完成 decision，超過上限會永久漏掉新 pulls | 等待/歷史 |

Console/Network：以上程式碼稽核本身不產生遊戲網路請求；故障注入及瀏覽器紀錄另附，未觀察項不填無錯誤。幼兒實際裝置容量、儲存來源及正式帳號問題為 BLOCKED，不能以合成資料替代。

## 本輪結案狀態

最終 Jest 1042/1042；來源保護 60 檔一致。需求矩陣 PASS 100、FAIL 2、BLOCKED 3、NOT RUN 0。主要修復已落地，整體驗收未全數通過；依使用者最新指示先發布網站，發布狀態以 Pages workflow 與線上核對為準。

詳細根因、步驟、Console／Network 範圍及限制見本目錄七份 ef-* 報告，與 artifacts/ef-core-audit 中本輪重新產生的 JSON、log、截圖。原兒童裝置的容量根因仍 BLOCKED；第一關 2..5 跨度的原實例 NOT REPRODUCED。

補充視覺根因：灰色 WebP 本身含鎖頭，且原容器高度小於實際圖片；已用原素材局部 CSS 合成移除內建圖示，並依實際圖片下緣確認星星位置。

## 交付文件

- [ef-storage-repair.md](ef-storage-repair.md)
- [ef-adaptive-difficulty-audit.md](ef-adaptive-difficulty-audit.md)
- [ef-ucb1-validation.md](ef-ucb1-validation.md)
- [ef-stage-stars-repair.md](ef-stage-stars-repair.md)
- [ef-performance-report.md](ef-performance-report.md)
- [ef-regression-test-report.md](ef-regression-test-report.md)
- [ef-release-notes.md](ef-release-notes.md)
