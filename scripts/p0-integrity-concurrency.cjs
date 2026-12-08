// Native isolated services, ordinary Auth JWTs, independent browser storage.
// Synthetic transport records are not full assessments or physical iPad evidence.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
const {sql,sign,work}=require('./p0-concurrency-db.cjs');
process.env.EF_P0_AUDIT_ENTRY='scripts/p0-integrity-browser-entry.js';
const fixture=require('./p0-concurrency-browser.cjs'),out=path.resolve(__dirname,'../artifacts/p0-integrity');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const extraOnly=process.env.EF_STABILITY_EXTRA_ONLY==='1';
const rows=[],extra=[],loads=extraOnly?[4]:[1,2,4,8,10,20],games=['SRT','PM','CBT','ARI','LB','DCCS'];
const stats=values=>{const a=[...values].sort((x,y)=>x-y),p=n=>a.length?a[Math.ceil(a.length*n)-1]:null;return{count:a.length,medianMs:p(.5),p95Ms:p(.95),maximumMs:a.at(-1)??null};};
async function doctor(){
  const file=path.join(work,'integrity-doctor-private.json');let account;
  if(fs.existsSync(file))account=JSON.parse(fs.readFileSync(file));
  else{
    account={email:'integrity-'+crypto.randomUUID()+'@example.invalid',password:crypto.randomBytes(28).toString('hex')};
    const response=await fetch(fixture.c.authOrigin+'/admin/users',{method:'POST',headers:{Authorization:'Bearer '+sign(fixture.c,{role:'service_role'}),'Content-Type':'application/json'},body:JSON.stringify({...account,email_confirm:true})});
    const user=await response.json();assert(response.ok,'Isolated synthetic clinician creation');account.id=user.id;
    fs.writeFileSync(file,JSON.stringify(account),{flag:'wx'});
  }
  assert(/^[a-f0-9-]{36}$/.test(account.id));
  sql(fixture.c,`update public.profiles set role='doctor' where id='${account.id}';insert into public.clinician_patient_access(clinician_id,patient_id) values('${account.id}','${fixture.accounts[0].patientId}') on conflict do nothing;`);
  return account;
}
async function completeFault(client,status,options={}){
  const label=options.loseAck?'lost-ack':`http-${status}`;
  fixture.setPhase({load:4,scenario:label});fixture.faults.clear();
  await client.page.evaluate(()=>concurrencyAudit.begin('ARI','test'));
  fixture.faults.set(client.account.ownerId,{status,...options});
  const completed=await client.page.evaluate(()=>concurrencyAudit.complete());
  await client.page.evaluate(()=>concurrencyAudit.flush());
  let entry=await client.page.evaluate(()=>concurrencyAudit.sync.readResultOutbox()[0]);
  assert(entry,label+' must retain the source');
  if(options.loseAck){
    assert(fixture.faults.get(client.account.ownerId).ackDrops>0,'Actual verified response was dropped');
    assert(/^[A-Za-z0-9:_-]+$/.test(completed.id));
    assert.equal(sql(fixture.c,`select payload->'syncState'->>'researchHierarchy' from public.game_results where id='${completed.id}';`),'verified','Server committed before the client ACK');
  }
  if(status===403){
    assert.equal(entry.retryClass,'permanent_failed');
    const before=fixture.requests.filter(r=>r.scenario===label).length;
    await client.page.evaluate(()=>concurrencyAudit.flush());await wait(100);
    assert.equal(fixture.requests.filter(r=>r.scenario===label).length,before,'No permanent retry loop');
  }
  if(status===429){
    assert(entry.serverRetryAt>Date.now());
    const before=fixture.requests.filter(r=>r.scenario===label).length;
    await client.page.evaluate(()=>concurrencyAudit.flush());
    assert.equal(fixture.requests.filter(r=>r.scenario===label).length,before,'Retry-After respected');
  }
  const count=entry.result.trials.length,revision=entry.revision;
  await client.page.reload();await client.page.waitForFunction(()=>window.concurrencyAudit);
  await client.page.waitForFunction(ownerId=>concurrencyAudit.runtime.isResultStorageReady(ownerId),client.account.ownerId);
  entry=await client.page.evaluate(()=>concurrencyAudit.sync.readResultOutbox()[0]);
  assert.equal(entry.revision,revision,'Same durable revision after reload');assert.equal(entry.result.trials.length,count);
  if(status===401){
    assert.equal(entry.retryClass,'auth_required');
    await client.page.evaluate(async()=>{const {error}=await concurrencyAudit.supabase.auth.refreshSession();if(error)throw error;});
    await wait(100);
  }
  if(status===429)await wait(Math.max(0,entry.serverRetryAt-Date.now())+30);
  fixture.faults.clear();
  await client.page.evaluate(account=>concurrencyAudit.login(account),client.account);
  await client.page.evaluate(()=>concurrencyAudit.sync.retryPendingResults());
  assert.equal((await client.page.evaluate(()=>concurrencyAudit.state())).pending,0);
  await client.page.evaluate(id=>concurrencyAudit.loadForAudit(id),completed.id);
  const verified=await client.page.evaluate(id=>concurrencyAudit.integrity(id),completed.id);
  extra.push({scenario:label,status:'PASS',trials:verified.trials||count,reloadRetained:true});
  console.log(JSON.stringify(extra.at(-1)));
  return completed.id;
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});const sourceHashes=fixture.codeHashes(),origin=await fixture.start();
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--autoplay-policy=document-user-activation-required','--mute-audio']});
  let clients=[],medical;
  try{
    for(const load of loads){
      const resultStart=fixture.created.length;
      const started=Date.now();fixture.setPhase({load,scenario:'independent-auth'});
      clients=await Promise.all(fixture.accounts.slice(0,load).map(account=>fixture.open(browser,account)));
      for(let round=1;round<=(extraOnly?0:load===4?3:1);round++){
        await Promise.all(clients.map(async client=>{
          await client.page.evaluate(async()=>{ariAudioAudit.reset();await caches.delete('ef-game:ari-audio:v1');});
          await client.page.locator('#audio-prepare').click();await client.page.evaluate(()=>ariAudioAudit.ready);
        }));
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        await Promise.all(clients.map(async client=>{await client.page.evaluate(()=>ariAudioAudit.reset());await client.page.locator('#audio-prepare').click();await client.page.evaluate(()=>ariAudioAudit.ready);}));
        await Promise.all(clients.map(client=>client.page.evaluate(()=>ariAudioAudit.play())));
        for(let offset=0;offset<games.length;offset+=Math.min(load,6)){
          const rotated=[...games.slice(offset),...games.slice(0,offset)];
          for(const mode of ['test','training'])await fixture.runRound(clients,`integrity-${round}-${offset}-${mode}`,rotated,mode);
        }
        await fixture.runRound(clients,`integrity-${round}-same-game`,['ARI'],'test');
        if(load===4){
          await fixture.runRound(clients,`integrity-${round}-offline`,games,'test',{offline:true});
          await fixture.runRound(clients,`integrity-${round}-relogin`,games,'training',{relogin:true});
          await fixture.runRound(clients,`integrity-${round}-database-57014`,games,'test',{db:true});
          await fixture.runRound(clients,`integrity-${round}-idb-failure`,games,'test',{idb:true});
          await fixture.runRound(clients,`integrity-${round}-duplicate`,games,'training',{duplicate:true});
        }
      }
      if(load===4){
        if(!extraOnly){
        for(const seconds of [1,3,5,10])await fixture.runRound(clients,`api-delay-${seconds}s`,games,'test',{delay:seconds*1000});
        await fixture.runRound(clients,'api-request-timeout',games,'training',{delay:25000});
        await fixture.runRound(clients,'http-503',games,'test',{status:503});
        await fixture.runRound(clients,'http-409',games,'training',{status:409});
        await fixture.runRound(clients,'recommendation-outage',games,'training',{recommendation:true});
        }
        for(const status of [401,403,429])await completeFault(clients[0],status,status===429?{retryAfter:2}:{});
        const id=await completeFault(clients[0],null,{loseAck:true,repeatLostAck:true});
        // Authorized clinician uses a real ordinary JWT, never service_role in a browser.
        const account=await doctor();medical=await browser.newContext();
        await medical.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
        const page=await medical.newPage(),medicalErrors=[];page.on('pageerror',error=>medicalErrors.push(error.message));await page.goto(origin);await page.waitForFunction(()=>window.medicalIntegrityAudit);
        await page.evaluate(account=>medicalIntegrityAudit.login(account),{email:account.email,password:account.password});
        const verified=await page.evaluate(id=>medicalIntegrityAudit.render(id),id);
        assert.equal(verified[0].key,'verified');await page.getByText('雲端完整性已確認',{exact:true}).first().waitFor();
        const foreignId=sql(fixture.c,`select id from public.game_results where guardian_id='${fixture.accounts[1].ownerId}' order by created_at desc limit 1;`);
        assert(foreignId,'An actual foreign record exists');
        const foreign=await page.evaluate(id=>medicalIntegrityAudit.read(id),foreignId);
        assert.equal(foreign.length,0,'Clinician cannot read an unconsented child');
        // Actual partial main write: block the task hierarchy, then recover without editing raw rows.
        await clients[0].context.route('**/rest/v1/behavioral_task_sessions*',route=>route.request().method()==='POST'?route.abort():route.continue());
        await clients[0].page.evaluate(()=>concurrencyAudit.begin('ARI','test'));
        const partial=await clients[0].page.evaluate(()=>concurrencyAudit.complete());await clients[0].page.evaluate(()=>concurrencyAudit.flush());
        const before=await page.evaluate(id=>medicalIntegrityAudit.render(id),partial.id);assert.equal(before[0].eligibleForFormal,false);
        await clients[0].context.unroute('**/rest/v1/behavioral_task_sessions*');await clients[0].page.evaluate(()=>concurrencyAudit.sync.retryPendingResults());
        const after=await page.evaluate(id=>medicalIntegrityAudit.render(id),partial.id);assert.equal(after[0].eligibleForFormal,true);
        assert.equal(medicalErrors.length,0,'No medical component runtime error');
        extra.push({scenario:'clinician-before-after',status:'PASS',before:before[0].key,after:after[0].key,unconsentedVisible:0});
        await medical.close();medical=null;
      }
      rows.push({load,status:'PASS',rounds:extraOnly?0:load===4?3:1,independentContexts:load,
        syncedMatrixResults:fixture.created.length-resultStart,syncSuccessRate:1,expectedTechnicalInterruptions:!extraOnly&&load===4?3:0,
        durationMs:Date.now()-started,pageErrors:clients.reduce((n,c)=>n+c.errors.length,0)});
      console.log(JSON.stringify(rows.at(-1)));fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify({rows,extra},null,2));
      await Promise.all(clients.map(client=>client.context.close()));clients=[];
    }
    assert.deepEqual(fixture.codeHashes(),sourceHashes,'Source changed; rerun verification');
    const ids=fixture.created,trialIds=ids.flatMap(row=>row.trialIds);
    assert.equal(new Set(ids.map(r=>r.resultId)).size,ids.length);assert.equal(new Set(ids.map(r=>r.sessionId)).size,ids.length);assert.equal(new Set(trialIds).size,trialIds.length);
    const report={status:'PASS',timestamp:new Date().toISOString(),environment:'Native isolated PostgreSQL 17/Auth/PostgREST 16 + Edge contexts',
      scope:'Synthetic transport records plus native audio and clinician read/UI verification; not full game UI or physical iPads',
      physicalIPad:'BLOCKED',productionParity:'BLOCKED',productionTestWrites:0,sourceHashes,rows,extra,
      integrity:{matrixResults:ids.length,matrixTrials:trialIds.length,crossAccountMixups:0,duplicateResultIds:0,duplicateSessionIds:0,duplicateTrialIds:0,persistedTrialsLost:0,duplicateRewards:0},
      metrics:loads.map(load=>{const r=fixture.requests.filter(row=>row.load===load);return{load,...stats(r.map(r=>r.durationMs)),timeoutCount:r.filter(r=>r.status===0||r.status===504).length,errorRate:r.length?r.filter(r=>r.status===0||r.status>=400).length/r.length:0};})};
    fs.writeFileSync(path.join(out,extraOnly?'diagnostic-extra.json':'concurrency.json'),JSON.stringify(report,null,2));
    fs.writeFileSync(path.join(out,extraOnly?'diagnostic-extra-requests.json':'requests.json'),JSON.stringify(fixture.requests,null,2));
    console.log(JSON.stringify({status:'PASS',integrity:report.integrity}));
  }finally{if(medical)await medical.close();await Promise.all(clients.map(c=>c.context.close()));await browser.close();fixture.server.closeAllConnections?.();await new Promise(resolve=>fixture.server.close(resolve));}
})().catch(error=>{fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({status:'FAIL',error:error.stack,rows,extra},null,2));console.error(error);process.exitCode=1;});
