// Reproduce the original CSS with real art, without accessing research records.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('./p0-storage-browser-deps.cjs').playwright;
const { execFileSync } = require('node:child_process');
const baseline='8d0d1388a08e098413c4cb375dfe962b2dd07db6';
const original=file=>execFileSync('git',['show',`${baseline}:${file}`],{encoding:'utf8'});
(async () => {
 const server = http.createServer((req,res) => {
  const file=path.resolve('.'+decodeURIComponent(req.url));
  if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',file.endsWith('.webp')?'image/webp':'text/plain');fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1024,height:768}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/package.json');
  await page.setContent(`<style>${original('src/styles/ARIPractice.css')}${original('src/styles/AriNarrator.css')}</style><main class="ari-practice ari-practice--with-animals"><div class="ari-practice-scene" data-narrator-layout="beside"><div class="ari-practice-animals"><button class="ari-practice-animal"></button><button class="ari-practice-animal"></button></div><span class="ari-narrator"><img class="ari-narrator-frame ari-narrator-open" src="/src/asset/chicken.webp"><img class="ari-narrator-frame ari-narrator-closed" src="/src/asset/chicken01.webp"></span></div></main>`);
  await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  const evidence=await page.evaluate(()=>[...document.querySelectorAll('.ari-narrator,.ari-narrator-frame')].map(e=>({class:e.className,rect:e.getBoundingClientRect().toJSON(),natural:[e.naturalWidth,e.naturalHeight],parent:e.parentElement.getBoundingClientRect().toJSON()})));
  fs.mkdirSync('artifacts/ari-resources',{recursive:true});fs.writeFileSync('artifacts/ari-resources/before.json',JSON.stringify(evidence,null,2));
  await page.screenshot({path:'artifacts/ari-resources/before.png'});console.log(JSON.stringify(evidence));
 } finally {await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
