// Production build, isolated browser profiles, no production writes. Desktop
// Chromium is supplemental evidence only; it does not certify iPad Safari.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const { playwright: { chromium } } = require('./p0-storage-browser-deps.cjs');
const build = path.resolve('build'), out = path.resolve('artifacts/ef-stability');
fs.mkdirSync(out, { recursive: true });
const results = [], mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.mp3':'audio/mpeg', '.mp4':'video/mp4', '.ttf':'font/ttf', '.json':'application/json' };
let legacy = true;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/ef-game/site/seed.html') { res.writeHead(200, {'Content-Type':'text/html'}); res.end('<!doctype html><title>Isolated legacy worker fixture</title>'); return; }
  if (url.pathname === '/ef-game/site/service-worker.js' && legacy) {
    res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
    res.end(`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.open('synthetic-old-shell').then(c=>c.match('/old-shell')).then(r=>r||fetch(e.request)))})`); return;
  }
  let relative = decodeURIComponent(url.pathname).replace(/^\/ef-game\/site\/?/, '');
  if (!relative || !path.extname(relative)) relative = 'index.html';
  const file = path.resolve(build, relative);
  if (!file.startsWith(build + path.sep) || !fs.existsSync(file)) { res.writeHead(404); res.end('missing'); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
  fs.createReadStream(file).pipe(res);
});
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port, base = origin + '/ef-game/site/';
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true,
    args: ['--autoplay-policy=document-user-activation-required'] });
  const test = async (name, run) => {
    try { const evidence = await run(); results.push({ name, status:'PASS', evidence }); console.log('PASS',name); }
    catch (error) { results.push({ name, status:'FAIL', error:String(error.message) }); console.log('FAIL',name,error.message); }
  };
  async function context() {
    const c = await browser.newContext({ viewport:{ width:1024,height:768 } });
    await c.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    return c;
  }
  try {
    await test('main-bundle-404-has-startup-recovery',async()=>{
      const c=await context(),page=await c.newPage();
      await c.route('**/static/js/main.*.js',route=>route.fulfill({status:404,contentType:'text/plain',body:'Synthetic missing main bundle'}));
      await page.goto(base); await page.getByRole('heading',{name:'頁面資源載入失敗'}).waitFor();
      assert.equal(await page.getByRole('button',{name:'重新載入'}).count(),1);
      await page.screenshot({path:path.join(out,'startup-recovery.png')});await c.close();return {blank:false,automaticReloads:0};
    });
    await test('lazy-chunk-404-has-recovery',async()=>{
      const c=await context(),page=await c.newPage();await page.goto(base);
      await page.waitForFunction(()=>window.efAppStarted);
      await c.route(/\/static\/js\/\d+\.[a-f\d]+\.chunk\.js/,route=>route.fulfill({status:404,contentType:'text/plain',body:'Synthetic missing lazy chunk'}));
      // Route changes use popstate so this tests the production React.lazy path.
      await page.evaluate(()=>{history.pushState({},'', '/ef-game/site/test-cbt?gameTesting=1');dispatchEvent(new PopStateEvent('popstate'));});
      await page.getByRole('heading',{name:'畫面暫時無法顯示'}).waitFor();
      await page.screenshot({path:path.join(out,'chunk-recovery.png')});await c.close();return {blank:false,explicitReload:true};
    });
    await test('unhandled-promise-classified-as-runtime',async()=>{
      const c=await context(),page=await c.newPage();await page.goto(base);await page.waitForFunction(()=>window.efAppStarted);
      await page.evaluate(()=>{setTimeout(()=>Promise.reject(new TypeError('synthetic private secret')),0)});
      await page.getByRole('heading',{name:'畫面暫時無法顯示'}).waitFor();
      const log=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('ef-game:runtime-errors:v1')));
      assert(log.some(e=>e.type==='promise'));assert(!JSON.stringify(log).includes('private secret'));
      assert(!await page.getByText('目前連線不穩',{exact:true}).count());await c.close();return {privacyChecked:true,events:log};
    });
    await test('legacy-worker-retired-with-cache-and-IDB-preserved',async()=>{
      const c=await context(),page=await c.newPage();await page.goto(base+'seed.html');
      await page.evaluate(async()=>{
        await navigator.serviceWorker.register('./service-worker.js');await navigator.serviceWorker.ready;
        const cache=await caches.open('synthetic-old-shell');await cache.put('/old-shell',new Response('old-shell'));
        await new Promise((resolve,reject)=>{const r=indexedDB.open('synthetic-research-preserved',1);r.onupgradeneeded=()=>r.result.createObjectStore('outbox');r.onsuccess=()=>{r.result.close();resolve()};r.onerror=()=>reject(r.error)});
      });
      legacy=false;
      await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()});
      await page.waitForFunction(async()=>!(await navigator.serviceWorker.getRegistration()));
      await page.close();
      const fresh=await c.newPage();await fresh.goto(base);await fresh.waitForFunction(()=>window.efAppStarted);
      const data=await fresh.evaluate(async()=>({controlled:!!navigator.serviceWorker.controller,cache:!!await(await caches.open('synthetic-old-shell')).match('/old-shell'),db:(await indexedDB.databases()).some(db=>db.name==='synthetic-research-preserved')}));
      assert.equal(data.controlled,false);assert(data.cache&&data.db);await c.close();return data;
    });
    await test('CBT-entry-reentry-and-rapid-exit-use-gesture-primed-audio',async()=>{
      const c=await context();await c.addInitScript(()=>{
        window.syntheticMedia=[];window.syntheticActive=new Set();
        const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;
        HTMLMediaElement.prototype.play=function(){const event={tag:this.tagName,src:this.src,gesture:navigator.userActivation.isActive};window.syntheticMedia.push(event);const result=play.call(this);result?.then(()=>event.result='playing',error=>event.result=error.name);this.addEventListener('playing',()=>syntheticActive.add(this),{once:true});return result};
        HTMLMediaElement.prototype.pause=function(){window.syntheticActive.delete(this);return pause.call(this)};
        document.addEventListener('playing',e=>window.syntheticActive.add(e.target),true);
      });
      const page=await c.newPage();let voiceCount=0;
      for(let entry=0;entry<2;entry++){
        await page.goto(base+'test-cbt?gameTesting=1');await page.getByRole('button',{name:'開始遊戲',exact:true}).click();
        await page.getByRole('button',{name:'跳過動畫',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('[data-testid="cbt-narrator"]')?.dataset.speaking==='true',null,{timeout:20000}).catch(async error=>{
          const evidence=await page.evaluate(()=>({media:syntheticMedia,phase:document.querySelector('[data-testid="cbt-practice"]')?.dataset.phase,body:document.body.innerText.slice(0,1000)}));
          fs.writeFileSync(path.join(out,'cbt-failure.json'),JSON.stringify(evidence,null,2));await page.screenshot({path:path.join(out,'cbt-failure.png')});console.log(JSON.stringify(evidence));throw error;
        });
        const data=await page.evaluate(()=>({primed:syntheticMedia.some(e=>e.src.startsWith('data:audio/')&&e.gesture),voices:syntheticMedia.filter(e=>e.tag==='AUDIO'&&e.src.includes('.mp3')).length,overlap:[...syntheticActive].filter(e=>!e.paused&&!e.ended).length}));
        assert(data.primed);assert(data.overlap<=1);voiceCount=data.voices;
        await page.evaluate(()=>{history.pushState({},'', '/ef-game/site/game-testing?gameTesting=1');dispatchEvent(new PopStateEvent('popstate'));});
        await page.getByRole('heading',{name:'遊戲測試選單'}).waitFor();
        await page.waitForFunction(()=>[...syntheticActive].every(e=>/BGM\./.test(e.src)||e.paused||e.ended));
      }
      await c.close();return {entries:2,gesturePrimed:true,autoVoice:true,afterExitActive:0,voiceCount,environment:'desktop Chromium, not iPad Safari'};
    });
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
  fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({environment:'desktop Edge Chromium',results},null,2));
  assert(results.every(r=>r.status==='PASS'));
}
main().catch(error=>{console.error(error);process.exitCode=1});
