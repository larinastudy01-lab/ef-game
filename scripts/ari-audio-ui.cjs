// Actual compiled app and real native audio; isolated QA memory, no API writes.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
const root=path.resolve(__dirname,'..'),build=path.join(root,'build'),out=path.resolve(root,process.env.EF_AUDIO_UI_REPORT_DIR||'artifacts/ari-audio');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 const relative=new URL(req.url,'http://localhost').pathname.replace(/^\/ef-game\/site/,'');
 let file=path.resolve(build,'.'+decodeURIComponent(relative));
 if(!file.startsWith(build+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(build,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 fs.mkdirSync(out,{recursive:true}); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--autoplay-policy=document-user-activation-required','--mute-audio']});
 const contexts=[]; const rows=[];
 try{
  await Promise.all(['01','02'].map(async version=>{
   const context=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true});contexts.push(context);
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   if(context.routeWebSocket)await context.routeWebSocket('**/*',socket=>socket.close());
   await context.addInitScript(()=>{
    window.__ariAudioObjects=[];const NativeAudio=window.Audio;
    window.Audio=function(...args){const audio=new NativeAudio(...args);window.__ariAudioObjects.push(audio);return audio;};window.Audio.prototype=NativeAudio.prototype;
   });
   const page=await context.newPage();page.setDefaultTimeout(90000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(`${origin}/ef-game/site/test-ari?gameTesting=1&testVersion=${version}`);
   await page.getByRole('button',{name:'進入遊戲',exact:true}).click();
   await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
   for(let i=0;i<2;i++){
    await page.locator('[data-testid="ari-practice"][data-can-answer="true"]').waitFor();
    await page.getByAltText('提示點擊正確動物',{exact:true}).locator('..').click();
   }
   await page.getByRole('button',{name:'開始挑戰',exact:true}).click();
   for(let index=1;index<=20;index++){
    await page.locator(`[data-testid="ari-assessment-stage"][data-trial="${index}"][data-can-answer="true"]`).waitFor();
    const event=await page.evaluate(()=>JSON.parse(localStorage.getItem('ef-game:ari-audio-diagnostics:v1')).filter(event=>event.stage==='playing').at(-1));
    assert.equal(event.trialIndex,index);const first=event.assetId.endsWith('_cat');
    const label=version==='01'?(first?'綿羊':'小豬'):(first?'猴子':'乳牛');
    await page.waitForTimeout(200);await page.getByAltText(label,{exact:true}).locator('..').click();
   }
   await page.getByRole('region',{name:'測驗結果',exact:true}).waitFor();
   assert.equal(await page.locator('.ari-cute-stars').getAttribute('aria-label'),'3 顆星');
   const details=await page.evaluate(async()=>({audioObjects:window.__ariAudioObjects.length,
    diagnostics:JSON.parse(localStorage.getItem('ef-game:ari-audio-diagnostics:v1')),
    serviceWorkers:navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:null}));
   assert.equal(details.audioObjects,1);assert.equal(errors.length,0);assert(!details.diagnostics.some(event=>event.stage.endsWith('_failed')));
   assert.equal(details.diagnostics.filter(event=>event.stage==='playing'&&event.trialIndex).length,20);
   await page.screenshot({path:path.join(out,`ui-test${version}.png`)});
   rows.push({version,status:'PASS',nativeAudio:true,completedTrials:20,stars:3,audioObjects:details.audioObjects,serviceWorkers:details.serviceWorkers,pageErrors:errors.length});
  }));
  fs.writeFileSync(path.join(out,'compiled-ui.json'),JSON.stringify({status:'PASS',environment:'Windows Edge, native media APIs, isolated QA memory',productionDatabaseWrites:0,rows},null,2));
  console.log(JSON.stringify({status:'PASS',rows}));
 }finally{await Promise.all(contexts.map(context=>context.close()));await browser.close();server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1});
