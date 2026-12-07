// Headless playtest of STREETLIGHT CUP (real browser, fake clock):
// title -> kick off -> move -> shoot -> score a goal -> full time -> restart,
// plus pause/resume and a zero-error, zero-failed-request budget.
import assert from 'node:assert/strict';
import { chromium } from '/home/hatch/workspace/makefun/node_modules/playwright-core/index.mjs';

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [], failed = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('requestfailed', (r) => failed.push(r.url()));
await page.clock.install();
await page.goto('http://localhost:8080/?seed=7');
await page.clock.runFor(200);
const state = () => page.evaluate(() => JSON.parse(JSON.stringify({
  mode: window.__game.mode,
  scoreHome: window.__game.scoreHome,
  scoreAway: window.__game.scoreAway,
  clock: window.__game.clock,
  over: window.__game.over,
  ball: window.__game.ball,
  controlled: window.__game.controlled,
  players: window.__game.players,
  goalBanner: window.__game.goalBanner,
})));

let s = await state();
assert.equal(s.mode, 'title', 'starts on the title screen');
assert.equal(s.clock, 120, 'match clock starts at 2:00');

// Kick off with Enter.
await page.keyboard.press('Enter');
await page.clock.runFor(200);
s = await state();
assert.equal(s.mode, 'play', 'Enter starts the match');
assert.equal(s.scoreHome, 0);
assert.equal(s.scoreAway, 0);

// Move the controlled player right. Park the ball up the pitch first so
// auto-switch keeps control on the striker while he runs at it.
await page.evaluate(() => window.__game.debug.setBall(1100, 360, 0, 0));
await page.clock.runFor(150);
s = await state();
const ctrlIndex = s.controlled;
const before = s.players[ctrlIndex];
await page.keyboard.down('KeyD');
await page.clock.runFor(400);
await page.keyboard.up('KeyD');
s = await state();
assert.equal(s.controlled, ctrlIndex, 'control stays on the striker while he chases the ball');
const after = s.players[ctrlIndex];
assert.ok(after.x > before.x + 20, `controlled player moves right (${Math.round(before.x)} -> ${Math.round(after.x)})`);

// Shoot: put the ball at the controlled player's feet, aim at the right goal.
await page.evaluate(() => {
  const g = window.__game;
  const p = g.players[g.controlled];
  g.debug.setBall(p.x + 10, p.y, 0, 0);
});
await page.mouse.move(1200, 360);
await page.keyboard.press('Space');
await page.clock.runFor(150);
s = await state();
assert.ok(s.ball.vx > 200, `shot flies toward goal (vx=${Math.round(s.ball.vx)})`);

// Score a real goal: fire the ball into the right-hand goal from point-blank,
// too fast for the keeper to smother.
await page.evaluate(() => window.__game.debug.setBall(1216, 360, 700, 0));
await page.clock.runFor(600);
s = await state();
assert.equal(s.scoreHome, 1, 'ball in the right goal scores for Ember');
assert.ok(s.goalBanner > 0, 'goal banner shows');
// Banner expires, teams reset for kick-off (the kick-off taker may already
// be nudging the ball, so allow a little drift from the spot).
await page.clock.runFor(2650);
s = await state();
assert.equal(s.goalBanner, 0, 'goal banner clears');
assert.ok(Math.abs(s.ball.x - 640) < 150, `ball resets near the centre spot for kick-off (x=${Math.round(s.ball.x)})`);

// Pause and resume.
await page.keyboard.press('KeyP');
await page.clock.runFor(100);
assert.equal((await state()).mode, 'paused', 'P pauses');
await page.keyboard.press('KeyP');
await page.clock.runFor(100);
assert.equal((await state()).mode, 'play', 'P resumes');

// Switch control with Q.
const ctrlBefore = (await state()).controlled;
await page.keyboard.press('KeyQ');
await page.clock.runFor(100);
const ctrlAfter = (await state()).controlled;
assert.notEqual(ctrlAfter, ctrlBefore, 'Q switches the controlled player');

// Full time: wind the clock down.
await page.evaluate(() => window.__game.debug.setClock(1.2));
await page.clock.runFor(3000);
s = await state();
assert.equal(s.over, true, 'clock reaching zero ends the match');
assert.equal(s.mode, 'over', 'full-time screen shows');
assert.ok(s.clock === 0, 'clock stops at 00:00');

// Restart from full time.
await page.keyboard.press('Enter');
await page.clock.runFor(200);
s = await state();
assert.equal(s.mode, 'play', 'Enter restarts after full time');
assert.ok(s.clock > 119 && s.clock <= 120, `clock resets to 2:00 (clock=${s.clock.toFixed(2)})`);
assert.equal(s.scoreHome, 0, 'score resets');

assert.equal(errors.length, 0, `console/page errors: ${errors.join('\n')}`);
assert.equal(failed.length, 0, `failed requests: ${failed.join('\n')}`);
console.log(JSON.stringify({
  titleKickoffMoveShoot: true,
  goalScored: true,
  kickoffReset: true,
  pauseResume: true,
  switchPlayer: true,
  fullTimeRestart: true,
  consoleErrors: errors.length,
  failedRequests: failed.length,
}));
await browser.close();
