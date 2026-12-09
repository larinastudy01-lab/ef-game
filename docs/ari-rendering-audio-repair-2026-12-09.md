# ARI 圖片、音訊與資源就緒修復

日期：2026-12-09，Asia/Taipei。範圍涵蓋 `/test-ari` 的兩份正式評測、STEP 後試玩，以及 `/training-ari` 五種難度。沒有修改 IDE 中的示範影片 HTML 或其他既有未提交工作。

## 確認的缺陷與證據界線

- 正式評測動物使用 `loading="lazy"`，原先只檢查聲音解碼，未等待背景／動物圖片或實際 DOM 圖片的 `decode()`。試玩也直接在 mount 啟動旁白。故障注入證明原架構缺乏阻止未就緒圖片進入試次的機制。修復後的測試會延遲實際圖片解碼，確認沒有提早開始或計入等待時間。
- 日常訓練在每次刺激與重播建立新 Audio；干擾音也另建未經既有按鈕啟用的元素。原先只設定 preload 就播放。這與先前 CBT 的手勢／媒體實例問題具有相同的程式模式；兩者原本不是同一個音訊管理器。本次讓訓練使用 ARI 既有 runtime，不改 CBT 播放器或其流程。
- 整合 ARI runtime 的原生瀏覽器測試另外抓到「快速跳過／下一步，比聲音啟用 Promise 更早完成」的競態：診斷已顯示兩個聲音完成解碼，訓練卻在 `unlocked` 尚未更新時進入 error；稍後才收到 unlocked。`prepare()` 現在等待已發起的啟用結果，新增單元測試固定這個順序。這是修復整合時一併修正的時序問題，不能當作舊訓練程式已證實的根因。
- Chicken 原有兩個 grid 疊圖沒有固有尺寸屬性，圖片高度依賴百分比與自動 grid track 計算，且外層會裁切溢出。改為固定同一 aspect-ratio 容器中的絕對疊圖、提供真實固有尺寸，仍以 opacity 切換嘴型；移除角色舞台的非必要 clipping。保留原有角色寬度、排列、動物 200% 透明留白設計、陰影與嘴型／提示／作答動畫。
- **桌面原始 CSS 未重現「只剩頭頂」**：`before.png`／`before.json` 顯示正常完整 Chicken。因此尺寸約束是預防性修正；不能把 iPad Safari 的 GPU 合成或低記憶體終止宣稱為已確認根因。沒有取得發生問題當下的實機診斷。
- 現行正式站程式沒有註冊新 SW；兩個歷史 worker 已是退役腳本。未發現證據證明 ARI 問題由 SW 造成。本次保留其精確 scope 退役與不清研究資料的策略。

## 實作

`ariImageRuntime` 逐張載入／解碼當前場景所需背景、Chicken、動物及提示圖，驗證 naturalWidth／naturalHeight，最多三次嘗試；重試使用獨立 URL 避免重用失敗回應。對正式／訓練試次另等待實際 DOM 圖片解碼。每次切換只保留當前場景，最多八個圖片參照，離頁取消 callback 並釋放參照。逾時只用於失敗上限，不當作載入成功條件。

每個試次有 `loading → ready → playing → completed`，失敗為 `error`；狀態可從 `data-resource-state` 檢查。背景、兩隻動物和必要聲音就緒後才進入原有 500ms 準備時間；正式 RT 與作答窗仍在 HTMLAudioElement 的實際 `playing` 事件啟動。相鄰試次使用相同的兩個動物素材，預備該素材對已涵蓋當前及下一試次，沒有預載所有任務、所有影片或大型素材。

訓練刺激／重播沿用開始按鈕啟用的同一個元素；原有高難度干擾音使用另一個於相同按鈕啟用的 runtime，保留原音檔、loop 與 0.25 音量。這是原設計需要的重疊聲道。旁白／回饋仍串行，嘴型跟隨實際播放狀態。BGM 原本在任務路由暫停，本次不修改此規則。影片繼續使用原始資源與流程，沒有整批載入影片。

ARI runtime 保留既有播放拒絕分類、有限次尚未出聲的重試及部分播放後禁止自動重播；新增最多六份已載入音訊的記憶體回收，保護正在播放及目前必要的素材。離頁停止元素、移除 src／load、關閉 context、撤銷 Blob URL。CacheStorage 查詢設有失敗上限，私密模式或快取問題可改用網路與記憶體。持久音訊快取仍以 bundler 內容雜湊 URL 分版，不清其他 cache 或 IndexedDB。

## 正式評測與研究資料

- 不改音檔、美術素材、題目、相反動物規則、聲音順序、正式 20 題、訓練 12 題、500ms 準備、5 秒正式作答窗、150ms 預期作答界線、原計分函式或難度設定。
- preflight 失敗不呼叫正式 attempt.begin。試次中異常沿用既有技術中斷邊界；保留已取得的 Trial，另存 `resourceDiagnostics` 或既有 `audioPlaybackFailure`。尚未取得回答的試次不偽造 timeout／錯誤作答，也不重新播放正式刺激。
- 訓練技術中斷保存原始取得資料與診斷；結束時 suspend acquisition，不再由技術失敗建立一份能力成績。正常訓練計分不變。
- 正式背景切換沿用原有技術中斷處理。訓練亦停止倒數／音訊，避免在背景計成漏答；已出聲試次不靠返回前景自動重播。需要重新啟用播放權限時維持明確操作，不要求點 Chicken 才啟動正常旁白。
- 未修改 SQL、RLS、IndexedDB schema、歷史 Trial 或同步 ID。所有測試使用 doubles 或 gameTesting 的虛構記憶體資料，阻擋正式 API 寫入。

**待確認方案，尚未實作評分邏輯：**由研究主持人決定技術中斷場次／試次的分析納入方式。建議用獨立技術狀態標記，原始答案保留；重測另建場次並連結原場次，經核准後才執行。不得自動改分、補零、回放或刪題。排除會改變有效樣本數與缺失分布；重測會增加練習與順序效應；保留在能力統計則可能造成裝置故障偏差。這些決策不屬於本次可靠性修復。

## 修改檔案

| 範圍 | 檔案 |
|---|---|
| 圖片就緒與取消 | `src/utils/ariImageRuntime.js`、`src/utils/useAriResources.js` |
| 正式／訓練／試玩入口 | `src/pages/TestPage_ARI.jsx`、`src/pages/TrainingPage_ARI.jsx`、`src/components/AriPractice.jsx` |
| Chicken 與舞台 | `src/components/AriNarrator.jsx`、`src/styles/AriNarrator.css`、`src/styles/ARIPractice.css`、`src/components/AriPageStyles.jsx` |
| ARI 音訊與診斷 | `src/utils/ariAudioRuntime.js`、`src/utils/ariAudioDiagnostics.js`、`src/utils/ariPracticeAudio.js` |
| 新增故障驗證 | `src/utils/ariImageRuntime.test.js`、`src/pages/ariResourceReliability.test.jsx`、`src/utils/ariAudioRuntime.test.js` |
| 既有流程測試替身 | ARI 四個頁面測試、`AssessmentVersions.test.jsx`、`mockAriAudioRuntime.js`、`mockAriResources.js`；舊流程測試隔離圖片 I/O，真實就緒行為另由專用測試驗證 |
| 可重跑原生瀏覽器測試 | `scripts/ari-resources-browser.cjs`、`scripts/ari-rendering-before.cjs` |

## 驗證

完整回歸執行通過 142 套、1,185 項測試與 4 個快照；後續變更另以 9 套、105 項 ARI／版本流程測試及最後 6 項圖片測試驗證，兩組有重疊，不加總。嚴格 CI build、素材引用、部署大小（256.58 MiB）與 whitespace 檢查通過。原生高難度訓練另完成兩輪、24 個實際刺激，保留原有干擾聲及結果流程。

詳細結果保存在相鄰的 `ari-rendering-audio-verification-2026-12-09.json`。本機完整輸出、失敗重現與截圖在 `artifacts/ari-resources/`。初期測試失敗記錄保留，不以改寫狀態冒充成功；腳本初始化／原音檔總時長超過 30 秒等測試設定問題另行修正，沒有縮短或加速刺激音檔。

```powershell
$env:CI='true'
npm test -- --watchAll=false --runInBand
$env:PUBLIC_URL='/ef-game/site'
$env:GENERATE_SOURCEMAP='false'
npm run build
npm run check:assets
npm run check:deploy
node scripts/ari-resources-browser.cjs
node scripts/ef-stability-browser.cjs
```

| 驗收項目 | 驗證界線 |
|---|---|
| 1. 連續進出 20 次 | 原生桌面瀏覽器兩入口各 20 次；實機 BLOCKED |
| 2. 多輪試次 | 原生正式兩份試卷、兩個畫面方向；計時／訓練所有難度單元回歸 |
| 3. 六種動物與 Chicken | 原圖 alpha 邊界、載入／解碼、容器 clipping 與截圖；Safari GPU BLOCKED |
| 4. 正式聲音／動物對應 | 真實原音檔與原生播放事件、反向作答與結果核對 |
| 5. Chicken 主動語音 | 原生開始按鈕後自動播放；無需點角色 |
| 6. 慢速載入 | 分別延遲圖片與聲音回應，確認沒有提早刺激／作答 |
| 7–8. 圖片／音訊失敗 | HTTP 404、解碼失敗、部分播放、拒絕與離頁取消；有限重試及無能力分數 |
| 9. iPad 直橫向 | Chromium 1024×768／768×1024 為補充證據，實體 iPad BLOCKED |
| 10. Safari 背景／熄屏 | 背景事件單元回歸；實體 Safari、熄屏、硬體靜音恢復 BLOCKED |
| 11. 四台不同帳號 iPad | BLOCKED：未連接四台實體裝置；不以 browser context 冒充實機 |
| 12. 記憶體 | 原生桌面 GC 後 heap 趨勢、route-owned contexts／Blob／音訊回收；iPad 系統記憶體 BLOCKED |
| 13. CBT 語音 | 既有單元與原生自動播放／離頁測試 |
| 14. 六任務正式規則 | 全套 Jest 回歸及受保護規則／計分／素材檔案無 diff |
| 15. 新舊快取 | 原生歷史 worker 更新退役、cache／IDB 保留；受影響 iPad 的原始快取 BLOCKED |

GitHub Pages 的實際 commit、workflow 與網址以 GitHub Actions 及最後交付訊息為準。實體裝置、四帳號與熄屏驗收完成前，不宣稱已完整通過 P0 實機驗收。

發布使用 GitHub 連線；本機 `.git` 中繼資料未改動，工作目錄保留修復內容及原有未提交工作。
