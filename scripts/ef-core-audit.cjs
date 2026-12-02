/* Offline evidence only. No credentials, fetch, Supabase or production writes. */
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'artifacts/ef-core-audit');
fs.mkdirSync(out, { recursive: true });
const git = (...args) => cp.execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, maxBuffer: 20 * 1024 * 1024 });
const cache = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} }; cache.set(file, module);
  const source = require('@babel/core').transformSync(fs.readFileSync(file, 'utf8'), {
    babelrc: false, configFile: false, presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]],
  }).code;
  const localRequire = (id) => {
    if (!id.startsWith('.')) throw Error(`Unexpected dependency in offline evidence: ${id}`);
    let target = path.resolve(path.dirname(file), id);
    if (!path.extname(target)) target += '.js';
    return load(path.relative(root, target));
  };
  new Function('require', 'module', 'exports', source)(localRequire, module, module.exports);
  return module.exports;
}
const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 2) + '\n');

function simulate() {
  const { UCBPolicy } = load('src/analytics/recommendation/policies/UCBPolicy.js');
  const { makeRecommendation, applyRecommendationOutcome } = load('src/analytics/recommendation/engine.js');
  const { calculateReward } = load('src/analytics/recommendation/rewards.js');
  const { buildActionCatalog, TRAINING_TASKS } = load('src/analytics/recommendation/actions.js');
  const decisions = [];
  for (const tasks of [TRAINING_TASKS.slice(0, 1), TRAINING_TASKS.slice(0, 2), TRAINING_TASKS.slice(0, 3), TRAINING_TASKS]) {
    const policy = new UCBPolicy();
    for (let i = 0; i < 36; i++) {
      const start = performance.now();
      const arms = tasks.map((task) => ({ task, pulls: policy.counts[task] || 0,
        averageReward: policy.values[task] ?? null,
        explorationBonus: policy.counts[task] ? Math.sqrt(2 * Math.log(Math.max(policy.total, 1)) / policy.counts[task]) : null,
        ucbScore: policy.counts[task] ? policy.score(task) : 'untried' }));
      const decision = makeRecommendation({ participant_id: `synthetic-${tasks.length}`, policy,
        catalog: buildActionCatalog(tasks, [1]), boundary: { allowed_tasks: tasks },
        timestamp: new Date(Date.UTC(2026, 11, 2, 0, 0, i)).toISOString() });
      const taskIndex = TRAINING_TASKS.indexOf(decision.selected_action.task_code);
      const outcome = { completed: true, accuracy: [0.95, 0.3, 0.8, 0.6, 1, 0.45][taskIndex],
        mean_rt_ms: 1000 + taskIndex * 120, rt_variability_ms: 100, source_result_id: `synthetic-${tasks.length}-${i}` };
      const reward = calculateReward(outcome);
      applyRecommendationOutcome(decision, outcome, reward, policy);
      if (!tasks.includes(decision.selected_action.task_code) || policy.total !== i + 1) throw Error('Invalid policy update');
      if (i < tasks.length && arms.find((arm) => arm.task === decision.selected_action.task_code).pulls) throw Error('Cold start skipped an untried arm');
      decisions.push({ candidates: tasks, index: i + 1, arms, selected: decision.selected_action.task_code,
        reward: reward.reward, totalPullsAfter: policy.total, durationMs: performance.now() - start });
    }
  }
  write('ucb-decisions.json', { kind: 'offline deterministic simulation; not observed children', decisions });
  return { decisions: decisions.length, sixTaskDecisions: 36, observedProductionWrites: 0 };
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return { samples: values.length, medianMs: sorted[Math.floor(sorted.length / 2)],
    p95Ms: sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * .95) - 1)], maximumMs: sorted.at(-1) };
}
function benchmark() {
  const { UCBPolicy } = load('src/analytics/recommendation/policies/UCBPolicy.js');
  const { recordTrainingStageProgress, readTrainingStageProgress } = load('src/utils/trainingStageProgress.js');
  const map = new Map();
  global.localStorage = { getItem: (key) => map.get(key) || null, setItem: (key, value) => map.set(key, value) };
  global.window = { dispatchEvent() {} };
  const runs = [];
  for (const users of [1, 3, 5, 10, 20]) {
    const durations = [];
    for (let run = 0; run < 40; run++) {
      const start = performance.now();
      for (let user = 0; user < users; user++) {
        const policy = new UCBPolicy();
        const childId = `synthetic-${user}`;
        for (let i = 0; i < 6; i++) {
          const action = { arm_id: ['PM', 'CBT', 'ARI', 'LB', 'DCCS', 'SRT'][i] };
          policy.update(action, .6);
          const result = { resultId: `${childId}-${run}-${i}`, child: { childId }, game: { gameId: action.arm_id },
            session: { mode: 'training', status: 'completed', difficulty: 'beginner' },
            summary: { stars: user % 4 }, rawResult: { stageId: `stage-${run}-${i}`, completed: true },
            createdAt: '2026-12-02T00:00:00Z' };
          recordTrainingStageProgress(result);
          if (readTrainingStageProgress(childId, result.rawResult.stageId).stars !== user % 4) throw Error('Participant leaked');
        }
      }
      durations.push(performance.now() - start);
    }
    runs.push({ users, ...stats(durations), errors: 0, requestCount: 0, timeouts: 0 });
  }
  write('offline-performance.json', { scope: 'in-process synthetic policy + progress batches, NOT concurrent login, network or RLS load', runs });
  return runs;
}
function protection() {
  const files = git('ls-files', 'src/pages/TestPage*', 'src/config/*Assessment*', 'src/config/*assessment*',
    'src/utils/*Protocol.js', 'src/utils/*Scoring.js', 'src/analytics/recommendation/policies/UCBPolicy.js',
    'src/analytics/recommendation/rewards.js', 'src/utils/useTestAttempt.js',
    'src/analytics/trials/buildBehavioralHierarchy.js', 'src/lib/database.js',
    'supabase').toString().trim().split(/\r?\n/).filter(Boolean);
  const evidence = files.map((file) => {
    const original = git('show', `HEAD:${file}`);
    const current = fs.readFileSync(path.join(root, file));
    const hash = (bytes) => crypto.createHash('sha256').update(bytes.toString().replace(/\r\n/g, '\n')).digest('hex');
    return { file, before: hash(original), after: hash(current), equal: hash(original) === hash(current) };
  });
  const normalizer = (source) => source.slice(source.indexOf('export const normalizeGameResult'), source.indexOf('export const saveUnifiedResult'));
  const normalizerUnchanged = normalizer(git('show', 'HEAD:src/utils/resultManager.js').toString())
    === normalizer(fs.readFileSync(path.join(root, 'src/utils/resultManager.js'), 'utf8'));
  const transportFile = 'src/lib/behavioralSync.js';
  const transport = (source) => {
    const start = source.indexOf('  // Use the existing ownership-checked transaction.');
    const end = source.indexOf('  if (prepared.storedSession');
    if (start < 0 || end < start) throw Error('Unexpected participant transport edit');
    return source.slice(0, start) + source.slice(end);
  };
  const beforeTransport = git('show', `HEAD:${transportFile}`).toString().replace(/\r\n/g, '\n');
  const beforeStart = beforeTransport.indexOf('  const participant = await checked(client.from("research_participants")');
  const beforeEnd = beforeTransport.indexOf('  if (prepared.storedSession');
  const participantOnlyTransportChange = beforeStart >= 0 && beforeEnd > beforeStart
    && beforeTransport.slice(0, beforeStart) + beforeTransport.slice(beforeEnd)
      === transport(fs.readFileSync(path.join(root, transportFile), 'utf8').replace(/\r\n/g, '\n'));
  write('assessment-protection.json', { baseline: git('rev-parse', 'HEAD').toString().trim(), normalizerUnchanged,
    participantOnlyTransportChange, reviewedTransportFile: transportFile, evidence });
  if (!normalizerUnchanged || !participantOnlyTransportChange || evidence.some((item) => !item.equal)) throw Error('Research source changed unexpectedly');
  return { files: evidence.length, equal: evidence.every((item) => item.equal) };
}
function displayBenchmark() {
  const before = git('show', 'HEAD:src/utils/resultManager.js').toString();
  const after = fs.readFileSync(path.join(root, 'src/utils/resultManager.js'), 'utf8');
  const normalized = { resultId: 'new-result', createdAt: '2026-12-02T00:00:00Z',
    child: { childId: 'synthetic-perf' }, game: { gameId: 'PM' },
    session: { mode: 'training', status: 'completed' }, summary: { stars: 2 },
    rawResult: { stageId: 'synthetic-stage', trainingLevel: 1, completed: true },
    trials: Array.from({ length: 20 }, (_, index) => ({ trialIndex: index, isCorrect: true, reactionTime: 1000 })) };
  const history = Array.from({ length: 200 }, (_, index) => ({ ...normalized, resultId: `previous-${index}`,
    createdAt: new Date(Date.UTC(2026, 10, 1, 0, index)).toISOString() }));
  const results = [];
  for (const [version, source] of [['before', before], ['after', after]]) {
    const helpers = source.slice(source.indexOf('const isPlainObject'), source.indexOf('export const getCurrentChild'))
      .replace('export const sanitizeForStorage', 'const sanitizeForStorage');
    const body = source.slice(source.indexOf('  const saveDisplayCache ='), source.indexOf('  let queued ='));
    const buildSave = new Function('normalized', 'localStorage', 'sessionStorage', 'recordTrainingStageProgress',
      `const unifiedLatestKey='result:PM:training',childScopedLatestKey='result:synthetic-perf:PM:training',legacyKey='pmTrainingResult',saveLegacy=true,ALL_RESULTS_KEY='efGameResults',MAX_LOCAL_RESULTS=200;\n${helpers}\n${body}\nreturn saveDisplayCache;`);
    const samples = []; let finalBytes = 0;
    for (let repeat = 0; repeat < 85; repeat++) {
      const values = new Map([['efGameResults', JSON.stringify(history)]]);
      const storage = { getItem: (key) => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
      const save = buildSave(structuredClone(normalized), storage, storage, () => {});
      const start = performance.now(); save(); const duration = performance.now() - start;
      if (repeat >= 5) samples.push(duration);
      finalBytes = [...values.entries()].reduce((sum, [key, value]) => sum + 2 * (key.length + value.length), 0);
    }
    results.push({ version, ...stats(samples), approximateUtf16Bytes: finalBytes,
      errorRate: 0, requestCount: 0, timeoutCount: 0, pendingResearchRecordsRemoved: 0 });
  }
  write('display-cache-performance.json', { scope: 'actual extracted saveDisplayCache bodies; 200 synthetic history records, 20 trials each; progress projection excluded in both timings', results });
  return results;
}
function prepareBaseline() {
  const destination = path.join(out, 'baseline-src');
  const files = git('ls-files', 'src', 'public', 'package.json').toString().trim().split(/\r?\n/);
  const changed = new Set(git('diff', '--name-only', 'HEAD', '--', 'src').toString().trim().split(/\r?\n/));
  fs.mkdirSync(destination, { recursive: true });
  for (const file of files) {
    if (file.startsWith('src/asset/')) continue;
    const target = path.join(destination, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (changed.has(file)) fs.writeFileSync(target, git('show', `HEAD:${file}`));
    else fs.copyFileSync(path.join(root, file), target);
  }
  const assetLink = path.join(destination, 'src/asset');
  if (!fs.existsSync(assetLink)) fs.symlinkSync(path.join(root, 'src/asset'), assetLink, 'junction');
  require('dotenv').config({ path: path.join(root, '.env'), quiet: true });
  const log = fs.openSync(path.join(out, 'jest-baseline.log'), 'w');
  const child = cp.spawnSync(process.execPath, [path.join(root, 'node_modules/react-scripts/scripts/test.js'),
    '--watchAll=false', '--runInBand', '--json', `--outputFile=${path.join(out, 'jest-baseline.json')}`], {
    cwd: destination, env: { ...process.env, CI: 'true' }, stdio: ['ignore', log, log], timeout: 600000,
  });
  fs.closeSync(log);
  return { status: child.status, signal: child.signal, error: child.error?.message };
}
function guardedTests() {
  fs.writeFileSync(path.join(out, 'jest-network-guard.jsonl'), '');
  const log = fs.openSync(path.join(out, 'jest-final.log'), 'w');
  const child = cp.spawnSync(process.execPath, [path.join(root, 'node_modules/react-scripts/scripts/test.js'),
    '--watchAll=false', '--runInBand', '--json', `--outputFile=${path.join(out, 'jest-final.json')}`], {
    cwd: root, env: { ...process.env, CI: 'true',
      REACT_APP_SUPABASE_URL: 'http://127.0.0.1:54321', REACT_APP_SUPABASE_ANON_KEY: 'synthetic-non-secret-test-key',
      NODE_OPTIONS: "--require ./scripts/ef-core-test-network-guard.cjs" },
    stdio: ['ignore', log, log], timeout: 600000,
  });
  fs.closeSync(log);
  if (child.status !== 0) process.exitCode = 1;
  return { status: child.status, signal: child.signal, error: child.error?.message };
}
if (process.argv.includes('--baseline')) console.log(JSON.stringify(prepareBaseline()));
else if (process.argv.includes('--guarded-tests')) console.log(JSON.stringify(guardedTests()));
else console.log(JSON.stringify({ simulation: simulate(), syntheticPerformance: benchmark(), displayCache: displayBenchmark(), protection: protection() }, null, 2));
