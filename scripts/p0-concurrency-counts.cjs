// Real failed PM UI acquisition, ordinary JWT, fixture-only constraint compatibility proof.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {createClient}=require('@supabase/supabase-js');
const {config,verify,sql,sign,work}=require('./p0-concurrency-db.cjs');
const {loadSource}=require('./p0/source-loader.cjs');
const {syncGameResult,sameBehavioralData}=loadSource('src/lib/behavioralSync.js');
const c=config();verify(c);const out=path.resolve('artifacts/p0-concurrency');
const account=JSON.parse(fs.readFileSync(path.join(work,'accounts-private.json'),'utf8'))[0];
const record=JSON.parse(fs.readFileSync(path.join(work,'ui-failure-private.json'),'utf8')).records.find(row=>row.result.game.gameId==='PM'&&row.result.session.mode==='test');
assert(record&&record.ownerId===account.ownerId&&record.childId===account.patientId);
assert(record.result.summary.errorCount>record.result.summary.totalTrials);
function catalog(){return JSON.parse(sql(c,`select json_build_object('constraints',(select json_agg(json_build_object('name',conname,'definition',pg_get_constraintdef(oid)) order by conname) from pg_constraint where conrelid='public.game_results'::regclass),'rls',(select relrowsecurity from pg_class where oid='public.game_results'::regclass),'policies',(select json_agg(p order by policyname) from pg_policies p where schemaname='public' and tablename='game_results'),'indexes',(select json_agg(i order by indexname) from pg_indexes i where schemaname='public' and tablename='game_results'))`));}
(async()=>{
 const response=await fetch(c.authOrigin+'/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:account.password})});
 const session=await response.json();assert(response.ok&&session.user.id===account.ownerId);
 const api=createClient(c.restOrigin,sign(c,{role:'anon'}),{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+session.access_token},fetch:(input,options)=>{const url=new URL(input);assert.equal(url.origin,c.restOrigin);url.pathname=url.pathname.replace(/^\/rest\/v1/,'');return fetch(url,options)}}});
 const before=catalog();let beforeCode=null;
 try{await syncGameResult(api,record.result,session.user)}catch(error){beforeCode=error.code}
 assert.equal(beforeCode,'23514');
 const source='scripts/p0/sql/06-error-event-count.draft.sql',text=fs.readFileSync(source,'utf8');
 sql(c,"set p0b.environment='isolated';set p0b.project_ref='native-concurrency-fixture';\n"+text);
 sql(c,"set p0b.environment='isolated';set p0b.project_ref='native-concurrency-fixture';\n"+text);
 const saved=await syncGameResult(api,record.result,session.user);assert.equal(saved.syncState.researchHierarchy,'verified');
 const {data:main,error}=await api.from('game_results').select('*').eq('id',record.result.resultId).single();assert(!error);
 assert.equal(main.error_count,record.result.summary.errorCount);assert.equal(main.total_trials,record.result.summary.totalTrials);
 assert(sameBehavioralData(main.payload.trials,record.result.trials));assert(sameBehavioralData(main.payload.summary,record.result.summary));
 const negative=[];
 for(const [name,extra]of [['negative-error',{error_count:-1}],['negative-trials',{total_trials:-1}],['correct-count-exceeds-trials',{correct_count:3}]]){
  const {error:failure}=await api.from('game_results').insert({id:'p0-count-'+crypto.randomUUID(),guardian_id:account.ownerId,patient_id:account.patientId,total_trials:2,correct_count:0,error_count:0,payload:{synthetic:true},...extra});
  assert.equal(failure?.code,'23514');negative.push({name,status:'PASS',code:failure.code});
 }
 const after=catalog();assert.deepEqual(after,{...before,constraints:before.constraints.filter(row=>row.name!=='game_results_check2')});
 const report={status:'PASS',environment:'native-local-only',productionTestWrites:0,beforeCode,trialCount:record.result.trials.length,errorEvents:record.result.summary.errorCount,
  payloadSummaryUnchanged:true,allTrialsUnchanged:true,rlsPoliciesIndexesAndOtherConstraintsUnchanged:true,idempotentSql:true,negative,
  source,sha256:crypto.createHash('sha256').update(text).digest('hex'),beforeCatalog:before,afterCatalog:after};
 fs.writeFileSync(path.join(out,'error-event-count-compatibility.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,trialCount:report.trialCount,errorEvents:report.errorEvents,rawAndScoresUnchanged:true}));
})().catch(error=>{console.error(error.code||error.message);process.exitCode=1});
