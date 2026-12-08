// Before/after use identical ordinary-auth/native-database workloads, no mock API.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
const fixture=require('./p0-concurrency-browser.cjs'),out=path.resolve(__dirname,'../artifacts/p0-integrity');
const {sql}=require('./p0-concurrency-db.cjs');
const databaseStats=()=>JSON.parse(sql(fixture.c,"select json_build_object('xactCommit',xact_commit,'xactRollback',xact_rollback,'blocksRead',blks_read,'blocksHit',blks_hit,'rowsInserted',tup_inserted,'rowsUpdated',tup_updated,'deadlocks',deadlocks) from pg_stat_database where datname=current_database();"));
const baseline=process.env.EF_P0_BASELINE_REF||null;
(async()=>{
  fs.mkdirSync(out,{recursive:true});await fixture.start();
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio']});let clients=[];
  try{
    clients=await Promise.all(fixture.accounts.slice(0,4).map(account=>fixture.open(browser,account)));
    await Promise.all(clients.map(client=>client.page.evaluate(()=>{
      window.__syncLongTasks=[];
      if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>list.getEntries().forEach(entry=>window.__syncLongTasks.push(Math.round(entry.duration)))).observe({type:'longtask'});
    })));
    const rounds=[];
    const databaseBefore=databaseStats();
    for(let round=0;round<3;round++){
      const started=Date.now(),before=fixture.requests.length;
      await fixture.runRound(clients,'comparison-steady-'+round,['SRT','PM','CBT','ARI'],'test');
      rounds.push({durationMs:Date.now()-started,apiRequests:fixture.requests.length-before,results:4});
    }
    fixture.setPhase({load:4,scenario:'comparison-permanent'});
    const client=clients[0];await client.page.evaluate(()=>concurrencyAudit.begin('ARI','training'));
    // Every main write is forbidden by the proxy, preserving a genuine 403 response.
    await client.context.route('**/rest/v1/game_results*',async route=>{
      if(['POST','PATCH'].includes(route.request().method()))await route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({code:'42501',message:'Isolated permission denial'})});else await route.continue();
    });
    let denied=0;client.page.on('response',response=>{if(response.status()===403)denied++;});
    await client.page.evaluate(()=>concurrencyAudit.complete());
    for(let pass=0;pass<4;pass++)await client.page.evaluate(()=>concurrencyAudit.flush());
    const pending=await client.page.evaluate(()=>concurrencyAudit.sync.readResultOutbox()[0]);
    assert(pending,'Failed record must remain durable');
    if(!baseline){assert.equal(denied,1);assert.equal(pending.retryClass,'permanent_failed');}
    else assert(denied>=4,'Baseline reproduces repeated permanent requests');
    await client.context.unroute('**/rest/v1/game_results*');
    await client.page.evaluate(async()=>{if(concurrencyAudit.sync.retryPendingResults)await concurrencyAudit.sync.retryPendingResults();else await concurrencyAudit.flush();});
    assert.equal((await client.page.evaluate(()=>concurrencyAudit.state())).pending,0);
    const requests=fixture.requests.filter(r=>r.scenario.startsWith('comparison-steady'));
    const databaseAfter=databaseStats();
    const longTasks=await Promise.all(clients.map(client=>client.page.evaluate(()=>window.__syncLongTasks)));
    fixture.setPhase({load:1,scenario:'headers-with-stalled-body'});
    fixture.faults.set(client.account.ownerId,{bodyDelay:21000});
    const bodyStarted=Date.now();
    const body=await client.page.evaluate(async()=>{
      const {error}=await concurrencyAudit.supabase.from('game_results').select('id').limit(1).retry(false);
      return {code:error&&/API request timed out/.test(error.message||'')?'RequestTimeout':error?.code||null,
        sdkClearedClientErrorCode:Boolean(error&&!error.code),transportTimeoutObserved:concurrencyAudit.getReliabilityDiagnostics().some(event=>event.stage==='api.timeout')};
    });
    const bodyDurationMs=Date.now()-bodyStarted;fixture.faults.clear();
    if(!baseline){assert.equal(body.code,'RequestTimeout');assert(bodyDurationMs>=19500&&bodyDurationMs<23000);}
    else {assert.equal(body.code,null);assert(bodyDurationMs>=20500);}
    const a=requests.map(r=>r.durationMs).sort((x,y)=>x-y),p=n=>a[Math.ceil(a.length*n)-1];
    fs.writeFileSync(path.join(out,baseline?'performance-before.json':'performance-after.json'),JSON.stringify({status:'PASS',baselineRef:baseline,rounds,
      metrics:{requests:requests.length,medianMs:p(.5),p95Ms:p(.95),maximumMs:a.at(-1),timeoutCount:requests.filter(r=>r.status===0).length,errorRate:requests.filter(r=>r.status>=400||r.status===0).length/requests.length},
      permanent403RequestsAcrossFourWorkerPasses:denied,sourceRetained:true,stalledBody:{durationMs:bodyDurationMs,errorCode:body.code,deadlineEnforced:!baseline,sdkClearedClientErrorCode:body.sdkClearedClientErrorCode,transportTimeoutObserved:body.transportTimeoutObserved},longTasksPerContext:longTasks,
      databaseCounters:{before:databaseBefore,after:databaseAfter,delta:Object.fromEntries(Object.keys(databaseBefore).map(key=>[key,databaseAfter[key]-databaseBefore[key]])),scope:'pg_stat_database counters update asynchronously; not per-query execution latency'},
      scope:'Identical 4-context synthetic workload; proxy API duration is time to response headers, including injected delay; permission fault is an injection, not a production DB error',productionTestWrites:0},null,2));
    console.log(JSON.stringify({status:'PASS',baseline:Boolean(baseline),permanent403Requests:denied}));
  }finally{await Promise.all(clients.map(c=>c.context.close()));await browser.close();fixture.server.closeAllConnections?.();await new Promise(resolve=>fixture.server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
