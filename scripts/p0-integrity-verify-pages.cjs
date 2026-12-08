// Public static reads only; never connects to Supabase or writes participant data.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const expected=process.argv[2],base='https://larinastudy01-lab.github.io/ef-game/site/';
assert(/^[a-f0-9]{40}$/.test(expected||''),'Provide the published commit SHA');
const get=async url=>{assert.equal(new URL(url).origin,new URL(base).origin);const response=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert(response.ok,'Public HTTP '+response.status);return response;};
(async()=>{
  let last;
  for(let attempt=1;attempt<=12;attempt++){
    try{
      const version=await(await get(`${base}version.json?verify=${expected}`)).json();assert.equal(version.commit,expected,'Published commit propagation');
      const html=await(await get(`${base}?verify=${expected}`)).text();assert(html.includes(expected)&&html.includes(version.main));
      assert(/<title>[^<]*蒐秘蜜[^<]*<\/title>/.test(html));
      const response=await get(new URL(version.main,base)),bundle=Buffer.from(await response.arrayBuffer());
      assert.equal(crypto.createHash('sha256').update(bundle).digest('hex'),version.mainSha256);
      const report={status:'PASS',timestamp:new Date().toISOString(),base,...version,htmlVerified:true,bundleHashVerified:true,productionDatabaseConnections:0};
      const out=path.resolve(__dirname,'../artifacts/p0-integrity');fs.mkdirSync(out,{recursive:true});
      fs.writeFileSync(path.join(out,'live-version.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));return;
    }catch(error){last=error;console.log(JSON.stringify({attempt,status:'WAITING_FOR_PUBLIC_VERSION'}));if(attempt<12)await new Promise(resolve=>setTimeout(resolve,10000));}
  }
  throw last;
})().catch(error=>{console.error(error.message);process.exitCode=1;});
