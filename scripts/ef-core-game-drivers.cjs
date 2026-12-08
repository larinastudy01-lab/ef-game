// Isolated browser drivers: use rendered stimuli/hints and real UI handlers.
// The caller intercepts remote services and accelerates time/audio events.
const assert = require('node:assert/strict');
const click = (locator) => locator.click();
const advance = (page, ms) => page.clock.runFor(ms);
async function skipVideo(page) {
  const video = page.locator('video').first();
  // The test clock is paused: allow the ending transition to render before waiting.
  for (let tick = 0; tick < 2000 && !(await video.isVisible()); tick++) { await advance(page, 50); await page.waitForTimeout(10); }
  await video.waitFor();
  await click(page.getByRole('button', { name: /^(跳過動畫|跳過步驟說明|跳過說明|跳過)$/ }).first());
}
async function resultEntries(page) {
  return page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('efGameResultOutbox:'))
    .map((key) => JSON.parse(localStorage.getItem(key))));
}
async function playPM(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '開始遊戲', exact: true }));
  await skipVideo(page); await skipVideo(page);
  for (let round = 0; round < 2; round++) {
    for (let tick = 0; tick < 7 && !(await page.locator('[data-phase="memorize"]').count()); tick++) await advance(page, 1000);
    await page.locator('[data-phase="memorize"]').waitFor();
    const ids = await page.locator('[data-memory-id]').evaluateAll((items) => items.map((item) => item.dataset.memoryId));
    assert.equal(ids.length, 2);
    await advance(page, 3100);
    await page.locator('[data-phase="answer"]').waitFor();
    for (const id of ids) await click(page.locator(`[data-item-id="${id}"]`));
    await click(page.getByRole('button', { name: '放進小籃子', exact: true }));
    if (stopAfterTrial) return;
    if (!round) await advance(page, 250);
  }
  await page.locator('[data-phase="endingVideo"]').waitFor(); await skipVideo(page);
}
async function playCBT(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '開始練習', exact: true }));
  await skipVideo(page); await skipVideo(page);
  for (let round = 0; round < 2; round++) {
    for (let tick = 0; tick < 6 && !(await page.locator('[data-testid="cbt-board"]').count()); tick++) await advance(page, 1000);
    const sequence = [];
    for (let step = 0; step < 2; step++) {
      const glowing = page.locator('[data-testid="cbt-board"] button').filter({ has: page.locator('img[src*="stone_shiny"]') });
      await glowing.waitFor(); sequence.push(await glowing.getAttribute('aria-label'));
      await advance(page, 1000); await advance(page, 260);
    }
    await advance(page, 50);
    for (const name of sequence) { await click(page.getByRole('button', { name, exact: true })); await advance(page, 300); }
    await advance(page, 700);
    if (stopAfterTrial) return;
  }
  for (let tick = 0; tick < 7 && !(await page.locator('video').count()); tick++) await advance(page, 1000);
  await advance(page, 600); await skipVideo(page);
}
async function playSRT(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '進入遊戲', exact: true }));
  await skipVideo(page); await skipVideo(page);
  for (let trial = 0; trial < 3; trial++) {
    await advance(page, 1100);
    await click(page.getByRole('button', { name: '普通橡實', exact: true }));
    if (stopAfterTrial) return;
  }
  // The original beginner rule waits for the response and ends at 180 seconds.
  // Leave the next stimulus unanswered; the scorer retains its pendingTrial.
  await advance(page, 180000); await skipVideo(page);
}
async function playARI(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '進入遊戲', exact: true }));
  await skipVideo(page); await skipVideo(page);
  for (let trial = 0; trial < 12; trial++) {
    await advance(page, 600); await advance(page, 3100);
    const hint = page.getByAltText('MOUSE 提示正確動物', { exact: true });
    await hint.waitFor(); await click(hint.locator('..'));
    await advance(page, 450); await advance(page, 300);
    if (stopAfterTrial) return;
  }
  await skipVideo(page);
}
async function playDCCS(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '開始遊戲', exact: true }));
  await skipVideo(page); await skipVideo(page);
  await advance(page, 5100);
  let trial = 0;
  while (!(await page.locator('video').count()) && trial < 20) {
    await advance(page, 3200);
    const hint = page.getByTestId('dccs-training-mouse');
    await hint.waitFor(); await click(hint.locator('..'));
    await advance(page, 1200); trial++;
    if (stopAfterTrial) return;
  }
  assert.ok(trial > 0 && trial < 20); await skipVideo(page);
}
async function playLB(page, { stopAfterTrial = false } = {}) {
  await click(page.getByRole('button', { name: '開始訓練', exact: true }));
  await skipVideo(page); await skipVideo(page); await advance(page, 30);
  for (let number = 1; number <= 10; number++) {
    await click(page.getByRole('button', { name: `門牌${number}`, exact: true }));
    await advance(page, 450); await advance(page, 30);
    if (stopAfterTrial) return;
  }
  for (let step = 0; step < 10; step++) await advance(page, 700);
  await advance(page, 1100); await skipVideo(page);
}
const drivers = { pm: playPM, cbt: playCBT, srt: playSRT, ari: playARI, dccs: playDCCS, lb: playLB };
async function completeAndReturn(page, task) {
  try { await drivers[task](page); }
  catch (error) {
    const path = require('node:path');
    await page.screenshot({ path: path.resolve(__dirname, '../artifacts/ef-core-audit', `game-${task}-failure.png`), fullPage: true });
    console.error({ task, url: page.url(), visibleText: (await page.locator('body').innerText()).slice(0, 1200) });
    throw error;
  }
  await click(page.getByRole('button', { name: /^(回到森林|回到選單)$/ }).first());
  await page.locator('.training-stage-node.is-completed').first().waitFor();
  await advance(page, 600);
  const entries = await resultEntries(page);
  const completed = entries.filter((entry) => entry.result.session.mode === 'training' && entry.result.session.status === 'completed');
  assert.ok(completed.length, `${task}: no durably saved completion`);
  assert.ok(completed.every((entry) => entry.result.game.gameId === task.toUpperCase()));
  return completed;
}
module.exports = { completeAndReturn, resultEntries, drivers };
