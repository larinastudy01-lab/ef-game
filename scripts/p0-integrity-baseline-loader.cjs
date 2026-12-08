// Read-only baseline source substitution for the isolated comparison bundle.
const path=require('node:path'),{execFileSync}=require('node:child_process');
module.exports=function(source){
  const ref=process.env.EF_P0_BASELINE_REF;
  if(!/^[a-f0-9]{40}$/.test(ref||''))throw Error('EXPLICIT_BASELINE_SHA_REQUIRED');
  const relative=path.relative(path.resolve(__dirname,'..'),this.resourcePath).replaceAll(path.sep,'/');
  if(!relative.startsWith('src/'))return source;
  try{return execFileSync('git',['show',`${ref}:${relative}`],{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,stdio:['ignore','pipe','ignore']});}
  catch{return source;}
};
