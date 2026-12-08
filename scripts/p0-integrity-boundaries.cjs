// Real browser process restart/account boundaries; all writes stay in the guarded native fixture.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
process.env.EF_P0_AUDIT_ENTRY='scripts/p0-integrity-browser-entry.js';
const fixture=require('./p0-concurrency-browser.cjs'),out=path.resolve(__dirname,'../artifacts/p0-integrity');
const executablePath='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
(async()=>{
  fs.mkdirSync(out,{recursive:true});const sourceHashes=fixture.codeHashes(),origin=await fixture.start();
  const browser=await chromium.launch({executablePath,headless:true,args:['--mute-audio']});let clients=[],persistent;
  const profile=path.resolve(__dirname,'../.tmp/p0-integrity-browser-profiles',crypto.randomUUID());fs.mkdirSync(profile,{recursive:true});
  const launch=()=>chromium.launchPersistentContext(profile,{executablePath,headless:true,args:['--mute-audio']});
  const restrict=async context=>context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  try{
    clients=await Promise.all([fixture.open(browser,fixture.accounts[0]),fixture.open(browser,fixture.accounts[0])]);
    await fixture.runRound(clients,'same-account-independent-attempts',['ARI','SRT'],'test');
    assert.equal(new Set(fixture.created.map(r=>r.resultId)).size,2);
    await Promise.all(clients.map(c=>c.context.close()));clients=[];
    persistent=await launch();await restrict(persistent);let page=await persistent.newPage();await page.goto(origin);
    await page.waitForFunction(()=>window.concurrencyAudit);await page.evaluate(account=>concurrencyAudit.login(account),fixture.accounts[0]);
    let mediaRequests=0;page.on('request',request=>{if(request.url().endsWith('.mp3'))mediaRequests++;});
    await page.locator('#audio-prepare').click();await page.evaluate(()=>ariAudioAudit.ready);await page.evaluate(()=>ariAudioAudit.play());
    assert.equal(mediaRequests,2,'Cold cache loads both real stimuli');
    await page.evaluate(()=>ariAudioAudit.reset());await page.locator('#audio-prepare').click();await page.evaluate(()=>ariAudioAudit.ready);await page.evaluate(()=>ariAudioAudit.play());
    assert.equal(mediaRequests,2,'Warm cache adds no media download');
    await persistent.setOffline(true);await page.evaluate(()=>concurrencyAudit.begin('PM','training'));
    const completed=await page.evaluate(()=>concurrencyAudit.complete());
    const raw=await page.evaluate(()=>JSON.stringify(concurrencyAudit.sync.readResultOutbox()[0].result));
    await persistent.close();persistent=await launch();await restrict(persistent);
    await persistent.route('**/rest/v1/**',route=>route.abort());page=await persistent.newPage();await page.goto(origin);
    await page.waitForFunction(()=>window.concurrencyAudit);await page.waitForFunction(id=>concurrencyAudit.runtime.isResultStorageReady(id),fixture.accounts[0].ownerId);
    const restored=await page.evaluate(()=>JSON.stringify(concurrencyAudit.sync.readResultOutbox()[0].result));
    // Only syncState can advance on a failed cloud attempt; acquired trials/identity stay exact.
    assert.deepEqual(JSON.parse(restored).trials,JSON.parse(raw).trials);assert.equal(JSON.parse(restored).resultId,completed.id);
    await page.evaluate(account=>concurrencyAudit.login(account),fixture.accounts[1]);
    const other=await page.evaluate(()=>concurrencyAudit.state());assert.equal(other.pending,0);assert.equal(other.lastConfirmedAt,null);
    const retained=await page.evaluate(async ownerId=>(await concurrencyAudit.store.readResultRows('outbox',ownerId)).length,fixture.accounts[0].ownerId);assert.equal(retained,1);
    await persistent.unroute('**/rest/v1/**');await page.evaluate(account=>concurrencyAudit.login(account),fixture.accounts[0]);
    await page.evaluate(()=>concurrencyAudit.sync.retryPendingResults());
    assert.equal((await page.evaluate(()=>concurrencyAudit.state())).pending,0);
    await page.evaluate(id=>concurrencyAudit.loadForAudit(id),completed.id);const integrity=await page.evaluate(id=>concurrencyAudit.integrity(id),completed.id);
    assert(integrity.ownerMatches);assert.equal(integrity.trialCount,24);
    assert.deepEqual(fixture.codeHashes(),sourceHashes);
    fs.writeFileSync(path.join(out,'boundaries.json'),JSON.stringify({status:'PASS',sourceHashes,sameAccountIndependentAttempts:2,
      browserProcessRestart:'PASS',rawTrialsRetained:24,accountSwitchPendingIsolation:'PASS',otherOwnerFalseSyncAcknowledgement:0,
      nativeAudioColdRequests:2,nativeAudioWarmRequests:0,
      recoveredOriginalResult:'PASS',differentAccountRowsVisible:integrity.foreignRowsVisible,productionTestWrites:0},null,2));
    console.log(JSON.stringify({status:'PASS',restart:true,ownerIsolation:true}));
  }finally{if(persistent)await persistent.close();await Promise.all(clients.map(c=>c.context.close()));await browser.close();fixture.server.closeAllConnections?.();await new Promise(resolve=>fixture.server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
