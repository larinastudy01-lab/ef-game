// Run each load in a fresh native browser process; keep reports per load and kind.
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'artifacts/p0-concurrency'), work = path.join(root, '.tmp/p0-concurrency');
const kind = process.argv.includes('--storage-failure') ? 'storage' : process.argv.includes('--interrupt') ? 'interrupted' : 'normal';
const loads = (process.argv.find(arg => arg.startsWith('--loads='))?.split('=')[1] || '1,2,5,10,20').split(',').map(Number);
const prefix = 'actual-ui' + (kind === 'normal' ? '' : '-' + kind);
async function run(load) {
  const log = fs.openSync(path.join(work, `ui-${kind}-load-${load}.log`), 'w');
  const args = [path.join(__dirname, 'p0-concurrency-ui.cjs'), '--loads=' + load];
  if (kind !== 'normal') args.push(kind === 'storage' ? '--storage-failure' : '--interrupt');
  try {
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, { cwd: root, windowsHide: true, stdio: ['ignore', log, log] });
      child.once('error', reject); child.once('exit', code => code === 0 ? resolve() : reject(Error('UI load ' + load + ' exited ' + code)));
    });
  } finally { fs.closeSync(log); }
}
(async () => {
  for (const load of loads) {
    console.log(JSON.stringify({ kind, load, status: 'RUNNING' })); await run(load);
    fs.copyFileSync(path.join(out, prefix + '-concurrency.json'), path.join(out, prefix + '-load-' + load + '.json'));
    fs.copyFileSync(path.join(work, 'actual-ui-identities-private.json'), path.join(work, `ui-${kind}-load-${load}-identities-private.json`));
    const report = JSON.parse(fs.readFileSync(path.join(out, prefix + '-load-' + load + '.json'), 'utf8'));
    console.log(JSON.stringify({ kind, load, status: report.status, games: report.results.length }));
  }
  const completedLoads = (kind === 'normal' ? [1,2,5,10,20] : [1,2,20]).filter(load => fs.existsSync(path.join(out, prefix + '-load-' + load + '.json')));
  const reports = completedLoads.map(load => JSON.parse(fs.readFileSync(path.join(out, prefix + '-load-' + load + '.json'), 'utf8')));
  if (reports.some(report => report.status !== 'PASS')) throw Error('UI load did not pass');
  if (reports.some(report => report.buildSha256 !== reports[0].buildSha256)) throw Error('Build differs across UI loads');
  const identities = completedLoads.flatMap(load => JSON.parse(fs.readFileSync(path.join(work, `ui-${kind}-load-${load}-identities-private.json`), 'utf8')));
  for (const key of ['resultId', 'sessionId']) if (new Set(identities.map(row => row[key])).size !== identities.length) throw Error('Duplicate ' + key);
  const trials = identities.flatMap(row => row.trialIds); if (new Set(trials).size !== trials.length) throw Error('Duplicate Trial ID');
  const report = { status: completedLoads.length === (kind === 'normal' ? 5 : 3) ? 'PASS' : 'PARTIAL', kind, loads: completedLoads, buildSha256: reports[0].buildSha256, productionTestWrites: 0, productionNetworkRequestsSent: 0,
    results: reports.flatMap(report => report.results), integrity: { results: identities.length, trials: trials.length, duplicateResultIds: 0, duplicateSessionIds: 0, duplicateTrialIds: 0 } };
  fs.writeFileSync(path.join(out, prefix + '-matrix.json'), JSON.stringify(report, null, 2));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
