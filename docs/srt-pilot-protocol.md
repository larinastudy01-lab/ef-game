# SRT 正式評測適齡化規格 — 0.2.0 / 3.0.0-pilot.1

本次基準為 `b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4`。只更動 SRT 正式評測及其有效性判定；日常訓練、試玩設定、其他五項任務、UCB1、RAG、素材、資料庫 Schema 與 RLS 不變。本規格待前導驗證，未完成臨床效度或標準化驗證。

## 修改前確認與參數差異

原始 `srtProtocol.js` 註解及 `TestPage_SRT.jsx` 的排程均以 **刺激起始到下一刺激起始（SOA）** 定義 interval；並非刺激消失後的空白時間（ISI）。原程式為 1,000／3,000 ms SOA，並不是新需求的 2,000／3,000 ms，修改前已回報。

| 項目 | 舊版 2.2.0 | 新版 3.0.0-pilot.1 |
| --- | --- | --- |
| 正式測驗總時間 | 480,000 ms | 480,000 ms |
| 刺激呈現／作答視窗 | 500 ms；首答後立即移除 | 1,200 ms；首答後鎖定，刺激維持到完整視窗結束 |
| 設定 SOA | 隨機 1,000／3,000 ms | 隨機 2,000／3,000 ms |
| 完整呈現後名目 ISI | 500／2,500 ms | 800／1,800 ms |
| 刺激組成 | 每四題三好一壞；組內亂序 | 保留；末組可能因時間結束未呈現完 |
| 題本／金色刺激 | 01 葡萄、02 蘋果；無金色 | 保留 |
| 安全題數上限 | 481 | 241；由最短 SOA 自動推導，並非固定施測題數 |

保留原本區塊交界避免連續壞水果的限制、背景點擊紀錄、首答鎖定、計分公式、點擊音及中性觸及漣漪；首答後的額外實體點擊仍記為原本的背景誤觸，不新增 Trial。不新增判對／判錯語音或刺激動畫。試玩仍使用既有獨立設定，沒有隨正式參數改成 1,200 ms。

## 呈現、計時及有效性

舊流程：準備語音 → 啟動八分鐘 → timer 更新 React state → rAF 起算 → 點擊即移除／500 ms 逾時 → 下一個 SOA。排程 rAF 時未保證圖片已解碼、React 已提交；結束時未對未完成題目作明確分類。

新流程：準備語音與圖片載入／解碼並行 → 兩者成功才建立正式 Attempt／啟動八分鐘 → 提交隱藏刺激 DOM → rAF 確認圖片完整後顯示並以 `performance.now()` 起算 → 首答記錄、鎖定重複答題 → 1,200 ms 結束呈現／確認有效性 → 按起始時刻排定下一題。持久化所用時間會從剩餘視窗及 SOA 扣除，避免延長設定時間。

`requestAnimationFrame` 加 DOM 可見性是瀏覽器的呈現時間代理，**不能證明實體面板的光學起訖時間**。圖片原有出現／按壓樣式保留。實際 SOA 包含下一次 rAF 的一個畫格量化，與設定值分別保存。

- 首答仍只接受一次，RT 仍為 `Math.round(performance.now() - onset)`。超出 `[onset, onset + 1,200)` 的點擊不作答；拒絕前題時間戳及跨題手勢。pointer capture 只記錄手勢所屬題號，不寫入答案或增加作答監聽器。
- 開始呈現時保存 `pending_window`，已作答但尚未取得完整視窗者也維持此狀態，完整呈現後才成為 `valid`。
- 剩餘不足 1,200 ms 時不啟動新題；排程到提交期間才不足者記為未呈現，不計漏答。八分鐘邊界上已完整取得 1,200 ms 的題目正常結算；未取得者保存 `truncated_at_deadline`，不納入計分。
- 未解碼／未呈現、背景切換、正式視窗內超過 100 ms 的連續 rAF 空缺，或到期執行明顯延遲，保存技術狀態；中斷保留先前有效 Trial，Session 為 interrupted、completed=false，無正式完成分數。100 ms 是本版工程保護門檻，仍需 iPad 前導確認，並非幼兒表現門檻。
- 技術無效紀錄：`action=technicalInvalid`、`isCorrect=null`、`timeout=false`、`missed=false`、`completed=false`；若曾有首答，保存在 `observedResponse`。不重播、不替題、不改寫歷史 Trial。

## 既有欄位與新資料

全部沿用 Result payload、task snapshot 及 Trial raw_data／taskSpecificMetadata 的 JSON 保存；無 SQL migration，無正式資料寫入。

| 需求欄位 | 實作欄位 |
| --- | --- |
| assessment_protocol_version | `protocolVersion`、`protocol.version`（逐題也記錄 protocolVersion） |
| stimulus_duration_ms | 既有 `visibleTimeMs` |
| response_window_ms | `responseWindowMs` |
| stimulus_onset_interval_ms | 設定集合 `protocol.stimulusIntervalsMs`；該題到下一題的設定 `nextStimulusIntervalMs`；前題到本題的實際間隔 `stimulusIntervalMs` |
| actual_stimulus_onset | 沿用 `stimulusOnsetMs`，不另外建立同義起始欄位 |
| actual_stimulus_offset | `stimulusOffsetMs`；未呈現為 null |
| trial_validity | `trialValidity` |

起訖值為同一頁面 `performance.now()` 的單調毫秒，並非 UTC；Result 原有 startedAt／finishedAt 保留。`protocol.validationStatus=pending_pilot_validation`。醫療端既有「施測版本／作答上限」顯示本版與 1,200 ms；比較器拒絕不同版本／視窗的直接分數比較。研究端既有版本分組將 2.2.0 與 3.0.0-pilot.1 分開，來源不明舊版不推定為新版。舊紀錄不重新計算、不修改。

## 驗證及限制

最終結果：136 組／1,159 項 Jest、4 個快照、最後 SRT 回歸 87 項、API 33 項及 RAG 79 項均 PASS；正式建置、素材及部署結構檢查 PASS。最後四帳號資料庫核對 4 筆 Result／765 筆 Trial，跨帳號混淆及重複 Session／Result／Trial ID 均為 0。版本仍為本機工作目錄，尚未發布至正式網站。

最終機器報告：`artifacts/srt-pilot/verification.json`；詳細瀏覽器／資料庫證據：`browser-database.json`；訓練保護：`protected-training.json`；修改清單：`docs/srt-pilot-changed-files.json`。

| 驗證 | 環境／範圍 | 結果 |
| --- | --- | --- |
| 題本 01／02、1,200 ms、2／3秒 SOA、四題比例、RT、重複／過期／跨題手勢、八分鐘及最後視窗規則 | Jest 合成時鐘／DOM | 以最終報告為準 |
| 圖片載入／解碼、重試、逾時、取消；渲染／背景／掉幀技術中斷 | 單元及頁面整合 | 以最終報告為準 |
| 中性觸及回饋開／關 | 同刺激、作答時間、完整八分鐘；Trial／RT／計分／星星一致 | 以最終報告為準 |
| 日常訓練一致 | 基準版與新版五級設定；500 組種子刺激、間隔選擇、80 筆訓練計分比較；35 檔案雜湊 | PASS |
| 四個獨立 UI Context | 實際 SRT／試玩元件及原生圖片，Playwright 合成時鐘；旁白明確使用 mock，非音訊驗證 | PASS；詳見最終瀏覽器報告 |
| 四個不同帳號同時補傳及醫療端查核 | 另外四個獨立 Context；真實本機 PostgreSQL／Auth／PostgREST，全部為合成帳號 | PASS；核對原始欄位、Trial／Session／Result ID 及所有權 |
| 實體四台 iPad 並行 | 無法操作實體裝置 | BLOCKED |
| 正式 Supabase 平台差異、正式帳號醫療端實測 | 僅有本機隔離環境授權；正式資料不作測試寫入 | BLOCKED |
| 臨床效度、標準化與幼兒行為影響 | 本次工程測試未涵蓋 | BLOCKED／待前導驗證 |

實體前導步驟：四台 iPad 使用隔離測試帳號，在相同 Wi-Fi 同時完成 SRT（01／02 各兩台），記錄裝置／Safari 版本；至少三輪，包含冷／暖快取與回到背景的技術中斷。查核刺激錄影、有效呈現時間／完整視窗、觸控 RT、pending／synced、逐題有效性及醫療端版本顯示。前後對照日常訓練。正式平台前導需另有隔離專案與安全帳號，不使用正式幼兒紀錄。

Lint：本次正式程式與新測試七個檔案無錯誤或警告。既有回歸測試檔的完整 ESLint 檢查仍有基準版已存在的 88 個錯誤及 1 個警告，逐規則計數沒有增加；本次未擴大為既有測試風格重構。詳見 `artifacts/srt-pilot/lint.json`。Jest 測試通過與既有 lint 問題分開回報。

## 回滾與上線前檢查

無資料庫 migration／rollback；保留所有原始結果及待同步資料。回滾時以本次檔案清單產生反向程式修改，重新建置部署；不要 reset 整個工作目錄。已產生的 3.0.0-pilot.1 結果仍保留版本，不改標為 2.2.0，也不覆蓋或重算歷史資料。

上線前確認：最終測試／建置／素材與部署結構 PASS、訓練保護 PASS、版本分組及原始時間欄位往返 PASS；實體 iPad 與前導尚未驗證的項目須保持揭露。本報告沒有將自動化時鐘驗證當成實體裝置或臨床驗證。

## 參考文獻核對

- [How attention factors into executive function in preschool children (2023)](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2023.1146101/full)，方法 2.4.1／2.4.2：觸控 CPT 每刺激 1,200 ms、ITI 750 ms；其目標比例及總長度與本次設計不同。
- [Socioeconomic status and neural processing of a go/no-go task in preschoolers (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6969333/)，方法 2.3.1：刺激 750 ms，空白仍可作答 500 ms，另有 200～300 ms ITI；Go／No-Go 為 75／25%。

本次 1,200 ms 視窗與 2,000／3,000 ms SOA 是使用者指定、參考文獻的適齡化設計，並非複製任一標準化測驗。
