# EF Forest 全站載入效能稽核

2026-12-03（Asia/Taipei）。正式網址：https://larinastudy01-lab.github.io/ef-game/site/ 。[比較表](performance-before-after.md)／[實測 JSON](performance-test-results.json)。

## 已確認瓶頸

1. **發布來源競爭與舊版建置**：Pages API 回報 build_type=legacy、main 根目錄；同時存在 Actions Pages workflow。根入口轉址到 tracked site/，實際載入 main.7fb0cfaf.js，與 repo d529fe9 上一輪新建置不同。不能用 Actions 成功狀態推論 /site/ 已更新。
2. **深連結失效**：正式 /site/login、/site/clinician-login、/site/child-select 皆 HTTP 404、GitHub 預設錯誤頁、無 app root。nested site/404.html 不會取代根層 fallback。
3. **重複登入與角色查詢**：ResultAccessRoute 用 location.key 重新建立驗證；ChildSelectPage→getMyPatients 又 getUser；ProfessionalWorkspaceProvider 另 getUser；ProtectedRoute 的 INITIAL_SESSION、SIGNED_IN、TOKEN_REFRESHED 每次排程角色查詢。家長結果雙重 route guards 加上資料層再次查詢，固定 API 延遲會累積。原始頁面請求與耗時見 JSON。
4. **全站強制大字型**：App.css 全域 ProjectFont!important，非首頁載入 22,478,944 bytes TTF；正式 HEAD 回應壓縮 Content-Length 11,438,151。字型 font-display:swap 可顯示替代字，但仍競爭圖片與 JS 頻寬。
5. **幼兒頁全頁同步鎖**：所有選擇按鈕等待完整 getMyPatients，錯誤只有 console 警告；返回頁面又重讀。舊 patients alias 也缺少可靠 owner 標記。
6. **訓練入口重複解析歷史**：每一個前置關卡均呼叫 getResultsByChild；改為每次入口驗證讀取一次歷史，關卡判定完全相同。

尚未取得正式登入測試帳號，無法重現原使用者那次 child-select 停等的遠端 Auth／RLS／資料量條件，不能斷言某個 Supabase 呼叫就是該次事故唯一根因。此次修復針對程式碼與隔離量測已證明的重複流程、字型及部署問題。

## 修復與安全條件

- 新增 accessVerification 記憶體共用層：server getUser、完整本人 profile、特定 patient、本人 patients list；合併同時請求，30 秒 TTL，最多 256 entries。授權不寫入 localStorage；本機資料不得當授權。
- 登出／換帳號／USER_UPDATED 清除驗證 generation；晚到的舊請求拒絕，cache key 包含 owner 與 patient。TOKEN_REFRESHED 同帳號只保留尚新鮮的 server 驗證。Patient 變更立即阻擋舊 render，清除不適用 patient cache；明確 route 個案與 canonical 選擇不一致則拒絕。
- ResultAccessRoute 保留整體 10 秒期限；共用遠端階段各有 10 秒期限與 abortSignal。ProtectedRoute 新增 10 秒與重試。getUser 沒有可用 abort API，晚到回應仍以 generation 拒絕。profile／patient RLS 查詢與 mirror 隔離皆保留。
- 權限錯誤仍 fail closed。focus／online 在新鮮驗證期間合併；逾 30 秒重新查詢，避免每個事件重新發 request。
- 幼兒顯示快取改為 efChildrenProfiles:<owner>；舊 mirror 只於帳號隔離完成後讀取，無 owner 的 patients alias 僅遷移 guardian_id 明確符合的列。原 legacy 字串不刪除；合併保留 local-only 幼兒。
- 同步時允許顯示及選擇快取，但選擇仍查 server-verified 個案；新增／刪除等衝突操作維持鎖定。同步失敗提供重新同步，舊帳號回應不得覆寫新帳號。
- getCurrentUser 與 Game Result／Trial 寫入驗證保留原流程；只有讀取 helper 重用驗證。成功新增／更新／刪除幼兒後，清除 patients cache。
- 全站採系統字型，原字型檔與所有圖片、MP3、MP4 bytes 保留。未新增背景或其他遊戲素材 preload；現有 route dynamic imports 保留。
- User Timing ef:access.auth/profile/patient/mirrors/storage-retry/auth-event/focus-online、ef:patients.total/query/first-render、ef:sync.mirror-switch、ef:api.transport 記錄階段成本；不包含帳號、個案 ID、token 或 payload。transport 是收到 response headers 的時間，query measure 才包含回應解析。measure entries 有界。

## 修改檔案與原因

| 檔案 | 原因 |
|---|---|
| src/lib/accessVerification.js、performance.js | 有界、帳號隔離、共用驗證與分階段量測 |
| ResultAccessRoute.jsx、ProtectedRoute.jsx | 安全重用、事件去重、競態拒絕、逾時復原 |
| TrainingAccessRoute.jsx | 每次檢查只解析一次歷史 |
| ChildSelectPage.jsx | 帳號顯示快取、分離首次顯示與同步、衝突操作鎖及錯誤重試 |
| database.js | 讀取重用驗證；成功幼兒變更使快取失效；結果寫入不變 |
| supabaseClient.js、resultSync.js、ProfessionalWorkspaceContext.jsx | transport／mirror 量測、auth 邊界同步、移除重複驗證 |
| ClinicianDashboard.jsx、GameMenuPage.jsx | 共用已驗證本人資料；臨床及地圖原規則保留 |
| App.css | 全站系統字型，避免 22 MB 必要下載 |
| public/index.html | 加入部署 commit meta |
| .github/workflows/deploy-pages.yml、scripts/prepare-pages-artifact.mjs | 唯一 Actions 發布、canonical /site/、根轉址／深連結 fallback、版本與 bundle SHA256 |
| scripts/ef-site-performance.cjs | 可重跑冷／暖 Mock、API、JS、資源及 SPA 返回測試 |
| 新增 accessVerification.test.js、ChildSelectPerformance.test.jsx；更新 route／parent／clinical／database fixtures | 並行、逾時、換帳號、撤權、個案切換、未同步資料與真實 auth event 合約 |

## 回歸證據

全量 121 suites／1061 tests，初跑 1058 PASS、3 FAIL，4 snapshots PASS。3 個 FAIL 來自舊 mock 未提供新增的 server 個案驗證／共用 profile maybeSingle；更新 fixture，沒有放寬實作或刪除斷言。失敗項與相關 18 項重跑全數 PASS；另 route／clinical 20 項 PASS。有效彙總 1061/1061，未解決失敗 0；保留初跑與覆核資料，未把初跑寫成一次全綠。API 33／RAG 79 PASS；資源引用檢查、CI=true production 編譯通過。

原 60 個保護檔案中 59 個逐檔 hash 不變；database.js 只修改讀取共用驗證與幼兒 cache invalidation。getCurrentUser、saveGameResultToCloud、saveBehavioralHierarchyToCloud、repairBehavioralHierarchyFromResultId 的 AST 區塊逐字相同；Trial、Session／Game Result、正式評測與 UCB1 規則未改。RLS／SQL／研究資料未修改。本輪未啟動或寫入正式資料庫，也沒有將歷史隔離 DB 的未解決 RLS 測試宣稱已修好。

## 正式版本一致性與剩餘限制

Actions 以 /ef-game/site 建置，發布 pages-artifact/site，根 index 轉址與根 404 支援深連結。version.json 含 commit、main URL、mainSha256，HTML 同時有 ef-build meta。必須把 Pages build_type 改為 workflow，停用 legacy 來源競爭；部署後以實際 HTML／version／下載 bundle hash 核對，不能只看 workflow success。最新檢查狀態與版本在 JSON production.release；實際公開頁資料在 production.publicAfter（完成部署驗證後補入）。

正式登入後 API P50／P95、真實跨帳號回歸與裝置／跨裝置測試未執行，原因為缺乏獲准帳號；使用者選擇直接上傳。Mock 合成資料與固定延遲不代表 Supabase 正式服務。正式公開頁若仍受 CDN／連線延遲或圖片下載未完成影響，須保留截尾標記，不得宣稱首頁 LCP 已達 2.5 秒。

## 最終部署與公開頁驗收

已發布並實際驗證 commit `6d8fc75fc803ae6d24f46d54812a0f638c6501fa`（[成功流程](https://github.com/larinastudy01-lab/ef-game/actions/runs/46935389973)）。HTML、version.json 與下載主程式 SHA256 一致，Pages 為 workflow，根入口轉至 /site/；5 個深連結均載入同版本 app。

第一次發布因 ONNX Linux CUDA 套件 NuGet 下載 ETIMEDOUT 失敗；已只在靜態 Pages npm ci 設定官方 ONNXRUNTIME_NODE_INSTALL=skip。RAG 程式與依賴版本保留。重跑成功，發布包 254.17 MiB。

公開首頁、家長登入、醫療登入各冷／暖 3 次共 18 個樣本，無 JavaScript 例外，字型請求 0。12 筆 console error 均為登入深連結 document 的 GitHub Pages 404 fallback；實際表單可用，HTTP 狀態仍是 404，未把它寫成全部 console 零錯誤。1 筆樣本的 DOM 圖片尚未完成，相關 LCP 為觀察下限。

首頁冷快取觀察 LCP P50 1480 ms／P95 7788 ms，尚未穩定達 2.5 秒；第一筆 document TTFB 4669 ms，已足以超標。這是沒有登入、沒有 Supabase 查詢的公開頁，因此該筆等待發生於靜態文件／網路傳輸階段；不能指稱是 RLS 或 Auth 的實測故障。

最終安全重跑 48/48 PASS，包含另新增 2 個 owner cache 案例；有效回歸合計 1,063。5 個全量測試網路 guard 程序皆為 0 次未 mock 對外請求。效能樣本對應上述應用程式部署；後續報告提交只更新文件，最新部署版本由 /site/version.json 公開。
