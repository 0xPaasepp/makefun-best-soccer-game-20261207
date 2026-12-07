// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and full time.
//
// ?seed=N fixes the crowd, the bounces and the AI jitter. ?shot=start|play|
// goal|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_KICKOFF, EVENT_OVER, EVENT_SAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SWITCH, createInput } from './input.js';
import { createRenderer, OVER_RESTART, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TITLE_START } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, seed);
const sound = createSound();

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return { wins: 0, bestScore: '' };
    const parsed = JSON.parse(raw);
    return { wins: parsed.wins || 0, bestScore: parsed.bestScore || '' };
  } catch {
    return { wins: 0, bestScore: '' };
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(value));
  } catch {
    // Storage can be off (private windows): the best result then lasts this visit only.
  }
}

function inside(rect, p) {
  return p && p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

// The live game state the playtest reads (and nothing else writes).
window.__game = {
  get mode() {
    return screen;
  },
  get scoreHome() {
    return world.state.scoreHome;
  },
  get scoreAway() {
    return world.state.scoreAway;
  },
  get clock() {
    return world.state.clock;
  },
  get over() {
    return world.state.over;
  },
  get ball() {
    return { x: world.state.ball.x, y: world.state.ball.y, vx: world.state.ball.vx, vy: world.state.ball.vy };
  },
  get controlled() {
    return world.state.controlled;
  },
  get players() {
    return world.state.players.map((p) => ({ team: p.team, role: p.role, x: p.x, y: p.y }));
  },
  get goalBanner() {
    return world.state.goalBanner;
  },
  debug: {
    setBall: (x, y, vx, vy) => world.debugSetBall(x, y, vx, vy),
    setClock: (s) => world.debugSetClock(s),
    setScore: (h, a) => world.debugSetScore(h, a),
  },
};

let screen = SCREEN_TITLE;

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, scene.best, { x: -1, y: -1 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let manualSwitchUntil = 0;
  let justStarted = false; // the click/Space that starts a match must not also shoot

  // Screen readers (and anyone watching the page's text) hear the screen changes and each goal.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset();
    accumulator = 0;
    justStarted = true;
    screen = SCREEN_PLAY;
    sound.unlock();
    sound.whistle(1);
    announce('Kick off. Ember FC versus Azure FC. Two minutes on the clock.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    sound.whistle(3);
    const result = `EMBER ${world.state.scoreHome} – ${world.state.scoreAway} AZURE`;
    if (world.state.winner === 'home') {
      best.wins += 1;
      best.bestScore = result;
      saveBest(best);
    }
    announce(`Full time. ${world.state.resultText} Final score ${result}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_GOAL) {
      sound.cheer();
      sound.whistle(1);
      const team = world.state.goalTeam === 'home' ? 'Ember FC' : 'Azure FC';
      announce(`Goal! ${world.state.goalScorer || team} scores. Ember ${world.state.scoreHome}, Azure ${world.state.scoreAway}.`);
    }
    if (events & EVENT_SAVE) sound.kick(0.4);
    if (events & EVENT_KICKOFF) announce('Kick off.');
    if (events & EVENT_OVER) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    const click = input.takeClick();
    const shootTarget = input.takeShoot();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_SWITCH && screen === SCREEN_PLAY) {
      world.switchControl();
      manualSwitchUntil = performance.now() + 4000;
      sound.click();
    }
    if (screen === SCREEN_TITLE) {
      if ((actions & ACTION_CONFIRM) || (click && inside(TITLE_START, click))) {
        sound.unlock();
        sound.click();
        startMatch();
      }
    } else if (screen === SCREEN_OVER) {
      if ((actions & ACTION_CONFIRM) || (click && inside(OVER_RESTART, click))) {
        sound.click();
        startMatch();
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if ((actions & ACTION_PAUSE) || (actions & ACTION_CONFIRM) || click) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }

    if (screen === SCREEN_PLAY) {
      const control = {
        direction: input.direction(),
        sprinting: input.sprinting(),
        shootTarget: justStarted ? null : shootTarget,
        manualSwitch: performance.now() < manualSwitchUntil,
      };
      justStarted = false;
      while (accumulator >= STEP) {
        world.step(STEP, control);
        handleEvents(world.state.events);
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, input.pointer);
  }

  // Leaving the tab pauses a running match rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Streetlight Cup. Ember FC versus Azure FC. Press Space or click Kick Off to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
