// Production build UI with REAL loopback Auth/PostgREST responses. No API response doubles.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {config,verify,sign,work}=require('./p0-concurrency-db.cjs');
const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');
const {loadSource}=require('./p0/source-loader.cjs');
const {buildBehavioralHierarchy}=loadSource('src/analytics/trials/buildBehavioralHierarchy.js');
const {behavioralDerivationRows}=loadSource('src/lib/behavioralSync.js');
const training=require('./ef-core-game-drivers.cjs').drivers,formal=require('./p0-storage-formal-drivers.cjs').drivers;
const root=path.resolve(__dirname,'..'),build=path.join(root,'build'),out=path.join(root,'artifacts/p0-concurrency');
const c=config();verify(c);
const accounts=JSON.parse(fs.readFileSync(path.join(work,'accounts-private.json'),'utf8'));
const configured=require('dotenv').parse(fs.readFileSync(path.join(root,'.env.production'))).REACT_APP_SUPABASE_URL;
const productionOrigin=new URL(configured).origin,ref=new URL(configured).hostname.split('.')[0],base='/ef-game/site';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf','.ico':'image/x-icon'};
const results=[],identities=[];
const buildSha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(build,'asset-manifest.json'))).digest('hex');
const interruptRun=process.argv.includes('--interrupt'),storageRun=process.argv.includes('--storage-failure');
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 const relative=new URL(req.url,'http://localhost').pathname.replace(/^\/ef-game\/site/,'');
 let file=path.resolve(build,'.'+decodeURIComponent(relative));
 if(!file.startsWith(build+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(build,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
async function rows(page){return page.evaluate(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ef-game:results:v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const get=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const tx=db.transaction(['history','outbox','payloads','metadata'],'readonly'),history=await get(tx.objectStore('history').getAll()),pending=await get(tx.objectStore('outbox').getAll());
 const map=new Map();for(const row of [...pending,...history]){const payload=await get(tx.objectStore('payloads').get(row.payloadId));map.set(row.resultId,{...row,result:JSON.parse(payload.text)})}
 const receipts=(await get(tx.objectStore('metadata').getAll())).filter(row=>row.kind==='completion-effect');db.close();return{records:[...map.values()],receipts};
})}
async function read(table,filters,token){
 const all=[];for(let offset=0;;offset+=200){const url=new URL('/'+table,c.restOrigin);url.searchParams.set('select','*');url.searchParams.set('order','id');url.searchParams.set('offset',offset);url.searchParams.set('limit',200);for(const [key,value]of Object.entries(filters))url.searchParams.set(key,value);
 const response=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('LOCAL_READ_'+response.status+'_'+table);const page=await response.json();all.push(...page);if(page.length<200)return all;
 }
}
async function cloudCheck(record,session){
 let main;for(let n=0;n<120;n++){main=(await read('game_results',{id:'eq.'+record.result.resultId},session.access_token))[0];if(main?.payload?.syncState?.researchHierarchy==='verified')break;await new Promise(resolve=>setTimeout(resolve,250))}
 assert.equal(main?.payload?.syncState?.researchHierarchy,'verified','Actual cloud hierarchy ACK');
 assert.equal(main.guardian_id,session.user.id);assert.equal(main.patient_id,record.childId);assert.deepEqual(main.payload.trials,record.result.trials);
 const hierarchy=buildBehavioralHierarchy(record.result),sessions=await read('behavioral_sessions',{source_result_id:'eq.'+main.id},session.access_token);
 assert.equal(sessions.length,1);assert.equal(sessions[0].id,hierarchy.session.sessionId);
 const tasks=await read('behavioral_task_sessions',{session_id:'eq.'+sessions[0].id},session.access_token);assert.equal(tasks.length,1);assert.equal(tasks[0].id,hierarchy.taskSession.taskSessionId);
 const trials=await read('behavioral_trials',{task_session_id:'eq.'+tasks[0].id},session.access_token);assert.equal(trials.length,record.result.trials.length);
 for(const trial of hierarchy.trials)assert.deepEqual(trials.find(row=>row.id===trial.trialId)?.raw_data,trial.rawData);
 const derived=[];for(let n=0;n<trials.length;n+=200)derived.push(...await read('behavioral_trial_derivations',{trial_id:'in.('+trials.slice(n,n+200).map(row=>row.id).join(',')+')',is_current:'eq.true'},session.access_token));
 const expected=JSON.parse(JSON.stringify(behavioralDerivationRows(hierarchy,sessions[0].participant_id)));assert.equal(derived.length,expected.length);
 for(const row of expected){const actual=derived.find(item=>item.trial_id===row.trial_id);for(const key of Object.keys(row))assert.deepEqual(actual?.[key],row[key])}
 return{resultId:main.id,sessionId:sessions[0].id,trialIds:trials.map(row=>row.id)};
}
async function play(browser,origin,load,index,task,mode){
 const started=Date.now(),account=accounts[index],errors=[],apiErrors=[];let forwarded=0,blocked=0;
 const response=await fetch(c.authOrigin+'/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:account.password})});
 const session=await response.json();assert(response.ok&&session.user.id===account.ownerId);
 const context=await browser.newContext({viewport:{width:1180,height:820}});
 if(context.routeWebSocket)await context.routeWebSocket('**/*',socket=>socket.close());
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());if(url.origin===origin)return route.continue();
  if(url.origin!==productionOrigin){blocked++;return route.abort()}
  const auth=url.pathname.startsWith('/auth/v1/'),rest=url.pathname.startsWith('/rest/v1/');if(!auth&&!rest){blocked++;return route.abort()}
  const upstream=new URL(url.pathname.slice(auth?'/auth/v1'.length:'/rest/v1'.length)+url.search,auth?c.authOrigin:c.restOrigin);
  assert.equal(upstream.hostname,'127.0.0.1');
  const headers={...request.headers(),apikey:sign(c,{role:'anon'})};delete headers.host;delete headers.cookie;
  try{forwarded++;const actual=await route.fetch({url:upstream.href,headers,timeout:30000,maxRedirects:0});if(!actual.ok()){const body=await actual.json().catch(()=>({}));apiErrors.push({path:url.pathname,status:actual.status(),code:body.code||null})}return await route.fulfill({response:actual})}catch{return await route.abort().catch(()=>{})}
 });
 await context.addInitScript(({session,ref,account})=>{
  if(!localStorage.getItem('p0-real-ui-fixture')){
  localStorage.setItem('p0-real-ui-fixture','1');localStorage.setItem('sb-'+ref+'-auth-token',JSON.stringify(session));
  localStorage.setItem('currentChild',JSON.stringify({childId:account.patientId,id:account.patientId,guardian_id:account.ownerId,name:'Synthetic'}));
  }
  HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')queueMicrotask(()=>{this.dispatchEvent(new Event('playing'));if(!this.loop)this.dispatchEvent(new Event('ended'))});return Promise.resolve()};
 },{session,ref,account});
 let page=await context.newPage();page.setDefaultTimeout(45000);page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(origin+base+'/');await page.locator('.home-background').waitFor();await page.waitForTimeout(600);
  await page.clock.install();
  const paths={srt:'srt',pm:'picture-memory',cbt:'cbt',ari:'ari',lb:'linking-balloons',dccs:'dccs'};
  await page.goto(origin+base+'/'+(mode==='test'?'test-':'training-')+paths[task]+(mode==='training'?'?level=1&difficulty=beginner':''));await page.waitForTimeout(500);
  const stopEarly=(interruptRun||storageRun)&&index===0;
  page.p0StopAfterTrial=stopEarly;
  await(mode==='test'?formal:training)[task](page,{stopAfterTrial:stopEarly});
  if(stopEarly){
    let before;
    for(let attempt=0;attempt<100;attempt++){before=(await rows(page)).records.find(row=>row.result.trials.length>0&&row.result.session.status==='in_progress');if(before)break;await page.waitForTimeout(100)}
    assert(before,'A durable scored trial is required before interruption');
    let diagnosticsAccessible=null,queuedBefore=null,queuedAfter=null;
    if(storageRun){
      await page.evaluate(()=>{window.p0OriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='outbox'||this.name==='payloads')throw new DOMException('Isolated UI storage fault','QuotaExceededError');return window.p0OriginalPut.apply(this,args)}});
      await page.clock.runFor(16000);await page.getByRole('alertdialog').waitFor();
      try{await page.getByText('家長儲存說明',{exact:true}).click({timeout:1500});await page.getByRole('button',{name:'查看儲存資訊',exact:true}).click({timeout:1500});diagnosticsAccessible=true}catch{diagnosticsAccessible=false}
      async function diagnostic(){const previous=await page.locator('details pre').textContent().catch(()=>null);await page.clock.runFor(1);await page.locator('details').evaluate(element=>element.open=true);await page.getByRole('button',{name:'查看儲存資訊',exact:true}).evaluate(element=>element.click());for(let n=0;n<100;n++){const text=await page.locator('details pre').textContent().catch(()=>null);if(text&&text!==previous)return JSON.parse(text);await page.waitForTimeout(50)}throw Error('Missing storage diagnostic')}
      queuedBefore=(await diagnostic()).migration.pendingWrites;
      await page.clock.runFor(120000);queuedAfter=(await diagnostic()).migration.pendingWrites;
      await page.screenshot({path:path.join(out,`ui-storage-${load}-${index}-paused.png`),fullPage:true});
      await page.evaluate(()=>{IDBObjectStore.prototype.put=window.p0OriginalPut});
      await page.getByRole('alertdialog').getByRole('button',{name:'重試儲存',exact:true}).click();
      await page.getByRole('alertdialog').getByRole('link').waitFor();
    }else{
      await page.close();page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
      await page.goto(origin+base+'/');await page.locator('.home-background').waitFor();
    }
    let restored;for(let n=0;n<120;n++){restored=(await rows(page)).records.find(row=>row.resultId===before.resultId&&row.result.session.status==='interrupted');if(restored)break;await page.waitForTimeout(250)}
    assert(restored,'Interrupted acquisition is recovered with the same Result ID');
    assert(restored.result.trials.length>=before.result.trials.length);assert.deepEqual(restored.result.trials.slice(0,before.result.trials.length),before.result.trials);
    identities.push(await cloudCheck(restored,session));
    const result={load,index,game:task.toUpperCase(),mode,status:storageRun&&(!diagnosticsAccessible||queuedAfter>queuedBefore)?'FAIL':'PASS',interrupted:true,storageFailure:storageRun,trialCount:restored.result.trials.length,stableId:true,persistedTrialsLost:0,completionReason:restored.result.rawResult.completionReason,diagnosticsAccessible,queuedBefore,queuedAfter,durationMs:Date.now()-started};
    results.push(result);console.log(JSON.stringify(result));
    if(storageRun&&!process.argv.includes('--baseline')){assert(diagnosticsAccessible,'Diagnostic must be reachable above the storage dialog');assert(queuedAfter<=queuedBefore,'Failed storage must not accumulate duplicate recovery writes')}
    return;
  }
  await page.getByRole('button',{name:/^(詳細結果|查看結果)$/}).first().waitFor();
  const local=await rows(page),completed=local.records.filter(row=>row.result.session.status==='completed'&&row.result.game.gameId===task.toUpperCase());
  assert.equal(completed.length,1,'Only one completed acquisition');const record=completed[0];assert(record.result.trials.length>0);assert.equal(record.ownerId,account.ownerId);assert.equal(record.childId,account.patientId);
  if(mode==='training')assert.equal(local.receipts.filter(row=>row.resultId===record.resultId).length,1,'One durable reward receipt');
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  const identity=await cloudCheck(record,session);identities.push(identity);
  await page.getByRole('button',{name:/^(詳細結果|查看結果)$/}).first().click();await page.waitForTimeout(700);assert.equal(await page.getByRole('alertdialog').count(),0);
  await page.reload();await page.waitForTimeout(700);const restored=await rows(page);assert.deepEqual(restored.records.find(row=>row.resultId===record.resultId).result.trials,record.result.trials);
  assert.equal(errors.length,0,'No uncaught UI errors');
  const result={load,index,game:task.toUpperCase(),mode,status:'PASS',trialCount:record.result.trials.length,durationMs:Date.now()-started,realApiRequests:forwarded,externalRequestsBlocked:blocked,resultPage:true,reloadExact:true,cloudRawAndDerivedExact:true};results.push(result);console.log(JSON.stringify(result));
 }catch(error){await page.screenshot({path:path.join(out,`ui-${load}-${index}-${task}-${mode}-failure.png`),fullPage:true});const local=await rows(page).catch(()=>null);const state=local?.records.map(row=>({status:row.result.session.status,syncPhase:row.syncPhase,syncErrorCode:row.syncErrorCode,trialCount:row.result.trials.length,active:Boolean(row.activeTabId)}));results.push({load,index,game:task.toUpperCase(),mode,status:'FAIL',error:error.message,errors,apiErrors,local:state});fs.writeFileSync(path.join(work,'ui-failure-private.json'),JSON.stringify(local));throw error}
 finally{await context.close();fs.writeFileSync(path.join(out,'actual-ui'+(storageRun?'-storage':interruptRun?'-interrupted':'')+'-progress.json'),JSON.stringify(results,null,2))}
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const loads=(process.argv.find(arg=>arg.startsWith('--loads='))?.split('=')[1]||'1,2,5,10,20').split(',').map(Number);
 const selected=process.argv.find(arg=>arg.startsWith('--case='))?.split('=')[1];
 const tasks=selected?[{task:selected.split(':')[0],mode:selected.split(':')[1]}]:['srt','pm','cbt','ari','lb','dccs'].flatMap(task=>[{task,mode:'test'},{task,mode:'training'}]);
 try{for(const load of loads){
  if(!selected)await Promise.all(Array.from({length:load},(_,index)=>play(browser,origin,load,index,'pm','training')));
  if(storageRun)continue;
  for(let offset=0;offset<tasks.length;offset+=load){const batch=Array.from({length:load},(_,index)=>tasks[(offset+index)%tasks.length]);await Promise.all(batch.map(({task,mode},index)=>play(browser,origin,load,index,task,mode)))}
 }
 const ids=identities.flatMap(row=>row.trialIds);assert.equal(new Set(ids).size,ids.length);assert.equal(new Set(identities.map(row=>row.resultId)).size,identities.length);
 fs.writeFileSync(path.join(work,'actual-ui-identities-private.json'),JSON.stringify(identities));
 fs.writeFileSync(path.join(out,'actual-ui'+(storageRun?'-storage':interruptRun?'-interrupted':'')+'-concurrency.json'),JSON.stringify({status:results.every(row=>row.status==='PASS')?'PASS':'FAIL',buildSha256,environment:'production build with real local Auth/PostgREST/PostgreSQL, intercepted URLs only',media:'virtual time and synthetic audio-ended events; original game rules and stimuli unchanged',productionTestWrites:0,productionNetworkRequestsSent:0,results,duplicateResultIds:0,duplicateTrialIds:0},null,2));
 }finally{await browser.close();server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error.message);process.exitCode=1});
