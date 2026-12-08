# P0 本機儲存根因與證據

日期：2026-12-08（Asia/Taipei）。本文記錄發布前隔離環境重現結果；後續發布授權與驗證方式見 `p0-storage-release-checklist.md`。

## 已確認的可重現機制

`resultSync.js` 舊版 `switchResultMirrors()` 在帳號邊界執行完整 JSON 的「寫封存、確認、刪來源」，恢復時再做反向搬移。`startResultSync()` 的 `INITIAL_SESSION` 即使沒有登入，也會進入這段流程。容量不足時封存寫入失敗，來源尚在，重試仍需要額外一份容量，所以持續失敗。

`node scripts/p0-storage-browser-audit.cjs` 使用全新、合成資料的 localhost Edge profile，實際填滿原生 localStorage，未 mock 原生容量限制。證據：`artifacts/p0-storage/root-cause-browser.json`。原生儲存約 10,485,734 UTF-16 估計 bytes，其中約 1,000,342 bytes 是結果歷史，其餘為合成的其他專案占用。實際失敗操作為 localStorage `setItem`，類型為 `mirrorArchive`，寫入字串 500,158 字元，例外 `QuotaExceededError`。反覆重試同樣失敗，原始 JSON 完整保留。這是前端機制重現，不是使用者裝置內容的鑑識，也未藉此推論 Supabase 當時的服務狀態。

localStorage、sessionStorage 與整個 Origin 的配額不能混為一談。上述瀏覽器的 `navigator.storage.estimate()` 對 Web Storage 未提供同一個用量數字；診斷因此分別呈現原生字串估計與 Origin estimate。

## 另外確認的資料風險

- `resultManager.js` 同時保存 Outbox、`efGameResults`、通用最新結果、孩童專屬最新結果與 raw legacy aliases；各遊戲還有自己的別名。完整 Trial 因而重複。
- 舊 `ChildSelectPage.jsx` 在新快照確認前刪除來源；遇到 quota 還會刪除其他孩童快照。恢復時也先移除快照。這些刪除順序已改為先確認耐久寫入；其他孩童快照不再被拿來釋放容量。
- 遊戲原本可在結束時重新讀取「目前孩童」。另一分頁選擇孩童時，這不是可靠的 acquisition 身分。新版固定開始時的帳號／孩童 metadata，原始 Trial 內容不變。
- 六項日常訓練原本主要在結束時才寫統一結果，缺少正式測驗已有的逐筆耐久 checkpoint。已接入共用 recorder，保留原有產生 Trial 的位置與原始欄位。
- `larinastudy01-lab.github.io` 下的 `/ef-game/`、`/ef-game/site/`、`/app/` 等路徑屬於同 Origin；路徑不提供獨立的 Web Storage 配額。新結果資料庫使用 EF-Game 專屬名稱，不掃描刪除其他專案資料。

## 證據與邊界

來源操作清冊：`docs/p0-storage-inventory.json`，僅列程式碼 key 表達式、讀寫來源與行號，不包含實際瀏覽器值。

本次沒有讀取使用者正式瀏覽器的研究紀錄，沒有對正式 Supabase 進行測試寫入、刪除、Schema 或 RLS 修改。正式裝置是否同時存在舊版跨分頁競爭、損毀資料或其他專案用量，仍須透過去識別診斷確認，不能將合成重現冒稱為該裝置的完整根因。
