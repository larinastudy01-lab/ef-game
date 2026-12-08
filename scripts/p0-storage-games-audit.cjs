// Fresh local profiles only. Every remote request is intercepted before it can leave the browser.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');
const formal=process.argv.includes('--formal');
const interruption=process.argv.includes('--interrupt');
const {drivers}=require(formal?'./p0-storage-formal-drivers.cjs':'./ef-core-game-drivers.cjs');
const root=path.resolve('build'),out=path.resolve('artifacts/p0-storage'),base='/ef-game/site';
for(const file of ['.env.production.local','.env.local','.env.production','.env'])require('dotenv').config({path:path.resolve(file),quiet:true});
const ref=new URL(process.env.REACT_APP_SUPABASE_URL).hostname.split('.')[0];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/ef-game\/site/,''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
async function readRows(page,store='outbox'){
 return page.evaluate(async name=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('ef-game:results:v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const tx=db.transaction([name,'payloads'],'readonly');const get=request=>new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
  const rows=await get(tx.objectStore(name).getAll());const result=[];for(const row of rows)result.push({...row,result:JSON.parse((await get(tx.objectStore('payloads').get(row.payloadId))).text)});db.close();return result;
 },store);
}
module.exports={readRows};
if(require.main===module)(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browserName=process.argv.includes('--chrome')?'chrome':'edge';
 const browser=await chromium.launch({executablePath:browserName==='chrome'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});const results=[];
 const routes={pm:'picture-memory',cbt:'cbt',srt:'srt',ari:'ari',dccs:'dccs',lb:'linking-balloons'};
 const tasks=(process.argv.find(x=>x.startsWith('--games='))?.split('=')[1]||'pm,cbt,srt,ari,dccs,lb').split(',');
 try{for(const task of tasks){
  const context=await browser.newContext({viewport:{width:1180,height:820}}),blocked=[],errors=[];
  const ownerId='10000000-0000-4000-8000-000000000001',childId='20000000-0000-4000-8000-000000000001';
  const user={id:ownerId,aud:'authenticated',role:'authenticated',email:'synthetic@example.invalid',user_metadata:{},app_metadata:{},identities:[]};
  const token=[Buffer.from('{}').toString('base64url'),Buffer.from(JSON.stringify({sub:ownerId,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'synthetic'].join('.');
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());if(url.origin===origin)return route.continue();
   blocked.push({method:req.method(),path:url.pathname,intercepted:true});let data=[],status=200;
   if(url.pathname.endsWith('/auth/v1/user'))data=user;
   else if(url.pathname.endsWith('/profiles'))data=[{id:ownerId,role:'guardian'}];
   else if(url.pathname.endsWith('/patients'))data=[{id:childId,guardian_id:ownerId,name:'隔離測試',birth_date:'2020-01-01'}];
   else if(url.pathname.includes('honey'))data=[];
   else {status=503;data={message:'Synthetic offline service; no production request sent'}}
   if(Array.isArray(data)&&req.headers().accept?.includes('vnd.pgrst.object'))data=data[0]||null;
   return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  });
  await context.addInitScript(({ref,token,user,childId,ownerId})=>{
   if(!localStorage.getItem('p0-game-fixture')){
    localStorage.setItem('p0-game-fixture','1');
    localStorage.setItem(`sb-${ref}-auth-token`,JSON.stringify({access_token:token,refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));
    localStorage.setItem('currentChild',JSON.stringify({id:childId,childId,guardian_id:ownerId,name:'隔離測試'}));
   }
   HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')queueMicrotask(()=>{this.dispatchEvent(new Event('playing'));if(!this.loop)this.dispatchEvent(new Event('ended'))});return Promise.resolve()};
  },{ref,token,user,childId,ownerId});
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(origin+base+'/');await page.locator('.home-background').waitFor();await page.waitForTimeout(500);
   await page.evaluate(async({ownerId,childId,task})=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('ef-game:results:v1');r.onsuccess=()=>resolve(r.result)});
    for(const [key,value,scopeChildId] of [[`ef_game_training_menu_session:${childId}`,'synthetic-menu',childId],[`ef_training_plan_v1:${childId}:synthetic-menu`,JSON.stringify({0:{id:task,level:1,stageId:'synthetic-stage'}}),null]]){
     const bytes=new TextEncoder().encode(value),digest=await crypto.subtle.digest('SHA-256',bytes),payloadId=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
     await new Promise((resolve,reject)=>{const tx=db.transaction(['payloads','mirrors'],'readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.objectStore('payloads').put({id:payloadId,text:value,bytes:bytes.length});tx.objectStore('mirrors').put({id:JSON.stringify([ownerId,'localStorage',key,scopeChildId]),ownerId,childId,scopeChildId,key,area:'localStorage',tabId:null,payloadId,updatedAt:new Date().toISOString()})});
    }db.close();
   },{ownerId,childId,task});
   await page.clock.install();await page.goto(origin+base+(formal?'/test-':'/training-')+routes[task]+(formal?'':'?level=1&difficulty=beginner&stage=synthetic-stage'));await page.waitForTimeout(500);
   page.p0StopAfterTrial=interruption;
   await drivers[task](page,{stopAfterTrial:interruption});
   if(interruption){
    let before=[];for(let i=0;i<100;i++){before=await readRows(page);if(before.some(row=>row.result.trials.length>0))break;await page.waitForTimeout(100)}
    assert.equal(before.length,1);assert(before[0].result.trials.length>0);assert.equal(before[0].result.session.status,'in_progress');await page.close();
    const reopened=await context.newPage();await reopened.goto(origin+base+'/');await reopened.locator('.home-background').waitFor();let after=[];
    for(let i=0;i<100;i++){after=await readRows(reopened);if(after[0]?.result.session.status==='interrupted')break;await reopened.waitForTimeout(100)}
    assert.equal(after[0].result.resultId,before[0].result.resultId);assert.equal(after[0].result.session.status,'interrupted');assert.deepEqual(after[0].result.trials,before[0].result.trials);assert.equal(after[0].ownerId,ownerId);assert.equal(after[0].childId,childId);
    results.push({task,mode:formal?'test':'training',status:'PASS',interrupted:true,reloadExactTrials:true,trialCount:after[0].result.trials.length,stableResultId:true});console.log('PASS interrupted',formal?'test':'training',task);await context.close();continue;
   }
   await page.waitForFunction(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open('ef-game:results:v1');r.onsuccess=()=>resolve(r.result)});const r=db.transaction('history').objectStore('history').count();const count=await new Promise(resolve=>r.onsuccess=()=>resolve(r.result));db.close();return count>0});
   // Wait for completion side effects and the real result button to become visible.
   await page.getByRole('button',{name:/^(詳細結果|查看結果)$/}).first().waitFor();
   const rows=await readRows(page);assert.equal(rows.length,1);assert.equal(rows[0].ownerId,ownerId);assert.equal(rows[0].childId,childId);assert.equal(rows[0].result.game.gameId,task.toUpperCase());assert(rows[0].result.trials.length>0);assert.equal(rows[0].result.session.status,'completed');
   await page.getByRole('button',{name:/^(詳細結果|查看結果)$/}).first().click();await page.waitForTimeout(500);
   assert(!(await page.getByRole('alertdialog').count()));assert((await page.locator('body').innerText()).length>50);
   await page.screenshot({path:path.join(out,`game-${task}-${browserName}-result.png`),fullPage:true});
   await page.reload();await page.waitForTimeout(500);const restored=await readRows(page);assert.equal(restored[0].result.resultId,rows[0].result.resultId);assert.deepEqual(restored[0].result.trials,rows[0].result.trials);assert.equal(errors.length,0,JSON.stringify(errors));
   results.push({task,mode:formal?'test':'training',status:'PASS',trialCount:rows[0].result.trials.length,resultPage:true,reloadExactTrials:true,cloud:'all external requests intercepted; offline preservation',errors,interceptedRequests:blocked.length});console.log('PASS',formal?'test':'training',task);
  }catch(error){results.push({task,mode:formal?'test':'training',status:'FAIL',error:error.message,url:page.url(),text:(await page.locator('body').innerText()).slice(0,1800),errors});await page.screenshot({path:path.join(out,`game-${task}-${browserName}-failure.png`),fullPage:true});console.log('FAIL',formal?'test':'training',task,error.message)}
  await context.close();
 }}finally{fs.writeFileSync(path.join(out,'games-'+(interruption?'interrupted-':'')+(formal?'formal-':'')+browserName+'.json'),JSON.stringify({browser:browser.version(),localOnly:true,results},null,2));await browser.close();await new Promise(resolve=>server.close(resolve))}
 assert.equal(results.filter(row=>row.status==='FAIL').length,0,JSON.stringify(results.filter(row=>row.status==='FAIL')));
})().catch(error=>{console.error(error);process.exitCode=1});
