const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('build'),out=path.resolve('artifacts/p0-storage');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 let file=path.resolve(root,'.'+pathname.replace(/^\/ef-game\/site/,''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const {playwright:{chromium}}=require('./p0-storage-browser-deps.cjs');const executablePath=process.argv.includes('--chrome')?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 const browser=await chromium.launch({executablePath,headless:true});const cases=[];
 try{for(const mode of ['fresh','full-local','full-session','indexeddb-denied']){
  const context=await browser.newContext({viewport:{width:1366,height:768}}),blocked=[];
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():(blocked.push({method:route.request().method(),host:new URL(route.request().url()).host}),route.abort()));
  await context.addInitScript(mode=>{
   if(mode==='indexeddb-denied'){Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Synthetic storage policy denial','SecurityError')}});return}
   if(mode==='fresh')return;
   const storage=mode==='full-session'?sessionStorage:localStorage;
   storage.setItem('efGameResultMirrorOwner','synthetic-owner-a');storage.setItem('efGameResultMirrorVersion','2');
   storage.setItem('pmTestResult',JSON.stringify({resultId:'synthetic-home-result',trials:[{padding:'x'.repeat(300000)}]}));let i=0;
   for(let size=262144;size>=1;size=Math.floor(size/2))while(true){try{storage.setItem('other-project:synthetic:'+i++,'x'.repeat(size))}catch{break}}
  },mode);
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/ef-game/site/',{waitUntil:'networkidle'});await page.locator('.home-background').waitFor();
  await page.waitForTimeout(1500);
  const alerts=await page.getByRole('alert').allTextContents();
  if(mode==='indexeddb-denied')assert(alerts.some(text=>text.includes('目前無法完成紀錄保存')));
  else assert.equal(alerts.length,0,JSON.stringify(alerts));
  assert.equal(errors.length,0,JSON.stringify(errors));
  assert.equal(blocked.filter(request=>request.method!=='GET').length,0);
  await page.screenshot({path:path.join(out,'home-'+(process.argv.includes('--chrome')?'chrome-':'edge-')+mode+'.png')});
  cases.push({mode,status:'PASS',alerts:alerts.length,unhandledErrors:errors,externalRequestsBlocked:blocked});await context.close();
 }
 fs.writeFileSync(path.join(out,'home-'+(process.argv.includes('--chrome')?'chrome':'edge')+'.json'),JSON.stringify({browser:browser.version(),productionDatabaseWrites:0,cases},null,2));console.log(JSON.stringify(cases,null,2));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
