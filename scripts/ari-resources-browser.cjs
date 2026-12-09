// Real compiled app, native media APIs, synthetic gameTesting memory only.
// Chromium device emulation is NOT physical iPad / Safari acceptance evidence.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('./p0-storage-browser-deps.cjs').playwright;
const build=path.resolve('build'),out=path.resolve('artifacts/ari-resources');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 let relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/ef-game\/site/,'');
 if(!path.extname(relative))relative='/index.html';
 const file=path.resolve(build,'.'+relative);
 if(!file.startsWith(build+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
const results=[];
(async()=>{
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/ef-game/site/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--autoplay-policy=document-user-activation-required','--mute-audio']});
 let writes=0,lastPage;
 const test=async(name,run)=>{if(process.env.EF_ARI_CASE&&!name.includes(process.env.EF_ARI_CASE))return;try{const evidence=await run();results.push({name,status:'PASS',evidence});console.log('PASS',name);}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL',name,e.message);if(lastPage&&!lastPage.isClosed()){fs.writeFileSync(path.join(out,`failure-${name}.json`),JSON.stringify(await lastPage.evaluate(()=>({body:document.body.innerText,diagnostics:localStorage.getItem('ef-game:ari-audio-diagnostics:v1'),runtime:sessionStorage.getItem('ef-game:runtime-errors:v1'),stage:document.querySelector('[data-testid="ari-practice"],[data-testid="ari-training-stage"]')?.outerHTML})),null,2));await lastPage.screenshot({path:path.join(out,`failure-${name}.png`)});}}};
 async function context(viewport={width:1024,height:768}){
  const c=await browser.newContext({viewport,hasTouch:true});
  c.on('page',page=>{lastPage=page;page.setDefaultTimeout(90000);});
  await c.route('**/*',r=>{if(!['GET','HEAD'].includes(r.request().method())){writes++;return r.abort();}return new URL(r.request().url()).origin===origin?r.continue():r.abort();});
  if(c.routeWebSocket)await c.routeWebSocket('**/*',s=>s.close());
  await c.addInitScript(()=>{
   const audit=window.__ariAudit={audioCount:0,contexts:new Set(),blobs:new Set(),audio:new Set(),errors:[]};
   const NativeAudio=window.Audio; window.Audio=function(...args){const a=new NativeAudio(...args);audit.audioCount++;audit.audio.add(new WeakRef(a));return a;};window.Audio.prototype=NativeAudio.prototype;
   const AC=window.AudioContext;window.AudioContext=function(...args){const c=new AC(...args);audit.contexts.add(c);const close=c.close.bind(c);c.close=()=>{audit.contexts.delete(c);return close();};return c;};window.AudioContext.prototype=AC.prototype;
   const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=b=>{const u=create(b);audit.blobs.add(u);return u;};URL.revokeObjectURL=u=>{audit.blobs.delete(u);revoke(u);};
  });
  return c;
 }
 const spa=async(page,route)=>{await page.evaluate(url=>{history.pushState({},'',url);dispatchEvent(new PopStateEvent('popstate'));},base+route);};
 const stats=page=>page.evaluate(()=>({audioObjects:__ariAudit.audioCount,activeAudio:[...__ariAudit.audio].map(r=>r.deref()).filter(a=>a&&!a.paused&&!a.ended).length,contexts:__ariAudit.contexts.size,blobs:__ariAudit.blobs.size}));
 async function entry(page,training=false,version='01'){
  // A new query string on the result screen keeps the same React component.
  // Use the actual menu route to exit before starting the next full round.
  await spa(page,'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();
  await spa(page,training?'training-ari?gameTesting=1&difficulty=hard':`test-ari?gameTesting=1&testVersion=${version}`);
  await page.getByRole('button',{name:'進入遊戲',exact:true}).click();
  await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
  if(training){await page.getByRole('button',{name:'下一步',exact:true}).click();try{await page.locator('[data-testid="ari-training-stage"][data-can-answer="true"]').waitFor();}catch(error){fs.writeFileSync(path.join(out,'training-failure.json'),JSON.stringify(await page.evaluate(()=>({body:document.body.innerText,diagnostics:localStorage.getItem('ef-game:ari-audio-diagnostics:v1'),stage:document.querySelector('[data-testid="ari-training-stage"]')?.outerHTML})),null,2));await page.screenshot({path:path.join(out,'training-failure.png')});throw error;}}
  else await page.locator('[data-testid="ari-narrator"][data-speaking="true"]').waitFor();
 }
 async function art(page){
  return page.evaluate(()=>{
   const rows=[];
   for(const img of document.querySelectorAll('.ari-narrator-frame,.ari-practice-animal>img:not(.ari-practice-guide),.ari-animal-choice>img:not(.ari-answer-mouse)')){
    const style=getComputedStyle(img);if(+style.opacity===0)continue;
    if(!img.complete||!img.naturalWidth)throw Error('Incomplete art');
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
    const a=g.getImageData(0,0,c.width,c.height).data;let minX=c.width,minY=c.height,maxX=0,maxY=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(a[(y*c.width+x)*4+3]>16){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    const r=img.getBoundingClientRect(),s=Math.min(r.width/c.width,r.height/c.height),ox=(r.width-c.width*s)/2,oy=(r.height-c.height*s)/2;
    const box={left:r.left+ox+minX*s,top:r.top+oy+minY*s,right:r.left+ox+(maxX+1)*s,bottom:r.top+oy+(maxY+1)*s};
    if(box.left < -1||box.top < -1||box.right>innerWidth+1||box.bottom>innerHeight+1)throw Error('Opaque artwork outside viewport '+JSON.stringify({alt:img.alt,box,viewport:[innerWidth,innerHeight]}));
    for(let parent=img.parentElement;parent;parent=parent.parentElement){const css=getComputedStyle(parent),p=parent.getBoundingClientRect();if(/hidden|clip/.test(css.overflowX)&& (box.left<p.left-1||box.right>p.right+1))throw Error('Horizontal clip '+parent.className);if(/hidden|clip/.test(css.overflowY)&&(box.top<p.top-1||box.bottom>p.bottom+1))throw Error('Vertical clip '+parent.className);}
    rows.push({src:img.src.split('/').pop(),box});
   }
   return rows;
  });
 }
 try{
  await test('20-formal-and-20-training-entry-exit-memory',async()=>{
   const c=await context(),page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();
   const cdp=await c.newCDPSession(page),samples=[];
   for(let i=0;i<Number(process.env.EF_ARI_CYCLES||20);i++){
    for(const training of [false,true]){await entry(page,training,i%2?'02':'01');await art(page);await spa(page,'game-menu?gameTesting=1');await page.getByRole('button',{name:'進入遊戲',exact:true}).waitFor({state:'detached'});await page.waitForFunction(()=>__ariAudit.contexts.size===0&&__ariAudit.blobs.size===0);const s=await stats(page);assert.equal(s.activeAudio,0);}
    if([0,9,19].includes(i)){await cdp.send('HeapProfiler.collectGarbage');samples.push({cycle:i+1,...await cdp.send('Runtime.getHeapUsage'),...await stats(page)});}
   }
   assert.equal(errors.length,0);await c.close();return {entriesPerMode:20,samples,pageErrors:errors};
  });
  await test('portrait-landscape-all-six-animals-and-chicken-native-audio',async()=>{
   const rows=[];
   for(const viewport of [{width:1024,height:768},{width:768,height:1024}]){
    const c=await context(viewport),page=await c.newPage();await page.goto(base+'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();
    for(const version of ['01','02']){
     await entry(page,false,version);rows.push({viewport,version,scene:'narrator',art:await art(page)});await page.screenshot({path:path.join(out,`chicken-${version}-${viewport.width}.png`)});
     for(let i=0;i<2;i++){await page.locator('[data-testid="ari-practice"][data-can-answer="true"]').waitFor();rows.push({viewport,version,scene:'animals',art:await art(page)});await page.getByAltText('提示點擊正確動物',{exact:true}).locator('..').click();}
     await page.getByRole('button',{name:'開始挑戰',exact:true}).click();
     for(let index=1;index<=20;index++){
      await page.locator(`[data-testid="ari-assessment-stage"][data-trial="${index}"][data-can-answer="true"]`).waitFor();
      if(index===1){rows.push({viewport,version,scene:'formal',art:await art(page)});await page.screenshot({path:path.join(out,`formal-${version}-${viewport.width}.png`)});}
      const e=await page.evaluate(()=>JSON.parse(localStorage.getItem('ef-game:ari-audio-diagnostics:v1')).filter(e=>e.stage==='playing'&&e.trialIndex).at(-1));
      assert.equal(e.trialIndex,index);const first=e.assetId.endsWith('_cat'),label=version==='01'?(first?'綿羊':'小豬'):(first?'猴子':'乳牛');
      await page.waitForTimeout(200);await page.getByAltText(label,{exact:true}).locator('..').click();
     }
     await page.getByRole('region',{name:'測驗結果',exact:true}).waitFor();assert.equal(await page.locator('.ari-cute-stars').getAttribute('aria-label'),'3 顆星');
    }
    await entry(page,true);rows.push({viewport,scene:'training',art:await art(page)});await page.screenshot({path:path.join(out,`training-${viewport.width}.png`)});await c.close();
   }
   return {completedFormalRounds:4,completedFormalTrials:80,rows};
  });
  await test('slow-network-no-early-stimulus-or-answer',async()=>{
   const c=await context(),page=await c.newPage();let release;const held=new Promise(r=>release=r);let count=0;
   await c.route('**/*.webp',async r=>{if(/pig\.|sheep\.|chicken/.test(r.request().url())){count++;await held;}await r.continue();});
   await page.goto(base+'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();await spa(page,'test-ari?gameTesting=1&testVersion=01');await page.getByRole('button',{name:'進入遊戲',exact:true}).click();await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
   await page.locator('[data-testid="ari-practice"][data-resource-state="loading"]').waitFor();assert.equal(await page.locator('[data-testid="ari-practice"]').getAttribute('data-can-answer'),'false');
   await page.waitForTimeout(1200);assert.equal((await stats(page)).activeAudio,0);release();await page.locator('[data-testid="ari-narrator"][data-speaking="true"]').waitFor();await c.close();return {delayedImageRequests:count,earlyAudio:false};
  });
  await test('training-two-complete-native-rounds-with-interference',async()=>{
   const c=await context(),page=await c.newPage();await page.goto(base+'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();
   for(let round=0;round<2;round++){
    await entry(page,true);
    for(let index=1;index<=12;index++){
     await page.locator(`[data-testid="ari-training-stage"][data-trial="${index}"][data-can-answer="true"]`).waitFor();
     const e=await page.evaluate(()=>JSON.parse(localStorage.getItem('ef-game:ari-audio-diagnostics:v1')).filter(e=>e.stage==='playing'&&/^training_(cat|dog)$/.test(e.assetId)).at(-1));
     assert.equal(e.trialIndex,index);await page.waitForTimeout(200);await page.getByAltText(e.assetId.endsWith('_cat')?'狗狗':'貓咪',{exact:true}).locator('..').click();
    }
    await page.getByRole('region',{name:'結束影片',exact:true}).waitFor();await page.getByRole('button',{name:'跳過動畫',exact:true}).click();await page.getByRole('region',{name:'測驗結果',exact:true}).waitFor();
    assert.equal(await page.locator('.ari-cute-stars').getAttribute('aria-label'),'3 顆星');
   }
   await c.close();return {rounds:2,completedTrials:24,interference:true,nativeAudio:true};
  });
  await test('slow-audio-training-waits-for-decode',async()=>{
   const c=await context(),page=await c.newPage();let release;const held=new Promise(r=>release=r);let count=0;
   await c.route('**/*cat*.mp3*',async r=>{count++;await held;await r.continue();});
   await page.goto(base+'training-ari?gameTesting=1&difficulty=medium');
   await page.getByRole('button',{name:'進入遊戲',exact:true}).click();await page.getByRole('button',{name:'跳過動畫',exact:true}).click();await page.getByRole('button',{name:'下一步',exact:true}).click();
   const stage=page.getByTestId('ari-training-stage');await stage.waitFor();await page.waitForTimeout(1200);assert.equal(await stage.getAttribute('data-can-answer'),'false');
   release();await page.locator('[data-testid="ari-training-stage"][data-can-answer="true"]').waitFor();await c.close();return {delayedAudioRequests:count,earlyAnswer:false};
  });
  for(const kind of ['image','audio'])await test(`missing-${kind}-finite-retry-no-answer`,async()=>{
   const c=await context(),page=await c.newPage();let failures=0;await c.route(kind==='image'?'**/*pig*.webp*':'**/*pig*.mp3*',r=>{failures++;return r.fulfill({status:404,contentType:'text/plain',body:'synthetic missing asset'});});
   await page.goto(base+'game-testing?gameTesting=1');await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();await spa(page,'test-ari?gameTesting=1&testVersion=01');await page.getByRole('button',{name:'進入遊戲',exact:true}).click();await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
   await page.getByRole('button',{name:'再播一次',exact:true}).waitFor();assert.equal(await page.locator('[data-testid="ari-practice"]').getAttribute('data-can-answer'),'false');assert(failures>=3&&failures<=7);await c.close();return {failedRequests:failures,answerOpened:false};
  });
 }finally{
  results.push({name:'physical-iPad-Safari-orientation-background-lockscreen-four-accounts',status:'BLOCKED',reason:'No physical iPads or real Safari connected; emulation is supplemental only.'});
  const reportFile=process.env.EF_ARI_CASE?'browser-'+process.env.EF_ARI_CASE.replace(/[^a-z0-9_-]/gi,'')+'.json':'browser.json';
  fs.writeFileSync(path.join(out,reportFile),JSON.stringify({environment:'Windows Edge native APIs, isolated synthetic gameTesting memory',productionWrites:writes,results},null,2));
  await browser.close();server.closeAllConnections();server.close();
 }
 assert.equal(writes,0);assert(!results.some(r=>r.status==='FAIL'));
})().catch(e=>{console.error(e);process.exitCode=1});
