// Four independent contexts. Real SRT UI/decoded images, synthetic browser time
// and explicitly mocked narration; real local DB transport in separate contexts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
process.env.EF_P0_AUDIT_ENTRY='scripts/srt-pilot-browser-entry.js';
const fixture=require('./p0-concurrency-browser.cjs'),out=path.resolve(__dirname,'../artifacts/srt-pilot');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.mkdirSync(out,{recursive:true});const sourceHashes=fixture.codeHashes();const origin=await fixture.start();
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio']});
 const contexts=[],ui=[],db=[];
 try{
  const results=await Promise.all([0,1,2,3].map(async index=>{
   const version=index%2?'02':'01';const context=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true});contexts.push(context);
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   await context.addInitScript(()=>{window.Audio=function(src){const a=document.createElement('audio');a.src=src||'';a.play=()=>{queueMicrotask(()=>a.dispatchEvent(new Event('ended')));return Promise.resolve();};a.pause=()=>{};return a;};});
   const page=await context.newPage();page.setDefaultTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.install();await page.goto(origin+'/?gameTesting=1');await page.waitForFunction(()=>window.srtPilotAudit);
   await page.evaluate(version=>srtPilotAudit.mount(version),version);
   await page.getByRole('button',{name:'進入遊戲',exact:true}).click();await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
   for(let step=0;step<250;step++){
    if(await page.getByTestId('srt-game-area').count())break;
    const demo=page.getByTestId('srt-practice-example');if(await demo.count())await demo.click();
    const target=page.getByTestId('srt-practice-target');if(await target.count()&&await target.getAttribute('data-target-type')==='normal')await target.click();
    await page.clock.runFor(200);
   }
   assert.equal(await page.getByTestId('srt-game-area').count(),1,'Actual practice must pass before formal timing');
   // All 8 minutes are virtual browser time. No claim about physical display timing.
   await page.clock.runFor(480000);
   const raw=await page.evaluate(()=>srtPilotAudit.result());
   assert(raw&&raw.status==='completed');assert.equal(raw.durationMs,480000);assert.equal(raw.protocolVersion,'3.0.0-pilot.1');assert.equal(raw.testVersion,version);
   assert(raw.trials.length>150);assert(raw.trials.every(t=>t.trialValidity==='valid'&&t.stimulusOffsetMs-t.stimulusOnsetMs===1200));
   assert(raw.trials.slice(1).every(t=>t.stimulusIntervalMs>=2000&&t.stimulusIntervalMs<=3020));
   for(let i=0;i+4<=raw.trials.length;i+=4)assert.equal(raw.trials.slice(i,i+4).filter(t=>t.targetType==='rotten').length,1);
   assert.equal(errors.length,0);
   ui.push({context:index+1,version,status:'PASS',trials:raw.trials.length,durationMs:raw.durationMs,overlaps:0,invalidTrials:0,pageErrors:errors.length});
   await page.screenshot({path:path.join(out,`formal-${index+1}-test${version}.png`)});await context.close();
   return raw;
  }));
  console.log(JSON.stringify({stage:'UI',status:'PASS',contexts:ui.length}));
  const clients=await Promise.all(fixture.accounts.slice(0,4).map(a=>fixture.open(browser,a)));contexts.push(...clients.map(c=>c.context));
  const ids=await Promise.all(clients.map((client,index)=>client.page.evaluate(raw=>srtPilotAudit.persist(raw),results[index])));
  for(let n=0;n<100;n++){
   await Promise.all(clients.map(c=>c.page.evaluate(()=>concurrencyAudit.flush())));
   const states=await Promise.all(clients.map(c=>c.page.evaluate(()=>concurrencyAudit.state())));
   if(states.every(s=>s.pending===0&&!s.storageError))break;
   if(n===99)throw Error('Isolated sync did not settle');await wait(200);
  }
  const checks=await Promise.all(clients.map((c,i)=>c.page.evaluate(id=>srtPilotAudit.verify(id),ids[i])));
  for(const [i,check] of checks.entries()){
   assert(check.verified&&check.rawMatches&&check.rawTrialMatches&&check.ownerMatches&&check.medicalEligible);assert.equal(check.foreignVisible,0);assert.equal(check.protocolVersion,'3.0.0-pilot.1');
   assert.equal(check.medicalTrials,results[i].trials.length);assert.equal(clients[i].errors.length,0);
   db.push({context:i+1,status:'PASS',trials:check.trialIds.length,version:check.protocolVersion,rawFieldsPreserved:true,medicalEligible:true,crossAccountMixups:0});
  }
  const trialIds=checks.flatMap(c=>c.trialIds);assert.equal(new Set(trialIds).size,trialIds.length);assert.equal(new Set(ids).size,4);assert.equal(new Set(checks.map(c=>c.sessionId)).size,4);
  fs.writeFileSync(path.join(out,'browser-database.json'),JSON.stringify({status:'PASS',timestamp:new Date().toISOString(),sourceHashes,uiTime:'Playwright synthetic clock; narration mocked; native images and actual SRT/practice components',database:'real loopback PostgreSQL/Auth/PostgREST; fresh contexts and different synthetic accounts',productionDatabaseWrites:0,physicalIPad:'BLOCKED',ui,db,integrity:{results:4,trials:trialIds.length,duplicateTrialIds:0,duplicateResultIds:0,duplicateSessionIds:0,crossAccountMixups:0}},null,2));
  console.log(JSON.stringify({status:'PASS',ui,db}));
 }finally{await Promise.all(contexts.map(c=>c.close().catch(()=>{})));await browser.close();fixture.server.closeAllConnections?.();await new Promise(r=>fixture.server.close(r));}
})().catch(error=>{fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'browser-failure.json'),JSON.stringify({status:'FAIL',error:error.message},null,2));console.error(error.message);process.exitCode=1;});
