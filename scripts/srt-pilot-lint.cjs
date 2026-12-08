const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{ESLint}=require('eslint');
const root=path.resolve(__dirname,'..'),base='b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4';
const strict=['src/pages/TestPage_SRT.jsx','src/utils/srtProtocol.js','src/utils/srtScoring.js','src/utils/srtAssessmentPresentation.js','src/utils/srtAssessmentPresentation.test.js','src/utils/srtAssessmentCompatibility.test.jsx','src/testSupport/srtPresentationFixture.js'];
const regression=['src/pages/srtTiming.test.jsx','src/pages/srtAssessmentAudio.test.jsx','src/pages/srtNeutralTouch.test.jsx','src/pages/srtPractice.test.jsx','src/temporaryGameTesting/AssessmentVersions.test.jsx','src/utils/ariAudioDiagnostics.test.js'];
(async()=>{
 const eslint=new ESLint({cwd:root});const clean=await eslint.lintFiles(strict);
 assert.equal(clean.reduce((s,r)=>s+r.errorCount+r.warningCount,0),0,'Production changes and new tests must be lint clean');
 const rows=[];
 for(const file of regression){const old=execFileSync('git',['show',base+':'+file],{cwd:root,encoding:'utf8'});const current=fs.readFileSync(path.join(root,file),'utf8');
  const [a]=await eslint.lintText(old,{filePath:file});const [b]=await eslint.lintText(current,{filePath:file});
  const counts=r=>r.messages.reduce((m,x)=>{const key=x.ruleId+':'+x.severity;m[key]=(m[key]||0)+1;return m;},{}),before=counts(a),after=counts(b);
  for(const [rule,count] of Object.entries(after))assert(count<=(before[rule]||0),file+' introduced '+rule);
  rows.push({file,baselineErrors:a.errorCount,baselineWarnings:a.warningCount,currentErrors:b.errorCount,currentWarnings:b.warningCount,newRuleViolations:0});
 }
 const report={status:'PASS',strictFiles:strict,regressionLint:'Existing regression files are not globally lint clean; no increased rule violation counts',rows};
 fs.writeFileSync(path.join(root,'artifacts/srt-pilot/lint.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
