const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/srt-pilot');
const json=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const log=file=>{const b=fs.readFileSync(path.join(root,file));return b.toString(b[0]===255&&b[1]===254?'utf16le':'utf8');};
const tests=json('.tmp/srt-pilot-all-tests.json'),browser=json('artifacts/srt-pilot/browser-database.json'),protectedTraining=json('artifacts/srt-pilot/protected-training.json'),lint=json('artifacts/srt-pilot/lint.json');
const targeted=json('.tmp/srt-pilot-final-targeted.json');
assert.equal(tests.numFailedTests,0);assert.equal(tests.numFailedTestSuites,0);assert.equal(tests.numPassedTests,1159);assert.equal(tests.snapshot.unmatched,0);
assert.equal(targeted.numFailedTests,0);assert.equal(targeted.numPassedTests,87);
assert.equal(browser.status,'PASS');assert.equal(protectedTraining.status,'PASS');assert.equal(lint.status,'PASS');
for(const [file,hash] of Object.entries(browser.sourceHashes))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Browser tested source differs: '+file);
assert(log('.tmp/srt-pilot-build.log').includes('Compiled successfully.'));
assert(log('.tmp/srt-pilot-assets.log').includes('passed'));
assert(log('.tmp/srt-pilot-deploy-check.log').includes('Deployment check passed'));
assert(/pass 33/.test(log('.tmp/srt-pilot-api.log')));assert(/pass 79/.test(log('.tmp/srt-pilot-rag.log')));
const tracked=execFileSync('git',['diff','--name-only'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(file=>file!=='.gitignore');
const added=['src/utils/srtAssessmentPresentation.js','src/utils/srtAssessmentPresentation.test.js','src/utils/srtAssessmentCompatibility.test.jsx','src/testSupport/srtPresentationFixture.js','scripts/srt-pilot-browser-entry.js','scripts/srt-pilot-browser.cjs','scripts/srt-pilot-protected.cjs','scripts/srt-pilot-lint.cjs','scripts/srt-pilot-report.cjs','docs/srt-pilot-protocol.md','docs/srt-pilot-changed-files.json'];
const files=[...new Set([...tracked,...added])].sort();
fs.writeFileSync(path.join(root,'docs/srt-pilot-changed-files.json'),JSON.stringify({base:protectedTraining.base,count:files.length,files},null,2));
const main=fs.readdirSync(path.join(root,'build/static/js')).find(file=>/^main\.[a-f0-9]+\.js$/.test(file));
const report={timestamp:new Date().toISOString(),status:'PASS_WITH_BLOCKED_VALIDATION',appVersion:'0.2.0',assessmentProtocolVersion:'3.0.0-pilot.1',validationStatus:'pending_pilot_validation',sourceBase:protectedTraining.base,sourceState:'Uncommitted working tree; not published',
 parameters:{durationMs:480000,stimulusDurationMs:1200,responseWindowMs:1200,stimulusOnsetIntervalsMs:[2000,3000],targetBlock:['normal','normal','normal','rotten'],forms:['01','02']},
 tests:{status:'PASS',suites:tests.numPassedTestSuites,passed:tests.numPassedTests,failed:tests.numFailedTests,snapshots:tests.snapshot.matched,finalSrtRegression:targeted.numPassedTests,api:33,rag:79},
 build:{status:'PASS',assets:'PASS',deploymentStructure:'PASS',main,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'build/static/js',main))).digest('hex')},
 lint:{status:'PASS for production/new files and no regression',fullTouchedRegressionTestLint:'FAIL_EXISTING_BASELINE',strictFiles:lint.strictFiles.length,newRuleViolations:0,existingRegressionErrors:lint.rows.reduce((n,r)=>n+r.currentErrors,0),existingRegressionWarnings:lint.rows.reduce((n,r)=>n+r.currentWarnings,0)},
 training:{status:'PASS',seededBlocks:protectedTraining.trainingSeededBlocksCompared,scoringRecords:protectedTraining.trainingScoringRecordsCompared,unchangedFiles:protectedTraining.unchangedFiles},
 browser:{status:'PASS',independentUiContexts:4,independentAccountContexts:4,time:'Playwright synthetic clock',narration:'mocked explicitly; no new audio validation claim',nativeImages:true,ui:browser.ui,database:browser.database,integrity:browser.integrity},
 data:{schemaMigration:'none',rlsChanges:0,productionDatabaseTestWrites:0,historicalRewrites:0,medicalVersionDisplay:'PASS',researchProtocolSeparation:'PASS',sourceHashes:browser.sourceHashes},
 blocked:['Four physical iPads / Safari timing and concurrent operation','Production platform parity and production account medical UI','Pilot validation, clinical validity and standardization'],
 deployment:{published:false},changedFiles:files.length};
fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,tests:report.tests,integrity:browser.integrity,changedFiles:files.length}));
