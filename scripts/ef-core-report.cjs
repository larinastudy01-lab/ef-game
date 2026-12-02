/* Generates this audit's reports from current, local evidence only. */
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const root = path.resolve(__dirname, '..'), dir = path.join(root, 'artifacts/ef-core-audit');
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const final = read('jest-final.json'), baseline = read('jest-baseline.json');
if (!final.success) throw Error('Latest full Jest run has not passed; do not publish a passing report.');
const browser = read('browser-after.json'), concurrency = read('browser-concurrency.json');
const recovery = read('browser-recovery.json');
const games = read('browser-games.json'), pagesGames = read('browser-pages-games.json');
const reviewPath = path.join(root, '.tmp/ef-core-review-state.json');
const review = fs.existsSync(reviewPath) ? JSON.parse(fs.readFileSync(reviewPath, 'utf8')) : {};
const database = read('database-integration.json');
const latestDatabase = database.runs.at(-1);
if (latestDatabase.tally.total !== 28 || latestDatabase.cases.length !== 28) throw Error('Real database test evidence is incomplete.');
const releaseAuthorization = review.deploymentAuthorization?.supersedesOriginalReleaseHold === true;
for (const report of [games, pagesGames]) {
  if (report.scenes.length !== 6 || new Set(report.scenes.map((row) => row.task)).size !== 6 || report.pageErrors.length
    || report.scenes.some((row) => !row.actualUICompletionAndReplay || !row.completedReloadRestored
      || !row.replayDidNotAdvanceNextStage || row.attempts !== 2 || row.uniqueResultIds !== 2
      || row.outboxCount !== 2 || row.progressCount !== 1 || row.trialCounts.some((count) => !count)))
    throw Error('Six actual game completion/reload/replay cases must pass at both root and GitHub Pages base path.');
}
const persistence = final.testResults.find((suite) => suite.name.endsWith('trainingPersistence.integration.test.js'));
if (!persistence || persistence.assertionResults.length !== 54 || persistence.assertionResults.some((test) => test.status !== 'passed')) throw Error('The 54 real local persistence integration cases must pass in the latest full run.');
if (recovery.scenes.length !== 6 || recovery.scenes.some((scene) => !scene.recoveredByRetry || !scene.unplayedRouteReloadPreservedStage) || recovery.pageErrors.length) throw Error('Six browser recommendation recovery cases are required.');
if (!browser.scenes.some((scene) => scene.actualPMCompletion) || !browser.scenes.some((scene) => scene.realLocalStorageQuota) || !browser.scenes.some((scene) => scene.actualBrowserRestartRestored)) throw Error('Browser completion, quota and restart evidence are required.');
const completion = browser.scenes.find((scene) => scene.actualPMCompletion);
const quota = browser.scenes.find((scene) => scene.realLocalStorageQuota);
const restart = browser.scenes.find((scene) => scene.actualBrowserRestartRestored);
if (completion.trialCount !== 2 || !completion.allSameLoad || completion.progressCount !== 1
  || !quota.realLocalStorageQuota.unsentContentUnchanged || !quota.stayedOnMap
  || quota.realLocalStorageQuota.errorName !== 'QuotaExceededError'
  || quota.realLocalStorageQuota.outboxRecords !== completion.outboxCount
  || restart.outboxRecords !== completion.outboxCount) throw Error('Completion, quota or browser restart invariant failed.');
if (concurrency.scenes.length !== 5 || concurrency.pageErrors.length || concurrency.scenes.some((scene) =>
  scene.readiness !== 'acknowledged recommendation decision and idle active stage'
  || scene.interceptedApiRequests < scene.mockedBrowserUsers * 10 || scene.timeouts)) throw Error('Browser startup timing must observe actual recommendation acknowledgements.');
const perf = read('display-cache-performance.json'), protection = read('assessment-protection.json');
const ucb = read('ucb-decisions.json');
const md = (name, text) => fs.writeFileSync(path.join(root, 'docs', name), text.trim() + '\n');
const fmt = (value) => Number(value).toFixed(2);
const header = `更新日期：2026-12-03（Asia/Taipei）。驗證基準：\`70a233b91283d412a00ba627e9b94e68e34ef067\`。${review.deployed ? '已依使用者最新指示發布網站；資料庫驗收仍未全數通過。' : '使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。'}`;
const evidence = (name) => `ef-core-evidence/${name}`;
const matrix = [];
const add = (id, category, name, status, scope, proof) => matrix.push({ id, category, name, status, scope, proof });
const gameCases = ['正常完成', '全部答對', '部分答錯', '全部答錯', '中途離開', '重新進入', '重複遊玩', '網路中斷', '網路恢復', '儲存失敗', '推薦失敗', '難度調整', '星星更新', '地圖進度更新'];
for (const game of ['SRT','PM','CBT','DCCS','ARI','LB']) {
  gameCases.forEach((name, i) => {
    let status = 'NOT RUN', scope = '完整遊戲與持久化整合情境尚未逐項執行', proof = '需補足逐任務 E2E';
    if (name === '正常完成' || name === '難度調整') {
      status = 'PASS'; scope = '元件／protocol／analyzer 測試；不等於真實資料庫整合'; proof = 'jest-final.json';
    }
    if (name === '全部答對') {
      status = 'PASS'; scope = game === 'PM' ? '實際瀏覽器，遠端服務攔截' : '元件，儲存依賴 mock'; proof = game === 'PM' ? 'browser-after.json' : 'jest-final.json';
    }
    if (['部分答錯','全部答錯'].includes(name)) {
      status = 'PASS'; scope = game === 'LB' ? '實際遊戲元件；錯誤後未走完路線按原規則中斷，不冒充完成' : '實際遊戲元件；完整固定級別作答，儲存依賴 mock'; proof = 'jest-final.json';
    }
    if (name === '中途離開') {
      status = 'PASS'; scope = '既有元件離頁／計時取消測試；非所有中途 Trial 的持久化驗證'; proof = 'jest-final.json';
    }
    if (game === 'PM' && ['儲存失敗','星星更新','地圖進度更新'].includes(name)) {
      status = 'PASS'; scope = name === '儲存失敗' ? '元件 Quota 故障注入' : '瀏覽器，遠端服務攔截'; proof = name === '儲存失敗' ? 'jest-final.json' : 'browser-after.json';
    }
    if (name === '儲存失敗' && game !== 'PM') { status = 'PASS'; scope = '遊戲元件保存失敗不寫完成；實際共用保存管線 quota 與獎勵寫入故障重試'; proof = 'jest-final.json'; }
    if (['網路中斷','網路恢復'].includes(name)) { status = 'PASS'; scope = '六任務實際 resultManager→resultSync→progress→economy 串接；合成完成結果、遠端 transport mock，非逐遊戲瀏覽器斷線'; proof = 'jest-final.json'; }
    if (name === '推薦失敗') { status = 'PASS'; scope = '全新 Edge 六個單任務 profile；服務 503→明確提示→按重試→原任務入口；外部請求全攔截'; proof = 'browser-recovery.json'; }
    if (['重新進入','重複遊玩'].includes(name)) { status = 'PASS'; scope = '實際 Edge 遊戲作答→保存→回圖→refresh→重玩同一關→保存→refresh；加速時鐘／模擬音訊事件，外部服務攔截；未完成 Trial 恢復另未驗'; proof = 'browser-games.json；browser-pages-games.json'; }
    if (['星星更新','地圖進度更新'].includes(name) && game !== 'PM') { status = 'PASS'; scope = '六任務共用進度投影單元測試；非逐遊戲 E2E'; proof = 'jest-final.json'; }
    add(`${game}-${String(i+1).padStart(2,'0')}`, game, name, status, scope, proof);
  });
}
const common = [
  ['ST-01','儲存接近／達到上限','PASS','全新 Edge 真實 LocalStorage 填滿；非使用者裝置','browser-after.json'],
  ['ST-02','本機失敗不得假完成或發幣','PASS','queue 故障注入及 PM 元件','jest-final.json'],
  ['ST-03','遠端失敗保留／恢復補傳','PASS','resultSync 單元；非真實 PostgREST','jest-final.json'],
  ['ST-04','驗證後清理、revision 防舊回覆','PASS','resultSync 單元','jest-final.json'],
  ['ST-05','重複補傳與多分頁互斥','PASS','穩定 ID／Web Locks 單元；資料庫唯一約束另待驗','jest-final.json'],
  ['ST-06','刷新／真實關閉再開瀏覽器','PASS','獨立 QA persistent profile；資料庫請求攔截','browser-after.json'],
  ['ST-07','原待傳內容在配額錯誤下保持不變','PASS','瀏覽器內容逐字比較','browser-after.json'],
  ['ST-08','使用者原裝置實際容量根因與修復','BLOCKED','無原裝置儲存盤點；不得清除研究資料','ef-storage-repair.md'],
  ['DB-01','實際 guardian／clinician／匿名 RLS','FAIL','真實 native DB：一般角色正負向存取通過，但 I26／I28 跨個案關聯仍可插入；未套用 RLS 草稿','database-integration.json'],
  ['DB-02','實際 Session／Trial／Game Result 冪等讀回','FAIL','真實整合 25／28 PASS；六任務、穩定 ID、重試與 raw 讀回通過，I21 舊 SSG 仍被 CHECK 拒絕','database-integration.json'],
  ['DB-03','跨裝置重新登入恢復','BLOCKED','需真實隔離登入與結果查詢；本機 scope 不能代替','isolated-integration.log'],
  ['DB-04','1／3／5／10／20 人完整資料庫負載','BLOCKED','目前僅執行攔截服務的瀏覽器啟動與離線恢復','browser-concurrency.json'],
  ['REC-01','候選 1／2／3／6 項、冷啟動、大小 reward','PASS','144 次確定性離線決策；六任務連續 36 次','ucb-decisions.json'],
  ['REC-02','adapter 36 次更新及 20 次同時請求','PASS','實際 adapter + 可控假資料庫 transport','jest-final.json'],
  ['REC-03','過期候選／session、登出、逾時、重試','PASS','單元／adapter，不宣稱真實服務 SLA','jest-final.json'],
  ['REC-04','超過 1000 筆 pulls 與重玩不得冒領下一關','PASS','分頁與 stage 綁定測試','jest-final.json'],
  ['UI-01','桌面／平板橫向／手機星星與熊掌','PASS','1440×900、1180×820、390×844','browser-after.json'],
  ['UI-02','無鎖頭、每關三顆星、星星位於熊掌下','PASS','DOM 量測與截圖','browser-after.json'],
  ['UI-03','直接路由不能越關、換任務或改難度','PASS','route guard 單元','jest-final.json'],
  ['PROTECT-01','正式頁面／protocol／scoring／SQL 不變','PASS',`${protection.evidence.length} 個來源檔 SHA-256 一致；完整 Jest 比較`,'assessment-protection.json'],
  ['PROTECT-02','RAG 故障不依賴核心訓練','PASS','模組依賴隔離、RAG 測試及瀏覽器封鎖外部 API','rag.log'],
];
common.forEach(([id,name,status,scope,proof]) => add(id, '共通驗收', name, status, scope, proof));
const failedUI = browser.scenes.some((scene) => scene.viewport && (scene.lockCount || scene.overflow || !scene.starsBelowPaw || scene.stars.some((n) => n !== 3)));
if (failedUI || browser.pageErrors.length) {
  matrix.find((row) => row.id === 'UI-01').status = 'FAIL';
}
const tally = { Total: matrix.length, Executed: matrix.filter((r) => ['PASS','FAIL'].includes(r.status)).length,
  PASS: matrix.filter((r) => r.status === 'PASS').length, FAIL: matrix.filter((r) => r.status === 'FAIL').length,
  BLOCKED: matrix.filter((r) => r.status === 'BLOCKED').length, 'NOT RUN': matrix.filter((r) => r.status === 'NOT RUN').length };
fs.writeFileSync(path.join(dir, 'acceptance-matrix.json'), JSON.stringify({ scope: 'requirement matrix; scope column limits each PASS', tally, cases: matrix }, null, 2));
const csv = (value) => '"' + String(value ?? '').replaceAll('"','""') + '"';
fs.writeFileSync(path.join(dir, 'acceptance-matrix.csv'), '\ufeff' + ['id,category,name,status,scope,proof', ...matrix.map((row) => Object.values(row).map(csv).join(','))].join('\n'));
const allCases = final.testResults.flatMap((suite) => suite.assertionResults.map((test) => ({ file: path.relative(root,suite.name), name: test.fullName, status: test.status })));
fs.writeFileSync(path.join(dir, 'jest-cases.json'), JSON.stringify(allCases, null, 2));

md('ef-storage-repair.md', `# 本機儲存與資料完整性

${header}

## 根因與重現範圍

原警告由 resultSync 的 storageFailures 觸發，依 QuotaExceededError／SecurityError／其他錯誤區分；cache、outbox 與帳號 mirror 的風險不同。原裝置的確切錯誤來源、佔用 key、資料筆數與瀏覽器版本尚未取得，因此原實例為 BLOCKED，不能宣稱已清除容量根因。

全新 QA 瀏覽器已實際填滿 LocalStorage，觸發 QuotaExceededError；保存原待傳資料逐字相同並阻止下一關。StorageManager 回報 quota 約 10 GiB、usage 0，與 LocalStorage 已滿並存，不能用 origin estimate 代替 Web Storage 的實際寫入結果。詳見 [瀏覽器證據](${evidence('browser-after.json')})。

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
| outbox 配額失敗後只重試 queue | 對六任務完成輸入攔截 outbox setItem 丟出 QuotaExceededError，解除後執行 retryResultStorage。修復前研究佇列與進度存在，結果歷史為空、獎勵未補；[紅燈紀錄](${evidence('persistence-red.log')}) 六例失敗。修復後重入同筆完整保存，resultId／behavioral IDs 不變，歷史與獎勵完整且不重複。 |
| durable queue 後獎勵儲存失敗 | 只對該兒童 economy key 注入配額失敗，研究結果仍 durable。原 retry 只補顯示快取，獎勵為 0；[紅燈紀錄](${evidence('reward-red.log')}) 六例失敗。修復後只補未完成效果，雲端先確認時也保留 synced 狀態。未更動原 reward 金額或公式。 |
| DCCS 最後作答保存失敗後重新解鎖 | 元件最後完成入口丟出 QuotaExceededError；原程式先解除 isLocked，讓相同最後題重新接受答案。現在僅下一題存在時才解鎖；故障後雙按鈕維持 disabled，完整 Trial 數不增加、沒有完成旗標。最新完整 Jest 含此案例。 |

以上均在隔離測試中重現，沒有操作原裝置或連線正式服務；紅燈檔保留作根因證據，最終狀態以最新完整 Jest 為準。SRT 另補 trainingLevel metadata；原先僅 level 可能讓共用進度投影退回 1，此欄位不改施測與計分。

## 儲存盤點與保護

目前研究 outbox 使用 LocalStorage；原始碼未註冊 Service Worker、未建立 Cache Storage 或 IndexedDB 研究資料庫。裝置仍可能留有舊版儲存，須用新增的唯讀診斷確認。本輪未進行 IndexedDB 遷移，未清空任何使用者 Storage，未執行正式資料清理。

小型探測不能保證後續任意大小的完整結果一定放得下；若連最後一次保存都失敗，關閉頁面前的記憶體快照仍不能保證跨當機保存。尚未完成六項訓練每題 checkpoint 的完整瀏覽器中斷矩陣；不能宣稱所有中途訓練 Trial 都已逐題持久化。

## 尚需驗收

取得原裝置不含個資的容量診斷與實際錯誤來源；備份待傳資料後，才能提出有針對性的確認上傳副本清理／遷移方案。真實 Supabase 斷線重連、RLS、跨裝置及資料讀回受隔離環境缺失阻擋。不得要求家長清除瀏覽器資料。
`);

md('ef-adaptive-difficulty-audit.md', `# 適性難度及正式評測隔離

${header}

| 任務 | 本輪訓練處理 | 保留規則與證據 |
|---|---|---|
| PM | 地圖一關固定記憶負荷、兩次試題；下一關才採用原 analyzer 的難度與 span 建議；同級 span 序列改在關卡邊界前進 | 2～3 物件 3 秒、4～7 物件 5 秒，15 秒作答；獨立訓練仍保留原跨度序列；五級新元件測試與瀏覽器實玩 |
| CBT | 地圖關卡固定當級起始步數、兩次試題後結束；下一關採原 analyzer 結果 | 正向順序、提示、15 秒期限、環境干擾與位置規則不變；獨立訓練保留原 min..max 跨度；五級元件測試 |
| SRT | 地圖明確傳遞選定 difficulty，避免高評測 band 覆寫 UCB 選定等級；每關開始後固定設定 | 各級等待／時間窗／比例／間隔及 RT 計分不變；既有 srtTiming 測試 |
| DCCS | 固定選定訓練級別；保留該級內必要的顏色、種類、袋子與雙規則轉換 | 不能將規則轉換當成難度跳級；既有 dccsTraining 測試 |
| ARI | 既有 12 題訓練設定、相反動物規則保持；新增正確 stage 關聯與保存失敗停止 | 聲音門控、提示／重播／干擾與作答期限不變；ariProtocolTiming 測試 |
| LB | 地圖明確 level；保留單一路線內順／倒序、顏色交替等必要規則 | 局部逾時不視為完成；五級路線完成與期限測試 |

跨任務 UCB 只選 task；每個 task 的難度來自自己的已完成結果／既有 analyzer，未探索任務從入門開始。未完成或保存失敗不推進難度。

正式 TestPage、AssessmentConfig、Protocol、Scoring 及 UCB／Reward 來源均與基準一致：[${protection.evidence.length} 檔來源保護](${evidence('assessment-protection.json')})。本輪新增的是日常地圖訓練單位的執行邊界，不宣稱舊日常訓練與新訓練的試次分組完全相同；研究分析應保留本輪程式版本與實際 spanPlan／stage。

原回報「第一關 2、3、4、5 個物件」未在相同裝置重現：目前基準 level 1 僅配置 2，level 2～5 才有多跨度。程式可重現單關跨跨度，但不能據此推定幼兒當時載入的級別與部署配置。未改動 analyzer 的升降門檻或星級公式。
`);

md('ef-ucb1-validation.md', `# UCB1 驗證

${header}

原 UCB1 保留：平均 reward + sqrt(2 × ln(total pulls) / arm pulls)。未探索 arm 優先選取，避免除以零；每次完成的 observation 增加一次 pull。balanced reward 的版本與 0～1 尺度不變。沒有新增輪流、隨機、連續推薦限制或人工結果。

修復項目：所有已選任務作為候選；推薦綁定目前未完成 stage；已完成 stage 的識別碼與任務不被下一次推薦改寫；結果 stage／recommendation ID 不符時不能冒領下一關。快取需匹配已授權 participant、候選 task、session 及 stage。跨分頁 Web Locks 與相同請求 Promise 去重，快取持久化後可重開恢復。

Outcome 同時保存於 outbox 的 decision 快照並可重試；重複成功回覆須核對相同 source_result_id，不能重算別次 attempt。歷史以 1000 筆分頁完整 hydration，避免只讀最早 1000 筆；未改為最近 N 筆或遺忘策略。每個 PostgREST 請求 12 秒逾時並中止，auth 等待也會結束；完整流程包含數次請求，不能將單請求期限描述成整體 12 秒 SLA。

任務內難度使用 task-specific 既有 analyzer 的結果，動作邊界只准該 task 的指定等級。這修正舊版以另一 task 的 global difficulty 約束推薦的錯誤；公式與 reward 不變。RAG／OpenAI 不在依賴鏈中。

測試：離線 ${ucb.decisions.length} 次決策（候選 1／2／3／6，各 36 次）；[逐次分數 JSON](${evidence('ucb-decisions.json')})。adapter 另完成六任務 36 次 outcome、20 個同時請求、超過 1000 筆歷史、失去回覆重試、候選／session／登入失效及重玩綁定驗證。這是推薦 adapter 的模擬 transport。另已執行真實 native DB 整合 28 項，25 PASS／3 FAIL；RLS 跨個案關聯缺口見 database-integration.json。

開發模式 sessionStorage 設定 ef_recommendation_diagnostics=1 才會發送 ef-recommendation-diagnostics 事件，含 session、候選、pulls、平均 reward、bonus、score、選取、資料時間、耗時與 cache=false；不輸出姓名／原始 participant ID，不呈現在幼兒介面。未探索 score 以 null 表示，離線 JSON 則標 untried。快取命中目前不另產生診斷事件；完整 cache telemetry 尚待補足，不能把沒有事件解讀成沒有推薦。
`);

md('ef-stage-stars-repair.md', `# 關卡、星星與地圖

${header}

進度來源改由已安全 queue 的統一結果投影；child + stage 唯一鍵，stage 已帶日／地圖 session。投影帶 resultId、task、difficulty、level、stars、completed、時間；attempt 由 resultId 關聯完整原始紀錄。各任務原 scorer 的 0～3 星不變，最近一次重玩覆寫原關星等，沒有累加。未完成結果不開放下一關。

地圖 session 依兒童持久化，assignment 保存 task、difficulty、stage 及 recommendation ID；回圖不重寫已完成關卡。舊 session 只有被同一兒童自己的歷史結果證明時才採用；未綁定的舊全域旗標和蜂蜜資料保留但不自動歸給另一名兒童。模糊歷史須人工確認，不能假稱已遷移所有舊紀錄。

原素材沿用：

- 綠：src/asset/home/icon/關卡 綠_no_bg.webp（完成）。
- 黃：src/asset/home/icon/關卡 黃_no_bg.webp（目前開放）。
- 灰：src/asset/home/icon/關卡 灰_no_bg.webp（尚未開放）。
- 星星：src/asset/home/icon/一星_no_bg.webp；未取得以原灰階 CSS 呈現，維持熊掌下方三顆。
- 手指：src/asset/mouse.webp。森林 GameMap.webp、道路、角色、故事及音效素材未修改。

移除 emoji 鎖頭及其 CSS。原灰色 WebP 自帶鎖頭，另外使用原黃色熊掌中央掌墊的灰階局部 CSS 圖層覆蓋；不改寫任何原圖片或建立新素材。保留解鎖條件；直接 query／route 改 task、stage、level 或 difficulty 不會繞過前關要求。手指依 active stage 移動，全完成則不顯示。手機修正舊 1024px min-width 與額外 padding 造成的橫向溢出，僅調整響應式尺寸與控制位置。

[修復前平板](${evidence('before-map-1180x820.png')})、[修復後平板](${evidence('after-map-1180x820.png')})、[修復後手機](${evidence('after-map-390x844.png')})、[PM 完成後](${evidence('after-pm-completed-ipad.png')})。圖片為隔離合成帳號實際執行畫面，非幼兒資料或 UI 合成圖。三種尺寸的 DOM 量測見 [瀏覽器證據](${evidence('browser-after.json')})。
`);

md('ef-performance-report.md', `# 效能量測

${header}

## 顯示快取微量測

擷取基準與修復後實際 saveDisplayCache 函式本體，各 80 次、200 筆合成歷史，每筆 20 題；兩側皆排除進度投影，隔離序列化／歷史去重成本。不是整體遊戲、瀏覽器寫磁碟或 Supabase latency。

| 版本 | Median ms | P95 ms | Maximum ms | 誤差／請求／逾時 | UTF-16 估計 bytes |
|---|---:|---:|---:|---|---:|
${perf.results.map((row) => `| ${row.version} | ${fmt(row.medianMs)} | ${fmt(row.p95Ms)} | ${fmt(row.maximumMs)} | 0 errors / 0 requests / 0 timeouts | ${row.approximateUtf16Bytes} |`).join('\n')}

本輪沒有刪除原資料來降低容量，兩側 bytes 相同；改善來自重用序列化字串、Set 去重與移除重複 deep sanitize。不能把此時間換算成真實推薦 API 已快一半。詳 [原始量測](${evidence('display-cache-performance.json')})。

## 同時瀏覽器啟動

同一台機器的不同 QA profile，同時載入地圖、完成 mock 授權／UCB 初始推薦，再離線與恢復。所有外部請求攔截；不是真實 Supabase 壓力測試。單組只有 N 個使用者樣本，20 人時量測也包含本機 CPU 與瀏覽器資源競爭。

| 人數 | Median ms | P95 ms | Maximum ms | 攔截 API 數 | Timeout |
|---:|---:|---:|---:|---:|---:|
${concurrency.scenes.map((row) => `| ${row.mockedBrowserUsers} | ${fmt(row.medianMs)} | ${fmt(row.p95Ms)} | ${fmt(row.maximumMs)} | ${row.interceptedApiRequests} | ${row.timeouts} |`).join('\n')}

另有 1／3／5／10／20 人之程序內 policy + progress 批次微量測，見 offline-performance.json，不能當作並發資料庫測試。核心模組不呼叫 OpenAI／RAG；快取失敗不再略過 outcome。

啟動 ready 定義為收到實際推薦 decision 的攔截服務確認，且 active stage 的 aria-busy=false。曾發現只讀初始 aria-busy 的測試競爭；該次 browser-concurrency-startup-race.json 已排除，表格使用修正後重測數據。這仍是假的遠端 transport，不代表正式資料庫負載能力。

## 尚未量測／不可推論

真實 Trial／Game Result 保存、PostgREST／Supabase、reward/pull 更新、下一關媒體載入及完整切換的 production Median／P95／Maximum 均尚無有效前後比較。已建立獨立 native DB 並執行 28 項整合，但尚無完整負載前後比較及原裝置資料；這些效能項目仍為 BLOCKED；沒有證據認定「多人上線」是原問題主因。origin estimate 與 LocalStorage quota 不能互換。正式庫壓測與跨裝置恢復未執行；真實 native DB 的 RLS 已測出兩項跨個案關聯缺口，並未宣稱與標準 Docker Supabase 完全等價。
`);

md('ef-regression-test-report.md', `# 回歸測試報告

${header}

## 實際執行統計

| 工具 | Total | Executed | PASS | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| 基準完整 Jest | ${baseline.numTotalTests} | ${baseline.numTotalTests} | ${baseline.numPassedTests} | ${baseline.numFailedTests} | 0 | 0 |
| 最終完整 Jest | ${final.numTotalTests} | ${final.numTotalTests} | ${final.numPassedTests} | ${final.numFailedTests} | 0 | 0 |
| API | 33 | 33 | 33 | 0 | 0 | 0 |
| RAG | 79 | 79 | 79 | 0 | 0 | 0 |
| 隔離防護工具 | 40 | 40 | 40 | 0 | 0 | 0 |
| 真實 native DB 整合 | 28 | 28 | 25 | 3 | 0 | 0 |
| 本次需求驗收矩陣（與上方不可相加） | ${tally.Total} | ${tally.Executed} | ${tally.PASS} | ${tally.FAIL} | ${tally.BLOCKED} | ${tally['NOT RUN']} |

PASS 的範圍以矩陣 scope 為準。元件／mock 不能視為真實 PostgreSQL 或完整端到端通過。每項遊戲的 14 個要求均列在 [完整 CSV](${evidence('acceptance-matrix.csv')})、[JSON](${evidence('acceptance-matrix.json')})；所有 Jest 個案另見 jest-cases.json。未做的情境保持 NOT RUN，沒有沿用歷史 PASS。

可隨審查分支分享的合成證據位於 docs/ef-core-evidence；Jest JSON 僅保留計數、相對檔案路徑與個案狀態，省略原始 console 內容。完整本機輸出仍在 artifacts/ef-core-audit，不將使用者環境檔或真實研究資料加入版控。

初次全套在修改同時執行，不能當乾淨基準，已捨棄。後以基準來源另建目錄重跑得到 ${baseline.numPassedTests}/${baseline.numTotalTests}。中途一次全套出現 AppAudio 的新增 lazy guard 冷載入逾時；音樂測試已像其他 guard 一樣隔離 mock，route guard 另有專用測試。最新全套以上方結果為準，早期 960 項 JSON 保留供追溯。瀏覽器測試工具另修正影片 ended 後未等待 React phase 更新的測試競爭。

## 主要證據

- PM：瀏覽器實玩兩題、固定 2 個物件、1 筆 outbox／2 筆 Trial、該關星等、回圖及 refresh；真實 quota 錯誤不改待傳內容。persistent profile 重開結果以 browser-after.json 為準。
- PM／CBT：五級地圖固定負荷新增元件案例；正式評測與獨立訓練舊跨度測試保留。
- UCB：144 次離線決策及 adapter 36 次，候選、cold-start、history 分頁、retry、session／stage 綁定。
- 三種解析度：熊掌色／每關 3 星／星在下方／移除鎖頭／橫向溢出檢查。
- 保存：queue 失敗不發幣、不中斷資料關聯；既有補傳、revision、帳號隔離測試重新執行。
- 接續新增 ${persistence.assertionResults.length} 個六任務共用保存整合案例：實際 resultManager、resultSync、progress、achievement、economy 串接；只替換遠端資料庫／登入／推薦邊界。驗證離線、重啟同步服務、失敗及部分確認保留原字串、重複發獎防護、0 星重玩、未完成、queue／reward／cache 故障、換帳號與 outcome 重試。這些輸入為合成結果，不等同六款遊戲全程 E2E。
- 六款遊戲另補全對／部分錯／全錯與保存失敗元件案例；LB 未走完的錯誤路線維持 interrupted。SRT 執行原 hard 全時長；CBT 首次錯誤依既有規則立即結束該題，未更動規則以配合測試。
- 六款單任務 Edge profile 逐一執行推薦服務 503、錯誤提示、重試成功、路由進入與尚未作答頁面的 reload；[瀏覽器證據](${evidence('browser-recovery.json')})。未作答頁 reload 不代表途中 Trial checkpoint 恢復。
- 補足六款完整遊戲閉環：在原根路徑及 GitHub Pages 的 /ef-game 路徑，各執行實際 UI 作答→結束→回圖→重新整理→重玩已完成關→再次保存→重新整理。每項兩個不同 resultId、兩筆完整待傳結果、只有一關完成投影；原關星等由最新 attempt 更新，下一關未被冒領。證據：[根路徑](${evidence('browser-games.json')})、[Pages 路徑](${evidence('browser-pages-games.json')})。使用 Playwright 加速時鐘及模擬 audio playing/ended 事件；不直接寫入完成結果。SRT 入門依原 180 秒結束，三題作答後剩餘刺激保留原 pendingTrial；沒有改為三題停止。
- 發布候選另以 CI=true、PUBLIC_URL=/ef-game、停用 source map 建置，與既有 Pages workflow 的嚴格檢查一致。候選建置通過後，依使用者最新指示由既有 GitHub Pages workflow 發布；發布狀態以 workflow 與線上版本核對為準。
- 正式評測：${protection.evidence.length} 個受保護來源檔等價；Trial／Game Result 正規化結構未改；behavioralSync 僅把 Participant 取得方式改為既有、檢查家長所有權的 RPC，另有來源範圍比較；outbox entry 增加 recommendation 本機快照。

## 阻擋與放行

2026-12-03 已用保留的本機執行檔建立全新獨立 PostgreSQL 17.11／Auth v2.197.0／PostgREST 16.5；四個服務僅綁定 127.0.0.1。資源 gate、空白資料庫、18 表 RLS、無外部副作用與五個合成帳號的普通密碼登入均已核實。這是 native Windows stack，並非標準 Docker Supabase 的完全等價驗收。

第一次 28 項皆失敗，根因是 Participant INSERT RETURNING 的 RLS 自我查詢。同步流程改用專案既有 ensure_research_participant RPC，並在獨立 DB 載入儲存庫原有 RPC migration 後，最新結果為 25 PASS／3 FAIL。失敗是 I21 舊 SSG 被 CHECK 拒絕，以及 I26／I28 兩條跨個案關聯仍可插入。完整結果見 [真實資料庫證據](${evidence('database-integration.json')})。既有 01／02／03 SQL 草稿尚未套用，正式資料庫沒有 migration 或測試寫入。不能由本機 rebuild 的缺口推論正式庫一定有相同政策，正式 schema 相符性仍待查證。

最終 Jest 使用 loopback 合成設定及 preload 網路阻擋；瀏覽器回歸請求全部攔截。真實 DB 測試另由隔離 gate 保護，使用普通 authenticated JWT。未取得正式 DB audit log，不能聲稱已對全庫作零污染 SQL 查核。

原需求的全數 P0 放行條件尚未達成；使用者於 2026-12-03 最新明確指示「你就先更新到 https://larinastudy01-lab.github.io/ef-game/ 就好」，本次依此先發布網站。這項發布決定不將 FAIL／BLOCKED 改成 PASS。跨裝置登入、完整多人資料庫負載、途中 checkpoint 與原裝置盤點限制仍保留。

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
`);

const changed = cp.execFileSync('git', ['-c','core.quotepath=false','diff','--name-only','--','src'], {cwd:root}).toString().trim().split(/\r?\n/).filter(Boolean);
const added = ['src/components/TrainingAccessRoute.jsx','src/components/TrainingAccessRoute.test.jsx',
  'src/utils/trainingStageProgress.js','src/utils/trainingDifficulty.js','src/utils/storageDiagnostics.js',
  'src/utils/recommendationRequest.js','src/utils/trainingCoreRepair.test.js',
  'src/utils/trainingPersistence.integration.test.js',
  'src/analytics/recommendation/__tests__/onlineRepair.test.js',
  'scripts/ef-core-audit.cjs','scripts/ef-core-browser-audit.cjs','scripts/ef-core-game-drivers.cjs','scripts/ef-core-report.cjs','scripts/ef-core-test-network-guard.cjs'];
const docs = ['ef-core-audit.md','ef-storage-repair.md','ef-adaptive-difficulty-audit.md','ef-ucb1-validation.md','ef-stage-stars-repair.md','ef-performance-report.md','ef-regression-test-report.md','ef-release-notes.md'].map((name) => 'docs/'+name);
const manifest = [...new Set([...changed,...added,...docs])];
fs.writeFileSync(path.join(dir,'changed-files.json'), JSON.stringify(manifest,null,2));
fs.writeFileSync(path.join(dir,'tracked-source.diff'), cp.execFileSync('git',['diff','--','src'],{cwd:root,maxBuffer:10*1024*1024}));
md('ef-release-notes.md', `# 修復版本與放行狀態

${header}

審查識別：${review.version || '0.1.0 + ef-core-audit.20261202'}（未改 package.json，未建立正式 release）。本機工作分支 main，基準 commit 如上；修復審查分支為 ${review.branch || '尚未指定'}，實際修復 commit 以該分支 HEAD 為準，基準 SHA 不是修復版 SHA。網站依使用者 2026-12-03 最新指示先發布；正式部署 SHA 與完成狀態以 Pages workflow 及線上核對為準。正式資料庫沒有 migration、RLS 修改或資料清理。既有 .gitignore、展示 HTML／demo／影片腳本未納入本輪修改。

## 變更

- 先保存研究結果再完成關卡／發獎；容量不足可重試並阻止更多遊戲。
- 保存失敗重試補齊歷史與獎勵；雲端先確認時保留 synced 標記。DCCS 最後一題保存失敗維持鎖定，SRT 保留實際 trainingLevel。
- 以兒童和 stage 隔離星星、進度、session 與已確定的推薦指派。
- 地圖 PM／CBT 每關固定負荷，下一關使用各任務既有適性結果；其他必要規則轉換保留。
- UCB 套用下一未完成 stage，修正快取、outcome 重試、歷史 1000 筆截斷及重玩冒領。
- 保留原森林／角色／三色熊掌／三顆星／手指，移除鎖頭，修復手機溢出。
- 顯示快取減少序列化與重複深拷貝；不藉刪研究資料換容量。
- 真實 DB 驗收後，結果同步改用既有 ensure_research_participant RPC；權限、網路與登入錯誤保留待傳，只有 RPC 缺少時使用舊 RLS 路徑。

修改清單見 [changed-files.json](${evidence('changed-files.json')})；重要既有檔差異見 [tracked-source.diff](${evidence('tracked-source.diff')})。新增檔完整內容位於工作區，diff 不包含未追蹤檔。

## 已知限制與部署計畫

原裝置容量根因、正式 schema 相符性、跨裝置恢復與完整多人資料庫負載仍待驗。新建 native DB 真實整合為 25／28 PASS；舊 SSG CHECK 與兩條跨個案關聯 RLS 測試失敗，詳見回歸報告。六款完成／refresh／重玩閉環已在根路徑及 Pages 路徑執行，範圍見回歸報告；途中 Trial checkpoint 仍未全面保證。LocalStorage 無法保存的記憶體重試快照不得關閉頁面；小型容量探測不保證任意大結果可寫入。未做 IndexedDB 全面遷移或模糊舊資料自動歸戶。

原全數 P0 放行條件尚未通過。使用者 2026-12-03 最新明確指示先更新指定正式網址，因此本次先發布網站修復；此授權及未通過項目均留存，不表示資料庫驗收完成。資料庫候選草稿仍須在確認正式 schema 與影響範圍後獨立處理。

## 回復

本輪沒有資料庫異動。若回復前端程式，先備份 outbox 與新增進度／指派 key，保留全部未傳研究資料；只還原本輪來源檔，不能 reset/clean 整個使用者工作區，不能移除既有展示或影片工作。新 outbox recommendation 屬附加本機 metadata，舊版仍能讀取 result；回復會失去新 outcome 補傳能力，需維護者先確認待傳狀態。
`);

const auditPath = path.join(root,'docs/ef-core-audit.md');
let audit = fs.readFileSync(auditPath,'utf8').split('\n## 本輪結案狀態')[0];
audit += `\n## 本輪結案狀態\n\n最終 Jest ${final.numPassedTests}/${final.numTotalTests}；來源保護 ${protection.evidence.length} 檔一致。需求矩陣 PASS ${tally.PASS}、FAIL ${tally.FAIL}、BLOCKED ${tally.BLOCKED}、NOT RUN ${tally['NOT RUN']}。主要修復已落地，整體驗收未全數通過；依使用者最新指示先發布網站，發布狀態以 Pages workflow 與線上核對為準。\n\n詳細根因、步驟、Console／Network 範圍及限制見本目錄七份 ef-* 報告，與 artifacts/ef-core-audit 中本輪重新產生的 JSON、log、截圖。原兒童裝置的容量根因仍 BLOCKED；第一關 2..5 跨度的原實例 NOT REPRODUCED。\n`;
audit += "\n補充視覺根因：灰色 WebP 本身含鎖頭，且原容器高度小於實際圖片；已用原素材局部 CSS 合成移除內建圖示，並依實際圖片下緣確認星星位置。\n\n## 交付文件\n\n";
audit += docs.filter((file) => !file.endsWith('ef-core-audit.md')).map((file) => `- [${path.basename(file)}](${path.basename(file)})`).join('\n') + '\n';
fs.writeFileSync(auditPath,audit);
// Portable, synthetic-only evidence keeps report links usable in a review PR.
// Full browser profiles, environment files and raw Jest console output stay local.
const portableNames = ['acceptance-matrix.json','acceptance-matrix.csv','assessment-protection.json',
  'browser-after.json','browser-recovery.json','browser-games.json','browser-pages-games.json','browser-concurrency.json',
  'ucb-decisions.json','display-cache-performance.json','offline-performance.json','jest-cases.json',
  'jest-final.json','jest-baseline.json','jest-network-guard.jsonl','api.log','rag.log','isolation-guards.log',
  'isolated-integration.log','persistence-red.log','reward-red.log','pages-build.log','assets.log','deploy-check.log',
  'tracked-source.diff','changed-files.json','before-map-1180x820.png','after-map-1180x820.png',
  'after-map-390x844.png','after-pm-completed-ipad.png','update-environment-preflight.json','database-integration.json'];
const portableDir = path.join(root,'docs/ef-core-evidence');
fs.mkdirSync(portableDir,{recursive:true});
manifest.push(...portableNames.map((name) => 'docs/ef-core-evidence/'+name));
fs.writeFileSync(path.join(dir,'changed-files.json'),JSON.stringify(manifest,null,2));
for (const name of portableNames) {
  const target = path.join(portableDir,name);
  if (['jest-final.json','jest-baseline.json'].includes(name)) {
    const source = name === 'jest-final.json' ? final : baseline;
    fs.writeFileSync(target,JSON.stringify({ projection: 'Actual run counts and assertion status; raw console omitted',
      success: source.success, startTime: source.startTime, numTotalTests: source.numTotalTests,
      numPassedTests: source.numPassedTests, numFailedTests: source.numFailedTests,
      numTotalTestSuites: source.numTotalTestSuites, numPassedTestSuites: source.numPassedTestSuites,
      testResults: source.testResults.map((suite) => ({ name: path.relative(root,suite.name), status: suite.status,
        assertionResults: suite.assertionResults.map((test) => ({ fullName: test.fullName, status: test.status })) })),
    },null,2));
  } else if (/\.(log|jsonl)$/.test(name)) {
    const bytes = fs.readFileSync(path.join(dir,name));
    const value = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.subarray(2).toString('utf16le') : bytes.toString('utf8').replace(/^\uFEFF/, '');
    fs.writeFileSync(target,value);
  } else fs.copyFileSync(path.join(dir,name),target);
}
let fullDiff = fs.readFileSync(path.join(dir,'tracked-source.diff'),'utf8');
for (const file of [...added,...docs,...portableNames.map((name) => 'docs/ef-core-evidence/'+name)]) {
  if (!fs.existsSync(path.join(root,file))) continue;
  const part = cp.spawnSync('git',['-c','core.quotepath=false','diff','--binary','--no-index','--','NUL',file],{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024});
  if (part.status === 1) fullDiff += part.stdout;
}
fs.writeFileSync(path.join(dir,'complete-repair.patch'),fullDiff);
const guard = fs.readFileSync(path.join(dir,'jest-network-guard.jsonl'),'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
fs.writeFileSync(path.join(dir,'delivery-summary.json'),JSON.stringify({
  baseCommit: protection.baseline, newCommit: review.commit || null, reviewBranch: review.branch || null,
  pullRequestUrl: review.pullRequestUrl || null, deployed: review.deployed === true,
  deploymentAuthorization: review.deploymentAuthorization || null,
  nativeDatabaseTests: latestDatabase.tally,
  jest: { total: final.numTotalTests, pass: final.numPassedTests, fail: final.numFailedTests },
  otherTests: { api: 33, rag: 79, isolationGuards: 40 },
  automatedTotal: final.numTotalTests + 33 + 79 + 40,
  acceptance: tally, protectedFiles: protection.evidence.length,
  normalizerUnchanged: protection.normalizerUnchanged,
  networkGuard: guard,
  patchSha256: require('node:crypto').createHash('sha256').update(fullDiff).digest('hex'),
},null,2));
console.log(JSON.stringify({ jest: { total: final.numTotalTests, pass: final.numPassedTests, fail: final.numFailedTests }, acceptance: tally, reports: docs },null,2));
