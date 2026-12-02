const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
function auditPlaywright() {
  for (const name of ['.tmp/ef-core-browser-tools/node_modules/playwright-core', '.tmp/ef-forest-browser/node_modules/playwright-core', '.tmp/paper-film-tools/node_modules/playwright-core', 'node_modules/playwright-core']) {
    const target = path.resolve(__dirname, '..', name);
    if (fs.existsSync(target)) return require(target);
  }
  throw Error('Install playwright-core into .tmp/ef-core-browser-tools, then rerun this audit.');
}
const { chromium } = auditPlaywright();
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'artifacts/ef-core-audit');
for (const file of ['.env.production.local', '.env.local', '.env.production', '.env']) require('dotenv').config({ path: path.join(root, file), quiet: true });
const mode = process.argv.includes('--before') ? 'before' : process.argv.includes('--layout-debug') ? 'after-debug' : 'after';
const appBase = (process.env.EF_CORE_AUDIT_BASE_PATH || '').replace(/\/$/, '');
const build = process.env.EF_CORE_AUDIT_BUILD_DIR ? path.resolve(root, process.env.EF_CORE_AUDIT_BUILD_DIR)
  : mode === 'before' ? path.join(out, 'baseline-build') : path.join(root, 'build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (appBase && pathname !== appBase && !pathname.startsWith(appBase + '/')) { res.writeHead(404).end(); return; }
  let file = path.resolve(build, '.' + (pathname.slice(appBase.length) || '/'));
  if (!file.startsWith(build + path.sep)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(build, 'index.html');
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const childId = '00000000-0000-4000-8000-000000000001';
const ownerId = '00000000-0000-4000-8000-000000000002';
const participantId = '00000000-0000-4000-8000-000000000003';
const user = { id: ownerId, aud: 'authenticated', role: 'authenticated', email: 'synthetic@example.invalid', user_metadata: {}, app_metadata: {}, identities: [] };
const token = [Buffer.from('{}').toString('base64url'), Buffer.from(JSON.stringify({ sub: ownerId, aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'synthetic'].join('.');
async function run() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const network = [], errors = [], scenes = [], ownedContexts = [];
  const restartProfile = path.join(root, '.tmp', `ef-core-restart-${Date.now()}`);
  async function contextFor(viewport, tasks, actor = 0, persistent = false, faults = {}) {
    const childId = `00000000-0000-4000-8000-${String(actor + 1).padStart(12, '0')}`;
    const ownerId = `10000000-0000-4000-8000-${String(actor + 1).padStart(12, '0')}`;
    const participantId = `20000000-0000-4000-8000-${String(actor + 1).padStart(12, '0')}`;
    const user = { id: ownerId, aud: 'authenticated', role: 'authenticated', email: 'synthetic@example.invalid', user_metadata: {}, app_metadata: {}, identities: [] };
    const token = [Buffer.from('{}').toString('base64url'), Buffer.from(JSON.stringify({ sub: ownerId, aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'synthetic'].join('.');
    const context = persistent ? await chromium.launchPersistentContext(restartProfile, {
      executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, viewport,
    }) : await browser.newContext({ viewport });
    ownedContexts.push(context);
    const rows = [];
    if (faults.emulatedMedia) {
      await context.addInitScript(() => {
        HTMLMediaElement.prototype.play = function () {
          if (this.tagName === 'AUDIO') queueMicrotask(() => {
            this.dispatchEvent(new Event('playing'));
            if (!this.loop) this.dispatchEvent(new Event('ended'));
          });
          return Promise.resolve();
        };
      });
    }
    await context.route('**/*', async (route) => {
      const req = route.request(), url = new URL(req.url());
      if (url.origin === origin) return route.continue();
      network.push({ method: req.method(), path: url.pathname, mocked: true });
      let data = [], status = 200;
      if (url.pathname.endsWith('/auth/v1/user')) data = user;
      else if (url.pathname.includes('/rpc/ensure_research_participant')) data = participantId;
      else if (url.pathname.endsWith('/patients')) data = [{ id: childId, guardian_id: ownerId }];
      else if (url.pathname.endsWith('/recommendation_decisions')) {
        if (faults.recommendationUnavailable) { status = 503; data = { message: 'Synthetic recommendation outage' }; }
        else if (req.method() === 'POST') { data = { ...req.postDataJSON(), actual_outcome: null, actual_reward: null }; rows.push(data); }
        else if (req.method() === 'PATCH') {
          const id = (url.searchParams.get('id') || '').replace('eq.', '');
          data = rows.find((row) => row.id === id) || null;
          if (data) Object.assign(data, req.postDataJSON());
        } else data = rows.filter((row) => row.actual_reward !== null);
      } else if (url.pathname.includes('honey')) data = [];
      else if (url.pathname.endsWith('/profiles')) data = [{ role: 'guardian' }];
      else { status = 503; data = { message: 'Isolated audit: real services are blocked' }; }
      if (Array.isArray(data) && req.headers().accept?.includes('vnd.pgrst.object')) data = data[0] || null;
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    const ref = new URL(process.env.REACT_APP_SUPABASE_URL).hostname.split('.')[0];
    await context.addInitScript(({ childId, ownerId, token, user, ref, tasks }) => {
      // New, synthetic browser profile. Never use a person's existing storage.
      if (localStorage.getItem('audit-initialized')) return;
      localStorage.setItem('audit-initialized', 'true');
      localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify({ access_token: token, refresh_token: 'synthetic', expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer', user }));
      localStorage.setItem('currentChild', JSON.stringify({ childId, id: childId, name: '隔離測試' }));
      localStorage.setItem('currentChildId', childId);
      localStorage.setItem('ef_active_patient', JSON.stringify({ id: childId, childId }));
      localStorage.setItem('ef_active_patient_id', childId);
      for (const storage of [localStorage, sessionStorage]) {
        storage.setItem('efGameResultMirrorOwner', ownerId); storage.setItem('efGameResultMirrorVersion', '2');
      }
      localStorage.setItem('ef_game_training_settings', JSON.stringify({ trainingGameIds: tasks, minutes: 8 }));
      localStorage.setItem(`ef_game_training_menu_session:${childId}`, 'audit-session');
      sessionStorage.setItem('ef_game_training_menu_session', 'audit-session');
      sessionStorage.setItem('ef_game_menu_start_video_seen_audit-session', 'true');
    }, { childId, ownerId, token, user, ref, tasks });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    return { page, context };
  }
  try {
    const gamesMode = process.argv.find((arg) => arg === '--games' || arg.startsWith('--games='));
    if (!process.argv.includes('--concurrency') && !process.argv.includes('--recovery') && !gamesMode) for (const viewport of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 390, height: 844 }]) {
      const { page, context } = await contextFor(viewport, ['srt', 'ari', 'pm', 'cbt', 'dccs', 'lb']);
      await page.goto(origin + appBase + '/game-menu');
      await page.locator('.training-stage-node').first().waitFor();
      await page.waitForTimeout(1200);
      if (process.argv.includes('--pad-z-preview')) await page.addStyleTag({ content: '.training-stage-paw-pad { z-index: 1; clip-path: polygon(50% 30%, 62% 34%, 73% 48%, 78% 65%, 77% 78%, 71% 86%, 58% 89%, 50% 87%, 42% 89%, 29% 86%, 23% 78%, 22% 65%, 27% 48%, 38% 34%) !important; filter: grayscale(1) !important; }' });
      await page.screenshot({ path: path.join(out, `${mode}-map-${viewport.width}x${viewport.height}.png`), fullPage: true });
      const layout = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll('.training-stage-node')];
        return { padRepairs: [...document.querySelectorAll('.training-stage-paw-pad')].map((item) => {
          const rect = item.getBoundingClientRect(), css = getComputedStyle(item);
          return { width: rect.width, height: rect.height, clip: css.clipPath, background: css.backgroundImage, zIndex: css.zIndex };
        }), nodeCount: nodes.length, stars: nodes.map((node) => node.querySelectorAll('.training-stage-stars img').length),
          lockCount: document.querySelectorAll('.training-stage-lock').length,
          activeCount: document.querySelectorAll('.training-stage-node.is-active').length,
          overflow: document.documentElement.scrollWidth > innerWidth,
          starsBelowPaw: nodes.every((node) => node.querySelector('.training-stage-stars').getBoundingClientRect().top >= node.querySelector('.training-stage-paw').getBoundingClientRect().bottom - 3) };
      });
      scenes.push({ viewport, ...layout });
      if (process.argv.includes('--pad-detail') && viewport.width === 1180) {
        const paw = page.locator('.training-stage-paw-wrap').nth(1);
        await paw.evaluate((element) => { element.style.transform = 'scale(4)'; });
        await paw.screenshot({ path: path.join(out, 'paw-detail.png') });
      }
      await context.close();
    }
    if (mode === 'after' && !process.argv.includes('--concurrency') && !process.argv.includes('--recovery') && !gamesMode) {
      const { page, context } = await contextFor({ width: 1180, height: 820 }, ['pm'], 0, true);
      await page.goto(origin + appBase + '/game-menu');
      await page.locator('.training-stage-node.is-active').first().waitFor();
      await page.waitForTimeout(600);
      await page.locator('.training-stage-node.is-active').first().click();
      await page.locator('[data-testid="pm-stage"]').waitFor();
      await page.getByRole('button', { name: /開始/ }).first().click();
      for (let i = 0; i < 2; i++) {
        await page.locator('video').first().waitFor();
        const oldPhase = await page.locator('[data-testid="pm-stage"]').getAttribute('data-phase');
        await page.locator('video').first().evaluate((video) => video.dispatchEvent(new Event('ended', { bubbles: true })));
        await page.waitForFunction((old) => document.querySelector('[data-testid="pm-stage"]')?.dataset.phase !== old, oldPhase);
      }
      const loads = [];
      for (let round = 0; round < 2; round++) {
        await page.locator('[data-phase="memorize"]').waitFor({ timeout: 20000 });
        loads.push(Number(await page.locator('[data-testid="pm-stage"]').getAttribute('data-memory-count')));
        const ids = await page.locator('[data-memory-id]').evaluateAll((items) => items.map((item) => item.dataset.memoryId));
        await page.locator('[data-phase="answer"]').waitFor({ timeout: 20000 });
        for (const id of ids) await page.locator(`[data-item-id="${id}"]`).click();
        await page.getByRole('button', { name: '放進小籃子' }).click();
      }
      await page.locator('[data-phase="endingVideo"]').waitFor({ timeout: 20000 });
      const persisted = await page.evaluate(() => {
        const keys = Object.keys(localStorage);
        const progress = keys.filter((key) => key.startsWith('ef_training_progress_v1:')).map((key) => JSON.parse(localStorage.getItem(key)));
        const entries = keys.filter((key) => key.startsWith('efGameResultOutbox:')).map((key) => JSON.parse(localStorage.getItem(key)));
        return { progressCount: progress.length, stars: progress[0]?.stars, outboxCount: entries.length,
          trialCount: entries[0]?.result.trials.length, allSameLoad: entries[0]?.result.trials.every((trial) => trial.memoryCount === 2) };
      });
      await page.locator('video').first().evaluate((video) => video.dispatchEvent(new Event('ended', { bubbles: true })));
      await page.getByRole('button', { name: '回到森林' }).click();
      await page.locator('.training-stage-node.is-completed').first().waitFor();
      await page.locator('.training-stage-node.is-active[aria-busy="false"]').first().waitFor();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, 'after-pm-completed-ipad.png'), fullPage: true });
      scenes.push({ actualPMCompletion: true, memoryLoads: loads, ...persisted,
        completedPaws: await page.locator('.training-stage-node.is-completed').count() });
      await page.reload();
      await page.locator('.training-stage-node.is-completed').first().waitFor();
      scenes.push({ reloadRestored: true });
      const quota = await page.evaluate(async () => {
        const keys = Object.keys(localStorage).filter((key) => key.startsWith('efGameResultOutbox:'));
        const before = keys.map((key) => localStorage.getItem(key));
        let lo = 0, hi = 6 * 1024 * 1024, errorName;
        while (lo + 1 < hi) {
          const mid = Math.floor((lo + hi) / 2);
          try { localStorage.setItem('qa-capacity-fill', 'x'.repeat(mid)); lo = mid; }
          catch (error) { errorName = error.name; hi = mid; }
        }
        return { errorName, fillCharacters: lo, outboxRecords: keys.length,
          unsentContentUnchanged: keys.every((key, index) => localStorage.getItem(key) === before[index]),
          originEstimate: await navigator.storage.estimate() };
      });
      await page.locator('.training-stage-node.is-active').first().click();
      await page.getByRole('alert').filter({ hasText: '儲存空間已滿' }).waitFor();
      scenes.push({ realLocalStorageQuota: quota, stayedOnMap: new URL(page.url()).pathname === appBase + '/game-menu' });
      await page.screenshot({ path: path.join(out, 'after-real-quota-alert.png'), fullPage: true });
      // Only remove the capacity fixture created above in this fresh QA profile.
      await page.evaluate(() => localStorage.removeItem('qa-capacity-fill'));
      await page.getByRole('button', { name: '重試儲存', exact: true }).click();
      await context.close();
      const reopened = await contextFor({ width: 1180, height: 820 }, ['pm'], 0, true);
      await reopened.page.goto(origin + appBase + '/game-menu');
      await reopened.page.locator('.training-stage-node.is-completed').first().waitFor();
      scenes.push({ actualBrowserRestartRestored: true, outboxRecords: await reopened.page.evaluate(() =>
        Object.keys(localStorage).filter((key) => key.startsWith('efGameResultOutbox:')).length) });
      await reopened.context.close();
    }
    if (gamesMode) {
      const assert = require('node:assert/strict');
      const { completeAndReturn } = require('./ef-core-game-drivers.cjs');
      const tasks = gamesMode.includes('=') ? gamesMode.split('=')[1].split(',') : ['pm','cbt','srt','ari','dccs','lb'];
      for (const [actor, task] of tasks.entries()) {
        console.log(`Running actual UI completion/reload/replay: ${task}`);
        const { page, context } = await contextFor({ width: 1180, height: 820 }, [task], actor, false, { emulatedMedia: true });
        await page.clock.install();
        const decision = page.waitForResponse((response) => response.request().method() === 'POST'
          && new URL(response.url()).pathname.endsWith('/recommendation_decisions'));
        await page.goto(origin + appBase + '/game-menu'); await decision;
        const active = page.locator('.training-stage-node.is-active[aria-busy="false"]').first();
        await active.waitFor(); await active.click();
        const stageId = new URL(page.url()).searchParams.get('stage');
        const first = await completeAndReturn(page, task);
        assert.equal(first.length, 1);
        const firstId = first[0].result.resultId;
        await page.reload();
        await page.locator('.training-stage-node.is-completed').first().waitFor();
        const afterReload = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('ef_training_progress_v1:'))
          .map((key) => JSON.parse(localStorage.getItem(key))));
        assert.equal(afterReload.length, 1); assert.equal(afterReload[0].resultId, firstId);
        await page.locator('.training-stage-node.is-active[aria-busy="false"]').first().waitFor();
        await page.locator('.training-stage-node.is-completed').first().click();
        assert.equal(new URL(page.url()).searchParams.get('stage'), stageId);
        const second = await completeAndReturn(page, task);
        assert.equal(second.length, 2); assert.equal(new Set(second.map((entry) => entry.result.resultId)).size, 2);
        const replay = second.find((entry) => entry.result.resultId !== firstId).result;
        await page.reload();
        await page.locator('.training-stage-node.is-completed').first().waitFor();
        const progress = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('ef_training_progress_v1:'))
          .map((key) => JSON.parse(localStorage.getItem(key))));
        assert.equal(progress.length, 1); assert.equal(progress[0].stageId, stageId);
        assert.equal(progress[0].resultId, replay.resultId); assert.equal(progress[0].stars, replay.summary.stars);
        assert.equal(await page.locator('.training-stage-node.is-completed').count(), 1);
        scenes.push({ task, actualUICompletionAndReplay: true, completedReloadRestored: true,
          attempts: 2, uniqueResultIds: 2, outboxCount: second.length, progressCount: progress.length,
          trialCounts: second.map((entry) => entry.result.trials.length), stars: progress[0].stars,
          replayDidNotAdvanceNextStage: true, clockAccelerated: true, audioEventsEmulated: true });
        await context.close(); console.log(`Passed actual UI completion/reload/replay: ${task}`);
      }
    }
    if (process.argv.includes('--recovery')) {
      for (const [actor, [task, pathname]] of Object.entries({ srt: '/training-srt', pm: '/training-picture-memory',
        cbt: '/training-cbt', dccs: '/training-dccs', ari: '/training-ari', lb: '/training-linking-balloons' }).entries()) {
        const faults = { recommendationUnavailable: true };
        const { page, context } = await contextFor({ width: 1180, height: 820 }, [task], actor, false, faults);
        await page.goto(origin + appBase + '/game-menu');
        const retry = page.getByRole('button', { name: '重試推薦', exact: true });
        await retry.waitFor(); await retry.waitFor({ state: 'visible' });
        await page.waitForFunction(() => [...document.querySelectorAll('button')].some((button) => button.textContent === '重試推薦' && !button.disabled));
        const notice = await retry.locator('..').innerText();
        const completedBeforeRetry = await page.locator('.training-stage-node.is-completed').count();
        if (completedBeforeRetry !== 0) throw Error(`${task}: failed recommendation marked a stage complete`);
        faults.recommendationUnavailable = false;
        await retry.click();
        await page.waitForFunction(() => ![...document.querySelectorAll('button')].some((button) => button.textContent === '重試推薦'));
        const node = page.locator('.training-stage-node.is-active[aria-busy="false"]').first();
        await node.waitFor(); await node.click();
        await page.waitForURL((url) => url.pathname === appBase + pathname);
        const entered = new URL(page.url());
        const stageId = entered.searchParams.get('stage');
        if (!stageId) throw Error(`${task}: entered without stage binding`);
        await page.reload();
        await page.waitForFunction(() => document.querySelector('main button, main video, [data-testid]'));
        if (new URL(page.url()).pathname !== appBase + pathname || new URL(page.url()).searchParams.get('stage') !== stageId)
          throw Error(`${task}: route reload lost its assignment`);
        const outboxCount = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('efGameResultOutbox:')).length);
        if (outboxCount !== 0) throw Error(`${task}: entering/reloading an unplayed game created a result`);
        scenes.push({ task, recommendationFailureNotice: notice, recoveredByRetry: true, enteredPath: pathname,
          unplayedRouteReloadPreservedStage: true, completedBeforeRetry, outboxCount });
        await context.close();
      }
    }
    if (process.argv.includes('--concurrency')) {
      for (const users of [1, 3, 5, 10, 20]) {
        const start = performance.now(), initialRequests = network.length;
        const durations = [];
        const contexts = await Promise.all(Array.from({ length: users }, async (_, actor) => {
          const userStart = performance.now();
          const item = await contextFor({ width: 1180, height: 820 }, ['srt', 'ari', 'pm', 'cbt', 'dccs', 'lb'], actor);
          // The first render can briefly have aria-busy=false before its effect
          // starts. Observe the actual decision acknowledgement before timing
          // readiness, so this cannot count a pre-request frame as success.
          const decision = item.page.waitForResponse((response) => response.request().method() === 'POST'
            && new URL(response.url()).pathname.endsWith('/recommendation_decisions') && response.status() === 200);
          await item.page.goto(origin + appBase + '/game-menu');
          await decision;
          await item.page.waitForFunction(() => document.querySelector('.training-stage-node.is-active')?.getAttribute('aria-busy') === 'false');
          await item.context.setOffline(true); await item.context.setOffline(false);
          durations.push(performance.now() - userStart);
          return item;
        }));
        durations.sort((a, b) => a - b);
        scenes.push({ mockedBrowserUsers: users, durationMs: performance.now() - start,
          readiness: 'acknowledged recommendation decision and idle active stage',
          medianMs: durations[Math.floor(users / 2)], p95Ms: durations[Math.min(users - 1, Math.ceil(users * .95) - 1)],
          maximumMs: durations.at(-1), interceptedApiRequests: network.length - initialRequests, timeouts: 0 });
        await Promise.all(contexts.map((item) => item.context.close()));
      }
    }
  } finally {
    await Promise.allSettled(ownedContexts.map((context) => context.close()));
    await browser.close(); server.close();
    const gamesArg = process.argv.find((arg) => arg === '--games' || arg.startsWith('--games='));
    const reportName = gamesArg ? `browser-games${gamesArg.includes('=') ? '-'+gamesArg.split('=')[1].replaceAll(',', '-') : ''}.json`
      : process.argv.includes('--recovery') ? 'browser-recovery.json' : process.argv.includes('--concurrency') ? 'browser-concurrency.json' : `browser-${mode}.json`;
    fs.writeFileSync(path.join(out, appBase ? reportName.replace('browser-', 'browser-pages-') : reportName), JSON.stringify({ mode, scope: 'fresh synthetic profiles; all external requests intercepted', productionWrites: 0, scenes, pageErrors: errors, interceptedRequests: network }, null, 2));
  }
}
run().catch((error) => { console.error(error); server.close(); process.exitCode = 1; });
