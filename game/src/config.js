// STREETLIGHT CUP — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The pitch sits between the two stands. Goals sit on the left/right lines.
export const PITCH = { x: 56, y: 92, width: 1168, height: 536 };
export const GOAL = { mouth: 150, depth: 30, post: 5 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full match lasts two minutes of play; the clock only runs while the ball is live. */
export const MATCH_SECONDS = 120;

/** Seconds the GOAL banner and confetti hold the game after a goal, before kick-off. */
export const GOAL_HOLD = 2.6;

export const PLAYER = {
  radius: 13,
  speed: 252,
  sprint: 332,
  accel: 2400,
  kickRange: 30,
  kickCooldown: 0.35,
  shotPower: 640,
  passPower: 420,
};

export const AI = {
  speed: 228,
  keeperSpeed: 262,
  thinkEvery: 0.15,
  shootRange: 300,
  shootAngle: 0.55,
  chaseRange: 340,
};

export const BALL = {
  radius: 7,
  friction: 0.55, // exponential damping per second
  maxSpeed: 900,
  bounce: 0.62,
  gravity: 900, // vertical (loft) gravity, px/s^2
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'EMBER FC',
    short: 'EMB',
    colour: '#e5484d',
    dark: '#8f1f26',
    light: '#ff7a6e',
    attack: 1, // attacks the right-hand goal
    players: [
      { role: 'GK', name: 'T. Hale', number: 1 },
      { role: 'DF', name: 'M. Okafor', number: 4 },
      { role: 'DF', name: 'J. Lind', number: 5 },
      { role: 'MF', name: 'S. Rook', number: 8 },
      { role: 'ST', name: 'R. Voss', number: 9 },
    ],
  },
  away: {
    key: 'away',
    name: 'AZURE FC',
    short: 'AZU',
    colour: '#2f7fe0',
    dark: '#174a8f',
    light: '#6db3ff',
    attack: -1, // attacks the left-hand goal
    players: [
      { role: 'GK', name: 'D. Ferro', number: 1 },
      { role: 'DF', name: 'L. Kade', number: 3 },
      { role: 'DF', name: 'N. Sora', number: 6 },
      { role: 'MF', name: 'P. Ivers', number: 7 },
      { role: 'ST', name: 'K. Maren', number: 10 },
    ],
  },
};

export const KEEPER_COLOUR = { home: '#f2c94c', away: '#ff8a3d' };

export const PALETTE = {
  sky: '#0b1026',
  skyBottom: '#1b2a52',
  stand: '#141a33',
  standEdge: '#232c52',
  crowdA: '#ffd166',
  crowdB: '#ef476f',
  crowdC: '#8ecae6',
  crowdD: '#f8f9fa',
  grassA: '#2f9e4f',
  grassB: '#2a8f47',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  board: '#101736',
  boardText: '#ffe45c',
  panel: 'rgba(8,12,28,0.86)',
  panelEdge: 'rgba(255,255,255,0.22)',
  text: '#f4f6fb',
  muted: '#aab3cc',
  gold: '#ffd166',
  ball: '#f8f9fa',
  shadow: 'rgba(0,0,0,0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'streetlight-cup.best';
