// Screenshot staging: ?shot=start|play|goal|end (with &seed=N) paints one
// fixed scene instead of running the loop, twice, then sets
// window.__shotReady so the capture tool knows the frame is settled.
// Every scene is a real state of the same world the player plays in.

import { STEP } from './config.js';

export function stageShot(name, world) {
  const { state } = world;
  if (name === 'start') {
    world.reset();
    return { screen: 'title', best: { wins: 2, bestScore: 'EMBER 3 – 1 AZURE' } };
  }
  if (name === 'play') {
    world.reset();
    world.debugSetScore(1, 0);
    world.debugSetClock(72);
    // A live midfield battle: R. Voss driving at the Azure defence.
    world.debugSetBall(760, 330, 120, 40);
    const voss = state.players.find((p) => p.name === 'R. Voss');
    if (voss) {
      voss.x = 700;
      voss.y = 340;
      voss.face = 0;
    }
    const maren = state.players.find((p) => p.name === 'K. Maren');
    if (maren) {
      maren.x = 820;
      maren.y = 300;
    }
    const kade = state.players.find((p) => p.name === 'L. Kade');
    if (kade) {
      kade.x = 830;
      kade.y = 380;
    }
    const rook = state.players.find((p) => p.name === 'S. Rook');
    if (rook) {
      rook.x = 620;
      rook.y = 420;
    }
    state.controlled = state.players.indexOf(voss);
    return { screen: 'play', best: { wins: 2, bestScore: 'EMBER 3 – 1 AZURE' } };
  }
  if (name === 'goal') {
    world.reset();
    world.debugSetScore(2, 1);
    world.debugSetClock(47);
    // The ball is in the net, the crowd is going off, R. Voss celebrates.
    world.debugSetBall(1208, 360, 0, 0);
    world.debugGoal('home', 'R. Voss #9');
    const voss = state.players.find((p) => p.name === 'R. Voss');
    if (voss) {
      voss.x = 1080;
      voss.y = 330;
      voss.celebrate = 2.6;
    }
    const rook = state.players.find((p) => p.name === 'S. Rook');
    if (rook) {
      rook.x = 1010;
      rook.y = 410;
      rook.celebrate = 2.6;
    }
    const keeper = state.players.find((p) => p.team === 'away' && p.role === 'GK');
    if (keeper) {
      keeper.x = 1180;
      keeper.y = 300;
    }
    // Let the confetti fall for a beat so the frame is alive.
    for (let i = 0; i < 30; i++) world.step(STEP, { direction: { x: 0, y: 0 }, sprinting: false, shootTarget: null, manualSwitch: true });
    state.goalBanner = 2.6;
    return { screen: 'play', best: { wins: 2, bestScore: 'EMBER 3 – 1 AZURE' } };
  }
  if (name === 'end') {
    world.reset();
    world.debugSetScore(3, 2);
    world.debugSetClock(0);
    state.over = true;
    state.winner = 'home';
    state.resultText = 'EMBER FC WIN THE CUP!';
    state.stats = { homeShots: 9, awayShots: 7, homeSaves: 4, awaySaves: 5 };
    state.possession = { home: 68, away: 52 };
    return { screen: 'over', best: { wins: 3, bestScore: 'EMBER 3 – 2 AZURE' } };
  }
  world.reset();
  return { screen: 'title', best: { wins: 0, bestScore: '' } };
}
