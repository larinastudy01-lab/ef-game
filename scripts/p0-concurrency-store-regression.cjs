const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const fixture=require('./p0-concurrency-browser.cjs');
const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');
const out=path.resolve('artifacts/p0-concurrency');
(async()=>{
 const origin=await fixture.start(),browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const {page}=await fixture.open(browser,fixture.accounts[0]);
  await page.evaluate(()=>concurrencyAudit.begin('PM','test',2));const completed=await page.evaluate(()=>concurrencyAudit.complete());
  await page.evaluate(()=>concurrencyAudit.flush());
  const evidence=await page.evaluate(async id=>{
   const {store,sync}=concurrencyAudit,ownerId=sync.getResultSyncAccountId();
   const read=()=>store.readResultRows('outbox',ownerId);
   const original=(await store.readResultRows('history',ownerId)).find(row=>row.resultId===id);
   const saved=JSON.parse(original.value),entry={ownerId,revision:crypto.randomUUID(),updatedAt:new Date().toISOString(),activeTabId:null,result:saved};
   if(saved.syncState?.researchHierarchy!=='verified')throw Error('Real cloud ACK required before the regression');
   await store.persistResultEntry({...entry,result:{...saved,session:{...saved.session,status:'interrupted'},rawResult:{...saved.rawResult,status:'interrupted'}}});
   const lateOutbox=(await read()).filter(row=>row.resultId===id).length;
   await store.persistResultEntry({...entry,revision:crypto.randomUUID()});
   const duplicateOutbox=(await read()).filter(row=>row.resultId===id).length;
   const altered={...saved,trials:saved.trials.map((trial,index)=>index?trial:{...trial,reactionTime:99999})};
   let conflictRejected=false;
   try{await store.persistResultEntry({...entry,revision:crypto.randomUUID(),result:altered})}catch(error){conflictRejected=error.code==='ResultIntegrityConflict'}
   const history=(await store.readResultRows('history',ownerId)).find(row=>row.resultId===id);
   const recovery=(await store.readResultRows('recovery',ownerId)).filter(row=>row.resultId===id&&row.sourceType==='conflict');
   let metadataUpdateAllowed = true;
   try { await store.persistResultEntry({ ...entry, revision: crypto.randomUUID(), result: { ...saved, syncStatus: "pending",
     rawResult: { ...saved.rawResult, syncStatus: "pending", aiSummary: "Synthetic metadata-only update" } } }); } catch { metadataUpdateAllowed = false; }
   return {metadataUpdateAllowed,lateInterruptedOutbox:lateOutbox,duplicateCompletionOutbox:duplicateOutbox,conflictRejected,conflictCopies:recovery.length,
     originalTrialsPreserved:JSON.stringify(JSON.parse(history.value).trials)===JSON.stringify(saved.trials),
     conflictingTrialsPreserved:recovery.some(row=>JSON.stringify(JSON.parse(row.value).trials)===JSON.stringify(altered.trials))};
  },completed.id);
  const heartbeat = await page.evaluate(async () => {
    const { store, sync } = concurrencyAudit;
    const started = await concurrencyAudit.begin('PM', 'test', 2);
    const active = sync.readResultOutbox().find(row => row.result.resultId === started.id);
    await store.heartbeatResultEntry(active);
    const stopped = { ...active.result, session: { ...active.result.session, status: 'interrupted' }, rawResult: { ...active.result.rawResult, status: 'interrupted', completionReason: 'storage_failed' } };
    await store.persistResultEntry({ ...active, revision: crypto.randomUUID(), activeTabId: null, updatedAt: new Date(Date.now() - 60000).toISOString(), result: stopped });
    const row = (await store.readResultRows('outbox', active.ownerId)).find(item => item.resultId === started.id);
    const persisted = JSON.parse(row.value);
    return persisted.session.status === 'interrupted' && persisted.rawResult.completionReason === 'storage_failed' && persisted.trials.length === 2;
  });
  evidence.heartbeatInterruptionPreserved = heartbeat;
  const after=process.argv.includes('--after');
  fs.writeFileSync(path.join(out,'terminal-state-'+(after?'after':'before')+'.json'),JSON.stringify({environment:'real IndexedDB after genuine local database ACK',...evidence},null,2));
  console.log(JSON.stringify(evidence));
  if(after){assert.equal(evidence.lateInterruptedOutbox,0);assert.equal(evidence.duplicateCompletionOutbox,0);assert(evidence.heartbeatInterruptionPreserved);assert(evidence.conflictRejected&&evidence.originalTrialsPreserved&&evidence.conflictingTrialsPreserved&&evidence.metadataUpdateAllowed)}
  else assert(evidence.lateInterruptedOutbox>0,'Baseline race must be reproduced');
 }finally{await browser.close();await new Promise(resolve=>fixture.server.close(resolve))}
})().catch(error=>{console.error(error.message);process.exitCode=1});
