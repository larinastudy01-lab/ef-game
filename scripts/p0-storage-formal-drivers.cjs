// Exercise existing UI only. Practice uses displayed hints; scored trials use
// ordinary responses/timeouts. Virtual time changes the audit clock, not rules.
const assert=require('node:assert/strict');
const advance=(page,ms=1000)=>page.clock.runFor(ms);
async function until(page,predicate,limit=120,step=1000){for(let i=0;i<limit;i++){if(await predicate())return;await advance(page,step)}for(let i=0;i<100;i++){if(await predicate())return;await page.waitForTimeout(100)}throw Error('Formal UI did not reach the expected state')}
const details=page=>page.getByRole('button',{name:'詳細結果',exact:true});
async function finished(page){
 if(await details(page).count())return true;
 if(!page.p0StopAfterTrial)return false;
 return page.evaluate(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open('ef-game:results:v1');r.onsuccess=()=>resolve(r.result)});const tx=db.transaction(['outbox','payloads']);const get=r=>new Promise(resolve=>r.onsuccess=()=>resolve(r.result));const rows=await get(tx.objectStore('outbox').getAll());let found=false;for(const row of rows){const p=await get(tx.objectStore('payloads').get(row.payloadId));if(JSON.parse(p.text).trials.length>0)found=true}db.close();return found});
}
async function start(page,task){await page.getByRole('button',{name:task==='cbt'?'開始遊戲':task==='lb'?'開始':'進入遊戲',exact:true}).click();await page.locator('video').waitFor();await page.getByRole('button',{name:/^跳過/}).first().click()}
async function pm(page){
 await start(page,'pm');
 for(let round=0;round<2;round++){
  await until(page,()=>page.locator('[data-testid="pm-practice"][data-phase="memorize"]').count());
  const ids=await page.locator('[data-testid="pm-practice"] [data-memory-id]').evaluateAll(items=>items.map(item=>item.dataset.memoryId));assert.equal(ids.length,2);
  await until(page,()=>page.locator('[data-testid="pm-practice"][data-phase="answer"]').count());
  for(const id of ids)await page.locator(`[data-testid="pm-practice"] [data-item-id="${id}"]`).click();await page.getByRole('button',{name:'送出答案',exact:true}).click();await advance(page,1200);
 }
 await page.getByRole('button',{name:'進入正式評測',exact:true}).click();
 await until(page,()=>finished(page),120); // unanswered scored trials retain genuine timeout records
}
async function cbt(page){
 await start(page,'cbt');
 for(let tap=0;tap<4;tap++){
  await until(page,()=>page.locator('[data-testid="cbt-practice"][data-phase="WAIT_RESPONSE"]').count());
  await page.getByAltText('點石頭的小手提示',{exact:true}).locator('..').click();await advance(page,350);
 }
 await until(page,()=>page.getByRole('button',{name:'開始正式評測',exact:true}).isEnabled());await page.getByRole('button',{name:'開始正式評測',exact:true}).click();
 await until(page,()=>finished(page),180);
}
async function srt(page){
 await start(page,'srt');
 await until(page,async()=>{
  if(await page.getByTestId('srt-game-area').count())return true;
  const target=page.locator('[data-testid="srt-practice-target"][data-visible="true"][data-target-type="normal"]');if(await target.count())await target.click();return false;
 },600,100);
 await until(page,()=>finished(page),540);
}
async function ari(page){
 await start(page,'ari');
 for(let round=0;round<2;round++){
  await until(page,()=>page.locator('[data-testid="ari-practice"][data-can-answer="true"]').count());await page.getByAltText('提示點擊正確動物',{exact:true}).locator('..').click();await advance(page,1200);
 }
 await until(page,()=>page.getByRole('button',{name:'開始挑戰',exact:true}).count());await page.getByRole('button',{name:'開始挑戰',exact:true}).click();
 await until(page,async()=>{if(await finished(page))return true;const target=page.locator('.ari-animal-choice:not(:disabled)').first();if(await target.count())await target.click();return false},180);
}
async function dccs(page){
 await start(page,'dccs');
 await until(page,async()=>{
  if(await finished(page))return true;
  const hint=page.getByTestId('dccs-practice-hand');
  if(await hint.count())await hint.locator('..').click();
  else if(await page.locator('[data-testid="dccs-assessment"][data-mode="formal"] [data-position]:not(:disabled)').count())await page.locator('[data-position]:not(:disabled)').first().click();
  return false;
 },240,1200);
}
async function lb(page){
 await start(page,'lb');
 for(const [mode,count] of [['practiceMode1',5],['practiceMode2',6],['formalMode',10],['formalMode',10]]){
  await until(page,()=>page.locator(`[data-mode="${mode}"] .lb-doorplate:not(:disabled)`).count(),50,500);
  const version=await page.locator('[data-test-version]').last().getAttribute('data-test-version');const colors=version==='02'?['red','purple']:['lightgray','gray'];
  const alternating=mode==='practiceMode2'||await page.locator('.lb-doorplate').count()===20;
  for(let number=1;number<=count;number++){
   const color=alternating?colors[(number-1)%2]:colors[0];const item=page.locator('.lb-doorplate').filter({has:page.locator(`img[alt="${color} ${number}"]`)});await item.click();await advance(page,60);
  }
  await page.getByRole('button',{name:'送出答案',exact:true}).click();await advance(page,count*700+1800);
  if(mode==='formalMode'&&page.p0StopAfterTrial)return;
 }
 await until(page,()=>finished(page),30);
}
module.exports={drivers:{pm,cbt,srt,ari,dccs,lb}};
