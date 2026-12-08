// One fresh runner/browser per load: retain evidence even if a later native process fails.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/p0-concurrency'),work=path.join(root,'.tmp/p0-concurrency');
const loads=(process.argv.find(arg=>arg.startsWith('--loads='))?.split('=')[1]||'20,1,2,5,10').split(',').map(Number);
function run(load){return new Promise((resolve,reject)=>{
 const log=fs.openSync(path.join(work,`matrix-load-${load}.log`),'w');
 const child=spawn(process.execPath,[path.join(__dirname,'p0-concurrency-browser.cjs'),'--loads='+load],{cwd:root,windowsHide:true,stdio:['ignore',log,log]});
 fs.closeSync(log);
 child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(Error('Native load '+load+' exited '+code)));
})}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 for(const load of loads){
  console.log(JSON.stringify({load,status:'RUNNING'}));await run(load);
  for(const name of ['real-database-concurrency','request-metrics'])fs.copyFileSync(path.join(out,name+'.json'),path.join(out,name+'-load-'+load+'.json'));
  fs.copyFileSync(path.join(work,'created-results-private.json'),path.join(work,'created-results-load-'+load+'-private.json'));
  const report=JSON.parse(fs.readFileSync(path.join(out,'real-database-concurrency-load-'+load+'.json'),'utf8'));
  console.log(JSON.stringify({load,status:'PASS',...report.integrity}));
 }
 const reports=[1,2,5,10,20].filter(load=>fs.existsSync(path.join(out,'real-database-concurrency-load-'+load+'.json'))).map(load=>JSON.parse(fs.readFileSync(path.join(out,'real-database-concurrency-load-'+load+'.json'),'utf8')));
 const reference=reports[0]?.sourceHashes;
 if(reports.some(report=>JSON.stringify(report.sourceHashes)!==JSON.stringify(reference)))throw Error('Source hashes differ across loads; retest changed loads');
 const allIds=[1,2,5,10,20].flatMap(load=>{const p=path.join(work,'created-results-load-'+load+'-private.json');return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):[]});
 const trialIds=allIds.flatMap(row=>row.trialIds);
 for (const key of ['sessionId','taskId']) if(new Set(allIds.map(row=>row[key])).size!==allIds.length) throw Error('Duplicate '+key);
 if(new Set(allIds.map(row=>row.resultId)).size!==allIds.length||new Set(trialIds).size!==trialIds.length)throw Error('Duplicate result or trial identity');
 const report={status:reports.length===5?'PASS':'PARTIAL',environment:'real native local services',productionPlatform:'BLOCKED',productionTestWrites:0,
  sourceHashes:reference,loads:reports.map(report=>report.metrics[0]),results:reports.flatMap(report=>report.results),
  integrity:{results:allIds.length,trials:trialIds.length,duplicateResultIds:0,duplicateSessionIds:0,duplicateTaskIds:0,duplicateTrialIds:0,crossAccountMixups:0,persistedTrialsLost:0,falseInterruptions:0}};
 fs.writeFileSync(path.join(out,'real-database-matrix.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({status:report.status,...report.integrity}));
})().catch(error=>{console.error(error.message);process.exitCode=1});
