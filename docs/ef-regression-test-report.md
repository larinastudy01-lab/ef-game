# 回歸測試報告

日期：2026-12-02（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。本輪為修復審查版，未發布正式網站。

## 實際執行統計

| 工具 | Total | Executed | PASS | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| 基準完整 Jest | 914 | 914 | 914 | 0 | 0 | 0 |
| 最終完整 Jest | 1035 | 1035 | 1035 | 0 | 0 | 0 |
| API | 33 | 33 | 33 | 0 | 0 | 0 |
| RAG | 79 | 79 | 79 | 0 | 0 | 0 |
| 隔離防護工具 | 40 | 40 | 40 | 0 | 0 | 0 |
| 本次需求驗收矩陣（與上方不可相加） | 105 | 100 | 100 | 0 | 5 | 0 |

PASS 的範圍以矩陣 scope 為準。元件／mock 不能視為真實 PostgreSQL 或完整端到端通過。每項遊戲的 14 個要求均列在 [完整 CSV](ef-core-evidence/acceptance-matrix.csv)、[JSON](ef-core-evidence/acceptance-matrix.json)；所有 Jest 個案另見 jest-cases.json。未做的情境保持 NOT RUN，沒有沿用歷史 PASS。

可隨審查分支分享的合成證據位於 docs/ef-core-evidence；Jest JSON 僅保留計數、相對檔案路徑與個案狀態，省略原始 console 內容。完整本機輸出仍在 artifacts/ef-core-audit，不將使用者環境檔或真實研究資料加入版控。

初次全套在修改同時執行，不能當乾淨基準，已捨棄。後以基準來源另建目錄重跑得到 914/914。中途一次全套出現 AppAudio 的新增 lazy guard 冷載入逾時；音樂測試已像其他 guard 一樣隔離 mock，route guard 另有專用測試。最新全套以上方結果為準，早期 960 項 JSON 保留供追溯。瀏覽器測試工具另修正影片 ended 後未等待 React phase 更新的測試競爭。

## 主要證據

- PM：瀏覽器實玩兩題、固定 2 個物件、1 筆 outbox／2 筆 Trial、該關星等、回圖及 refresh；真實 quota 錯誤不改待傳內容。persistent profile 重開結果以 browser-after.json 為準。
- PM／CBT：五級地圖固定負荷新增元件案例；正式評測與獨立訓練舊跨度測試保留。
- UCB：144 次離線決策及 adapter 36 次，候選、cold-start、history 分頁、retry、session／stage 綁定。
- 三種解析度：熊掌色／每關 3 星／星在下方／移除鎖頭／橫向溢出檢查。
- 保存：queue 失敗不發幣、不中斷資料關聯；既有補傳、revision、帳號隔離測試重新執行。
- 接續新增 54 個六任務共用保存整合案例：實際 resultManager、resultSync、progress、achievement、economy 串接；只替換遠端資料庫／登入／推薦邊界。驗證離線、重啟同步服務、失敗及部分確認保留原字串、重複發獎防護、0 星重玩、未完成、queue／reward／cache 故障、換帳號與 outcome 重試。這些輸入為合成結果，不等同六款遊戲全程 E2E。
- 六款遊戲另補全對／部分錯／全錯與保存失敗元件案例；LB 未走完的錯誤路線維持 interrupted。SRT 執行原 hard 全時長；CBT 首次錯誤依既有規則立即結束該題，未更動規則以配合測試。
- 六款單任務 Edge profile 逐一執行推薦服務 503、錯誤提示、重試成功、路由進入與尚未作答頁面的 reload；[瀏覽器證據](ef-core-evidence/browser-recovery.json)。未作答頁 reload 不代表途中 Trial checkpoint 恢復。
- 補足六款完整遊戲閉環：在原根路徑及 GitHub Pages 的 /ef-game 路徑，各執行實際 UI 作答→結束→回圖→重新整理→重玩已完成關→再次保存→重新整理。每項兩個不同 resultId、兩筆完整待傳結果、只有一關完成投影；原關星等由最新 attempt 更新，下一關未被冒領。證據：[根路徑](ef-core-evidence/browser-games.json)、[Pages 路徑](ef-core-evidence/browser-pages-games.json)。使用 Playwright 加速時鐘及模擬 audio playing/ended 事件；不直接寫入完成結果。SRT 入門依原 180 秒結束，三題作答後剩餘刺激保留原 pendingTrial；沒有改為三題停止。
- 發布候選另以 CI=true、PUBLIC_URL=/ef-game、停用 source map 建置，與既有 Pages workflow 的嚴格檢查一致。這是本機候選建置，未執行 deploy job。
- 正式評測：61 個受保護來源檔等價；Trial／Game Result 正規化結構未改，僅 outbox entry 增加 recommendation 本機快照。

## 阻擋與放行

實際執行隔離整合測試，防護於任何 HTTP 前拒絕：缺少 DISPOSABLE_TEST_PROJECT 聲明、隔離 URL、guardian／clinician 憑證；PATH 無 Docker 與 Supabase CLI。見 isolated-integration.log。最終 Jest 使用 loopback 合成 Supabase 設定，並以 preload 阻擋 HTTP(S)／fetch，請求統計見 jest-network-guard.jsonl；瀏覽器外部請求全部攔截。未取得正式 DB audit log，不能聲稱已對全庫作零污染 SQL 查核。

P0 仍有 BLOCKED，正式部署不放行。矩陣目前的 NOT RUN 數以表格為準；已完成的遊戲閉環不能替代真實資料庫、跨裝置登入、途中 checkpoint 或原裝置盤點驗收。

## 重跑指令

~~~powershell
$env:CI='true'
node scripts/ef-core-audit.cjs --guarded-tests
npm run test:api
npm run test:rag
npm run check:assets
npm run build
npm run check:deploy
node scripts/ef-core-audit.cjs
node scripts/ef-core-browser-audit.cjs --before
node scripts/ef-core-browser-audit.cjs
node scripts/ef-core-browser-audit.cjs --concurrency
node scripts/ef-core-browser-audit.cjs --recovery
node scripts/ef-core-browser-audit.cjs --games
# 另建 CI=true / PUBLIC_URL=/ef-game 候選 build 後：
$env:EF_CORE_AUDIT_BASE_PATH='/ef-game'
$env:EF_CORE_AUDIT_BUILD_DIR='.tmp/ef-core-pages-build'
node scripts/ef-core-browser-audit.cjs --games
node scripts/ef-core-report.cjs
~~~

基準來源與 baseline-build 的建立方式記在 scripts/ef-core-audit.cjs --baseline 及本輪命令紀錄；使用目前已安裝的 Edge 與既有隔離 playwright-core，未增加應用套件。新環境可先以 npm install --prefix .tmp/ef-core-browser-tools --no-save --package-lock=false playwright-core@1.65.1 安裝隔離測試工具。Playwright 全部使用新 QA profile 與攔截 transport。
