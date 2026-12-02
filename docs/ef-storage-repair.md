# 本機儲存與資料完整性

更新日期：2026-12-03（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。

## 根因與重現範圍

原警告由 resultSync 的 storageFailures 觸發，依 QuotaExceededError／SecurityError／其他錯誤區分；cache、outbox 與帳號 mirror 的風險不同。原裝置的確切錯誤來源、佔用 key、資料筆數與瀏覽器版本尚未取得，因此原實例為 BLOCKED，不能宣稱已清除容量根因。

全新 QA 瀏覽器已實際填滿 LocalStorage，觸發 QuotaExceededError；保存原待傳資料逐字相同並阻止下一關。StorageManager 回報 quota 約 10 GiB、usage 0，與 LocalStorage 已滿並存，不能用 origin estimate 代替 Web Storage 的實際寫入結果。詳見 [瀏覽器證據](ef-core-evidence/browser-after.json)。

## 已修復

- saveUnifiedResult 先 durable queue，才發放獎勵與更新關卡；PM/CBT/DCCS/LB/SRT/ARI 的完成入口均先執行統一保存。PM/ARI 不再吞錯後繼續寫完成旗標。
- 接續稽核修復：outbox 寫入失敗的重試接回完整保存，不再漏掉歷史、獎勵與完成效果；若結果已 durable 而獎勵寫入失敗，重試只補尚未完成的效果，保留穩定 result／behavioral IDs。雲端先驗證成功時，其 synced 狀態仍傳入補寫的顯示快取。一般顯示快取重試不重複發獎。
- DCCS 最後一題保存失敗時維持作答鎖定，避免重新開啟同題並追加 Trial；SRT 統一結果明確保存 trainingLevel，讓關卡投影保留選定級別。
- 進度依 child + stage 保存小型投影，含 task、difficulty、stars、resultId、level、完成時間；stage ID 已包含地圖 session。0 星不自動補成 1 星，重玩沿用既有「最近一次」寫法，不累加。
- outbox 仍使用穩定 resultId、behavioral IDs、revision、原帳號綁定及 Web Locks。舊回覆不能移除新快照。
- 保存 active recommendation 快照至待傳 entry，讓顯示快取失敗／重新開啟後仍能補傳 outcome；outcome 失敗保留研究結果，成功驗證階層後才移除 outbox。
- 背景失敗採 30 秒起、最高 5 分鐘退避；手動 flush 可立即重試。退避狀態目前在記憶體，重新開啟後會重設；原始待傳內容仍持久保存。
- 開始訓練前作小型可讀回容量探測。寫入失敗顯示成人重試及資料保留提示；遊戲保持掛載，避免丟失記憶體中的失敗快照。
- 去除重複的整份序列化與 O(n²) 歷史去重；PM 新關卡索引不再新增整份 Trial 副本。舊索引、舊 alias 與未上傳資料不清理。移除 CBT 原先未驗證雲端就刪 alias 的程式。
- 成人可查閱純彙總容量、key 群組、IndexedDB／Cache／Service Worker 數量；不輸出 key 名稱、個資或答案。

## 接續稽核重現與修復

| 問題 | 重現、實際結果與修復證據 |
|---|---|
| outbox 配額失敗後只重試 queue | 對六任務完成輸入攔截 outbox setItem 丟出 QuotaExceededError，解除後執行 retryResultStorage。修復前研究佇列與進度存在，結果歷史為空、獎勵未補；[紅燈紀錄](ef-core-evidence/persistence-red.log) 六例失敗。修復後重入同筆完整保存，resultId／behavioral IDs 不變，歷史與獎勵完整且不重複。 |
| durable queue 後獎勵儲存失敗 | 只對該兒童 economy key 注入配額失敗，研究結果仍 durable。原 retry 只補顯示快取，獎勵為 0；[紅燈紀錄](ef-core-evidence/reward-red.log) 六例失敗。修復後只補未完成效果，雲端先確認時也保留 synced 狀態。未更動原 reward 金額或公式。 |
| DCCS 最後作答保存失敗後重新解鎖 | 元件最後完成入口丟出 QuotaExceededError；原程式先解除 isLocked，讓相同最後題重新接受答案。現在僅下一題存在時才解鎖；故障後雙按鈕維持 disabled，完整 Trial 數不增加、沒有完成旗標。最新完整 Jest 含此案例。 |

以上均在隔離測試中重現，沒有操作原裝置或連線正式服務；紅燈檔保留作根因證據，最終狀態以最新完整 Jest 為準。SRT 另補 trainingLevel metadata；原先僅 level 可能讓共用進度投影退回 1，此欄位不改施測與計分。

## 儲存盤點與保護

目前研究 outbox 使用 LocalStorage；原始碼未註冊 Service Worker、未建立 Cache Storage 或 IndexedDB 研究資料庫。裝置仍可能留有舊版儲存，須用新增的唯讀診斷確認。本輪未進行 IndexedDB 遷移，未清空任何使用者 Storage，未執行正式資料清理。

小型探測不能保證後續任意大小的完整結果一定放得下；若連最後一次保存都失敗，關閉頁面前的記憶體快照仍不能保證跨當機保存。尚未完成六項訓練每題 checkpoint 的完整瀏覽器中斷矩陣；不能宣稱所有中途訓練 Trial 都已逐題持久化。

## 尚需驗收

取得原裝置不含個資的容量診斷與實際錯誤來源；備份待傳資料後，才能提出有針對性的確認上傳副本清理／遷移方案。真實 Supabase 斷線重連、RLS、跨裝置及資料讀回受隔離環境缺失阻擋。不得要求家長清除瀏覽器資料。
