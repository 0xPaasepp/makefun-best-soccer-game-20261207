// The match itself: players, ball, goals, clock, AI and events.
// Home (Ember FC) attacks right, away (Azure FC) attacks left.
// The human controls one Ember outfield player — the one nearest the ball,
// or the one picked with Q/Tab — and the rest play themselves.

import { AI, BALL, FIELD, GOAL, GOAL_HOLD, MATCH_SECONDS, PITCH, PLAYER, STEP, TEAMS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const EVENT_SAVE = 4;
export const EVENT_KICKOFF = 8;

const PITCH_LEFT = PITCH.x;
const PITCH_RIGHT = PITCH.x + PITCH.width;
const PITCH_TOP = PITCH.y;
const PITCH_BOTTOM = PITCH.y + PITCH.height;
const CENTRE_Y = PITCH.y + PITCH.height / 2;
const MOUTH_TOP = CENTRE_Y - GOAL.mouth / 2;
const MOUTH_BOTTOM = CENTRE_Y + GOAL.mouth / 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function formation(teamKey, role, index) {
  // Formation slots as fractions of the pitch, from the team's own goal.
  // Home defends left and attacks right; away is mirrored.
  const slots = {
    GK: [0.04, 0.5],
    DF: [0.24, 0.28],
    DF2: [0.24, 0.72],
    MF: [0.46, 0.5],
    ST: [0.62, 0.5],
  };
  const key = role === 'DF' ? (index % 2 === 0 ? 'DF' : 'DF2') : role;
  const [fx, fy] = slots[key] || [0.5, 0.5];
  const x = teamKey === 'home'
    ? PITCH_LEFT + fx * PITCH.width
    : PITCH_RIGHT - fx * PITCH.width;
  return { x, y: PITCH_TOP + fy * PITCH.height };
}

function makePlayer(teamKey, def, index, random) {
  const home = formation(teamKey, def.role, index);
  const jitter = random.range(-14, 14);
  return {
    team: teamKey,
    role: def.role,
    name: def.name,
    number: def.number,
    index,
    homeX: home.x,
    homeY: home.y + jitter,
    x: home.x,
    y: home.y + jitter,
    vx: 0,
    vy: 0,
    face: teamKey === 'home' ? 0 : Math.PI,
    kickTimer: 0,
    thinkTimer: random.range(0, AI.thinkEvery),
    tx: home.x,
    ty: home.y,
    sprint: false,
    celebrate: 0,
  };
}

export function createWorld(random) {
  const state = {
    mode: 'title', // title | play | goal | over (set by main.js; world only simulates play)
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS,
    half: 1,
    players: [],
    ball: { x: 640, y: CENTRE_Y, vx: 0, vy: 0, z: 0, vz: 0, trail: [] },
    lastTouch: null, // 'home' | 'away' | null
    possession: { home: 0, away: 0 },
    stats: { homeShots: 0, awayShots: 0, homeSaves: 0, awaySaves: 0 },
    controlled: 4, // index into home players (the striker at kick-off)
    goalBanner: 0,
    goalScorer: null,
    goalTeam: null,
    kickoffTeam: 'home',
    shake: 0,
    time: 0,
    particles: [],
    events: 0,
    over: false,
    winner: null, // 'home' | 'away' | 'draw'
    resultText: '',
  };

  function resetPositions(kickoffTeam) {
    state.kickoffTeam = kickoffTeam;
    for (const p of state.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.celebrate = 0;
      p.face = p.team === 'home' ? 0 : Math.PI;
    }
    // Kick-off team pulls its striker to the centre spot, the other striker waits.
    const taker = state.players.find((p) => p.team === kickoffTeam && p.role === 'ST');
    if (taker) {
      taker.x = 640 + (kickoffTeam === 'home' ? -22 : 22);
      taker.y = CENTRE_Y;
    }
    const other = state.players.find((p) => p.team !== kickoffTeam && p.role === 'ST');
    if (other) {
      other.x = 640 + (kickoffTeam === 'home' ? 60 : -60);
      other.y = CENTRE_Y - 40;
    }
    state.ball.x = 640;
    state.ball.y = CENTRE_Y;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.ball.vz = 0;
    state.ball.trail = [];
    state.lastTouch = null;
  }

  function reset() {
    state.players = [];
    TEAMS.home.players.forEach((def, i) => state.players.push(makePlayer('home', def, i, random)));
    TEAMS.away.players.forEach((def, i) => state.players.push(makePlayer('away', def, i, random)));
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.clock = MATCH_SECONDS;
    state.half = 1;
    state.possession = { home: 0, away: 0 };
    state.stats = { homeShots: 0, awayShots: 0, homeSaves: 0, awaySaves: 0 };
    state.controlled = 4;
    state.goalBanner = 0;
    state.goalScorer = null;
    state.goalTeam = null;
    state.shake = 0;
    state.particles = [];
    state.events = 0;
    state.over = false;
    state.winner = null;
    state.resultText = '';
    resetPositions('home');
  }

  function spawnConfetti(x, y, colour) {
    for (let i = 0; i < 90; i++) {
      state.particles.push({
        kind: 'confetti',
        x,
        y: y + random.range(-20, 20),
        vx: random.range(-260, 260),
        vy: random.range(-320, 40),
        z: random.range(0, 60),
        life: random.range(0.9, 1.8),
        maxLife: 1.8,
        colour: random.pick([colour, '#ffd166', '#f8f9fa', '#8ecae6']),
        size: random.range(3, 7),
      });
    }
  }

  function spawnGrass(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      state.particles.push({
        kind: 'grass',
        x,
        y,
        vx: random.range(-90, 90),
        vy: random.range(-140, -20),
        z: 0,
        life: random.range(0.25, 0.5),
        maxLife: 0.5,
        colour: '#7ed491',
        size: random.range(2, 4),
      });
    }
  }

  function goalLineX(teamKey) {
    // The goal the team attacks.
    return teamKey === 'home' ? PITCH_RIGHT : PITCH_LEFT;
  }

  function ownGoalX(teamKey) {
    return teamKey === 'home' ? PITCH_LEFT : PITCH_RIGHT;
  }

  function nearestPlayer(teamKey, x, y, outfieldOnly = false) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== teamKey) continue;
      if (outfieldOnly && p.role === 'GK') continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function moveToward(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      p.vx *= 0.8;
      p.vy *= 0.8;
      return;
    }
    const want = Math.min(speed, (d / dt) * 0.6);
    const ax = (dx / d) * PLAYER.accel;
    const ay = (dy / d) * PLAYER.accel;
    p.vx += ax * dt;
    p.vy += ay * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > want) {
      p.vx = (p.vx / sp) * want;
      p.vy = (p.vy / sp) * want;
    }
    if (sp > 20) p.face = Math.atan2(p.vy, p.vx);
  }

  function shoot(p, tx, ty, power, loft, countShot = true) {
    const b = state.ball;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const d = Math.hypot(dx, dy) || 1;
    b.vx = (dx / d) * power;
    b.vy = (dy / d) * power;
    b.vz = loft;
    b.z = Math.max(b.z, 2);
    p.kickTimer = PLAYER.kickCooldown;
    p.face = Math.atan2(dy, dx);
    state.lastTouch = p.team;
    if (countShot) {
      if (p.team === 'home') state.stats.homeShots += 1;
      else state.stats.awayShots += 1;
    }
    spawnGrass(b.x, b.y, 8);
    return true;
  }

  function aiThink(p, dt) {
    p.thinkTimer -= dt;
    if (p.thinkTimer > 0) return;
    p.thinkTimer = AI.thinkEvery + random.range(-0.04, 0.04);
    const b = state.ball;
    const attackX = goalLineX(p.team);
    const ownX = ownGoalX(p.team);
    const distBall = Math.hypot(p.x - b.x, p.y - b.y);
    const myTeamHasBall = state.lastTouch === p.team;
    const chase = nearestPlayer(p.team, b.x, b.y, p.role !== 'GK');

    if (p.role === 'GK') {
      // Stay on the line, shuffle with the ball, rush out when it is close.
      const gx = ownX + (p.team === 'home' ? 14 : -14);
      const rush = Math.hypot(b.x - ownX, b.y - CENTRE_Y) < 190 && Math.abs(b.vx) > 40;
      const ty = clamp(b.y, MOUTH_TOP - 10, MOUTH_BOTTOM + 10);
      p.tx = rush ? b.x * 0.7 + gx * 0.3 : gx;
      p.ty = ty;
      // A keeper smothers a slow ball at his feet instead of letting it past.
      if (distBall < PLAYER.kickRange + 6 && Math.hypot(b.vx, b.vy) < 500) {
        shoot(p, p.homeX, p.homeY + random.range(-160, 160), PLAYER.passPower, 120, false);
        if (p.team === 'home') state.stats.homeSaves += 1;
        else state.stats.awaySaves += 1;
        state.events |= EVENT_SAVE;
      }
      return;
    }

    const isChaser = chase === p;
    if (!myTeamHasBall && isChaser && distBall < AI.chaseRange) {
      p.tx = b.x;
      p.ty = b.y;
      return;
    }
    if (myTeamHasBall && distBall < PLAYER.kickRange + 4) {
      // I have the ball: dribble toward goal, shoot when in range.
      const goalY = CENTRE_Y + random.range(-GOAL.mouth / 3, GOAL.mouth / 3);
      const dGoal = Math.hypot(attackX - b.x, goalY - b.y);
      if (dGoal < AI.shootRange && Math.abs(Math.atan2(goalY - b.y, attackX - b.x) - Math.atan2(b.y - p.y, b.x - p.x)) < 1.2) {
        shoot(p, attackX, goalY, PLAYER.shotPower * random.range(0.85, 1), 140);
        return;
      }
      p.tx = attackX;
      p.ty = clamp(b.y + random.range(-30, 30), PITCH_TOP + 30, PITCH_BOTTOM - 30);
      return;
    }
    if (myTeamHasBall) {
      // Support: push up the pitch, stay goal-side of the ball.
      const dir = p.team === 'home' ? 1 : -1;
      p.tx = clamp(p.homeX + dir * 130, PITCH_LEFT + 30, PITCH_RIGHT - 30);
      p.ty = clamp(p.homeY + (b.y - CENTRE_Y) * 0.35, PITCH_TOP + 30, PITCH_BOTTOM - 30);
      return;
    }
    // Defending without the ball: hold a line between the ball and our goal.
    const t = p.role === 'DF' ? 0.32 : p.role === 'MF' ? 0.5 : 0.68;
    p.tx = clamp(ownX + (b.x - ownX) * t, PITCH_LEFT + 24, PITCH_RIGHT - 24);
    p.ty = clamp(p.homeY + (b.y - CENTRE_Y) * 0.3, PITCH_TOP + 24, PITCH_BOTTOM - 24);
  }

  function stepBall(dt) {
    const b = state.ball;
    const damp = Math.exp(-BALL.friction * dt);
    b.vx *= damp;
    b.vy *= damp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // Loft: z rises then falls back to the grass.
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= BALL.gravity * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        if (Math.abs(b.vz) > 120) {
          b.vz = -b.vz * 0.45;
          b.vx *= 0.85;
          b.vy *= 0.85;
        } else {
          b.vz = 0;
        }
      }
    }
    // Trail for the motion blur.
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 7) b.trail.shift();

    // Goal check: across the line inside the mouth.
    if (b.x < PITCH_LEFT - 2 && b.y > MOUTH_TOP && b.y < MOUTH_BOTTOM) {
      onGoal('away');
      return;
    }
    if (b.x > PITCH_RIGHT + 2 && b.y > MOUTH_TOP && b.y < MOUTH_BOTTOM) {
      onGoal('home');
      return;
    }
    // Posts and the wall behind the goal: bounce back in.
    if (b.x < PITCH_LEFT - GOAL.depth) {
      b.x = PITCH_LEFT - GOAL.depth;
      b.vx = Math.abs(b.vx) * BALL.bounce;
    }
    if (b.x > PITCH_RIGHT + GOAL.depth) {
      b.x = PITCH_RIGHT + GOAL.depth;
      b.vx = -Math.abs(b.vx) * BALL.bounce;
    }
    if (b.y < PITCH_TOP + BALL.radius) {
      b.y = PITCH_TOP + BALL.radius;
      b.vy = Math.abs(b.vy) * BALL.bounce;
    }
    if (b.y > PITCH_BOTTOM - BALL.radius) {
      b.y = PITCH_BOTTOM - BALL.radius;
      b.vy = -Math.abs(b.vy) * BALL.bounce;
    }
  }

  function onGoal(teamKey) {
    if (teamKey === 'home') state.scoreHome += 1;
    else state.scoreAway += 1;
    state.goalTeam = teamKey;
    const scorer = nearestPlayer(teamKey, state.ball.x, state.ball.y);
    state.goalScorer = scorer ? `${scorer.name} #${scorer.number}` : null;
    state.goalBanner = GOAL_HOLD;
    state.shake = 10;
    state.events |= EVENT_GOAL;
    const gx = teamKey === 'home' ? PITCH_RIGHT - 10 : PITCH_LEFT + 10;
    spawnConfetti(gx, CENTRE_Y, TEAMS[teamKey].colour);
    for (const p of state.players) {
      if (p.team === teamKey) p.celebrate = GOAL_HOLD;
    }
    state.ball.vx = 0;
    state.ball.vy = 0;
  }

  function stepPlayers(dt, control, shootTarget) {
    for (const p of state.players) {
      if (p.kickTimer > 0) p.kickTimer -= dt;
      if (p.celebrate > 0) p.celebrate -= dt;
      const isControlled = p.team === 'home' && state.players.indexOf(p) === state.controlled;
      if (isControlled) {
        const dir = control.direction;
        const speed = control.sprinting ? PLAYER.sprint : PLAYER.speed;
        if (dir.x !== 0 || dir.y !== 0) {
          p.vx += dir.x * PLAYER.accel * dt;
          p.vy += dir.y * PLAYER.accel * dt;
          const sp = Math.hypot(p.vx, p.vy);
          if (sp > speed) {
            p.vx = (p.vx / sp) * speed;
            p.vy = (p.vy / sp) * speed;
          }
          p.face = Math.atan2(dir.y, dir.x);
          p.sprint = control.sprinting;
          if (p.sprint && sp > 240 && random.next() < 0.25) spawnGrass(p.x, p.y, 1);
        } else {
          p.vx *= Math.exp(-8 * dt);
          p.vy *= Math.exp(-8 * dt);
          p.sprint = false;
        }
        // Shoot toward the click / Space aim when the ball is at my feet.
        if (shootTarget && p.kickTimer <= 0) {
          const d = Math.hypot(state.ball.x - p.x, state.ball.y - p.y);
          if (d < PLAYER.kickRange + 10) {
            const aimX = shootTarget.x;
            const aimY = shootTarget.y;
            const goalX = goalLineX('home');
            const distGoal = Math.hypot(goalX - state.ball.x, CENTRE_Y - state.ball.y);
            const power = distGoal < 320 ? PLAYER.shotPower : PLAYER.passPower;
            shoot(p, aimX, aimY, power, distGoal < 320 ? 150 : 60);
          }
        }
      } else {
        aiThink(p, dt);
        moveToward(p, p.tx, p.ty, p.role === 'GK' ? AI.keeperSpeed : AI.speed, dt);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, PITCH_LEFT - GOAL.depth - 6, PITCH_RIGHT + GOAL.depth + 6);
      p.y = clamp(p.y, PITCH_TOP + 10, PITCH_BOTTOM - 10);
    }
  }

  function stepCollisions() {
    const b = state.ball;
    for (const p of state.players) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius + BALL.radius;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        // Push the ball out of the player and hand it some of the player's pace.
        b.x = p.x + nx * min;
        b.y = p.y + ny * min;
        const push = Math.hypot(p.vx, p.vy) * 0.9 + 60;
        const along = b.vx * nx + b.vy * ny;
        if (along < push) {
          b.vx += nx * (push - along);
          b.vy += ny * (push - along);
        }
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > BALL.maxSpeed) {
          b.vx = (b.vx / sp) * BALL.maxSpeed;
          b.vy = (b.vy / sp) * BALL.maxSpeed;
        }
        if (state.lastTouch !== p.team && Math.hypot(p.vx, p.vy) > 40) {
          state.lastTouch = p.team;
        }
      }
    }
    // Players softly push each other apart so they never stack.
    for (let i = 0; i < state.players.length; i++) {
      for (let j = i + 1; j < state.players.length; j++) {
        const a = state.players[i];
        const c = state.players[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER.radius * 2 - 2;
        if (d < min && d > 0.01) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          c.x += nx * push;
          c.y += ny * push;
        }
      }
    }
  }

  function step(dt, control) {
    state.time += dt;
    state.events = 0;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
    // Particles always animate, even during the goal hold.
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'confetti') {
        pt.vy += 300 * dt;
        pt.z -= 60 * dt;
      }
    }
    if (state.over) return;
    if (state.goalBanner > 0) {
      state.goalBanner -= dt;
      if (state.goalBanner <= 0) {
        state.goalBanner = 0;
        resetPositions(state.goalTeam === 'home' ? 'away' : 'home');
        state.events |= EVENT_KICKOFF;
      }
      return;
    }
    state.clock -= dt;
    if (state.lastTouch) state.possession[state.lastTouch] += dt;
    const shootTarget = control.shootTarget;
    stepPlayers(dt, control, shootTarget);
    stepBall(dt);
    stepCollisions();
    // Auto-switch control to the Ember outfield player nearest the ball,
    // unless the human just switched manually (handled by main.js flag).
    if (!control.manualSwitch) {
      const near = nearestPlayer('home', state.ball.x, state.ball.y, true);
      if (near) state.controlled = state.players.indexOf(near);
    }
    if (state.clock <= 0) {
      state.clock = 0;
      state.over = true;
      state.events |= EVENT_OVER;
      if (state.scoreHome > state.scoreAway) {
        state.winner = 'home';
        state.resultText = 'EMBER FC WIN THE CUP!';
      } else if (state.scoreAway > state.scoreHome) {
        state.winner = 'away';
        state.resultText = 'AZURE FC WIN THE CUP!';
      } else {
        state.winner = 'draw';
        state.resultText = 'DEAD LEVEL — SHARED GLORY!';
      }
    }
  }

  function switchControl() {
    // Cycle to the next Ember outfield player nearest the ball.
    const outfield = state.players
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.team === 'home' && p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.p.x - state.ball.x, a.p.y - state.ball.y) - Math.hypot(b.p.x - state.ball.x, b.p.y - state.ball.y));
    if (outfield.length === 0) return;
    const cur = outfield.findIndex(({ i }) => i === state.controlled);
    const next = outfield[(cur + 1) % outfield.length];
    state.controlled = next.i;
  }

  reset();

  return {
    state,
    reset,
    resetPositions,
    step,
    switchControl,
    // Test / screenshot hooks: place the ball and freeze a scene.
    debugSetBall(x, y, vx = 0, vy = 0) {
      state.ball.x = x;
      state.ball.y = y;
      state.ball.vx = vx;
      state.ball.vy = vy;
      state.ball.z = 0;
      state.ball.vz = 0;
    },
    debugSetScore(home, away) {
      state.scoreHome = home;
      state.scoreAway = away;
    },
    debugSetClock(seconds) {
      state.clock = seconds;
    },
    debugGoal(teamKey, scorerName) {
      state.goalTeam = teamKey;
      state.goalScorer = scorerName;
      state.goalBanner = GOAL_HOLD;
      state.shake = 8;
      spawnConfetti(teamKey === 'home' ? PITCH_RIGHT - 10 : PITCH_LEFT + 10, CENTRE_Y, TEAMS[teamKey].colour);
      state.events |= EVENT_GOAL;
    },
    FIELD,
    PITCH,
    GOAL,
    CENTRE_Y,
    MOUTH_TOP,
    MOUTH_BOTTOM,
  };
}
