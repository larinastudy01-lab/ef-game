// Read-only baseline comparison: no worktree reset, historical rewrite or DB access.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),babel=require('@babel/core');
const root=path.resolve(__dirname,'..'),base='b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4',out=path.join(root,'artifacts/srt-pilot');
const source=(file,old)=>old?execFileSync('git',['show',base+':'+file],{cwd:root,encoding:'utf8'}):fs.readFileSync(path.join(root,file),'utf8');
function load(file,old){const module={exports:{}};const code=babel.transformSync(source(file,old),{configFile:false,babelrc:false,plugins:['@babel/plugin-transform-modules-commonjs']}).code;
 vm.runInNewContext(code,{module,exports:module.exports,require:()=>({gameLocalStorage:{getItem:()=>null,setItem:()=>{}}}),console,Math,Date:class extends Date { static now(){ return 1796774400000; } constructor(...args){ super(...(args.length?args:[1796774400000])); } },Set,Map},{filename:file});return module.exports;}
const before=load('src/utils/srtProtocol.js',true),after=load('src/utils/srtProtocol.js',false);
const json=value=>JSON.stringify(value),sha=value=>crypto.createHash('sha256').update(value).digest('hex');
assert.equal(json(before.SRT_TRAINING_SETTINGS),json(after.SRT_TRAINING_SETTINGS));
let blocks=0;for(const config of Object.values(after.SRT_TRAINING_SETTINGS))for(let seed=1;seed<=100;seed++){
 const rng=()=>{let state=seed;return()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);};
 assert.equal(json(before.createSrtTargetBlock(config,rng())),json(after.createSrtTargetBlock(config,rng())));blocks++;
 for(const value of [0,.1,.25,.5,.75,.99])assert.equal(before.pickSrtInterval(config.intervals,()=>value),after.pickSrtInterval(config.intervals,()=>value));
}
const scoreBefore=load('src/utils/srtScoring.js',true),scoreAfter=load('src/utils/srtScoring.js',false);
const records=Array.from({length:80},(_,i)=>{const type=i%10===0?'golden':i%3===0?'rotten':'normal';const clicked=i%4!==0;return{trialIndex:i+1,targetType:type,action:clicked?(type==='rotten'?'clickedRotten':'hit'):(type==='rotten'?'correctAvoid':'miss'),isCorrect:clicked?type!=='rotten':type==='rotten',reactionTime:clicked?200+i*9:null,missed:!clicked&&type!=='rotten',timeout:!clicked&&type!=='rotten'};});
assert.equal(json(scoreBefore.calculateSrtScore(records,{mode:'training'})),json(scoreAfter.calculateSrtScore(records,{mode:'training'})));
const protectedFiles=JSON.parse(fs.readFileSync(path.join(root,'artifacts/p0-integrity/protected-protocols.json'))).rows.map(row=>row.file).filter(file=>!['src/pages/TestPage_SRT.jsx','src/utils/srtProtocol.js','src/utils/srtScoring.js'].includes(file));
const rows=protectedFiles.map(file=>{const old=source(file,true).replace(/\r\n/g,'\n'),current=source(file,false).replace(/\r\n/g,'\n');assert.equal(current,old,file+' must stay unchanged');return{file,unchanged:true,sha256:sha(current)};});
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'protected-training.json'),JSON.stringify({status:'PASS',base,trainingSettingsHash:sha(json(after.SRT_TRAINING_SETTINGS)),trainingSeededBlocksCompared:blocks,trainingScoringRecordsCompared:records.length,unchangedFiles:rows.length,rows},null,2));
console.log(JSON.stringify({status:'PASS',trainingSeededBlocksCompared:blocks,trainingScoringRecordsCompared:records.length,unchangedFiles:rows.length}));
