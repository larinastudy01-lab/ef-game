// Real Auth + PostgreSQL + PostgREST. All browser contexts are fresh and all services loopback-only.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), webpack = require('webpack'), crypto = require('node:crypto');
const { config, verify, sql, sign, work } = require('./p0-concurrency-db.cjs');
const { playwright: { chromium } } = require('./p0-storage-browser-deps.cjs');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'artifacts/p0-concurrency');
const c = config(); verify(c);
const accounts = JSON.parse(fs.readFileSync(path.join(work, 'accounts-private.json'), 'utf8'));
assert.equal(accounts.length, 20);
const faults = new Map(), requests = [], results = [], created = [];
let phase = { load: 0, scenario: 'setup' }, origin, sourceHashes;
function codeHashes(dir=path.join(root,'src')) {
  return Object.fromEntries(fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const p=path.join(dir,entry.name);
    if(entry.isDirectory())return Object.entries(codeHashes(p));
    return /\.jsx?$/.test(p)&&!/\.test\./.test(p)?[[path.relative(root,p).replaceAll(path.sep,'/'),crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]]:[];
  }));
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
sql(c, `create table if not exists public.ef_p0_concurrency_faults(owner_id uuid primary key);
  alter table public.ef_p0_concurrency_faults enable row level security;
  create or replace function public.ef_p0_concurrency_fail() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
  begin if exists(select 1 from public.ef_p0_concurrency_faults where owner_id=auth.uid()) then
    raise exception 'Isolated fixture database failure' using errcode='57014'; end if; return new; end $$;
  drop trigger if exists ef_p0_concurrency_fail on public.game_results;
  create trigger ef_p0_concurrency_fail before insert or update on public.game_results for each row execute function public.ef_p0_concurrency_fail();`);
sql(c, "delete from public.ef_p0_concurrency_faults;");
function owner(req) {
  try { return JSON.parse(Buffer.from((req.headers.authorization || '').split('.')[1], 'base64url').toString()).sub; } catch { return null; }
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/auth/v1/')) {
    const auth = url.pathname.startsWith('/auth/v1/'), upstreamOrigin = new URL(auth ? c.authOrigin : c.restOrigin);
    const uid = owner(req), fault = faults.get(uid), started = Date.now(), currentPhase = { ...phase };
    if (fault?.recommendation && req.method === 'PATCH' && url.pathname === '/rest/v1/recommendation_decisions') {
      res.writeHead(503, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({code:'PGRST000',message:'Isolated recommendation outage'}));
      requests.push({...currentPhase,user:accounts.findIndex(a=>a.ownerId===uid),path:url.pathname,method:req.method,status:503,durationMs:Date.now()-started,fault:'injected-http'});return;
    }
    if (fault && req.method === 'POST' && url.pathname === '/rest/v1/game_results' && !fault.used) {
      fault.used = true;
      if (fault.delay) {
        await new Promise(resolve => { const timer=setTimeout(resolve,fault.delay);res.once('close',()=>{clearTimeout(timer);resolve()}); });
        if(res.destroyed){requests.push({...currentPhase,user:accounts.findIndex(a=>a.ownerId===uid),path:url.pathname,method:req.method,status:0,durationMs:Date.now()-started,fault:'injected-transport-timeout'});return;}
      }
      if (fault.status) {
        const body = JSON.stringify({ code: fault.status === 401 ? 'PGRST301' : fault.status === 403 ? '42501' : fault.status === 409 ? '23505' : 'PGRST000', message: 'Isolated HTTP fault injection' });
        res.writeHead(fault.status, { 'Content-Type': 'application/json', ...(fault.retryAfter ? {'Retry-After':String(fault.retryAfter)} : {}) }); res.end(body);
        requests.push({ ...currentPhase, user: accounts.findIndex(a => a.ownerId === uid), path: url.pathname, method: req.method, status: fault.status, durationMs: Date.now() - started, fault: 'injected-http' });
        return;
      }
    }
    const upstream = http.request({ hostname: '127.0.0.1', port: upstreamOrigin.port,
      path: req.url.slice(auth ? '/auth/v1'.length : '/rest/v1'.length), method: req.method, headers: { ...req.headers, host: '127.0.0.1' } }, response => {
      requests.push({ ...currentPhase, user: accounts.findIndex(a => a.ownerId === uid), path: url.pathname, method: req.method,
        status: response.statusCode, durationMs: Date.now() - started, fault: fault?.db && response.statusCode >= 500 ? 'injected-database' : null });
      if (fault?.db && response.statusCode >= 500) {
        sql(c, `delete from public.ef_p0_concurrency_faults where owner_id='${uid}';`); fault.db = false;
      }
      if (fault?.loseAck && req.method==='PATCH' && url.pathname==='/rest/v1/game_results' && response.statusCode<300) {
        const chunks=[];response.on('data',chunk=>chunks.push(chunk));response.on('end',()=>{
          const body=Buffer.concat(chunks);
          let rows;try{const encoding=response.headers['content-encoding'];
            const decoded=encoding==='gzip'?require('node:zlib').gunzipSync(body):encoding==='br'?require('node:zlib').brotliDecompressSync(body):encoding==='deflate'?require('node:zlib').inflateSync(body):body;
            rows=JSON.parse(decoded.toString('utf8'));}catch{}
          if ((Array.isArray(rows)?rows[0]:rows)?.payload?.syncState?.researchHierarchy==='verified') {
            fault.ackDrops=(fault.ackDrops||0)+1;
            if(!fault.repeatLostAck)fault.loseAck=false;
            res.destroy(); return; // Actual database commit, lost client ACK.
          }
          res.writeHead(response.statusCode,response.headers);res.end(body);
        });return;
      }
      res.writeHead(response.statusCode, response.headers);
      if(fault?.bodyDelay && !fault.bodyUsed && url.pathname==='/rest/v1/game_results' && req.method==='GET') {
        fault.bodyUsed=true;res.flushHeaders();const timer=setTimeout(()=>response.pipe(res),fault.bodyDelay);
        res.once('close',()=>{clearTimeout(timer);response.destroy();});return;
      }
      response.pipe(res);
    });
    upstream.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(upstream); return;
  }
  if (url.pathname === '/audit.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); fs.createReadStream(path.join(work, 'bundle/audit.js')).pipe(res); return; }
  if (/^\/[a-f0-9]{20,64}\.(mp3|webp|png|mp4|ttf)$/.test(url.pathname)) {
    const file = path.join(work, 'bundle', path.basename(url.pathname));
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': url.pathname.endsWith('.mp3') ? 'audio/mpeg' : 'application/octet-stream', 'Cache-Control': 'public,max-age=31536000,immutable' });
    fs.createReadStream(file).pipe(res); return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><script src="/audit.js"></script>');
});
async function bundle() {
  const conf = { mode: 'development', devtool: false, entry: path.join(root, process.env.EF_P0_AUDIT_ENTRY || 'scripts/p0-concurrency-browser-entry.js'),
    resolve: { extensions: ['.js', '.jsx', '.json'] },
    output: { path: path.join(work, 'bundle'), filename: 'audit.js' },
    module: { rules: [{ test: /\.[jt]sx?$/, exclude: /node_modules/, use: { loader: require.resolve('babel-loader'), options: { babelrc: false, configFile: false,
      presets: [['@babel/preset-env', { targets: { chrome: '119' } }], ['@babel/preset-react', { runtime: 'automatic' }]] } } },
      { test: /\.css$/, use: [require.resolve('style-loader'), require.resolve('css-loader')] },
      { test: /\.(webp|png|mp4|mp3|ttf)$/, type: 'asset/resource' }] },
    plugins: [new webpack.DefinePlugin({ 'process.env': JSON.stringify({ NODE_ENV: 'development', REACT_APP_SUPABASE_URL: origin,
      REACT_APP_SUPABASE_ANON_KEY: sign(c, { role: 'anon' }) }) })] };
  if(process.env.EF_P0_BASELINE_REF)conf.module.rules.unshift({test:/\.[jt]sx?$/,include:path.join(root,'src'),enforce:'pre',use:path.join(__dirname,'p0-integrity-baseline-loader.cjs')});
  await new Promise((resolve, reject) => webpack(conf, (error, stats) => error || stats.hasErrors() ? reject(error || Error(stats.toString({ all: false, errors: true }))) : resolve()));
}
const active = [];
async function open(browser, account) {
  const context = await browser.newContext(), errors = [];
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message)); page.setDefaultTimeout(60000);
  await page.goto(origin); await page.waitForFunction(() => window.concurrencyAudit);
  await page.evaluate(account => concurrencyAudit.login(account), account);
  return { context, page, account, errors };
}
async function settleClients(clients) {
  const deadline = Date.now() + 60000;
  let states;
  do {
    await Promise.all(clients.map(client => client.page.evaluate(() => concurrencyAudit.flush())));
    states = await Promise.all(clients.map(client => client.page.evaluate(() => concurrencyAudit.state())));
    if (states.every(state => state.pending === 0 && !state.storageError)) return;
    await delay(250);
  } while (Date.now() < deadline);
  fs.writeFileSync(path.join(out,'pending-timeout.json'),JSON.stringify({phase,states:states.map((state,index)=>({index,...state,economy:undefined}))},null,2));
  throw Error('Raw outbox did not settle within 60 seconds');
}
async function runRoundUnchecked(clients, scenario, games, mode, option = {}) {
  phase = { load: clients.length, scenario, mode }; faults.clear();
  const started = Date.now();
  if (option.recommendation) await clients[0].page.evaluate(game => concurrencyAudit.recommend(game), games[0]);
  const begins = await Promise.all(clients.map((client, index) => client.page.evaluate(({ game, mode }) => concurrencyAudit.begin(game, mode), { game: games[index % games.length], mode })));
  if (option.recommendation) faults.set(clients[0].account.ownerId, { recommendation: true });
  if (option.offline) await clients[0].context.setOffline(true);
  if (option.relogin) { await clients[0].page.evaluate(() => concurrencyAudit.signOut()); await clients[0].page.evaluate(account => concurrencyAudit.login(account), clients[0].account); }
  if (option.delay) clients.forEach(client => faults.set(client.account.ownerId, { delay: option.delay }));
  if (option.status) faults.set(clients[0].account.ownerId, { status: option.status });
  if (option.db) {
    sql(c, `insert into public.ef_p0_concurrency_faults(owner_id) values('${clients[0].account.ownerId}') on conflict do nothing;`);
    faults.set(clients[0].account.ownerId, { db: true });
  }
  if (option.idb) {
    await clients[0].page.evaluate(() => concurrencyAudit.failIndexedDB());
    let failed = false;
    try { await clients[0].page.evaluate(() => concurrencyAudit.failCheckpoint()); } catch { failed = true; }
    assert(failed, 'A real IDB transaction failure must reject durability');
  }
  const completions = await Promise.all(clients.map(async (client, index) => {
    if (option.idb && index === 0) return { id: begins[index].id, storageFailed: true };
    try { return await client.page.evaluate(() => concurrencyAudit.complete()); }
    catch (error) { if (!option.idb || index !== 0) throw error; return { id: begins[index].id, storageFailed: true }; }
  }));
  if (option.idb) {
    const failed = await clients[0].page.evaluate(() => concurrencyAudit.state());
    assert(failed.storageError && failed.unsafeToContinue, 'IDB failure must block');
    await clients[0].page.evaluate(() => concurrencyAudit.recoverIndexedDB());
  }
  await Promise.all(clients.slice(option.offline ? 1 : 0).map(client => client.page.evaluate(() => concurrencyAudit.flush())));
  if (option.offline) {
    assert((await clients[0].page.evaluate(() => concurrencyAudit.state())).pending > 0, 'Offline result retained');
    await settleClients(clients.slice(1));
    for (const client of clients.slice(1)) assert.equal((await client.page.evaluate(() => concurrencyAudit.state())).pending, 0, 'Other devices continue');
    await clients[0].context.setOffline(false);
  }
  await settleClients(clients);
  if (option.recommendation) {
    const first = clients[0];
    const before = await first.page.evaluate(() => concurrencyAudit.state());
    assert.equal(before.pending,0,'Raw results are synced independently');assert.equal(before.recommendationPending,1,'Recommendation job remains durable');
    const writesBefore=requests.filter(row=>row.load===clients.length&&row.scenario===scenario&&row.path==='/rest/v1/game_results'&&['POST','PATCH'].includes(row.method)).length;
    await first.page.reload();await first.page.waitForFunction(()=>window.concurrencyAudit);
    await first.page.evaluate(account=>concurrencyAudit.login(account),first.account);
    const retained=await first.page.evaluate(async()=> (await concurrencyAudit.store.readRecommendationJobs(concurrencyAudit.sync.getResultSyncAccountId())).length);
    assert.equal(retained,1,'Recommendation job survives reload');
    faults.delete(first.account.ownerId);
    await first.page.evaluate(()=>concurrencyAudit.flush());
    const after=await first.page.evaluate(()=>concurrencyAudit.state());assert.equal(after.pending,0);assert.equal(after.recommendationPending,0);
    const writesAfter=requests.filter(row=>row.load===clients.length&&row.scenario===scenario&&row.path==='/rest/v1/game_results'&&['POST','PATCH'].includes(row.method)).length;
    assert.equal(writesAfter,writesBefore,'Recommendation retries never rewrite raw results');
    await first.page.evaluate(id=>concurrencyAudit.loadForAudit(id),completions[0].id);
  }
  if (option.duplicate) {
    const first=clients[0],before=await first.page.evaluate(()=>concurrencyAudit.state());
    const repeated=await first.page.evaluate(()=>concurrencyAudit.duplicateComplete());
    assert.equal(repeated.id,completions[0].id);assert.equal(repeated.economy.coins,before.economy.coins,'No duplicate reward');
    await first.page.evaluate(()=>concurrencyAudit.clearRewardProjection());
    const replay=await first.page.evaluate(()=>concurrencyAudit.duplicateComplete());
    assert.equal(replay.economy.coins,before.economy.coins,'Durable reward receipt outlives display deduplication');
    await first.page.evaluate(()=>concurrencyAudit.flush());
  }
  const settled = await Promise.all(clients.map(client => client.page.evaluate(() => concurrencyAudit.state())));
  for (const state of settled) { assert.equal(state.pending, 0, 'No stale raw outbox after recovery'); assert.equal(state.storageError, false, 'No retained storage failure after recovery'); }
  const checks = await Promise.all(clients.map((client, index) => client.page.evaluate(id => concurrencyAudit.integrity(id), completions[index].id)));
  checks.forEach((check, index) => {
    assert(check.ownerMatches && check.resultMatches && check.rawMatches && check.derivationsMatch && check.associationsMatch && check.foreignRowsVisible === 0, 'Raw data and owner integrity');
    assert.equal(check.trialCount, 24);
    assert.equal(check.status, option.idb && index === 0 ? 'interrupted' : 'completed');
    assert.equal(check.syncState.researchHierarchy, 'verified');
    assert.equal(check.syncState.expectedTrialCount, check.syncState.verifiedTrialCount);
    created.push({ resultId: check.resultId, sessionId: check.sessionId, taskId: check.taskId, trialIds: check.trialIds });
  });
  for (const client of clients) assert.equal(client.errors.length, 0, 'Unhandled browser errors');
  const result = { load: clients.length, scenario, mode, games, status: 'PASS', results: checks.length,
    trials: checks.reduce((sum, check) => sum + check.trialCount, 0), durationMs: Date.now() - started,
    crossAccountMixups: 0, falseInterruptions: 0, persistedTrialsLost: 0 };
  results.push(result); fs.writeFileSync(path.join(out, 'real-database-progress.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(result));
  await Promise.all(clients.map(client=>client.page.requestGC?.()));
}
async function runRound(...args) {
  let timer;
  try { return await Promise.race([runRoundUnchecked(...args),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Round watchdog timeout: '+args[1])),180000)})]); }
  finally { clearTimeout(timer); }
}
function statistics(items) {
  const values = items.map(item => item.durationMs).sort((a, b) => a - b);
  const percentile = p => values[Math.max(0, Math.ceil(values.length * p) - 1)] || 0;
  return { requests: items.length, medianMs: percentile(.5), p95Ms: percentile(.95), maximumMs: values.at(-1) || 0,
    timeoutCount: items.filter(item => item.fault === 'injected-transport-timeout' || item.durationMs >= 20000 || item.status === 504).length,
    errorRate: items.length ? items.filter(item => item.status >= 400 || item.status === 0).length / items.length : 0 };
}
if (require.main === module) (async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); origin = 'http://127.0.0.1:' + server.address().port;
  sourceHashes=codeHashes();
  await bundle();
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const loads = (process.argv.find(arg => arg.startsWith('--loads='))?.split('=')[1] || '1,2,5,10,20').split(',').map(Number);
  const games = ['SRT','PM','CBT','ARI','LB','DCCS'];
  try {
    for (const load of loads) {
      phase = { load, scenario: 'A-real-concurrent-login' };
      const clients = await Promise.all(accounts.slice(0, load).map(account => open(browser, account))); active.push(...clients);
      for (const mode of ['test','training']) {
        for (const game of games) await runRound(clients, 'B-D-J-same-game-completion', [game], mode);
        await runRound(clients, 'C-D-J-mixed-games-completion', games, mode);
        await runRound(clients, 'E-offline-one-device', games, mode, { offline: true });
        await runRound(clients, 'F-relogin-one-device', games, mode, { relogin: true });
        for (const ms of [1000,3000,5000,10000]) await runRound(clients, 'G-latency-' + ms, games, mode, { delay: ms });
        await runRound(clients, 'transport-timeout-recovery', games, mode, { delay: 25000 });
        await runRound(clients, 'H-database-error-recovery', games, mode, { db: true });
        await runRound(clients, 'I-indexeddb-error-recovery', games, mode, { idb: true });
        for (const status of [401,403,409,429,500,503]) await runRound(clients, 'http-injection-' + status, games, mode, { status });
      }
      await runRound(clients,'recommendation-failure-reload-isolation',['PM'],'training',{recommendation:true});
      await runRound(clients,'duplicate-completion-reward-replay',['PM'],'training',{duplicate:true});
      await Promise.all(clients.map(client => client.context.close())); active.length = 0;
    }
    assert.equal(new Set(created.map(row => row.resultId)).size, created.length, 'No result ID collisions');
    assert.equal(new Set(created.map(row => row.sessionId)).size, created.length, 'No session ID collisions');
    const trialIds = created.flatMap(row => row.trialIds); assert.equal(new Set(trialIds).size, trialIds.length, 'No trial ID collisions');
    const report = { timestamp: new Date().toISOString(), environment: 'real local PostgreSQL/PostgREST/Auth',
      scope: 'Synthetic acquisition through actual recorder, IndexedDB, worker, auth, API and RLS; actual six-game UI tested separately',
      productionPlatform: 'BLOCKED', productionTestWrites: 0, sourceHashes, results,
      integrity: { results: created.length, trials: trialIds.length, duplicateResultIds:0,duplicateSessionIds:0,duplicateTrialIds:0,crossAccountMixups:0,persistedTrialsLost:0,falseInterruptions:0 },
      metrics: loads.map(load => ({ load, successfulResults: results.filter(row => row.load === load).reduce((sum,row)=>sum+row.results,0), successRate:1,
        roundDurations: (()=>{const stats=statistics(results.filter(row=>row.load===load));return {rounds:stats.requests,medianMs:stats.medianMs,p95Ms:stats.p95Ms,maximumMs:stats.maximumMs}})(),
        allRequests: statistics(requests.filter(row => row.load === load)), baselineRequests: statistics(requests.filter(row => row.load === load && !/injection|error|offline|latency|timeout|failure/.test(row.scenario))) })) };
    fs.writeFileSync(path.join(out,'real-database-concurrency.json'),JSON.stringify(report,null,2));
    fs.writeFileSync(path.join(out,'request-metrics.json'),JSON.stringify(requests,null,2));
    fs.writeFileSync(path.join(work,'created-results-private.json'),JSON.stringify(created));
    console.log(JSON.stringify({ status:'PASS',results:created.length,trials:trialIds.length,loads }));
  } finally { await Promise.all(active.map(client=>client.context.close()));await browser.close();server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve)); }
})().catch(error => { fs.writeFileSync(path.join(out,'request-metrics-partial.json'),JSON.stringify(requests,null,2));fs.writeFileSync(path.join(out,'real-database-failure.json'),JSON.stringify({ status:'FAIL',phase,error:error.message },null,2));console.error(error);process.exitCode=1; });

module.exports = { server, open, accounts, c, runRound, requests, created, codeHashes, faults, setPhase: value => { phase = value; }, async start() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); origin = 'http://127.0.0.1:' + server.address().port;
  try { await bundle(); return origin; }
  catch(error) { server.closeAllConnections?.(); await new Promise(resolve=>server.close(resolve)); throw error; }
} };
