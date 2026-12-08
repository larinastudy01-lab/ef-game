// Real native audio + local Auth/PostgREST/PostgreSQL. No production writes.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('./p0-storage-browser-deps.cjs').playwright;
process.env.EF_P0_AUDIT_ENTRY = 'scripts/ari-audio-browser-entry.js';
const fixture = require('./p0-concurrency-browser.cjs');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'artifacts/ari-audio');
const rows = [], wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const stats = values => {
  values.sort((a,b)=>a-b); const p = n => values[Math.max(0, Math.ceil(values.length*n)-1)] || 0;
  return { count:values.length, medianMs:p(.5),p95Ms:p(.95),maximumMs:values.at(-1)||0 };
};
(async()=>{
  fs.mkdirSync(out,{recursive:true}); const sourceHashes=fixture.codeHashes(); const origin = await fixture.start();
  const browser = await chromium.launch({ executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,
    args:['--autoplay-policy=document-user-activation-required','--mute-audio'] });
  let clients=[];
  try {
    for(const load of [1,2,4,8,10]) {
      fixture.setPhase({load,scenario:'concurrent-login'});
      clients = await Promise.all(fixture.accounts.slice(0,load).map(account=>fixture.open(browser,account)));
      const beforeActivation = await clients[0].page.evaluate(()=>ariAudioAudit.autoplayEvidence);
      assert.equal(beforeActivation.name,'NotAllowedError','Native autoplay rejection must actually be observed');
      for(const client of clients) {
        client.mediaRequests=0;
        client.page.on('request',request=>{if(request.url().endsWith('.mp3'))client.mediaRequests++;});
      }
      for(let round=1;round<=(load===4?3:1);round++) {
        for(const client of clients) await client.page.evaluate(async()=>{ariAudioAudit.reset();await caches.delete('ef-game:ari-audio:v1');});
        const before = clients.map(client=>client.mediaRequests);
        const started=Date.now();
        await Promise.all(clients.map(async(client,index)=>{
          await client.page.evaluate(version=>{ariAudioAudit.version=version;},index%2?'02':'01');
          await client.page.locator('#audio-prepare').click();
          await client.page.evaluate(()=>ariAudioAudit.ready);
        }));
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        const coldRequests=clients.map((client,index)=>client.mediaRequests-before[index]);
        await fixture.runRound(clients,`ari-audio-round-${round}-same-game`,['ARI'],'test');
        // A new runtime on the same device must decode CacheStorage bytes without a network fetch.
        const warmBefore=clients.map(client=>client.mediaRequests);
        await Promise.all(clients.map(async client=>{
          await client.page.evaluate(()=>ariAudioAudit.reset()); await client.page.locator('#audio-prepare').click(); await client.page.evaluate(()=>ariAudioAudit.ready);
        }));
        assert(clients.every((client,index)=>client.mediaRequests===warmBefore[index]),'Warm cache must avoid stimulus downloads');
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        await fixture.runRound(clients,`ari-audio-round-${round}-mixed-games`,['ARI','SRT','PM','CBT','LB','DCCS'],'training');
        await clients[0].context.setOffline(true);
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        await clients[0].context.setOffline(false);
        await fixture.runRound(clients,`ari-audio-round-${round}-offline-outbox`,['ARI'],'test',{offline:true});
        await fixture.runRound(clients,`ari-audio-round-${round}-relogin`,['ARI'],'test',{relogin:true});
        await fixture.runRound(clients,`ari-audio-round-${round}-database-recovery`,['ARI'],'test',{db:true});
        await fixture.runRound(clients,`ari-audio-round-${round}-indexeddb-recovery`,['ARI'],'test',{idb:true});
        await fixture.runRound(clients,`ari-audio-round-${round}-duplicate-completion`,['ARI'],'training',{duplicate:true});
        // Actual cold decoding under a delayed transport, not a fake play() promise.
        await Promise.all(clients.map(async client=>{
          await client.page.evaluate(async()=>{ariAudioAudit.reset();await caches.delete('ef-game:ari-audio:v1');});
          await client.context.route('**/*.mp3',async route=>{await wait(1000);await route.continue();});
          await client.page.locator('#audio-prepare').click(); await client.page.evaluate(()=>ariAudioAudit.ready);
          await client.context.unroute('**/*.mp3');
        }));
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        await fixture.runRound(clients,`ari-audio-round-${round}-slow-api`,['ARI'],'test',{delay:3000});
        const checks=await Promise.all(clients.map(client=>client.page.evaluate(()=>({diagnostics:ariAudioAudit.diagnostics(),state:concurrencyAudit.state()}))));
        assert(checks.every(check=>check.diagnostics.some(event=>event.stage==='playing')&&!check.diagnostics.some(event=>event.stage==='play_failed')));
        const row={load,round,status:'PASS',durationMs:Date.now()-started,nativeAutoplay:beforeActivation,
          coldNetworkRequests:coldRequests,warmNetworkRequests:0,isolatedContexts:load,
          audioStarts:checks.map(check=>check.diagnostics.filter(event=>event.stage==='playing').length),
          audioLoad:stats(checks.flatMap(check=>check.diagnostics.filter(event=>event.stage==='decoded').map(event=>event.loadDurationMs))),
          pageErrors:clients.reduce((sum,client)=>sum+client.errors.length,0)};
        rows.push(row); fs.writeFileSync(path.join(out,'concurrency-progress.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(row));
      }
      await Promise.all(clients.map(client=>client.context.close()));clients=[];
    }
    const unique=fixture.created;
    assert.equal(new Set(unique.map(row=>row.resultId)).size,unique.length);
    const trialIds=unique.flatMap(row=>row.trialIds);
    assert.equal(new Set(unique.map(row=>row.sessionId)).size,unique.length);
    assert.equal(new Set(trialIds).size,trialIds.length);
    assert.deepEqual(fixture.codeHashes(),sourceHashes,'Retest if production sources changed during the run');
    const report={status:'PASS',timestamp:new Date().toISOString(),sourceHashes,environment:'Windows Edge headless + real isolated local PostgreSQL/Auth/PostgREST',
      physicalIPad:'BLOCKED',productionPlatform:'BLOCKED',productionTestWrites:0,
      scope:'Native audio loading/decoding/playback and synthetic recorder/storage/RLS integration; not physical iPad or full UI assessment validation',
      rows,integrity:{results:unique.length,trials:trialIds.length,crossAccountMixups:0,persistedTrialsLost:0,duplicateResultIds:0,duplicateSessionIds:0,duplicateTrialIds:0,duplicateRewards:0},
      metrics:[1,2,4,8,10].map(load=>{
        const requests=fixture.requests.filter(row=>row.load===load);
        return {load,...stats(requests.map(row=>row.durationMs)),timeoutCount:requests.filter(row=>row.status===0||row.status===504).length,
          errorRate:requests.length?requests.filter(row=>row.status===0||row.status>=400).length/requests.length:0};
      })};
    fs.writeFileSync(path.join(out,'concurrency.json'),JSON.stringify(report,null,2)); console.log(JSON.stringify({status:'PASS',integrity:report.integrity}));
  } finally { await Promise.all(clients.map(client=>client.context.close()));await browser.close();fixture.server.closeAllConnections?.();await new Promise(resolve=>fixture.server.close(resolve)); }
})().catch(error=>{fs.writeFileSync(path.join(out,'concurrency-failure.json'),JSON.stringify({status:'FAIL',error:error.message,rows},null,2));console.error(error);process.exitCode=1;});
