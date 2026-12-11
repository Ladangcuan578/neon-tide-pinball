// Neon Tide Pinball — config.js
// Every number the table is built from: the canvas size, the playfield
// geometry, the physics constants and the scoring table. One place to tune
// the game; the other files read these and never hard-code a coordinate.

// ---- canvas ---------------------------------------------------------------
const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 800;

// ---- playfield geometry ---------------------------------------------------
// The playfield is the vertical table in the middle of the canvas. Its
// outer edge is a round arch over the top, a straight wall down each side,
// and slanted guides that feed the flippers. The plunger lane is the
// narrow channel on the right, split from the playfield by the separator
// wall at LANE_X.
const TABLE_LEFT = 360;
const TABLE_RIGHT = 922;
const ARCH_CX = 641;
const ARCH_CY = 300;
const ARCH_R = 281;
const LANE_X = 862; // separator wall between playfield and plunger lane
const LANE_FLOOR_Y = 715;
const DRAIN_Y = 750; // a ball whose centre passes this line is drained
const MUTE_BUTTON = { x: 1128, y: 18, w: 122, h: 36 }; // canvas coords, top right

// ---- ball and physics -----------------------------------------------------
const BALL_RADIUS = 11;
const GRAVITY = 1600; // canvas units per second squared
const BALL_MAX_SPEED = 1600;
const WALL_BOUNCE = 0.4; // restitution of the table walls
const FLIPPER_BOUNCE = 0.25;

// ---- flippers -------------------------------------------------------------
const FLIPPER_LENGTH = 78;
const LEFT_FLIPPER_PIVOT = { x: 525, y: 690 };
const RIGHT_FLIPPER_PIVOT = { x: 757, y: 690 };
const FLIPPER_REST_LEFT = (30 * Math.PI) / 180; // down toward the drain
const FLIPPER_UP_LEFT = (-32 * Math.PI) / 180; // snapped up
const FLIPPER_REST_RIGHT = (150 * Math.PI) / 180;
const FLIPPER_UP_RIGHT = (212 * Math.PI) / 180;
const FLIPPER_SWING_SPEED = 19; // radians per second while snapping up
const FLIPPER_RETURN_SPEED = 9; // radians per second while falling back

// ---- scoring --------------------------------------------------------------
const SCORE = {
  bumper: 100,
  slingshot: 50,
  dropTarget: 250,
  dropBankBonus: 2000,
  rollover: 250,
  ramp: 500,
  rampStep: 250, // extra per chained ramp, up to the ramp cap
  rampCap: 1000,
  spinner: 100,
  saucer: 500,
  tideComplete: 5000,
  skillShot: 1500,
  multiballBonus: 5000,
  extraBallAt: 50000,
};
const MULTIPLIERS = [1, 2, 3, 5]; // ramp chains and TIDE climb this ladder
const TIDE_RUSH_SECONDS = 20;
const BALLS_PER_GAME = 3;
const SAUCER_CAPTURES_FOR_MULTIBALL = 3;

// ---- palette --------------------------------------------------------------
const PALETTE = {
  abyss: '#04121f',
  deep: '#07283a',
  panel: '#0a2f45',
  panelEdge: '#155e75',
  neonPink: '#ff4d8d',
  neonCyan: '#22e6ff',
  neonTeal: '#2affd5',
  neonGold: '#ffd166',
  neonViolet: '#b388ff',
  ball: '#eafcff',
  text: '#dff6ff',
  dimText: '#7fb8cc',
  danger: '#ff5d5d',
};

// ---- shared mutable state -------------------------------------------------
// game.js owns this object; the other files read and write its fields, so
// the whole game stays in one inspectable place.
const G = {
  state: 'title', // title | playing | paused | gameover
  balls: [], // live balls on the table
  ballsLeft: BALLS_PER_GAME,
  score: 0,
  hiScore: 0,
  multiplierIndex: 0, // index into MULTIPLIERS
  rampChain: 0, // consecutive ramps inside the chain window
  rampChainUntil: 0,
  tideRushUntil: 0, // performance.now() ms, 0 when inactive
  skillTarget: -1, // index of the lit skill-shot rollover, -1 when none
  skillUntil: 0,
  saucerCaptures: 0,
  extraBallGiven: false,
  multiball: false,
  tiltUntil: 0,
  nudges: [], // timestamps of recent nudges, for TILT detection
  ballPhase: 'plunger', // plunger | live | saucer | ramp
  saucerBall: null,
  saucerHoldUntil: 0,
  saucerImmuneUntil: 0, // after a kick-out, the saucer ignores the ball briefly
  rampBall: null,
  rampPath: null,
  rampTravelled: 0,
  rampSpeed: 780,
  message: '',
  messageUntil: 0,
  messageColor: PALETTE.neonGold,
  messageBig: false, // big messages also flash across the table centre
  particles: [],
  floaters: [], // floating "+500" score popups
  plungerCharge: 0,
  plungerCharging: false,
  time: 0, // seconds since boot, for blinking lights
  stagedFreeze: false, // ?shot= staging freezes the balls for a clean shot
  muted: false,
  flash: 0, // full-table flash on big events, 0..1
};

function currentMultiplier() {
  return MULTIPLIERS[G.multiplierIndex];
}

function tideRushActive(nowMs) {
  return nowMs < G.tideRushUntil;
}

function showMessage(text, color, seconds, big) {
  G.message = text;
  G.messageColor = color || PALETTE.neonGold;
  G.messageUntil = performance.now() + seconds * 1000;
  G.messageBig = !!big;
}
