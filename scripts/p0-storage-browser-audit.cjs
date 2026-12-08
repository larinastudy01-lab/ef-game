// Synthetic localhost profile only. No production credentials or service traffic.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const webpack=require('webpack');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/p0-storage'),work=path.join(root,'.tmp/p0-storage');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(work,{recursive:true});
fs.writeFileSync(path.join(work,'cloud.js'),`export const getPatientById=async()=>null; export const saveGameResultToCloud=async(result,options)=>{window.auditUploads ||= [];window.auditUploads.push({id:result.resultId,owner:options.expectedOwnerId});if(window.auditCloudMode==='hold')await new Promise(resolve=>{window.auditReleaseUpload=resolve});if(window.auditCloudMode==='offline')throw Error('Synthetic isolated network failure');const syncState={gameResult:'saved',researchHierarchy:window.auditCloudMode==='partial'?'pending':'verified',expectedTrialCount:result.trials.length,verifiedTrialCount:window.auditCloudMode==='mismatch'?result.trials.length+1:result.trials.length};return {id:result.resultId,guardian_id:window.auditCloudMode==='wrong-owner'?'synthetic-other-owner':options.expectedOwnerId,patient_id:result.child.childId,syncState}};`);
fs.writeFileSync(path.join(work,'auth.js'),`export const supabase={auth:{onAuthStateChange(callback){window.auditAuth=callback;callback('INITIAL_SESSION',null);return {data:{subscription:{unsubscribe(){}}}}},getUser:async()=>({data:{user:null}})},from(){throw Error('External database forbidden in isolated storage audit')}};`);
const config={mode:'development',devtool:false,entry:path.join(root,'scripts/p0-storage-browser-entry.js'),output:{path:work,filename:'audit.js'},
  module:{rules:[{test:/\.[jt]sx?$/,exclude:/node_modules/,use:{loader:require.resolve('babel-loader'),options:{babelrc:false,configFile:false,presets:[['@babel/preset-env',{targets:{chrome:'119'}}],'@babel/preset-react']}}},{test:/\.(webp|png|mp4|mp3)$/,type:'asset/resource'}]},
  plugins:[new webpack.NormalModuleReplacementPlugin(/(?:^|[\\/])(database|supabaseClient)(?:\.js)?$/,resource=>{if(resource.context.includes(path.join('src','lib'))||resource.request.includes('/lib/'))resource.request=path.join(work,/supabaseClient/.test(resource.request)?'auth.js':'cloud.js')})]};
const compile=()=>new Promise((resolve,reject)=>webpack(config,(error,stats)=>error||stats.hasErrors()?reject(error||Error(stats.toString({all:false,errors:true}))):resolve()));
const server=http.createServer((req,res)=>{if(req.url.startsWith('/sandbox')){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><script src="/audit.js"></script><script>storageAudit.enableDurableResultStorage();storageAudit.startResultSync();setTimeout(()=>parent.postMessage({kind:"p0-policy-denial",state:storageAudit.getResultSyncState()},"*"),200)</script>');return}if(req.url.startsWith('/audit.js')){res.setHeader('Content-Type','text/javascript');fs.createReadStream(path.join(work,'audit.js')).pipe(res)}else{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><script src="/audit.js"></script>')}});
(async()=>{await compile();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');const executablePath=process.argv.includes('--chrome')?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';const browser=await chromium.launch({executablePath,headless:true});
 try{const context=await browser.newContext();const origin='http://127.0.0.1:'+server.address().port;
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();await page.goto(origin);await page.waitForFunction(()=>window.storageAudit);
  if(process.argv.includes('--after')){await context.close();await require('./p0-storage-browser-cases.cjs')({browser,origin,out,executablePath,browserName:process.argv.includes('--chrome')?'chrome':'edge'});return}
  const evidence=await page.evaluate(async()=>{
   const records=[];const value=JSON.stringify([{resultId:'synthetic-a',child:{childId:'synthetic-child'},game:{gameId:'PM'},session:{mode:'test'},trials:[{synthetic:true,padding:'x'.repeat(500000)}]}]);
   localStorage.setItem('efGameResultMirrorOwner','synthetic-owner-a');localStorage.setItem('efGameResultMirrorVersion','2');localStorage.setItem('efGameResults',value);
   let allocated=0;for(let chunk=262144;chunk>=1;chunk=Math.floor(chunk/2)){
    while(true){try{localStorage.setItem('other-project:synthetic:'+allocated,'x'.repeat(chunk));allocated++}catch{break}}
   }
   const nativeSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){try{return nativeSet.call(this,key,value)}catch(error){records.push({area:this===localStorage?'localStorage':'sessionStorage',operation:'setItem',keyClass:key.startsWith('efGameResultMirrorArchive:')?'mirrorArchive':key.startsWith('efGameStorageProbe:')?'probe':'other',name:error.name,characters:value.length});throw error}};
   const stop=storageAudit.startResultSync();const initial=storageAudit.getResultSyncState();await storageAudit.retryResultStorage();await storageAudit.retryResultStorage();
   const result={initial,afterRetries:storageAudit.getResultSyncState(),operations:records,originalRetained:localStorage.getItem('efGameResults')===value,allocatedOtherProjectKeys:allocated,diagnostics:await storageAudit.getStorageDiagnostics()};stop();Storage.prototype.setItem=nativeSet;return result;
  });
  fs.writeFileSync(path.join(out,'root-cause-browser.json'),JSON.stringify(evidence,null,2));assert(evidence.operations.some(r=>r.area==='localStorage'&&r.keyClass==='mirrorArchive'&&r.name==='QuotaExceededError'));assert(evidence.originalRetained);assert(evidence.afterRetries.storageError);console.log(JSON.stringify(evidence,null,2));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
