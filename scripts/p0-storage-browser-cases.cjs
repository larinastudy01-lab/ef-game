const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({browser,origin,out,executablePath,browserName='edge'})=>{
 const results=[],contexts=[];
 const create=async()=>{const context=await browser.newContext();contexts.push(context);await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const page=await context.newPage();await page.goto(origin+'/ef-game/site/');await page.waitForFunction(()=>window.storageAudit);return {context,page}};
 const init=async(page,owner='synthetic-owner-a')=>{
  await page.evaluate((owner)=>{
   Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
   storageAudit.enableDurableResultStorage();window.auditStop=storageAudit.startResultSync();
   if(owner)window.auditAuth('SIGNED_IN',{user:{id:owner}});
   window.auditResult=(id='synthetic-result',owner='synthetic-owner-a',game='PM',mode='test')=>({resultId:id,child:{childId:'synthetic-child'},game:{gameId:game},session:{mode,status:'completed',startedAt:'2026-12-08T00:00:00Z'},behavioral:{sessionId:'synthetic-session-'+id},trials:[{trialIndex:1,isCorrect:true,target:'synthetic'}],rawResult:{resultId:id,syncOwnerId:owner}});
  },owner);
  await page.waitForFunction(()=>storageAudit.getDurableStorageState().ready,{},{timeout:15000});
  if(owner)await page.evaluate(async(owner)=>{storageAudit.gameLocalStorage.setItem('currentChild',JSON.stringify({childId:'synthetic-child',guardian_id:owner}));await storageAudit.waitForDurableStorage()},owner);
 };
 const test=async(id,run)=>{let timer;try{const evidence=await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Isolated case exceeded 60 seconds')),60000)})]);results.push({id,status:'PASS',evidence});console.log('PASS',id)}catch(error){results.push({id,status:'FAIL',error:error.message});console.log('FAIL',id,error.message)}finally{clearTimeout(timer)}};
 await test('A01/A02/B01/B02 fresh initialization, signed-out view and durable reload',async()=>{
  const {context,page}=await create();await init(page);
  const first=await page.evaluate(async()=>{const entry=storageAudit.queueGameResult(auditResult());await entry.durable;await storageAudit.waitForDurableStorage();return {state:storageAudit.getResultSyncState(),nativeOutbox:localStorage.getItem('efGameResultOutbox:synthetic-result'),rows:await storageAudit.readResultRows('outbox','synthetic-owner-a')}});
  assert.equal(first.nativeOutbox,null);assert.equal(first.rows.length,1);assert.equal(first.state.storageError,false);
  const late=await page.evaluate(async()=>{const result=auditResult();result.session.status='interrupted';result.trials=[];await storageAudit.queueGameResult(result).durable;return storageAudit.readResultOutbox()[0].result});assert.equal(late.session.status,'completed');assert.equal(late.trials.length,1);
  await page.reload();await page.waitForFunction(()=>window.storageAudit);await init(page);
  const reloaded=await page.evaluate(()=>storageAudit.readResultOutbox()[0].result);
  assert.equal(reloaded.resultId,'synthetic-result');assert.equal(reloaded.trials.length,1);
  await page.evaluate(()=>auditAuth('SIGNED_OUT',null));await page.waitForFunction(()=>storageAudit.getDurableStorageState().ready);
  assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),0);await context.close();return {nativeOutboxAbsent:true,reloadPreserved:true,signedOutHidden:true};
 });
 await test('A03/A04 localStorage at real native quota, migration and new save',async()=>{
  const {context,page}=await create();
  const before=await page.evaluate(()=>{
   localStorage.setItem('efGameResultMirrorOwner','synthetic-owner-a');localStorage.setItem('efGameResultMirrorVersion','2');
   const original=JSON.stringify([{resultId:'synthetic-legacy',child:{childId:'synthetic-child'},game:{gameId:'PM'},session:{mode:'test'},trials:[{padding:'x'.repeat(500000)}]}]);
   localStorage.setItem('efGameResults',original);let i=0;
   for(let size=262144;size>=1;size=Math.floor(size/2))while(true){try{localStorage.setItem('other-project:synthetic:'+i++,'x'.repeat(size))}catch{break}}
   return {original,others:Object.keys(localStorage).filter(k=>k.startsWith('other-project:')).map(k=>[k,localStorage.getItem(k)])};
  });await init(page);
  const after=await page.evaluate(async()=>{const row=storageAudit.queueGameResult(auditResult('synthetic-quota-save'));await row.durable;await storageAudit.waitForDurableStorage();return {state:storageAudit.getResultSyncState(),recovery:await storageAudit.readResultRows('recovery','synthetic-owner-a'),others:Object.keys(localStorage).filter(k=>k.startsWith('other-project:')).map(k=>[k,localStorage.getItem(k)])}});
  assert.equal(after.state.storageError,false);assert(after.recovery.some(r=>r.value===before.original));assert.deepEqual(after.others,before.others);await context.close();return {realNativeQuotaReached:true,bytesAndTrialsPreserved:true,otherProjectsUnchanged:true};
 });
 await test('A05 real sessionStorage quota does not require duplicate restoration',async()=>{
  const {context,page}=await create();await page.evaluate(()=>{
   sessionStorage.setItem('efGameResultMirrorOwner','synthetic-owner-a');sessionStorage.setItem('efGameResultMirrorVersion','2');
   sessionStorage.setItem('pmTestResult',JSON.stringify({resultId:'synthetic-session',childId:'synthetic-child',trials:[{answer:1}]}));let i=0;
   for(let size=262144;size>=1;size=Math.floor(size/2))while(true){try{sessionStorage.setItem('other-project:'+i++,'x'.repeat(size))}catch{break}}
  });await init(page);
  const state=await page.evaluate(()=>({state:storageAudit.getResultSyncState(),result:storageAudit.gameSessionStorage.getItem('pmTestResult')}));
  assert.equal(state.state.storageError,false);assert.equal(JSON.parse(state.result).resultId,'synthetic-session');await context.close();return {nativeQuotaReached:true,restoredThroughOwnedView:true};
 });
 await test('B03/B04/B08/B10 account boundaries and unassigned legacy data',async()=>{
  const {context,page}=await create();await page.evaluate(()=>localStorage.setItem('latestCBTTestResult',JSON.stringify({trials:[{synthetic:true}]})));await init(page);
  await page.evaluate(async()=>{storageAudit.gameLocalStorage.setItem('pmTestResult',JSON.stringify({resultId:'synthetic-a',syncOwnerId:'synthetic-owner-a',trials:[{answer:'a'}]}));await storageAudit.waitForDurableStorage();auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}})});
  const immediate=await page.evaluate(()=>storageAudit.gameLocalStorage.getItem('pmTestResult'));assert.equal(immediate,null);
  await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));
  assert.equal(await page.evaluate(()=>storageAudit.gameLocalStorage.getItem('latestCBTTestResult')),null);
  await page.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-a'}}));await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-a'));
  assert.equal(await page.evaluate(()=>JSON.parse(storageAudit.gameLocalStorage.getItem('pmTestResult')).resultId),'synthetic-a');
  assert(await page.evaluate(()=>localStorage.getItem('latestCBTTestResult')));await context.close();return {crossAccountReadsBlocked:true,originalAccountRestored:true,unassignedSourceRetained:true};
 });
 await test('Inventory all legacy uppercase result, LB history and child flow aliases stay outside native Web Storage',async()=>{
  const {context,page}=await create();await init(page);
  const keys=['DCCS_TEST_RESULT','LB_TEST_RESULT','lbTrainingHistory','lbTrainingAdaptiveState','pm_result_source_mode','currentTestFlow','hatStickerCollection','ef_temporary_test_unlock'];
  await page.evaluate(async keys=>{for(const key of keys){const value=JSON.stringify({childId:'synthetic-child',syncOwnerId:'synthetic-owner-a',trials:[{answer:'synthetic'}]});storageAudit.gameLocalStorage.setItem(key,value);storageAudit.gameSessionStorage.setItem(key,value)}await storageAudit.waitForDurableStorage()},keys);
  assert(await page.evaluate(keys=>keys.every(key=>localStorage.getItem(key)===null&&sessionStorage.getItem(key)===null&&storageAudit.gameLocalStorage.getItem(key)!==null),keys));
  await page.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}}));await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));assert(await page.evaluate(keys=>keys.every(key=>storageAudit.gameLocalStorage.getItem(key)===null&&storageAudit.gameSessionStorage.getItem(key)===null),keys));await context.close();return {aliases:keys.length,rawTrialNativeCopies:0,foreignOwnerCannotRead:true};
 });
 await test('C01/C04/C07/C08/C10 exact migration and repeated import',async()=>{
  const {context,page}=await create();const source=await page.evaluate(()=>{
   const value=JSON.stringify({syncOwnerId:'synthetic-owner-a',resultId:'synthetic-exact',trials:[{answer:[1,2],reactionTime:123.45}],rawResult:{original:'synthetic'}});
   localStorage.setItem('cbtTestResult',value);localStorage.setItem('other-project:keep','synthetic-do-not-delete');localStorage.setItem('trainingSettings',JSON.stringify({syncOwnerId:'synthetic-owner-a',synthetic:'generic-collision-source'}));return value;
  });await init(page);
  const evidence=await page.evaluate(async()=>{await storageAudit.migrateLegacyResultStorage();await storageAudit.migrateLegacyResultStorage();return {recovery:await storageAudit.readResultRows('recovery','synthetic-owner-a'),other:localStorage.getItem('other-project:keep'),native:localStorage.getItem('cbtTestResult')}});
  assert.equal(evidence.recovery.filter(r=>r.key==='cbtTestResult').length,1);assert.equal(evidence.recovery.find(r=>r.key==='cbtTestResult').value,source);assert.equal(evidence.other,'synthetic-do-not-delete');assert.equal(evidence.native,null);assert(await page.evaluate(()=>localStorage.getItem('trainingSettings')));await context.close();return {exactJSON:true,trialCount:1,idempotent:true,genericCollisionSourceNotDeleted:true};
 });
 await test('A08/E all six games, both modes, large immutable Trial payloads',async()=>{
  const {context,page}=await create();await init(page);
  const rows=await page.evaluate(async()=>{
   for(const game of ['SRT','PM','CBT','DCCS','ARI','LB'])for(const mode of ['test','training']){
    const result=auditResult('synthetic-'+game+'-'+mode,'synthetic-owner-a',game,mode);
    result.trials=Array.from({length:1000},(_,trialIndex)=>({trialIndex,answer:[1,2,3],isCorrect:trialIndex%2===0,padding:'x'.repeat(500)}));
    await storageAudit.queueGameResult(result).durable;
   }await storageAudit.waitForDurableStorage();return (await storageAudit.readResultRows('outbox','synthetic-owner-a')).map(row=>({id:row.resultId,trials:JSON.parse(row.value).trials.length}));
  });assert.equal(rows.length,12);assert(rows.every(row=>row.trials===1000));
  const sync=await page.evaluate(async()=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:true});await storageAudit.flushResultOutbox();return {pending:storageAudit.readResultOutbox().length,history:(await storageAudit.readResultRows('history','synthetic-owner-a')).map(row=>({synced:row.syncStatus==='synced',trials:JSON.parse(row.value).trials.length}))}});
  assert.equal(sync.pending,0);assert.equal(sync.history.length,12);assert(sync.history.every(row=>row.synced&&row.trials===1000));
  await page.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}}));await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));assert.equal(await page.evaluate(()=>JSON.parse(storageAudit.gameLocalStorage.getItem('efGameResults')).length),0);
  await context.close();return {acquisitions:12,trials:12000,modes:['test','training'],verifiedMockSyncAllGames:true,foreignAccountHistoryHidden:true};
 });
 await test('A06/C03 actual IndexedDB quota failure and bounded retry',async()=>{
  const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');
  const context=await chromium.launchPersistentContext(path.resolve('.tmp/p0-storage/quota-profile-'+Date.now()),{executablePath,headless:true});contexts.push(context);
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=context.pages()[0];await page.goto(origin);await page.waitForFunction(()=>window.storageAudit);await init(page);const cdp=await context.newCDPSession(page);
  await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:0});
  const quota=await cdp.send('Storage.getUsageAndQuota',{origin});
  await page.waitForTimeout(250);
  const failed=await page.evaluate(async()=>{
   const chunks=[];for(let i=0;i<512;i++){const bytes=crypto.getRandomValues(new Uint8Array(8192));chunks.push(btoa(String.fromCharCode(...bytes)))}
   const result=auditResult('synthetic-idb-quota');result.trials=[{padding:chunks.join('')}];
   try{await storageAudit.queueGameResult(result).durable;return {unexpectedSuccess:true}}catch(error){return {name:error.name,state:storageAudit.getResultSyncState(),rows:(await storageAudit.readResultRows('outbox','synthetic-owner-a')).length}}
  });fs.writeFileSync(path.join(out,'indexeddb-quota-probe.json'),JSON.stringify({quota,failed},null,2));
  if(failed.unexpectedSuccess)results.push({id:'A06 physical IndexedDB quota enforcement',status:'BLOCKED',reason:'The installed Edge reports an active CDP quota override but still accepts writes. Native local/session quota tests are separate; no IndexedDB physical quota PASS is claimed.'});
  await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:100000000});
  await page.evaluate(()=>storageAudit.retryResultStorage());
  const rollback=await page.evaluate(async()=>{
   const before=(await storageAudit.readResultRows('outbox','synthetic-owner-a')).length;
   const nativePut=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){if(this.name==='outbox')throw new DOMException('Synthetic failure after payload request','QuotaExceededError');return nativePut.apply(this,args)};
   let error;try{await storageAudit.queueGameResult(auditResult('synthetic-idb-rollback')).durable}catch(failure){error=failure.name}finally{IDBObjectStore.prototype.put=nativePut}
   return {before,after:(await storageAudit.readResultRows('outbox','synthetic-owner-a')).length,error,state:storageAudit.getResultSyncState()};
  });assert.equal(rollback.error,'QuotaExceededError');assert.equal(rollback.after,rollback.before);assert.equal(rollback.state.storageErrorCode,'IndexedDBQuotaExceeded');
  const recovered=await page.evaluate(async()=>{await storageAudit.retryResultStorage();return {state:storageAudit.getResultSyncState(),rows:await storageAudit.readResultRows('outbox','synthetic-owner-a')}});
  assert.equal(recovered.state.storageError,false);assert.equal(recovered.rows.length,rollback.before+1);assert(recovered.rows.some(row=>row.resultId==='synthetic-idb-rollback'));await context.close();return {quotaException:'injected after native payload write',nativeTransactionRollback:true,atomic:true,retryRecoveredSameResultId:true};
 });
 await test('D01/D02/D03/D10 verified mock upload and durable offline preservation',async()=>{
  const {context,page}=await create();await init(page);
  await page.evaluate(async()=>{await storageAudit.queueGameResult(auditResult('synthetic-offline')).durable;await storageAudit.flushResultOutbox()});
  assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),1);
  const synced=await page.evaluate(async()=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:true});await storageAudit.flushResultOutbox();return {remaining:storageAudit.readResultOutbox().length,history:await storageAudit.readResultRows('history','synthetic-owner-a')}});
  assert.equal(synced.remaining,0);assert.equal(synced.history[0].syncStatus,'synced');assert.equal(JSON.parse(synced.history[0].value).trials.length,1);await context.close();return {offlineRetained:true,verifiedUploadRemovedOnlyOutbox:true,historyPreserved:true,cloud:'isolated contract double'};
 });
 await test('F administrator diagnostics contain aggregate statistics only',async()=>{
  const {context,page}=await create();await init(page);const diagnostic=await page.evaluate(()=>storageAudit.getStorageDiagnostics());
  const text=JSON.stringify(diagnostic);for(const secret of ['synthetic-owner-a','synthetic-child','access_token','refresh_token','password','email'])assert(!text.includes(secret));
  assert(diagnostic.indexedDB.stores.outbox);assert(diagnostic.localStorage.otherProjectBytes!==undefined);await context.close();return {aggregateOnly:true,stores:Object.keys(diagnostic.indexedDB.stores)};
 });
 await test('B05/B06/B09 duplicated tabs retain separate selection and child result views',async()=>{
  const {context,page}=await create();await init(page);
  await page.evaluate(async()=>{storageAudit.gameLocalStorage.setItem('currentChild',JSON.stringify({childId:'synthetic-child-a',guardian_id:'synthetic-owner-a'}));storageAudit.gameLocalStorage.setItem('pmTestResult',JSON.stringify({childId:'synthetic-child-a',resultId:'synthetic-child-a-result'}));storageAudit.gameSessionStorage.setItem('pmTestResult',JSON.stringify({childId:'synthetic-child-a',resultId:'synthetic-session-a'}));await storageAudit.waitForDurableStorage()});
  const popupPromise=page.waitForEvent('popup');await page.evaluate(()=>window.open(location.href));const other=await popupPromise;await other.waitForFunction(()=>window.storageAudit);await init(other);
  const tabIds=await Promise.all([page,other].map(p=>p.evaluate(()=>sessionStorage.getItem('efGameResultSyncTab'))));assert.notEqual(tabIds[0],tabIds[1]);
  assert.equal(await other.evaluate(()=>storageAudit.gameSessionStorage.getItem('pmTestResult')),null);
  await other.evaluate(async()=>{storageAudit.gameLocalStorage.setItem('currentChild',JSON.stringify({childId:'synthetic-child-b',guardian_id:'synthetic-owner-a'}));storageAudit.gameLocalStorage.setItem('pmTestResult',JSON.stringify({childId:'synthetic-child-b',resultId:'synthetic-child-b-result'}));await storageAudit.waitForDurableStorage()});
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>JSON.parse(storageAudit.gameLocalStorage.getItem('pmTestResult')).childId),'synthetic-child-a');
  assert.equal(await other.evaluate(()=>JSON.parse(storageAudit.gameLocalStorage.getItem('pmTestResult')).childId),'synthetic-child-b');
  await Promise.all([page.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}})),other.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}}))]);
  await Promise.all([page,other].map(p=>p.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'))));
  assert.equal(await page.evaluate(()=>storageAudit.gameLocalStorage.getItem('pmTestResult')),null);assert.equal(await other.evaluate(()=>storageAudit.gameLocalStorage.getItem('pmTestResult')),null);
  await context.close();return {differentTabIds:true,differentChildViews:true,signOutBoundaryPrivate:true};
 });
 await test('B09 acquisition identity stays with original child after selection changes',async()=>{
  const {context,page}=await create();await init(page);
  const saved=await page.evaluate(async()=>{
   const recorder=storageAudit.createTestAttempt({gameId:'CBT',route:'/test-cbt'});const begun=recorder.begin({childId:'synthetic-child-a',guardian_id:'synthetic-owner-a'});
   recorder.checkpoint({trials:[{trialIndex:1,isCorrect:true}]});await storageAudit.waitForDurableStorage();
   storageAudit.gameLocalStorage.setItem('currentChild',JSON.stringify({childId:'synthetic-child-b',guardian_id:'synthetic-owner-a'}));await storageAudit.waitForDurableStorage();
   const raw=recorder.complete({childId:'synthetic-child-b',trials:[{trialIndex:1,isCorrect:true}]});
   storageAudit.saveUnifiedResult({rawResult:raw,gameId:'CBT',mode:'test'});await storageAudit.waitForDurableStorage();
   return {id:begun.resultId,rawChild:raw.childId,outbox:storageAudit.readResultOutbox().find(entry=>entry.result.resultId===begun.resultId).result,visibleForB:storageAudit.gameLocalStorage.getItem('cbtTestResult')};
  });assert.equal(saved.rawChild,'synthetic-child-a');assert.equal(saved.outbox.child.childId,'synthetic-child-a');assert.equal(saved.visibleForB,null);await context.close();return {stableResultId:true,originalChild:'synthetic-child-a',foreignChildViewHidden:true};
 });
 await test('Capacity unchanged heartbeat checkpoints share one immutable Trial payload',async()=>{
  const {context,page}=await create();await init(page);
  const data=await page.evaluate(async()=>{const recorder=storageAudit.createTestAttempt({gameId:'SRT'});recorder.begin({childId:'synthetic-child',guardian_id:'synthetic-owner-a'});recorder.checkpoint({trials:Array.from({length:1000},(_,trialIndex)=>({trialIndex,padding:'x'.repeat(100)}))});await storageAudit.waitForDurableStorage();const before=(await storageAudit.resultDatabaseStatistics()).stores.payloads.entries;for(let i=0;i<10;i++)recorder.checkpoint();await storageAudit.waitForDurableStorage();return {before,after:(await storageAudit.resultDatabaseStatistics()).stores.payloads.entries,trials:storageAudit.readResultOutbox()[0].result.trials.length}});assert.equal(data.after,data.before);assert.equal(data.trials,1000);await context.close();return {heartbeats:10,newFullTrialPayloads:0,trialCount:1000};
 });
 await test('A09/C06/C09 damaged and conflicting sources retained; latest record wins',async()=>{
  const {context,page}=await create();await page.evaluate(()=>{
   localStorage.setItem('efGameResultMirrorOwner','synthetic-owner-a');localStorage.setItem('efGameResultMirrorVersion','2');
   localStorage.setItem('pmTestResult',JSON.stringify({childId:'synthetic-child',resultId:'synthetic-new',syncOwnerId:'synthetic-owner-a',createdAt:'2026-12-08T00:00:00Z',trials:[{answer:'new'}]}));
   localStorage.setItem('efGameResultMirrorArchive:synthetic-owner-a:pmTestResult',JSON.stringify({childId:'synthetic-child',resultId:'synthetic-old',syncOwnerId:'synthetic-owner-a',createdAt:'2026-01-01T00:00:00Z',trials:[{answer:'old'}]}));
   localStorage.setItem('efGameResultMirrorConflict:synthetic-owner-a:pmTestResult:synthetic',JSON.stringify({trials:[{answer:'conflict'}]}));
   localStorage.setItem('cbtTestResult','{synthetic-corrupt-json');
   localStorage.setItem('ariTestResult',JSON.stringify({childId:'synthetic-child',resultId:'synthetic-dated-new',syncOwnerId:'synthetic-owner-a',createdAt:'2026-12-08T08:00:00+08:00',trials:[{answer:'latest'}]}));
   localStorage.setItem('efGameResultMirrorArchive:synthetic-owner-a:ariTestResult',JSON.stringify({childId:'synthetic-child',resultId:'synthetic-undated-old',syncOwnerId:'synthetic-owner-a',trials:[{answer:'undated'}]}));
   localStorage.setItem('efGameResultMirrorArchive:synthetic-owner-a:lbTestResult',JSON.stringify({childId:'synthetic-child',syncOwnerId:'synthetic-owner-b',trials:[{answer:'wrong-owner'}]}));
  });await init(page);
  const data=await page.evaluate(async()=>({latest:JSON.parse(storageAudit.gameLocalStorage.getItem('pmTestResult')),corrupt:localStorage.getItem('cbtTestResult'),conflict:localStorage.getItem('efGameResultMirrorConflict:synthetic-owner-a:pmTestResult:synthetic'),stats:await storageAudit.resultDatabaseStatistics()}));
  assert.equal(data.latest.resultId,'synthetic-new');assert.equal(data.corrupt,'{synthetic-corrupt-json');assert(data.conflict);assert(data.stats.damagedRecoveryEntries>0);assert(data.stats.conflictBytes>0);
  assert.equal(await page.evaluate(()=>JSON.parse(storageAudit.gameLocalStorage.getItem('ariTestResult')).resultId),'synthetic-dated-new');assert.equal(await page.evaluate(()=>storageAudit.gameLocalStorage.getItem('lbTestResult')),null);assert(await page.evaluate(()=>localStorage.getItem('efGameResultMirrorArchive:synthetic-owner-a:lbTestResult')));
  await context.close();return {damagedRetained:true,conflictRetained:true,newestNotOverwritten:true,undatedArchiveCannotReplaceDatedResult:true,archiveOwnerDisagreementQuarantined:true};
 });
 await test('C02/C05 interrupted migration resumes across pages and concurrent tabs',async()=>{
  const {context,page}=await create();await page.evaluate(()=>{
   localStorage.setItem('efGameResultMirrorOwner','synthetic-owner-a');localStorage.setItem('efGameResultMirrorVersion','2');
   for(let i=0;i<60;i++)localStorage.setItem('pmTestResult_synthetic-'+i,JSON.stringify({resultId:'synthetic-migration-'+i,childId:'synthetic-child',syncOwnerId:'synthetic-owner-a',trials:[{padding:'x'.repeat(40000)}]}));
   storageAudit.enableDurableResultStorage();storageAudit.startResultSync();auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-a'}});
  });
  await page.waitForFunction(async()=>{const rows=await storageAudit.readResultRows('recovery','synthetic-owner-a');return rows.length>0&&Object.keys(localStorage).some(key=>key.startsWith('pmTestResult_synthetic-'))},{},{timeout:15000});
  await page.close();const pages=await Promise.all([context.newPage(),context.newPage()]);await Promise.all(pages.map(p=>p.goto(origin)));await Promise.all(pages.map(p=>p.waitForFunction(()=>window.storageAudit)));await Promise.all(pages.map(p=>init(p)));
  const rows=await pages[0].evaluate(async()=>{await storageAudit.migrateLegacyResultStorage();return (await storageAudit.readResultRows('recovery','synthetic-owner-a')).filter(row=>row.key.startsWith('pmTestResult_synthetic-')).map(row=>({id:row.resultId,trial:JSON.parse(row.value).trials[0].padding.length}))});
  assert.equal(rows.length,60);assert.equal(new Set(rows.map(row=>row.id)).size,60);assert(rows.every(row=>row.trial===40000));await context.close();return {closedMidMigration:true,concurrentResume:true,results:60,exactTrialBytes:true};
 });
 await test('D04/D05/D06/D07 partial, mismatched and repeated upload acknowledgements',async()=>{
  const {context,page}=await create();await init(page);await page.evaluate(async()=>{window.auditCloudMode='offline';await storageAudit.queueGameResult(auditResult('synthetic-cloud-retry')).durable;Object.defineProperty(navigator,'onLine',{configurable:true,value:true})});
  const attempts=[];for(const mode of ['offline','partial','mismatch','wrong-owner']){
   const state=await page.evaluate(async(mode)=>{window.auditCloudMode=mode;await storageAudit.flushResultOutbox();return {remaining:storageAudit.readResultOutbox().length,state:storageAudit.getResultSyncState()}},mode);assert.equal(state.remaining,1);attempts.push({mode,retained:true});
  }
  const final=await page.evaluate(async()=>{window.auditCloudMode='normal';await storageAudit.flushResultOutbox();await storageAudit.flushResultOutbox();return {remaining:storageAudit.readResultOutbox().length,history:await storageAudit.readResultRows('history','synthetic-owner-a'),calls:window.auditUploads.length}});
  assert.equal(final.remaining,0);assert.equal(final.history.length,1);assert.equal(JSON.parse(final.history[0].value).trials.length,1);await context.close();return {attempts,duplicateHistory:false,finalVerified:true};
 });
 await test('D08/D09/E interrupted attempt survives page closure with stable raw Trial',async()=>{
  const {context,page}=await create();await init(page);const original=await page.evaluate(async()=>{const recorder=storageAudit.createTestAttempt({gameId:'PM'});const raw=recorder.begin({childId:'synthetic-child',guardian_id:'synthetic-owner-a'});recorder.checkpoint({trials:[{trialIndex:1,isCorrect:false,reactionTime:1234}]});await storageAudit.waitForDurableStorage();return raw.resultId});await page.close();
  const other=await context.newPage();await other.goto(origin);await other.waitForFunction(()=>window.storageAudit);await init(other);
  await other.evaluate(()=>storageAudit.recoverInterruptedResults());
  const entry=await other.evaluate(id=>storageAudit.readResultOutbox().find(entry=>entry.result.resultId===id),original);
  assert.equal(entry.result.session.status,'interrupted');assert.equal(entry.result.trials[0].reactionTime,1234);assert.equal(entry.ownerId,'synthetic-owner-a');await context.close();return {stableResultId:true,interrupted:true,trialPreserved:true};
 });
 await test('A07 real opaque-origin storage policy denial is classified safely',async()=>{
  const {context,page}=await create();
  page.on('pageerror',error=>console.log('A07 page error:',error.message));
  page.on('console',message=>{if(message.type()==='error')console.log('A07 console:',message.text())});
  const state=await page.evaluate(origin=>new Promise(resolve=>{
   const frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts');frame.src=origin+'/sandbox';
   const handler=event=>{if(event.source===frame.contentWindow&&event.data?.kind==='p0-policy-denial'){window.removeEventListener('message',handler);resolve(event.data.state);frame.remove()}};
   window.addEventListener('message',handler);document.body.append(frame);
  }),origin);
  assert.equal(state.storageError,true);assert.equal(state.storageErrorCode,'StoragePermissionDenied');await context.close();return {browserPolicy:'sandbox without allow-same-origin',code:state.storageErrorCode};
 });
 await test('B07/C03 migration transaction failure retains exact source and private account views',async()=>{
  const {context,page}=await create();await init(page);
  const source=await page.evaluate(async()=>{
   await storageAudit.queueGameResult(auditResult('synthetic-retained-owner-a')).durable;
   const source=JSON.stringify({childId:'synthetic-child',syncOwnerId:'synthetic-owner-b',resultId:'synthetic-migrate-owner-b',trials:[{answer:[2,1],reactionTime:123}]});localStorage.setItem('cbtTestResult',source);
   window.auditNativePut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='migration')throw new DOMException('Synthetic migration write denied','QuotaExceededError');return auditNativePut.apply(this,args)};
   auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}});return source;
  });await page.waitForFunction(()=>storageAudit.getDurableStorageState().error);
  assert.equal(await page.evaluate(()=>storageAudit.gameLocalStorage.getItem('cbtTestResult')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('cbtTestResult')),source);
  await page.evaluate(async()=>{IDBObjectStore.prototype.put=auditNativePut;await storageAudit.retryResultStorage()});await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));
  assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),0);
  assert.equal(await page.evaluate(async()=>JSON.parse((await storageAudit.readResultRows('recovery','synthetic-owner-b'))[0].value).trials[0].reactionTime),123);
  await page.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-a'}}));await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-a'));assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox()[0].result.resultId),'synthetic-retained-owner-a');await context.close();return {sourceExactAfterAbort:true,retryVerified:true,otherOwnerPrivate:true};
 });
 await test('B09/D09 original acquisition can finish durably after account switch without entering the next account',async()=>{
  const {context,page}=await create();await init(page);
  const id=await page.evaluate(async()=>{const recorder=storageAudit.createTestAttempt({gameId:'PM'});window.auditOldRecorder=recorder;const raw=recorder.begin({childId:'synthetic-child',guardian_id:'synthetic-owner-a'});recorder.checkpoint({trials:[{trialIndex:1}]});await storageAudit.waitForDurableStorage();auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}});return raw.resultId});await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));
  const data=await page.evaluate(async id=>{const raw=auditOldRecorder.complete({trials:[{trialIndex:1},{trialIndex:2,reactionTime:42}]});storageAudit.saveUnifiedResult({rawResult:raw,gameId:'PM'});await storageAudit.waitForDurableStorage();return {visible:storageAudit.readResultOutbox().length,historyB:storageAudit.gameLocalStorage.getItem('efGameResults'),saved:(await storageAudit.readResultRows('outbox','synthetic-owner-a')).find(row=>row.resultId===id)}},id);
  assert.equal(data.visible,0);assert(!data.historyB.includes(id));assert.equal(JSON.parse(data.saved.value).trials[1].reactionTime,42);await context.close();return {capturedOwnerDurable:true,nextOwnerCannotRead:true,latestTrialPreserved:true};
 });
 await test('D03/D08/D09 in-flight upload survives closure, account switch and automatic online recovery',async()=>{
  const {context,page}=await create();await init(page);
  await page.evaluate(async()=>{await storageAudit.queueGameResult(auditResult('synthetic-flight')).durable;window.auditCloudMode='hold';Object.defineProperty(navigator,'onLine',{configurable:true,value:true});void storageAudit.flushResultOutbox()});await page.waitForFunction(()=>window.auditReleaseUpload);await page.close();
  const other=await context.newPage();await other.goto(origin);await other.waitForFunction(()=>window.storageAudit);await init(other);
  assert.equal(await other.evaluate(()=>storageAudit.readResultOutbox()[0].result.resultId),'synthetic-flight');
  await other.evaluate(()=>{window.auditCloudMode='hold';Object.defineProperty(navigator,'onLine',{configurable:true,value:true});void storageAudit.flushResultOutbox()});await other.waitForFunction(()=>window.auditReleaseUpload);
  await other.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-b'}}));await other.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-b'));await other.evaluate(()=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:false});auditReleaseUpload()});
  assert.equal(await other.evaluate(()=>storageAudit.readResultOutbox().length),0);assert.equal(await other.evaluate(async()=>(await storageAudit.readResultRows('outbox','synthetic-owner-a')).length),1);
  await other.evaluate(()=>auditAuth('SIGNED_IN',{user:{id:'synthetic-owner-a'}}));await other.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-owner-a'));
  await other.evaluate(()=>{window.auditCloudMode='normal';Object.defineProperty(navigator,'onLine',{configurable:true,value:true});window.dispatchEvent(new Event('online'))});await other.waitForFunction(()=>storageAudit.readResultOutbox().length===0);
  await context.close();return {closedDuringUpload:true,lateAcknowledgementCannotDeleteAfterOwnerSwitch:true,onlineEventAutomaticallyResumed:true};
 });
 await test('Capacity cloud-verified display cache LRU preserves raw and foreign or unverified cache entries',async()=>{
  const {context,page}=await create();await init(page);
  const data=await page.evaluate(async()=>{
   await storageAudit.queueGameResult(auditResult('synthetic-lru-raw')).durable;
   const db=await storageAudit.openResultDatabase();await new Promise((resolve,reject)=>{const tx=db.transaction('displayCache','readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);const store=tx.objectStore('displayCache');for(let i=0;i<150;i++)store.put({id:'synthetic-cache-'+i,ownerId:'synthetic-owner-a',cloudVerified:true,bytes:4000,accessedAt:i});store.put({id:'foreign-cache',ownerId:'synthetic-owner-b',cloudVerified:true,bytes:4000,accessedAt:0});store.put({id:'unverified-cache',ownerId:'synthetic-owner-a',cloudVerified:false,bytes:4000,accessedAt:0})});
   await storageAudit.trimResultDisplayCache({ownerId:'synthetic-owner-a'});return {cache:await storageAudit.readResultRows('displayCache'),outbox:await storageAudit.readResultRows('outbox','synthetic-owner-a')};
  });assert(data.cache.filter(row=>row.ownerId==='synthetic-owner-a'&&row.cloudVerified).length<=65);assert(data.cache.some(row=>row.id==='foreign-cache'));assert(data.cache.some(row=>row.id==='unverified-cache'));assert.equal(data.outbox.length,1);await context.close();return {boundedEntriesAndBytes:true,rawProtected:true,otherOwnersAndUnverifiedProtected:true};
 });
 await Promise.all(contexts.map(context=>context.close().catch(()=>{})));
 fs.writeFileSync(path.join(out,'browser-after-'+browserName+'.json'),JSON.stringify({browser:browser.version(),origin:'synthetic localhost only',results},null,2));
 if(browserName==='edge')fs.writeFileSync(path.join(out,'browser-after.json'),JSON.stringify({browser:browser.version(),origin:'synthetic localhost only',results},null,2));
 assert.equal(results.filter(result=>result.status==='FAIL').length,0,JSON.stringify(results.filter(result=>result.status==='FAIL')));
};
