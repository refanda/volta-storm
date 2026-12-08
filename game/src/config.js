// VOLTA STORM — settings: every fixed number the game runs on.
// One job: constants only. No state, no drawing, no logic.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Pitch geometry (top-down, in world pixels; the pitch is drawn centred).
export const PITCH = {
  x: 150,
  y: 120,
  w: 980,
  h: 520,
  goalDepth: 26,
  goalHalf: 62,
  boxW: 150,
  boxH: 210,
  sixYardW: 70,
  sixYardH: 120,
};

// Match clock: 90 game-minutes over about 90 real seconds.
export const MATCH_MINUTES = 90;
export const SECONDS_PER_MINUTE = 1.0;
export const OVERTIME_MINUTES = 10;

// Player physics.
export const PLAYER_RADIUS = 13;
export const PLAYER_SPEED = 235; // px per second, fresh legs
export const SPRINT_MULTIPLIER = 1.45;
export const TIRED_MULTIPLIER = 0.72;
export const STAMINA_DRAIN_PER_SECOND = 34;
export const STAMINA_RECOVER_PER_SECOND = 7;
export const TIRED_BELOW = 30;

// Ball physics.
export const BALL_RADIUS = 8;
export const BALL_FRICTION = 0.55; // per second, ground roll
export const AIR_FRICTION = 0.25;
export const GRAVITY = 620; // px/s^2, pulls the ball height back down
export const PASS_SPEED = 430;
export const SHOT_SPEED_MIN = 520;
export const SHOT_SPEED_MAX = 980;
export const SHOT_CHARGE_SECONDS = 0.9;

// Team logic.
export const TEAM_SIZE = 5;
export const KEEPER_LINE = 26; // keepers stay near their goal line
export const AI_REACTION_SECONDS = 0.35;

// Storm.
export const RAIN_DROPS = 260;
export const GUST_EVERY_SECONDS = 9;
export const GUST_DURATION_SECONDS = 3.5;
export const GUST_FORCE = 55; // sideways push on long balls, px/s^2

// Crowd.
export const CROWD_MAX = 100;

// Colours.
export const COLORS = {
  night: '#0b1026',
  pitch: '#1d7a3d',
  pitchAlt: '#1a6f37',
  pitchLine: 'rgba(255,255,255,0.85)',
  volta: '#14b8a6',
  voltaDark: '#0f766e',
  ember: '#dc2626',
  tide: '#f59e0b',
  storm: '#7c3aed',
  navy: '#1e3a8a',
  ball: '#ffffff',
  ballOutline: '#111827',
  gold: '#fbbf24',
  white: '#ffffff',
  ink: '#0f172a',
};

// Keyboard controls (also shown on the on-screen control diagram).
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  pass: ['KeyX', 'KeyJ'],
  shoot: ['KeyZ', 'KeyK'],
  sprint: ['ShiftLeft', 'ShiftRight', 'KeyL'],
  press: ['Space'],
  start: ['Enter'],
};
