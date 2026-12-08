// Read-only public static-asset verification. Never contacts Supabase.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,process.env.EF_AUDIO_ASSET_REPORT_DIR||'artifacts/ari-audio');
(async()=>{
 const manifest=await (await fetch('https://larinastudy01-lab.github.io/ef-game/site/asset-manifest.json',{signal:AbortSignal.timeout(20000)})).json();
 const rows=await Promise.all(['pig','sheep','cow','monkey','cat','dog'].map(async name=>{
  const relative=manifest.files['static/media/'+name+'.mp3'];assert(relative);
  const started=Date.now(),url=new URL(relative,'https://larinastudy01-lab.github.io');
  assert.equal(url.origin,'https://larinastudy01-lab.github.io');
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});const bytes=Buffer.from(await response.arrayBuffer());
  const mime=response.headers.get('content-type'),source=path.join(root,'src/asset/ARI',({pig:'test01',sheep:'test01',cow:'test02',monkey:'test02',cat:'training',dog:'training'})[name],name+'.mp3');
  const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
  assert.equal(response.status,200);assert.match(mime,/audio\/(mpeg|mp3)/);assert.equal(hash(bytes),hash(fs.readFileSync(source)));
  return {asset:name,status:response.status,mime,bytes:bytes.length,sha256:hash(bytes),durationMs:Date.now()-started};
 }));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'public-assets.json'),JSON.stringify({status:'PASS',timestamp:new Date().toISOString(),productionDatabaseConnections:0,rows},null,2));
 console.log(JSON.stringify({status:'PASS',rows}));
})().catch(error=>{console.error(error.message);process.exitCode=1});
