// Genuine ordinary JWT/PostgREST probes against this task's disposable native database only.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { config, verify, sql, sign, work } = require('./p0-concurrency-db.cjs');
const { loadSource } = require('./p0/source-loader.cjs');
const { syncGameResult } = loadSource('src/lib/behavioralSync.js');
const c = config(); verify(c);
const root = path.resolve(__dirname, '..'), out = path.join(root, 'artifacts/p0-concurrency');
const accounts = JSON.parse(fs.readFileSync(path.join(work, 'accounts-private.json'), 'utf8')).slice(0, 2);
async function client(account) {
  const response = await fetch(c.authOrigin + '/token?grant_type=password', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:account.email,password:account.password}) });
  const session = await response.json(); assert(response.ok && session.user.id === account.ownerId, 'Real ordinary login');
  return createClient(c.restOrigin, sign(c,{role:'anon'}), { auth:{persistSession:false,autoRefreshToken:false}, global:{headers:{Authorization:'Bearer '+session.access_token},fetch:(input,options)=>{
    const url=new URL(input); if(url.origin!==c.restOrigin)throw Error('NON_LOCAL_API_FORBIDDEN');
    url.pathname=url.pathname.replace(/^\/rest\/v1/,'');return fetch(url,options);
  }} });
}
async function checked(query) { const {data,error}=await query;if(error)throw Error('LOCAL_RLS_QUERY_'+error.code);return data; }
async function fixture(api,account) {
  const now=new Date().toISOString(), resultId='p0-binding-'+crypto.randomUUID();
  const saved=await syncGameResult(api,{resultId,child:{childId:account.patientId},game:{gameId:'PM'},session:{mode:'test',status:'completed',difficulty:'normal',startedAt:now,finishedAt:now},summary:{totalTrials:1,correctCount:1,errorCount:0},trials:[{trialIndex:1,isCorrect:true,reactionTime:600}],rawResult:{}},{id:account.ownerId});
  const session=await checked(api.from('behavioral_sessions').select('*').eq('source_result_id',resultId).single());
  const task=await checked(api.from('behavioral_task_sessions').select('*').eq('session_id',session.id).single());
  const trial=await checked(api.from('behavioral_trials').select('*').eq('task_session_id',task.id).single());
  const derived=await checked(api.from('behavioral_trial_derivations').select('*').eq('trial_id',trial.id).single());
  const unboundId='p0-unbound-'+crypto.randomUUID();
  await checked(api.from('game_results').insert({id:unboundId,guardian_id:account.ownerId,patient_id:account.patientId,finished_at:now,payload:{synthetic:true}}));
  return {saved,session,task,trial,derived,unboundId};
}
(async()=>{
  const [a,b]=await Promise.all(accounts.map(client));
  const [fa,fb]=await Promise.all([fixture(a,accounts[0]),fixture(b,accounts[1])]);
  sql(c,`create or replace function public.ef_p0_probe_binding(target_table text,row_data jsonb) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
    begin
      begin
        if target_table='behavioral_sessions' then insert into public.behavioral_sessions select (jsonb_populate_record(null::public.behavioral_sessions,row_data)).*;
        elsif target_table='behavioral_trial_derivations' then insert into public.behavioral_trial_derivations select (jsonb_populate_record(null::public.behavioral_trial_derivations,row_data)).*;
        else raise exception 'Unknown test probe';end if;
        raise exception 'ROLLBACK_SUCCESSFUL_PROBE' using errcode='P0001';
      exception when others then
        if sqlstate='P0001' and sqlerrm='ROLLBACK_SUCCESSFUL_PROBE' then return jsonb_build_object('allowed',true,'rolledBack',true);
        else return jsonb_build_object('allowed',false,'rolledBack',true,'code',sqlstate);end if;
      end;
    end $$; grant execute on function public.ef_p0_probe_binding(text,jsonb) to authenticated;`);
  sql(c,"notify pgrst, 'reload schema';");
  await new Promise(resolve=>setTimeout(resolve,1000));
  const probes=[
    {name:'own-session-source-positive',table:'behavioral_sessions',expected:true,row:{...fa.session,id:crypto.randomUUID(),source_result_id:fa.unboundId}},
    {name:'foreign-session-source-negative',table:'behavioral_sessions',expected:false,row:{...fa.session,id:crypto.randomUUID(),source_result_id:fb.unboundId}},
    {name:'own-trial-derivation-positive',table:'behavioral_trial_derivations',expected:true,row:{...fa.derived,id:crypto.randomUUID(),processing_version:'probe-'+crypto.randomUUID(),is_current:false}},
    {name:'foreign-trial-derivation-negative',table:'behavioral_trial_derivations',expected:false,row:{...fa.derived,id:crypto.randomUUID(),trial_id:fb.trial.id,processing_version:'probe-'+crypto.randomUUID(),is_current:false}},
  ];
  async function run(){const rows=[];for(const probe of probes){const data=await checked(a.rpc('ef_p0_probe_binding',{target_table:probe.table,row_data:probe.row}));rows.push({name:probe.name,expectedAllowed:probe.expected,...data,status:data.allowed===probe.expected?'PASS':'FAIL'});}return rows;}
  const before=await run();
  fs.writeFileSync(path.join(out,'rls-before.json'),JSON.stringify({ordinaryRealJwt:true,probeWritesRolledBack:true,results:before},null,2));
  const applied=[];
  for(const name of ['02-derivation-binding.draft.sql','03-session-source-binding.draft.sql']){
    const text=fs.readFileSync(path.join(root,'scripts/p0/sql',name),'utf8');
    sql(c,"set p0b.environment='isolated';set p0b.project_ref='native-concurrency-fixture';\n"+text);
    applied.push({source:'scripts/p0/sql/'+name,sha256:crypto.createHash('sha256').update(text).digest('hex')});
  }
  const after=await run();assert(after.every(row=>row.status==='PASS'),'Relational RLS hardening');
  const foreignResults=await checked(a.from('game_results').select('id').eq('guardian_id',accounts[1].ownerId));assert.equal(foreignResults.length,0);
  const foreignTrials=await checked(a.from('behavioral_trials').select('id').eq('id',fb.trial.id));assert.equal(foreignTrials.length,0);
  let actualTimeout=false;
  try{sql(c,"\\set VERBOSITY verbose\nset statement_timeout='50ms';select pg_sleep(0.5);");}
  catch{const entries=fs.readFileSync(path.join(work,'database-private.log'),'utf8').trim().split('\n');actualTimeout=JSON.parse(entries.at(-1)).stderr.includes('57014');}
  assert(actualTimeout,'Actual PostgreSQL statement timeout');
  const catalog=JSON.parse(sql(c,`select json_build_object('rls',(select json_agg(json_build_object('table',relname,'enabled',relrowsecurity)) from pg_class where relnamespace='public'::regnamespace and relname in('game_results','research_participants','behavioral_sessions','behavioral_task_sessions','behavioral_trials','behavioral_trial_derivations','recommendation_decisions')),'constraints',(select json_agg(json_build_object('name',conname,'definition',pg_get_constraintdef(oid))) from pg_constraint where connamespace='public'::regnamespace),'rpc',(select json_agg(json_build_object('name',proname,'securityDefiner',prosecdef,'config',proconfig)) from pg_proc where oid='public.ensure_research_participant(uuid)'::regprocedure));`));
  assert(catalog.rls.every(row=>row.enabled),'RLS remains enabled');
  const report={status:'PASS',environment:'native-local-only',ordinaryRealJwt:true,probeWritesRolledBack:true,before,after,applied,foreignResultsVisible:0,foreignTrialsVisible:0,actualStatementTimeoutSqlstate:'57014',catalog,productionSchema:'BLOCKED',productionTestWrites:0};
  fs.writeFileSync(path.join(out,'rls-after.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({status:'PASS',before:before.map(row=>({name:row.name,status:row.status})),after:after.map(row=>({name:row.name,status:row.status})),productionTestWrites:0}));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
