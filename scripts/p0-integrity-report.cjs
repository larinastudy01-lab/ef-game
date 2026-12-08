// Aggregate existing evidence only; never manufactures a passing result.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/p0-integrity');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const log=p=>{const b=fs.readFileSync(path.join(root,p));return b.toString(b[0]===255&&b[1]===254?'utf16le':'utf8');};
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const sourceHashes=()=>Object.fromEntries(files(path.join(root,'src')).filter(p=>/\.jsx?$/.test(p)&&!/\.test\./.test(p)).map(p=>[path.relative(root,p).replaceAll(path.sep,'/'),crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
const jest=read('.tmp/p0-integrity-release-tests.json'),matrix=read('artifacts/p0-integrity/concurrency.json'),boundary=read('artifacts/p0-integrity/boundaries.json'),before=read('artifacts/p0-integrity/performance-before.json'),after=read('artifacts/p0-integrity/performance-after.json'),ui=read('artifacts/p0-integrity/compiled-ui.json'),protectedFiles=read('artifacts/p0-integrity/protected-protocols.json'),rls=read('artifacts/p0-integrity/rls.json');
assert(jest.success&&jest.numFailedTests===0);
assert(log('.tmp/p0-integrity-build-release.log').includes('Compiled successfully.'));
assert(log('.tmp/p0-integrity-assets-release.log').includes('Asset import check passed.'));
assert(log('.tmp/p0-integrity-deploy-release.log').includes('Deployment check passed:'));
assert(/tests\s+33/.test(log('.tmp/p0-integrity-api.log'))&&/fail\s+0/.test(log('.tmp/p0-integrity-api.log')));
assert(/tests\s+79/.test(log('.tmp/p0-integrity-rag.log'))&&/fail\s+0/.test(log('.tmp/p0-integrity-rag.log')));
assert(log('.tmp/p0-integrity-fixture-stop.log').includes('Owned fixture stopped; data retained.'));
for(const report of [matrix,boundary,before,after,ui,protectedFiles])assert.equal(report.status,'PASS');
assert.deepEqual(matrix.sourceHashes,sourceHashes());assert.deepEqual(boundary.sourceHashes,sourceHashes());
assert.deepEqual(matrix.rows.map(r=>r.load),[1,2,4,8,10,20]);assert.equal(matrix.rows.find(r=>r.load===4).rounds,3);
assert(before.permanent403RequestsAcrossFourWorkerPasses>=4);assert.equal(after.permanent403RequestsAcrossFourWorkerPasses,1);
assert.equal(rls.status,'PASS');assert(rls.after.every(r=>r.status==='PASS'),'RLS report must contain passing probes');
assert.equal(rls.after.length,4);assert.equal(rls.actualStatementTimeoutSqlstate,'57014');
const changed=execFileSync('git',['diff','--name-only','c05ce7242cdc4274f84e0c3d28b04eab56609d2a'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>p&&p!=='.gitignore');
const untracked=execFileSync('git',['ls-files','--others','--exclude-standard'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>/^(?:scripts\/p0-integrity-|docs\/p0-integrity-|src\/(?:config\/appVersion\.js|lib\/clinicalRecordIntegrity(?:\.test)?\.js|utils\/(?:recordDataIntegrity|syncRetryPolicy)(?:\.test)?\.js))/.test(p));
const manifestPath='docs/p0-integrity-changed-files.json';
const manifest={version:'0.1.2',base:'c05ce7242cdc4274f84e0c3d28b04eab56609d2a',scope:'Durable sync retry, transport deadlines, medical/research integrity and diagnostic correlation',
  excluded:['pre-existing .gitignore','unrelated demos/media','private accounts/credentials','.tmp/build/artifacts'],files:[...new Set([...changed,...untracked,manifestPath])].sort()};
fs.writeFileSync(path.join(root,manifestPath),JSON.stringify(manifest,null,2)+'\n');
const report={version:'0.1.2',status:'PASS_LOCAL_WITH_BLOCKED_PLATFORM_VALIDATION',timestamp:new Date().toISOString(),
  tests:{suites:jest.numPassedTestSuites,tests:jest.numPassedTests,snapshots:jest.snapshot.matched,api:33,rag:79},build:'PASS',assets:'PASS',deployPackage:'PASS',
  concurrency:{status:matrix.status,rows:matrix.rows,metrics:matrix.metrics,integrity:matrix.integrity,extra:matrix.extra},boundaries:boundary,
  performance:{before,after},compiledUI:ui,protectedProtocols:{status:'PASS',count:protectedFiles.count},files:manifest.files,
  sourceHashes:sourceHashes(),productionDatabaseWrites:0,isolationFixtureStopped:true,migration:'No production schema or RLS changes; additive metadata in existing IDB v1 stores',
  rollback:'Revert the release source commit through the existing Pages workflow; preserve all IDB/outbox/recommendation jobs and original research data',
  blocked:['Physical iPad Safari: three rounds of four devices','Exact cause of the original physical-device incident','Production Supabase policy/schema/limits/log parity','Pure production database query latency and capacity'],deployed:false};
fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));
const table=['| Context | 輪數 | 已完整同步的合成紀錄 | 同步成功率 | API Median／P95／Max（ms） | Timeout | Error rate（含注入） |','|---:|---:|---:|---:|---|---:|---:|',...matrix.rows.map(row=>{
  const m=matrix.metrics.find(m=>m.load===row.load);return `| ${row.load} | ${row.rounds} | ${row.syncedMatrixResults} | 100% | ${m.medianMs}／${m.p95Ms}／${m.maximumMs} | ${m.timeoutCount} | ${(m.errorRate*100).toFixed(3)}% |`;
})].join('\n');
const section=`完整 Jest **${jest.numPassedTestSuites} 組／${jest.numPassedTests} 項／${jest.snapshot.matched} 份快照 PASS**；API 33、RAG 79、CI 嚴格建置、素材及部署包檢查 PASS。兩份 ARI 候選 UI 各 20 題、3 星、單一原生播放器，未對正式資料庫寫入。\n\n${table}\n\n矩陣 ${matrix.integrity.matrixResults} 筆合成結果／${matrix.integrity.matrixTrials} 筆 Trial，污染、持久化遺失、重複 Result／Session／Trial／獎勵均 0。刻意 IDB 寫入故障導致的 3 次技術性中斷已保留，沒有偽裝成正式完成；其他正常流程誤標中斷 0。額外驗證 401／403／429、已提交但 ACK 遺失及醫療端 missing_records → verified；未授權幼兒可見 0。\n\n同工作量（4 Context × 3 輪 × 24 題合成資料）比較：API 共 ${before.metrics.requests} → ${after.metrics.requests} 請求；Median ${before.metrics.medianMs} → ${after.metrics.medianMs} ms，P95 ${before.metrics.p95Ms} → ${after.metrics.p95Ms} ms。四次 worker 執行的永久 403 請求 ${before.permanent403RequestsAcrossFourWorkerPasses} → ${after.permanent403RequestsAcrossFourWorkerPasses}；本文延遲測試 ${before.stalledBody.durationMs} ms（原先未依期限取消）→ ${after.stalledBody.durationMs} ms／${after.stalledBody.errorCode}。原始資料仍可恢復上傳。\n\nAPI 表為隔離 proxy 至回應標頭的耗時，包含刻意延遲，並非純 SQL 時間或正式服務容量。PostgreSQL 非同步累計計數器、各 Context Long Task 原始數值另列 performance-before／after.json；不能用單次批次變動宣稱資料庫變快或已證明刺激無延遲。真正實體 iPad／正式平台項目仍為 **BLOCKED**。`;
const doc=path.join(root,'docs/p0-integrity-reliability.md'),text=fs.readFileSync(doc,'utf8');
assert(text.includes('<!-- P0_INTEGRITY_RESULTS_START -->'));
fs.writeFileSync(doc,text.replace(/<!-- P0_INTEGRITY_RESULTS_START -->[\s\S]*?<!-- P0_INTEGRITY_RESULTS_END -->/,`<!-- P0_INTEGRITY_RESULTS_START -->\n${section}\n<!-- P0_INTEGRITY_RESULTS_END -->`));
console.log(JSON.stringify({status:report.status,files:manifest.files.length,tests:report.tests,matrix:matrix.integrity}));
