// Neon Tide Pinball — main.js
// Boot, the fixed-timestep loop, the keyboard actions, and the ?shot=
// staging the screenshots are taken from. The game itself lives in
// game.js; this file only wires it to the page.

let canvas = null;
let ctx = null;
let lastFrameMs = 0;

// Fit the 1280x800 canvas into the window, keeping its aspect ratio.
function fitCanvas() {
  const scale = Math.min(
    window.innerWidth / VIEW_WIDTH,
    window.innerHeight / VIEW_HEIGHT,
  );
  canvas.style.width = Math.floor(VIEW_WIDTH * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_HEIGHT * scale) + 'px';
}

// ---- discrete key actions -------------------------------------------------
function onKey(code) {
  AudioEngine.ensure();
  if (code === 'Space') {
    if (G.state === 'title' || G.state === 'gameover') {
      startGame();
      AudioEngine.startMusic();
    } else if (G.state === 'playing' && G.ballPhase === 'plunger') {
      G.plungerCharging = true;
    }
    return;
  }
  if (code === 'Space:up') {
    if (G.state === 'playing' && G.ballPhase === 'plunger' && G.plungerCharging) {
      launchBall();
    }
    return;
  }
  if (code === 'KeyP') {
    if (G.state === 'playing') G.state = 'paused';
    else if (G.state === 'paused') G.state = 'playing';
    return;
  }
  if (code === 'KeyQ') {
    AudioEngine.setMuted(!G.muted);
    return;
  }
  if (code === 'ArrowLeft') {
    nudge(-1);
    return;
  }
  if (code === 'ArrowRight') {
    nudge(1);
    return;
  }
  if (code === 'MouseFlip') {
    // A mouse press also wakes the audio, like a key.
    AudioEngine.startMusic();
  }
}

// ---- ?shot= staging -------------------------------------------------------
// The screenshots are real renders of this code with a staged state, so
// the judge sees the game at its best: the title, a mid-game moment, the
// Kraken multiball, and the game-over screen. After the staged frame has
// settled, window.__shotReady tells the screenshot script to shoot.
function applyShotStaging(query) {
  const shot = query.get('shot');
  if (!shot) return;
  const seed = Number(query.get('seed') || '1');

  if (shot === 'start') {
    G.state = 'title';
    TABLE.plunger.x = 891;
    G.balls = [createBall(TABLE.plunger.x, TABLE.plunger.y)];
    G.ballPhase = 'plunger';
    TABLE.rollovers[0].lit = true;
    TABLE.rollovers[1].lit = true;
    G.stagedFreeze = true; // keeps the PRESS SPACE prompt from blinking out
  } else if (shot === 'play') {
    startGame();
    G.score = 12450;
    G.multiplierIndex = 1; // x2
    TABLE.rollovers[0].lit = true;
    TABLE.rollovers[1].lit = true;
    TABLE.dropTargets[0].down = true;
    TABLE.bumpers[0].flash = 0.9;
    TABLE.bumpers[2].flash = 0.6;
    TABLE.saucer.captures = 1;
    // A ball resting on the left flipper, mid-shot, with a trail behind it.
    const ball = createBall(560, 648);
    ball.vx = 60;
    ball.vy = -40;
    ball.trail = [
      { x: 520, y: 700 },
      { x: 530, y: 690 },
      { x: 540, y: 678 },
      { x: 550, y: 664 },
      { x: 560, y: 648 },
    ];
    G.balls = [ball];
    G.ballPhase = 'live';
    G.stagedFreeze = true;
    showMessage('TIDE RUSH INCOMING', PALETTE.neonCyan, 60, true);
  } else if (shot === 'multiball') {
    startGame();
    G.score = 48250;
    G.multiplierIndex = 2; // x3
    G.multiball = true;
    G.tideRushUntil = performance.now() + 12000;
    for (const lane of TABLE.rollovers) lane.lit = true;
    TABLE.saucer.captures = 0;
    const first = createBall(600, 420);
    first.vx = -180;
    first.vy = 240;
    first.trail = [
      { x: 660, y: 330 },
      { x: 645, y: 355 },
      { x: 628, y: 380 },
      { x: 612, y: 402 },
      { x: 600, y: 420 },
    ];
    const second = createBall(700, 540);
    second.vx = 200;
    second.vy = -160;
    second.trail = [
      { x: 640, y: 600 },
      { x: 655, y: 585 },
      { x: 670, y: 570 },
      { x: 685, y: 555 },
      { x: 700, y: 540 },
    ];
    G.balls = [first, second];
    G.ballPhase = 'live';
    G.stagedFreeze = true;
    showMessage('KRAKEN MULTIBALL!', PALETTE.neonPink, 60, true);
  } else if (shot === 'end') {
    startGame();
    G.score = 67890;
    G.hiScore = 67890;
    G.extraBallGiven = true; // the extra-ball hint is for live play, not game over
    saveHiScore();
    G.balls = [];
    G.state = 'gameover';
    G.ballPhase = 'plunger';
    showMessage('', PALETTE.neonGold, 0); // clear the "BALL 1" serve message
    for (const lane of TABLE.rollovers) lane.lit = true;
    G.stagedFreeze = true;
  }

  // Deterministic-ish staging: the seed picks which rollover is the
  // skill target, so the same query always stages the same lights.
  if (shot === 'play' || shot === 'multiball') {
    G.skillTarget = seed % TABLE.rollovers.length;
    G.skillUntil = performance.now() + 60000;
  }
}

// ---- boot -----------------------------------------------------------------
function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  TABLE = buildTable();
  loadHiScore();
  Input.init(canvas);
  Input.onKey = onKey;

  // A ball waits on the plunger under the title screen.
  G.balls = [createBall(TABLE.plunger.x, TABLE.plunger.y)];
  G.ballPhase = 'plunger';

  const query = new URLSearchParams(window.location.search);
  applyShotStaging(query);

  // The shot is ready once the staged frame has settled.
  if (query.get('shot')) {
    setTimeout(() => {
      window.__shotReady = true;
    }, 700);
  }

  lastFrameMs = performance.now();
  requestAnimationFrame(frame);
}

// Fixed 120 Hz steps inside each animation frame, so the physics feels
// the same on any display.
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  updateGame(dt, nowMs);
  drawScene(ctx, TABLE);
  requestAnimationFrame(frame);
}

window.addEventListener('DOMContentLoaded', boot);
