# P0 儲存測試結果

所有測試只寫入 localhost 全新合成 profile、mock 或隔離單元測試。正式 Supabase 測試寫入為 0。**實體裝置、實際 IDB 配額耗盡及歷史 Service Worker 驗證仍為 BLOCKED**，不能以桌面測試代替實體平板。使用者在收到上述限制回報後再次授權發布；發布檢核見 `p0-storage-release-checklist.md`。

## 建置與既有回歸

| 項目 | 結果 | 證據 |
|---|---|---|
| 最終完整 Jest | PASS：121 suites、1065 tests、4 snapshots | artifacts/p0-storage/jest-final-full.json |
| 心跳去重後的儲存回歸 | PASS：5 suites、52 tests；另由兩個真實引擎驗證 10 次心跳不新增完整 Trial blob | artifacts/p0-storage/jest-final-storage.json、browser-after-*.json |
| CI production build，PUBLIC_URL=/ef-game/site | PASS | .tmp/p0-storage-build-final.log |
| check:assets | PASS | .tmp/p0-storage-assets.log |
| check:deploy | PASS：256.52 MiB，無禁用路徑、source maps、超大檔案或 LFS pointer | .tmp/p0-storage-deploy.log |

Jest 保留既有同步 fixture 的 legacy backend；新版 IDB 交易、migration、視圖與隔離另由真實 Chrome／Edge 覆蓋，不能只由 Jest 推論新版儲存已驗證。

## A／B／C／D 案例

主要證據：artifacts/p0-storage/browser-after-edge.json、browser-after-chrome.json。每個斷言與條件見 JSON 與 scripts/p0-storage-browser-cases.cjs。

| 案例 | 結果 | 驗證內容 |
|---|---|---|
| A01–A02 | PASS | 初始化、登出隱藏、重載耐久結果；完整 build 首頁另測 |
| A03–A04 | PASS | 真正填滿原生 localStorage，舊封存重現失敗；新版仍可遷移及保存，其他專案字串不變 |
| A05 | PASS | 真正填滿 sessionStorage，由 IDB 投影恢復，不複製整份結果到滿額區 |
| A06 | PASS（故障處理）；實體耗盡 BLOCKED | 原生 payload put 後注入 QuotaExceededError，native transaction 整筆 abort，解除後同 ID 重試 |
| A07 | PASS | 真實 opaque-origin sandbox 禁止儲存，分類 StoragePermissionDenied |
| A08 | PASS | 六遊戲 × 兩模式、12 acquisitions、12000 Trial；完整 mock ack 後數量一致，另一帳號不可見 |
| A09–A10 | PASS | 損毀來源保留，舊 JSON exact bytes／Trial 遷移、冪等重跑，未知 owner 不認領 |
| B01–B04 | PASS | 登入、登出、A→B→A，立即撤銷舊投影並恢復原帳號 |
| B05–B06 | PASS | 真實 popup 複製 sessionStorage、tab lease ID 分離、同時切換；選擇與結果視圖獨立 |
| B07 | PASS | migration 注入 quota 失敗，原 JSON 不變、B 看不到 A；重試各自恢復 |
| B08–B10 | PASS | 家長／孩童界線；換孩童或帳號後原 acquisition 仍存原 owner，未知歸屬不綁定 |
| C01／C04／C07／C08 | PASS | 提交後 exact JSON＋Trial 計數驗證，重跑無重複 recovery |
| C02／C05 | PASS | 搬移 60 筆途中關頁，兩頁恢復，60 個穩定 ID、完整 Trial 字串 |
| C03 | PASS（原生交易＋故障注入） | migration transaction rollback，原來源保留、再重試 |
| C06／C09／C10 | PASS | 衝突與損毀保留，舊封存不覆蓋新結果，其他專案不變 |
| D01–D03 | PASS（隔離 cloud contract） | 正常 ack、離線保留、online event 自動重試，沒有正式 DB 請求 |
| D04–D07 | PASS（隔離 cloud contract） | 暫時離線、partial hierarchy、Trial mismatch、錯誤 owner、重複 flush 保留同 ID |
| D08–D10 | PASS（隔離 contract＋真實關頁） | 上傳 promise 未回覆時關頁；換帳號後舊 ack 不刪原 Outbox，重登恢復，完整驗證才移除待傳索引 |
| 容量管理 | PASS | cloudVerified 摘要 100 筆／256 KiB LRU；未傳 raw、未驗證摘要及另一 owner 不刪 |

真正 IndexedDB 配額耗盡 **BLOCKED**：安裝的 Chromium 引擎回報 CDP overrideActive=true、quota=0，仍接受大型 entropy 寫入。不能將回報當作實際強制配額。證據 indexeddb-quota-probe.json；另一個 quota 例外測試明確為故障注入。方法依 [官方 Storage 協定](https://chromedevtools.github.io/devtools-protocol/tot/Storage/#method-overrideQuotaForOrigin)。

## E：六遊戲實際 UI

使用 production build、真實按鈕 handler、原規則與時限；測試時鐘加速，Audio ended 與雲端使用隔離替身。PM／CBT 正式評測使用正常 timeout 停止條件；SRT 保留 8 分鐘流程，未縮短規格。

| 遊戲 | Edge 正式／訓練完成、結果、重載 Trial | Chrome 正式／訓練完成、結果、重載 Trial | Edge／Chrome 正式＋訓練關閉恢復 |
|---|---|---|---|
| SRT | PASS | PASS | PASS |
| PM | PASS | PASS | PASS |
| CBT | PASS | PASS | PASS |
| DCCS | PASS | PASS | PASS |
| ARI | PASS | PASS | PASS |
| LB | PASS | PASS | PASS |

證據位於 artifacts/p0-storage/：games-edge.json、games-chrome.json、games-formal-edge.json、games-formal-chrome.json、games-interrupted-edge.json、games-interrupted-chrome.json、games-interrupted-formal-edge.json、games-interrupted-formal-chrome.json。

完成流程確認 Outbox、owner／child、Trial 非空，點詳細結果再重載比對 Trial；中斷流程在至少一筆 Trial 提交後真正關頁，重開比對 resultId、Trial 全內容與 interrupted。每遊戲兩模式的同步與帳號隔離由 12000 Trial 批次補驗證。UI 刻意讓雲端 503，確認未傳來源保留。

完整雲端階層由既有 behavioral sync Jest 與隔離 contract 斷言覆蓋；未提供測試專案憑證，不宣稱已對實際 Supabase 做端到端測試，也沒有使用正式研究資料。

## F：首頁與相容性

| 項目 | 結果 | 證據／限制 |
|---|---|---|
| 正常首頁無警告／管理診斷 | PASS | home-edge.json、home-chrome.json，fresh／full-local／full-session alerts=0 |
| 保存失敗仍警示 | PASS | IndexedDB SecurityError 注入有正確訊息；opaque sandbox 另測真實政策拒絕 |
| Windows Edge／Chrome | PASS（上述範圍） | 已安裝的真實 executable，非手機模擬 |
| /ef-game/site basename／部署結構 | PASS（本機同路徑） | production build、check:deploy；正式發布另核對 Actions 與 version.json，不以本機結果代替 |
| Android Chrome 實機 | BLOCKED | 沒有連接可用的隔離實體裝置 |
| iPad Safari 實機 | BLOCKED | 沒有連接可用的隔離實體裝置 |
| 舊 Service Worker 更新 | BLOCKED | repo 未註冊 SW，未提供歷史 worker／受影響裝置；未清除或 unregister 使用者快取，不能推論裝置沒有歷史 worker |

## 重跑與限制

瀏覽器稽核需另外安裝 `playwright-core`，不加入應用程式的 package／lockfile：`npm install --prefix .tmp/p0-storage-tools --no-save --package-lock=false playwright-core`。專用 loader 也可沿用本機既有的隔離工具目錄；不依賴未提交的影片工具 helper。腳本使用已安裝的 Windows Chrome／Edge executable，未安裝的實機瀏覽器不得視為通過。

先完成 production build，不要與讀取 build 的 UI audit 同時建置。PowerShell 請用 $env: 設定 CI=true、GENERATE_SOURCEMAP=false、PUBLIC_URL=/ef-game/site。

1. node scripts/p0-storage-browser-audit.cjs：舊根因重現。
2. 同指令加 --after：新版 Edge 儲存／遷移／隔離；加 --chrome 更換引擎。
3. node scripts/p0-storage-home-audit.cjs：production 首頁；加 --chrome。
4. node scripts/p0-storage-games-audit.cjs：六訓練完成；加 --formal 測正式、--interrupt 測關閉恢復、--chrome 更換引擎。
5. CI=true NODE_OPTIONS=--require=./scripts/ef-core-test-network-guard.cjs npm test -- --watchAll=false --runInBand：既有測試，外部寫入由網路 guard 阻擋。

過程曾有 harness charset、虛擬時間不足、建置同步讀檔，以及測試模式額外計時器、legacy mock 參數不一致的失敗；已修正並重跑。最終以相應 JSON 最後一次結果為準，不用早期 PASS 取代後續失敗。

原始 payload 版本保守保留，沒有擅自 GC。本輪降低重複別名及帳號封存的浪費，不能保證離線無限累積不耗盡容量。缺少 Web Locks 時使用 IDB lease，新的 tab ID 可能需要重選孩童，其實機 UX 仍屬 Safari 驗收。
