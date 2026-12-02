/* Isolated, read-only browser performance harness. No production API traffic. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const { chromium } = require(path.resolve('.tmp/ef-forest-browser/node_modules/playwright-core'));
const output = path.resolve('.tmp/ef-site-performance');
const label = process.argv[2] || 'before';
const build = path.resolve(process.argv[3] || `.tmp/ef-site-performance/${label}-build`);
const count = Number(process.env.EF_PERF_SAMPLES || 5);
const base = '/ef-game/site';
const owner = '10000000-0000-4000-8000-000000000001';
const child = '00000000-0000-4000-8000-000000000001';
const routes = [
  ['home', '/', '.home-login-page', 'anonymous'],
  ['parent-login', '/login', 'input', 'anonymous'],
  ['child-select', '/child-select', '.role-card-main:not([disabled])', 'guardian'],
  ['mode-select', '/mode-select', '.model-select-page', 'guardian'],
  ['assessment-map', '/test-map', '.test-map-page', 'guardian'],
  ['daily-training', '/game-menu', '.training-stage-node.is-active', 'guardian'],
  ['srt-entry', '/training-srt', '.srt-training-page', 'guardian'],
  ['pm-entry', '/training-picture-memory', '[data-testid="pm-stage"]', 'guardian'],
  ['cbt-entry', '/training-cbt', '.cbt-page', 'guardian'],
  ['lb-entry', '/training-linking-balloons', '.lb-page', 'guardian'],
  ['ari-entry', '/training-ari', '.ari-page', 'guardian'],
  ['dccs-entry', '/training-dccs', '.Dcss-page', 'guardian'],
  ['parent-results', '/parent-results', '.parent-results-page', 'guardian'],
  ['clinician-login', '/clinician-login', 'input', 'anonymous'],
  ['clinician-dashboard', '/clinician-dashboard', '.clinician-dashboard-page', 'clinician'],
  ['research', '/research-tools', '.research-tools-page', 'clinician'],
];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.ttf': 'font/ttf', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.ico': 'image/x-icon' };
let role = 'guardian';
const compressed = new Map();
const user = () => ({ id: owner, aud: 'authenticated', role: 'authenticated', email: 'synthetic@example.invalid', user_metadata: {}, app_metadata: {}, identities: [] });
const patient = { id: child, guardian_id: owner, nickname: '隔離效能測試', birth_date: '2021-01-01', avatar: 'fox.webp', created_at: '2026-01-01T00:00:00Z' };
const server = http.createServer(async (req, res) => {
  try {
  let requestBody = '';
  if (req.method !== 'GET' && req.method !== 'HEAD') for await (const chunk of req) requestBody += chunk;
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/rest/')) {
    await new Promise(resolve => setTimeout(resolve, 150));
    let data = [];
    if (url.pathname.endsWith('/user')) data = user();
    else if (url.pathname.endsWith('/profiles')) data = [{ id: owner, role, full_name: '隔離測試' }];
    else if (url.pathname.endsWith('/patients')) data = [patient];
    else if (url.pathname.endsWith('/ensure_research_participant')) data = '20000000-0000-4000-8000-000000000001';
    else if (url.pathname.endsWith('/recommendation_decisions') && req.method === 'POST') {
      data = JSON.parse(requestBody || '{}');
    }
    if (Array.isArray(data) && req.headers.accept?.includes('vnd.pgrst.object')) data = data[0] || null;
    const body = JSON.stringify(data);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store' }).end(body);
    return;
  }
  let file = path.resolve(build, '.' + (url.pathname.slice(base.length) || '/'));
  if (!url.pathname.startsWith(base + '/') || (file !== build && !file.startsWith(build + path.sep))) { res.writeHead(404).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(build, 'index.html');
  let body;
  const zipped = /\.(html|js|css|ttf|json)$/.test(file);
  if (!compressed.has(file)) compressed.set(file, zipped ? zlib.gzipSync(fs.readFileSync(file)) : fs.readFileSync(file));
  body = compressed.get(file);
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Content-Length': body.length,
    ...(zipped ? { 'Content-Encoding': 'gzip' } : {}), 'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=3600' });
  res.end(body);
  } catch (error) {
    if (error.code !== 'ECONNRESET') console.error('mock server:', error.message);
    if (!res.headersSent && !res.destroyed) res.writeHead(500).end();
  }
});
const quantile = (xs, q) => xs.length ? [...xs].sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*q)-1)] : null;
async function run() {
  fs.mkdirSync(output, { recursive: true });
  await new Promise(resolve => server.listen(55871, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--disable-background-networking'] });
  const samples = (process.env.EF_PERF_JOURNEY_ONLY || process.env.EF_PERF_RESUME) ? JSON.parse(fs.readFileSync(path.join(output,label+'.json'))).samples : [];
  const journeys = [];
  try {
    for (const [name, route, selector, actor] of routes) {
      if (process.env.EF_PERF_JOURNEY_ONLY) continue;
      if(process.env.EF_PERF_RECHECK && !['child-select','mode-select','assessment-map','daily-training','parent-results','clinician-dashboard','research'].includes(name))continue;
      if (process.env.EF_PERF_ROUTE && process.env.EF_PERF_ROUTE !== name) continue;
      if(process.env.EF_PERF_RESUME && samples.filter(s=>s.name===name).length===count*2)continue;
      if(process.env.EF_PERF_RESUME)for(let i=samples.length-1;i>=0;i--)if(samples[i].name===name)samples.splice(i,1);
      role = actor;
      for (let index=0; index<count; index++) {
        const context = await browser.newContext({ viewport: { width: 1376, height: 1032 } });
        await context.addInitScript(({ actor, owner, child, patient, name }) => {
          window.__perf = { lcp: null, longTasks: [], firstDisplayMs: null, primaryActionMs: null };
          if(name==='child-select') {
            const observer = new MutationObserver(()=>requestAnimationFrame(()=>{
              const root=document.querySelector('.child-select-page'), button=document.querySelector('.role-card-main');
              if(root?.getBoundingClientRect().width && window.__perf.firstDisplayMs===null) window.__perf.firstDisplayMs=performance.now();
              if(button?.getBoundingClientRect().width && !button.disabled && window.__perf.primaryActionMs===null) window.__perf.primaryActionMs=performance.now();
              if(window.__perf.firstDisplayMs!==null && window.__perf.primaryActionMs!==null) observer.disconnect();
            }));
            observer.observe(document,{childList:true,subtree:true,attributes:true});
          }
          new PerformanceObserver(list => { window.__perf.lcp = list.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver(list => { window.__perf.longTasks.push(...list.getEntries().map(e=>({ start:e.startTime, duration:e.duration }))); }).observe({ type: 'longtask', buffered: true });
          if (actor === 'anonymous' || localStorage.getItem('perf-seeded')) return;
          localStorage.setItem('perf-seeded', 'true');
          const user = { id: owner, aud:'authenticated', role:'authenticated', email:'synthetic@example.invalid', user_metadata:{}, app_metadata:{} };
          const token = btoa('{}')+'.'+btoa(JSON.stringify({ sub:owner,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600 }))+'.synthetic';
          localStorage.setItem('sb-127-auth-token', JSON.stringify({access_token:token,refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));
          for (const storage of [localStorage,sessionStorage]) {
            storage.setItem('efGameResultMirrorOwner',owner); storage.setItem('efGameResultMirrorVersion','2');
          }
          localStorage.setItem('childrenProfiles',JSON.stringify([{ ...patient,childId:child,name:patient.nickname }]));
          localStorage.setItem('currentChild',JSON.stringify({ ...patient,childId:child,name:patient.nickname }));
          localStorage.setItem('ef_active_patient',JSON.stringify({ ...patient,childId:child }));
          localStorage.setItem('ef_active_patient_id',child); localStorage.setItem('currentChildId',child);
          localStorage.setItem('ef_game_training_settings',JSON.stringify({trainingGameIds:['srt','ari','pm','cbt','dccs','lb'],minutes:8}));
          localStorage.setItem(`ef_game_training_menu_session:${child}`,'perf-session');
          sessionStorage.setItem('ef_game_training_menu_session','perf-session');
          sessionStorage.setItem('ef_game_menu_start_video_seen_perf-session','true');
        }, { actor, owner, child, patient, name });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable'); await cdp.send('Performance.enable');
        for (const cache of ['cold','warm']) {
          await cdp.send('Network.setCacheDisabled',{cacheDisabled:cache==='cold'});
          const errors=[], network=[], failed=[], consoleErrors=[];
          const onError=e=>errors.push(e.message);
          const onResponse=r=>network.push({path:new URL(r.url()).pathname,query:new URL(r.url()).search,method:r.request().method(),status:r.status(),fromServiceWorker:r.fromServiceWorker()});
          const onFailed=r=>failed.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText});
          const onConsole=m=>{if(m.type()==='error')consoleErrors.push(m.text());};
          page.on('console',onConsole); page.on('pageerror',onError); page.on('response',onResponse); page.on('requestfailed',onFailed);
          let timeout=null, readyMs=null;
          const start=performance.now();
          try {
            await page.goto('http://127.0.0.1:55871'+base+route,{waitUntil:'domcontentloaded',timeout:20000});
            await page.waitForFunction(({selector,name})=>{
              const root=document.querySelector(selector),visible=root?.getBoundingClientRect().width>0;
              if(visible && window.__perf.firstDisplayMs===null)window.__perf.firstDisplayMs=performance.now();
              let ready=visible && !root.disabled;
              if(name==='child-select')ready=ready && !document.querySelector('.role-card-main')?.disabled;
              else if(name==='research')ready=ready && document.querySelector('.research-overview-page') && !document.querySelector('.studio-loading') && !document.querySelector('.studio-refresh')?.disabled;
              else if(name==='clinician-dashboard')ready=ready && document.body.innerText.includes('您好，隔離測試') && !document.body.innerText.includes('正在載入個案');
              else if(name==='parent-results')ready=ready && document.querySelector('.parent-results-page select')?.value && !document.querySelector('.parent-results-loading');
              else if(name==='daily-training')ready=ready && root.getAttribute('aria-busy')==='false';
              if(ready){window.__perf.stableSince??=performance.now();if(performance.now()-window.__perf.stableSince>=100)return true;}
              else window.__perf.stableSince=null;
              return false;
            },{selector,name},{timeout:12000,polling:'raf'});
            readyMs=performance.now()-start;
          } catch(e) { timeout=e.message.split('\n')[0]; }
          await page.waitForTimeout(700);
          if(index===0 && cache==='cold' && process.env.EF_PERF_SCREENSHOTS) await page.screenshot({path:path.join(output,label+'-'+name+'.png')});
          const data=await page.evaluate(()=>({url:location.pathname,paint:performance.getEntriesByType('paint').map(e=>({name:e.name,ms:e.startTime})),lcp:window.__perf.lcp,firstDisplayMs:window.__perf.firstDisplayMs,primaryActionMs:window.__perf.primaryActionMs,
            resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,start:e.startTime,end:e.responseEnd,ms:e.duration,bytes:e.transferSize,encodedBytes:e.encodedBodySize,type:e.initiatorType})),
            longTasks:window.__perf.longTasks, measures:performance.getEntriesByType('measure').map(e=>({name:e.name,ms:e.duration})),text:document.body.innerText.slice(0,180)}));
          const metrics=(await cdp.send('Performance.getMetrics')).metrics;
          const api=data.resources.filter(e=>/^\/(auth|rest)\//.test(e.path));
          const counts={}; network.filter(e=>/^\/(auth|rest)\//.test(e.path)).forEach(e=>{const key=e.method+" "+e.path+e.query;counts[key]=(counts[key]||0)+1;});
          samples.push({name,route,actor,cache,index:index+1,readyMs,timeout,...data,api,duplicateApi:Object.fromEntries(Object.entries(counts).filter(([,n])=>n>1)),
            consoleErrors,jsExecutionMs:1000*(metrics.find(e=>e.name==='ScriptDuration')?.value||0),network,errors,failed});
          page.off('console',onConsole);page.off('pageerror',onError);page.off('response',onResponse);page.off('requestfailed',onFailed);
        }
        await context.close();
        fs.writeFileSync(path.join(output,label+'.json'),JSON.stringify({at:new Date().toISOString(),label,source:'isolated-mock',mockLatencyMs:150,cache:'fresh browser context per cold/warm pair; warm is HTTP reload, not SPA return',samples},null,2));
      }
      const rows=samples.filter(s=>s.name===name); console.log(JSON.stringify({name,samples:rows.length,readyP50:quantile(rows.map(s=>s.readyMs).filter(Boolean),.5),timeouts:rows.filter(s=>s.timeout).length,errors:rows.flatMap(s=>s.errors).length}));
    }
    if (!process.env.EF_PERF_ROUTE) {
      role = 'guardian';
      const context = await browser.newContext({ viewport: { width:1376,height:1032 } });
      // Reuse the ordinary fixture initialization from a measured child page.
      const seed = samples.find(s=>s.name==='child-select');
      if (seed) {
        const token = Buffer.from('{}').toString('base64')+'.'+Buffer.from(JSON.stringify({sub:owner,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64')+'.synthetic';
        await context.addInitScript(({owner,child,patient,token})=>{
          if(localStorage.getItem('journey-seeded'))return;localStorage.setItem('journey-seeded','true');
          const user={id:owner,aud:'authenticated',role:'authenticated',email:'synthetic@example.invalid',user_metadata:{},app_metadata:{}};
          localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:token,refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));
          for(const storage of [localStorage,sessionStorage]){storage.setItem('efGameResultMirrorOwner',owner);storage.setItem('efGameResultMirrorVersion','2');}
          localStorage.setItem('childrenProfiles',JSON.stringify([{...patient,childId:child}]));
        },{owner,child,patient,token});
        const page=await context.newPage();
        await page.goto('http://127.0.0.1:55871'+base+'/child-select');
        await page.locator('.role-card-main:not([disabled])').waitFor();
        await page.locator('.role-card-main').click();
        await page.locator('.model-select-page').waitFor();
        for(let i=0;i<count;i++) for(const [direction,selector] of [['back','.role-card-main'],['forward','.model-select-page']]){
          const mark=await page.evaluate(()=>performance.now()),start=performance.now();
          if(direction==='back')await page.goBack();else await page.goForward();
          await page.locator(selector+':not([disabled])').first().waitFor();
          const readyMs=performance.now()-start;
          const api=await page.evaluate(mark=>performance.getEntriesByType('resource').filter(e=>e.startTime>=mark&&/\/(auth|rest)\//.test(new URL(e.name).pathname)).map(e=>({path:new URL(e.name).pathname,ms:e.duration})),mark);
          journeys.push({direction,index:i+1,readyMs,api});
        }
      }
      await context.close();
      const file=path.join(output,label+'.json'),data=JSON.parse(fs.readFileSync(file));data.journeys=journeys;fs.writeFileSync(file,JSON.stringify(data,null,2));
      console.log(JSON.stringify({journeys:journeys.length,p50:quantile(journeys.map(s=>s.readyMs),.5),apiRequests:journeys.flatMap(s=>s.api).length}));
    }
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
}
run().catch(e=>{console.error(e);process.exitCode=1;server.close();});
