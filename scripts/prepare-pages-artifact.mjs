import { access, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root=process.cwd(), build=path.resolve(root,'build'), artifact=path.resolve(root,'pages-artifact');
const commit=process.env.GITHUB_SHA || process.env.REACT_APP_GIT_COMMIT;
if(!/^[a-f0-9]{40}$/.test(commit || '')) throw Error('A full deployment commit is required');
const html=await readFile(path.join(build,'index.html'),'utf8');
if(!html.includes('/ef-game/site/static/') || !html.includes(commit)) throw Error('Build base or version mismatch');
try { await access(artifact); throw Error('Refusing to overwrite an existing Pages artifact'); } catch(error) { if(error.code!=='ENOENT') throw error; }
const script=html.match(/<script[^>]+src="([^"]+main.[^"]+.js)"/)?.[1];
if(!script || !script.startsWith('/ef-game/site/')) throw Error('Main bundle not found');
const bundle=await readFile(path.join(build,script.slice('/ef-game/site/'.length)));
const {version:appVersion}=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const reportName='EF_FOREST_COMPLETE_RESEARCH_AND_TECHNICAL_REPORT.md';
const report=await readFile(path.join(root,'docs',reportName));
const documentation={path:`/ef-game/site/docs/${reportName}`,sha256:createHash('sha256').update(report).digest('hex')};
await writeFile(path.join(build,'version.json'),JSON.stringify({commit,appVersion,base:'/ef-game/site',main:script,mainSha256:createHash('sha256').update(bundle).digest('hex'),documentation},null,2)+'\n');
await mkdir(path.join(artifact,'site'),{recursive:true});
await cp(build,path.join(artifact,'site'),{recursive:true});
await mkdir(path.join(artifact,'site','docs'),{recursive:true});
await writeFile(path.join(artifact,'site','docs',reportName),report);
await cp(path.join(root,'index.html'),path.join(artifact,'index.html'));
// GitHub Pages returns root 404.html for all deep links. Keep /site routes in
// the SPA; move historical root deep links to the canonical basename first.
const redirect='<script>(function(){var p=location.pathname,b="/ef-game";if(p.indexOf(b+"/site/")!==0&&p!==b+"/site"){location.replace(b+"/site"+p.slice(b.length)+location.search+location.hash);}})();</script>';
await writeFile(path.join(artifact,'404.html'),html.replace('<head>','<head>'+redirect));
await writeFile(path.join(artifact,'.nojekyll'),'');
console.log(JSON.stringify({artifact:'pages-artifact',base:'/ef-game/site',commit,main:script}));
