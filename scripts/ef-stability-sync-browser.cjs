// Real IndexedDB + browser offline/reload + loopback HTTP contract double.
// No Supabase credentials, schema changes, RLS claims or production traffic.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),webpack=require('webpack');
const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');
const root=path.resolve(__dirname,'..'),work=path.join(root,'.tmp/ef-stability-sync'),out=path.join(root,'artifacts/ef-stability');
fs.mkdirSync(work,{recursive:true});fs.mkdirSync(out,{recursive:true});
const ledger=new Map(),requests=[],results=[];
fs.writeFileSync(path.join(work,'cloud.js'),`
import {reliableFetch} from ${JSON.stringify(path.join(root,'src/lib/reliableFetch').replaceAll('\\','/'))};
export const getPatientById=async()=>null;
export async function saveGameResultToCloud(result,{expectedOwnerId}){
 const response=await reliableFetch('/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result,owner:expectedOwnerId,fault:window.auditFault})});
 const body=await response.json();if(!response.ok)throw Object.assign(new Error('Isolated HTTP failure'),{httpStatus:response.status,code:body.code});return body;
}`);
fs.writeFileSync(path.join(work,'auth.js'),`export const supabase={auth:{onAuthStateChange(callback){window.auditAuth=callback;callback('INITIAL_SESSION',null);return {data:{subscription:{unsubscribe(){}}}}},getUser:async()=>({data:{user:null}})},from(){throw Error('External database forbidden')}};`);
const conf={mode:'development',devtool:false,entry:path.join(root,'scripts/p0-storage-browser-entry.js'),output:{path:work,filename:'audit.js'},
 module:{rules:[{test:/\.[jt]sx?$/,exclude:/node_modules/,use:{loader:require.resolve('babel-loader'),options:{babelrc:false,configFile:false,presets:[['@babel/preset-env',{targets:{chrome:'119'}}],'@babel/preset-react']}}},{test:/\.(webp|png|mp4|mp3)$/,type:'asset/resource'}]},
 plugins:[new webpack.NormalModuleReplacementPlugin(/(?:^|[\\/])(database|supabaseClient)(?:\.js)?$/,resource=>{if(resource.context.includes(path.join('src','lib'))||resource.request.includes('/lib/'))resource.request=path.join(work,/supabaseClient/.test(resource.request)?'auth.js':'cloud.js')})]};
const compile=()=>new Promise((resolve,reject)=>webpack(conf,(error,stats)=>error||stats.hasErrors()?reject(error||Error(stats.toString({all:false,errors:true}))):resolve()));
const server=http.createServer(async(req,res)=>{
 if(req.url==='/sync'){
  let text='';for await(const part of req)text+=part;const {owner,result,fault}=JSON.parse(text);requests.push({owner,id:result.resultId,fault:fault||null});
  const status=Number(fault);if([401,403,503].includes(status)){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({code:status===401?'PGRST301':status===403?'42501':'PGRST000'}));return}
  const previous=ledger.get(result.resultId);if(previous&&previous.owner!==owner){res.writeHead(403,{'Content-Type':'application/json'});res.end('{"code":"42501"}');return}
  if(result.rawResult.syncOwnerId!==owner){res.writeHead(403);res.end('{}');return}
  ledger.set(result.resultId,{owner,result});
  if(fault==='lost-ack'){res.destroy();return}
  const syncState={gameResult:'saved',researchHierarchy:'verified',expectedTrialCount:result.trials.length,verifiedTrialCount:result.trials.length};
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({id:result.resultId,guardian_id:owner,patient_id:result.child.childId,syncState}));return;
 }
 if(req.url.startsWith('/audit.js')){res.writeHead(200,{'Content-Type':'text/javascript'});fs.createReadStream(path.join(work,'audit.js')).pipe(res);return}
 res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><script src="/audit.js"></script>');
});
async function main(){
 await compile();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true}),contexts=[];
 async function create(owner){const c=await browser.newContext();contexts.push(c);await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await c.newPage();await page.goto(origin);await init(page,owner);return{page,c,owner}}
 async function init(page,owner){await page.waitForFunction(()=>window.storageAudit);await page.evaluate(owner=>{storageAudit.enableDurableResultStorage();window.auditStop=storageAudit.startResultSync();auditAuth('SIGNED_IN',{user:{id:owner}});window.auditResult=id=>({resultId:id,child:{childId:'synthetic-child-'+owner},game:{gameId:'CBT'},session:{mode:'test',status:'completed',startedAt:'2026-12-09T00:00:00Z'},trials:[{trialIndex:1,isCorrect:true,reactionTime:1234}],rawResult:{syncOwnerId:owner}})},owner);await page.waitForFunction(owner=>storageAudit.isResultStorageReady(owner),owner)}
 const queue=(page,id)=>page.evaluate(async id=>{await storageAudit.queueGameResult(auditResult(id)).durable;await storageAudit.waitForDurableStorage()},id);
 const test=async(name,run)=>{try{const evidence=await run();results.push({name,status:'PASS',evidence});console.log('PASS',name)}catch(error){results.push({name,status:'FAIL',error:error.stack});console.log('FAIL',name,error.message)}};
 try{
  for(const count of [2,4])await test(count+' isolated accounts: offline, durable reload, automatic online upload',async()=>{
   const clients=await Promise.all(Array.from({length:count},(_,i)=>create('synthetic-'+count+'-'+i)));
   await Promise.all(clients.map(async({page,c,owner})=>{
    await c.setOffline(true);await queue(page,owner);const before=await page.evaluate(()=>storageAudit.getDurableStorageState());assert.equal(before.error,null);assert.equal(before.pendingWrites,0);
    await c.setOffline(false);await page.waitForFunction(()=>storageAudit.readResultOutbox().length===0);
    await c.setOffline(true);await queue(page,owner+'-reload');await page.reload().catch(error=>assert(error.message.includes('ERR_INTERNET_DISCONNECTED')));
    // There is intentionally no offline shell cache. Reconnect and reopen;
    // IndexedDB must survive even when an offline navigation cannot load HTML.
    await c.setOffline(false);await page.goto(origin);await init(page,owner);await page.waitForFunction(()=>storageAudit.readResultOutbox().length===0);
   }));
   for(const {owner}of clients){assert.equal(ledger.get(owner).owner,owner);assert.equal(ledger.get(owner+'-reload').owner,owner);assert.equal(ledger.get(owner+'-reload').result.trials[0].reactionTime,1234)}
   await Promise.all(clients.map(({c})=>c.close()));return{contexts:count,realIndexedDB:true,reloadPreserved:true,offlineShellAvailable:false,automaticOnline:true,backend:'loopback contract double'};
  });
  await test('lost server ACK: error null in storage but persisted sync failure and idempotent replay',async()=>{
   const {page,c,owner}=await create('synthetic-lost-ack');await c.setOffline(true);await queue(page,owner);
   await page.evaluate(()=>{window.auditFault='lost-ack'});await c.setOffline(false);await page.waitForFunction(()=>storageAudit.getResultSyncState().syncFailures.length>0);
   const state=await page.evaluate(()=>storageAudit.getStorageDiagnostics());assert.equal(state.migration.error,null);assert.equal(state.migration.pendingWrites,0);assert.equal(state.sync.pending,1);assert.equal(state.sync.syncFailures[0].retryClass,'retryable_failed');assert(ledger.has(owner));
   await c.setOffline(true);await page.reload().catch(error=>assert(error.message.includes('ERR_INTERNET_DISCONNECTED')));
   await c.setOffline(false);await page.goto(origin);await init(page,owner);const persisted=await page.evaluate(()=>storageAudit.getResultSyncState());assert.equal(persisted.syncFailures.length,1);
   await page.evaluate(()=>storageAudit.retryPendingResults());await page.waitForFunction(()=>storageAudit.readResultOutbox().length===0);
   await queue(page,owner);await page.evaluate(()=>storageAudit.flushResultOutbox());assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),0);
   assert.equal([...ledger.values()].filter(row=>row.owner===owner).length,1);await c.close();return{storageError:null,pendingWrites:0,cloudPending:1,retryClass:persisted.syncFailures[0].retryClass,duplicateResults:0,rawTrials:1};
  });
  await test('logout and account switch never upload another account record',async()=>{
   const {page,c,owner}=await create('synthetic-original');await c.setOffline(true);await queue(page,owner);
   await page.evaluate(()=>{auditAuth('SIGNED_OUT',null);auditAuth('SIGNED_IN',{user:{id:'synthetic-other'}})});await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-other'));await c.setOffline(false);await page.evaluate(()=>storageAudit.flushResultOutbox());
   assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),0);assert(!ledger.has(owner));
   await page.evaluate(owner=>auditAuth('SIGNED_IN',{user:{id:owner}}),owner);await page.waitForFunction(()=>storageAudit.isResultStorageReady('synthetic-original'));await page.waitForFunction(()=>storageAudit.readResultOutbox().length===0);assert.equal(ledger.get(owner).owner,owner);await c.close();return{retainedAcrossLogout:true,crossAccountUploads:0};
  });
  for(const status of [401,403,503])await test('HTTP '+status+' classification and retained source',async()=>{
   const {page,c,owner}=await create('synthetic-http-'+status);await c.setOffline(true);await queue(page,owner);await page.evaluate(status=>window.auditFault=String(status),status);await c.setOffline(false);await page.waitForFunction(()=>storageAudit.getResultSyncState().syncFailures.length>0);
   const failure=await page.evaluate(()=>storageAudit.getResultSyncState().syncFailures[0]);assert.equal(failure.retryClass,status===401?'auth_required':status===403?'permanent_failed':'retryable_failed');
   if(status===503){for(let i=0;i<4;i++)await page.evaluate(()=>storageAudit.flushResultOutbox());assert.equal(await page.evaluate(()=>storageAudit.getResultSyncState().retryExhausted),1);const before=requests.length;await page.evaluate(()=>storageAudit.flushResultOutbox());assert.equal(requests.length,before);await page.reload();await init(page,owner);await page.evaluate(()=>storageAudit.flushResultOutbox());assert.equal(requests.length,before);assert.equal(await page.evaluate(()=>storageAudit.getResultSyncState().retryExhausted),1)}
   await page.evaluate(()=>{window.auditFault=null});await page.evaluate(()=>storageAudit.retryPendingResults());assert.equal(await page.evaluate(()=>storageAudit.readResultOutbox().length),0);assert.equal(ledger.get(owner).result.trials[0].reactionTime,1234);await c.close();return{failure,sourceRetained:true,manualRecovery:true};
  });
 }finally{await Promise.all(contexts.map(c=>c.close().catch(()=>{})));await browser.close();await new Promise(resolve=>server.close(resolve))}
 fs.writeFileSync(path.join(out,'sync-browser-results.json'),JSON.stringify({backend:'isolated loopback HTTP double; not Supabase/RLS or iPad acceptance',results},null,2));assert(results.every(r=>r.status==='PASS'));
}
main().catch(error=>{console.error(error);process.exitCode=1});
