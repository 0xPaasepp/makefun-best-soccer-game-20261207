// Every pixel of STREETLIGHT CUP: a night stadium under floodlights, a
// striped pitch, two teams with shadows and numbers, a scoreboard and a
// clock, and the title, goal, pause and full-time screens.

import { BALL, FIELD, FONT, FONT_DISPLAY, GOAL, GOAL_HOLD, MATCH_SECONDS, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PITCH_LEFT = PITCH.x;
const PITCH_RIGHT = PITCH.x + PITCH.width;
const PITCH_TOP = PITCH.y;
const PITCH_BOTTOM = PITCH.y + PITCH.height;
const CENTRE_X = PITCH.x + PITCH.width / 2;
const CENTRE_Y = PITCH.y + PITCH.height / 2;
const MOUTH_TOP = CENTRE_Y - GOAL.mouth / 2;
const MOUTH_BOTTOM = CENTRE_Y + GOAL.mouth / 2;

export const TITLE_START = { x: 490, y: 512, w: 300, h: 64 };
export const OVER_RESTART = { x: 490, y: 556, w: 300, h: 64 };

const BOARDS = [
  { text: 'STREETLIGHT CUP', colour: '#ffd166' },
  { text: 'EMBER COLA', colour: '#ff7a6e' },
  { text: 'AZURE AIRLINES', colour: '#6db3ff' },
  { text: 'NIGHT LEAGUE', colour: '#8ecae6' },
  { text: 'MAKE.FUN', colour: '#f8f9fa' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas, seed = 20261207) {
  const ctx = canvas.getContext('2d');
  const random = createRandom(seed);
  // The crowd never moves between frames except for its wave: fixed seats.
  const crowd = [];
  const crowdColours = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD];
  for (let i = 0; i < 900; i++) {
    const top = random.next() < 0.5;
    crowd.push({
      x: random.range(30, FIELD.width - 30),
      y: top ? random.range(14, 66) : random.range(656, 706),
      r: random.range(2.2, 3.6),
      colour: random.pick(crowdColours),
      phase: random.range(0, Math.PI * 2),
      wave: random.range(0.6, 1.6),
    });
  }

  function drawStadium(time) {
    // Night sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.sky);
    sky.addColorStop(0.55, PALETTE.skyBottom);
    sky.addColorStop(1, '#0a0e22');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 173) % 1280) + 12;
      const sy = ((i * 97) % 70) + 6;
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }

    // Stands, top and bottom.
    for (const band of [{ y: 0, h: 84 }, { y: 640, h: 80 }]) {
      ctx.fillStyle = PALETTE.stand;
      ctx.fillRect(0, band.y, FIELD.width, band.h);
      ctx.fillStyle = PALETTE.standEdge;
      ctx.fillRect(0, band.y + band.h - 6, FIELD.width, 6);
      // Seat rows.
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let r = 1; r < 4; r++) ctx.fillRect(0, band.y + r * 20, FIELD.width, 2);
    }
    // The crowd, with a slow Mexican wave rolling across the stands.
    for (const c of crowd) {
      const bob = Math.sin(time * 1.4 + c.x * 0.012 + c.phase) * c.wave;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = c.colour;
      ctx.beginPath();
      ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floodlight towers and their cones of light.
    for (const fx of [150, 1130]) {
      ctx.fillStyle = '#1c2447';
      ctx.fillRect(fx - 4, 0, 8, 84);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(fx - 26, 2, 52, 12);
      ctx.fillStyle = '#fff6c9';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(fx + i * 10, 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const cone = ctx.createLinearGradient(0, 14, 0, 420);
      cone.addColorStop(0, 'rgba(255,244,180,0.20)');
      cone.addColorStop(1, 'rgba(255,244,180,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(fx - 26, 14);
      ctx.lineTo(fx + 26, 14);
      ctx.lineTo(fx + 260, 420);
      ctx.lineTo(fx - 260, 420);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawPitch(time) {
    // Grass stripes.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH_LEFT + (i * PITCH.width) / 12, PITCH_TOP, PITCH.width / 12 + 1, PITCH.height);
    }
    // Soft light pool in the middle of the pitch.
    const pool = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, 60, CENTRE_X, CENTRE_Y, 560);
    pool.addColorStop(0, 'rgba(255,246,190,0.10)');
    pool.addColorStop(1, 'rgba(255,246,190,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(PITCH_LEFT, PITCH_TOP, PITCH.width, PITCH.height);

    // Lines.
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(PITCH_LEFT, PITCH_TOP, PITCH.width, PITCH.height);
    ctx.beginPath();
    ctx.moveTo(CENTRE_X, PITCH_TOP);
    ctx.lineTo(CENTRE_X, PITCH_BOTTOM);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes.
    ctx.strokeStyle = PALETTE.lineSoft;
    ctx.lineWidth = 2;
    for (const side of [1, -1]) {
      const bx = side === 1 ? PITCH_LEFT : PITCH_RIGHT;
      ctx.strokeRect(Math.min(bx, bx + side * 150), CENTRE_Y - 130, 150, 260);
      ctx.strokeRect(Math.min(bx, bx + side * 62), CENTRE_Y - 78, 62, 156);
      ctx.beginPath();
      ctx.arc(bx + side * 104, CENTRE_Y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    ctx.strokeStyle = PALETTE.lineSoft;
    for (const [cx, cy, a0] of [
      [PITCH_LEFT, PITCH_TOP, 0],
      [PITCH_RIGHT, PITCH_TOP, Math.PI / 2],
      [PITCH_RIGHT, PITCH_BOTTOM, Math.PI],
      [PITCH_LEFT, PITCH_BOTTOM, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
    // Corner flags.
    ctx.fillStyle = '#ffd166';
    for (const [cx, cy] of [[PITCH_LEFT, PITCH_TOP], [PITCH_RIGHT, PITCH_TOP], [PITCH_RIGHT, PITCH_BOTTOM], [PITCH_LEFT, PITCH_BOTTOM]]) {
      ctx.fillRect(cx - 1, cy - 16, 2, 16);
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy - 16);
      ctx.lineTo(cx + 13, cy - 12);
      ctx.lineTo(cx + 1, cy - 8);
      ctx.closePath();
      ctx.fill();
    }
    // Ad boards under the pitch.
    const bw = PITCH.width / BOARDS.length;
    for (let i = 0; i < BOARDS.length; i++) {
      ctx.fillStyle = PALETTE.board;
      ctx.fillRect(PITCH_LEFT + i * bw + 2, PITCH_BOTTOM + 4, bw - 4, 20);
      ctx.fillStyle = BOARDS[i].colour;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(BOARDS[i].text, PITCH_LEFT + i * bw + bw / 2, PITCH_BOTTOM + 14);
    }
  }

  function drawGoals() {
    for (const side of [1, -1]) {
      const gx = side === 1 ? PITCH_LEFT : PITCH_RIGHT;
      const nx = side === 1 ? gx - GOAL.depth : gx;
      // Net.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(nx, MOUTH_TOP, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let x = nx + 6; x < nx + GOAL.depth; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, MOUTH_TOP);
        ctx.lineTo(x, MOUTH_BOTTOM);
        ctx.stroke();
      }
      for (let y = MOUTH_TOP + 8; y < MOUTH_BOTTOM; y += 10) {
        ctx.beginPath();
        ctx.moveTo(nx, y);
        ctx.lineTo(nx + GOAL.depth, y);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#f8f9fa';
      ctx.lineWidth = GOAL.post;
      ctx.beginPath();
      ctx.moveTo(gx, MOUTH_TOP);
      ctx.lineTo(gx, MOUTH_BOTTOM);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nx, MOUTH_TOP);
      ctx.lineTo(gx, MOUTH_TOP);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nx, MOUTH_BOTTOM);
      ctx.lineTo(gx, MOUTH_BOTTOM);
      ctx.stroke();
    }
  }

  function drawShadow(x, y, r, z = 0) {
    const shrink = 1 - Math.min(0.5, z / 260);
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, r * shrink, r * 0.45 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayers(state, time) {
    for (const p of state.players) {
      const team = TEAMS[p.team];
      const isKeeper = p.role === 'GK';
      const colour = isKeeper ? (p.team === 'home' ? '#f2c94c' : '#ff8a3d') : team.colour;
      const dark = isKeeper ? '#7a5b00' : team.dark;
      const controlled = state.players.indexOf(p) === state.controlled && p.team === 'home';
      drawShadow(p.x, p.y + PLAYER.radius - 2, PLAYER.radius + 2);
      // Celebration bounce.
      const bounce = p.celebrate > 0 ? Math.abs(Math.sin(time * 9)) * 10 : 0;
      const py = p.y - bounce;
      // Controlled-player ring and arrow.
      if (controlled) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, py, PLAYER.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.gold;
        const ay = py - PLAYER.radius - 22 + Math.sin(time * 5) * 3;
        ctx.beginPath();
        ctx.moveTo(p.x, ay + 10);
        ctx.lineTo(p.x - 7, ay);
        ctx.lineTo(p.x + 7, ay);
        ctx.closePath();
        ctx.fill();
      }
      // Body with a glossy highlight.
      const grad = ctx.createRadialGradient(p.x - 4, py - 5, 2, p.x, py, PLAYER.radius + 2);
      grad.addColorStop(0, colour);
      grad.addColorStop(1, dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, py, PLAYER.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, py);
      ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER.radius + 3), py + Math.sin(p.face) * (PLAYER.radius + 3));
      ctx.stroke();
      // Number.
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, py + 0.5);
    }
  }

  function drawBall(state) {
    const b = state.ball;
    // Motion trail.
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      ctx.globalAlpha = (i / b.trail.length) * 0.25;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL.radius * (0.5 + (i / b.trail.length) * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawShadow(b.x, b.y, BALL.radius + 2, b.z);
    const by = b.y - b.z;
    const grad = ctx.createRadialGradient(b.x - 2, by - 3, 1, b.x, by, BALL.radius + 1);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#c9ced6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, by, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Pentagon spots.
    ctx.fillStyle = '#22242c';
    ctx.beginPath();
    ctx.arc(b.x, by, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x - 4, by - 3, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 4, by - 2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const life = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = Math.min(1, life * 1.4);
      ctx.fillStyle = pt.colour;
      const y = pt.kind === 'confetti' ? pt.y - (pt.z || 0) : pt.y;
      ctx.fillRect(pt.x - pt.size / 2, y - pt.size / 2, pt.size, pt.size * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  function drawScoreboard(state) {
    const w = 420;
    const h = 52;
    const x = (FIELD.width - w) / 2;
    const y = 10;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Team colour chips.
    ctx.fillStyle = TEAMS.home.colour;
    roundRect(ctx, x + 10, y + 10, 10, 32, 3);
    ctx.fill();
    ctx.fillStyle = TEAMS.away.colour;
    roundRect(ctx, x + w - 20, y + 10, 10, 32, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('EMB', x + 62, y + 27);
    ctx.fillText('AZU', x + w - 62, y + 27);
    ctx.font = `800 26px ${FONT_DISPLAY}`;
    ctx.fillText(`${state.scoreHome}  –  ${state.scoreAway}`, x + w / 2, y + 24);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(fmtClock(state.clock), x + w / 2, y + 44);
    // Match progress bar.
    const played = 1 - state.clock / MATCH_SECONDS;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 10, y + h - 5, w - 20, 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x + 10, y + h - 5, (w - 20) * played, 3);
    // Tiny label under the board.
    ctx.fillStyle = 'rgba(244,246,251,0.75)';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText('S T R E E T L I G H T   C U P', x + w / 2, y + h + 11);
  }

  function drawHints(state) {
    const controlled = state.players[state.controlled];
    const name = controlled ? `${controlled.name} #${controlled.number}` : '';
    const text = `You: ${name}  •  WASD / arrows move  •  SPACE or CLICK shoot  •  SHIFT sprint  •  Q switch player  •  P pause`;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(5,8,20,0.66)';
    roundRect(ctx, 48, 688, w + 16, 24, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(244,246,251,0.92)';
    ctx.fillText(text, 56, 700);
  }

  function drawGoalBanner(state) {
    if (state.goalBanner <= 0 || !state.goalTeam) return;
    const team = TEAMS[state.goalTeam];
    const pop = Math.min(1, (GOAL_HOLD - state.goalBanner) * 6);
    const scale = 0.7 + 0.3 * Math.min(1, pop);
    ctx.save();
    ctx.translate(FIELD.width / 2, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, state.goalBanner);
    ctx.fillStyle = 'rgba(8,12,28,0.55)';
    roundRect(ctx, -260, -78, 520, 156, 18);
    ctx.fill();
    ctx.strokeStyle = team.colour;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = team.colour;
    ctx.font = `900 84px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOAL!', 0, -18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(state.goalScorer ? `${state.goalScorer} scores for ${team.name}` : `${team.name} score!`, 0, 44);
    ctx.restore();
  }

  function button(x, y, w, h, label, hover) {
    ctx.fillStyle = hover ? '#ffd166' : '#f2c94c';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#14141c';
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }

  function drawTitle(state, best, pointer) {
    ctx.fillStyle = 'rgba(5,8,20,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('★  UNDER THE LIGHTS  •  2 MINUTES  •  WINNER TAKES THE CUP  ★', FIELD.width / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 96px ${FONT_DISPLAY}`;
    ctx.shadowColor = 'rgba(255,209,102,0.65)';
    ctx.shadowBlur = 34;
    ctx.fillText('STREETLIGHT', FIELD.width / 2, 250);
    ctx.fillText('CUP', FIELD.width / 2, 348);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('EMBER FC  vs  AZURE FC', FIELD.width / 2, 424);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('Five-a-side arcade soccer. Steal the ball, beat the keeper, lift the cup.', FIELD.width / 2, 458);
    ctx.fillText('WASD / arrows to move  •  SPACE or CLICK to shoot  •  SHIFT to sprint  •  Q to switch player', FIELD.width / 2, 484);
    const hover = pointer && pointer.x >= TITLE_START.x && pointer.x <= TITLE_START.x + TITLE_START.w
      && pointer.y >= TITLE_START.y && pointer.y <= TITLE_START.y + TITLE_START.h;
    button(TITLE_START.x, TITLE_START.y, TITLE_START.w, TITLE_START.h, '▶  KICK OFF', hover);
    if (best && best.wins > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(`Your cup wins: ${best.wins}   •   Best result: ${best.bestScore}`, FIELD.width / 2, 606);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,8,20,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 64px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Press P or click to keep playing', FIELD.width / 2, 392);
  }

  function drawOver(state, best, pointer) {
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 56px ${FONT_DISPLAY}`;
    ctx.fillText('FULL TIME', FIELD.width / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(state.resultText, FIELD.width / 2, 210);
    ctx.font = `900 88px ${FONT_DISPLAY}`;
    ctx.fillText(`${TEAMS.home.short}  ${state.scoreHome} – ${state.scoreAway}  ${TEAMS.away.short}`, FIELD.width / 2, 300);
    const totalPoss = Math.max(1, state.possession.home + state.possession.away);
    const possHome = Math.round((state.possession.home / totalPoss) * 100);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(`Shots   ${state.stats.homeShots} – ${state.stats.awayShots}      Saves   ${state.stats.homeSaves} – ${state.stats.awaySaves}      Possession   ${possHome}% – ${100 - possHome}%`, FIELD.width / 2, 380);
    if (best) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`Cup wins so far: ${best.wins}   •   Best result: ${best.bestScore}`, FIELD.width / 2, 414);
    }
    const hover = pointer && pointer.x >= OVER_RESTART.x && pointer.x <= OVER_RESTART.x + OVER_RESTART.w
      && pointer.y >= OVER_RESTART.y && pointer.y <= OVER_RESTART.y + OVER_RESTART.h;
    button(OVER_RESTART.x, OVER_RESTART.y, OVER_RESTART.w, OVER_RESTART.h, '↻  PLAY AGAIN', hover);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('or press ENTER', FIELD.width / 2, 640);
  }

  function draw(state, screen, best, pointer) {
    ctx.save();
    // Screen shake on goals.
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    // The canvas is 1280x720; the caller letterboxes it to the window.
    ctx.clearRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    drawStadium(state.time);
    drawPitch(state.time);
    drawGoals();
    drawPlayers(state, state.time);
    drawBall(state);
    drawParticles(state);
    drawScoreboard(state);
    if (screen === SCREEN_PLAY) drawHints(state);
    drawGoalBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best, pointer);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best, pointer);
    // Vignette.
    const vig = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.restore();
  }

  return { draw, TITLE_START, OVER_RESTART };
}
