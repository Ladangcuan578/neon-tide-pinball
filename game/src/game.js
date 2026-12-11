// Neon Tide Pinball — game.js
// The state machine and the rules: starting a game, launching the ball,
// scoring with the multiplier and TIDE RUSH, the Treasure Chest and the
// Kraken multiball, drains, extra ball, TILT and the hi-score. Physics
// events arrive here through `handleTableEvent`; physics never scores.

let TABLE = null; // built by main.js and handed to startGame

function loadHiScore() {
  try {
    const saved = window.localStorage.getItem('neonTideHiScore');
    G.hiScore = saved ? parseInt(saved, 10) || 0 : 0;
  } catch (e) {
    G.hiScore = 0; // the game plays fine with no storage at all
  }
}

function saveHiScore() {
  try {
    window.localStorage.setItem('neonTideHiScore', String(G.hiScore));
  } catch (e) {
    // Ignore storage failures.
  }
}

// ---- scoring --------------------------------------------------------------
function addScore(base, x, y, label) {
  let points = base * currentMultiplier();
  if (tideRushActive(performance.now())) points *= 2;
  if (G.multiball && label === 'bumper') points *= 2;
  G.score += points;
  if (x !== undefined) {
    G.floaters.push({
      x: x,
      y: y,
      text: '+' + points,
      color: PALETTE.neonGold,
      life: 0.9,
      maxLife: 0.9,
    });
  }
  if (!G.extraBallGiven && G.score >= SCORE.extraBallAt) {
    G.extraBallGiven = true;
    G.ballsLeft += 1;
    showMessage('EXTRA BALL!', PALETTE.neonGold, 2.5, true);
    AudioEngine.extraBall();
  }
  if (G.score > G.hiScore) {
    G.hiScore = G.score;
    saveHiScore();
  }
  return points;
}

function spawnParticles(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    if (G.particles.length > 140) return;
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 160) * (0.4 + Math.random() * 0.8);
    G.particles.push({
      x: x,
      y: y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color: color,
      size: 2 + Math.random() * 3,
    });
  }
}

// ---- game flow ------------------------------------------------------------
function resetTableFeatures() {
  for (const lane of TABLE.rollovers) {
    lane.lit = false;
    lane.touched = false;
  }
  for (const target of TABLE.dropTargets) target.down = false;
  TABLE.saucer.captures = 0;
  for (const bumper of TABLE.bumpers) bumper.flash = 0;
  for (const sling of TABLE.slingshots) sling.flash = 0;
}

function startGame() {
  G.stagedFreeze = false; // a real game always unfreezes staged shots
  G.score = 0;
  G.ballsLeft = BALLS_PER_GAME;
  G.multiplierIndex = 0;
  G.rampChain = 0;
  G.rampChainUntil = 0;
  G.tideRushUntil = 0;
  G.skillTarget = -1;
  G.skillUntil = 0;
  G.saucerCaptures = 0;
  G.extraBallGiven = false;
  G.multiball = false;
  G.tiltUntil = 0;
  G.nudges = [];
  G.particles = [];
  G.floaters = [];
  G.plungerCharge = 0;
  G.plungerCharging = false;
  resetTableFeatures();
  G.state = 'playing';
  serveNewBall();
}

function serveNewBall() {
  G.balls = [createBall(TABLE.plunger.x, TABLE.plunger.y)];
  G.ballPhase = 'plunger';
  G.plungerCharge = 0;
  G.plungerCharging = false;
  G.skillTarget = -1;
  showMessage('BALL ' + (BALLS_PER_GAME - G.ballsLeft + 1), PALETTE.neonCyan, 1.4);
}

function launchBall() {
  if (G.ballPhase !== 'plunger' || G.balls.length === 0) return;
  const ball = G.balls[0];
  const power = Math.max(0.15, G.plungerCharge);
  // A medium pull already clears the arch; a full pull sends the ball
  // over the top with speed to spare.
  ball.vy = -(900 + 700 * power);
  ball.vx = 0;
  G.ballPhase = 'live';
  G.plungerCharge = 0;
  G.plungerCharging = false;
  // The skill shot: one rollover lane is lit for the next four seconds.
  G.skillTarget = Math.floor(Math.random() * TABLE.rollovers.length);
  G.skillUntil = performance.now() + 4000;
  AudioEngine.launch();
  showMessage('SKILL SHOT: land the lit lane!', PALETTE.neonGold, 2.2);
}

function drainBall(ball) {
  const index = G.balls.indexOf(ball);
  if (index !== -1) G.balls.splice(index, 1);
  AudioEngine.drain();
  spawnParticles(ball.x, DRAIN_Y - 10, PALETTE.neonPink, 10, 120);
  if (G.balls.length > 0) {
    // Multiball continues with the balls that are left.
    if (G.balls.length === 1) G.multiball = false;
    return;
  }
  G.ballPhase = 'plunger';
  G.ballsLeft -= 1;
  if (G.ballsLeft > 0) {
    showMessage('BALL DRAINED', PALETTE.danger, 1.6);
    serveNewBall();
  } else {
    G.state = 'gameover';
    if (G.score > 0 && G.score >= G.hiScore) saveHiScore();
    showMessage('', PALETTE.neonGold, 0);
  }
}

// ---- physics events -------------------------------------------------------
function handleTableEvent(type, data) {
  const now = performance.now();
  if (type === 'bumper') {
    addScore(SCORE.bumper, data.bumper.x, data.bumper.y - 34, 'bumper');
    spawnParticles(data.bumper.x, data.bumper.y, data.bumper.color, 8, 180);
    AudioEngine.bumper();
  } else if (type === 'slingshot') {
    const sling = data.sling;
    addScore(SCORE.slingshot, sling.ax, sling.ay - 20, 'slingshot');
    AudioEngine.slingshot();
    // The sling fires the ball down toward its flipper, harder than the
    // bounce alone: the kick direction is part of the table definition.
    const ball = data.ball;
    if (ball) {
      const speed = Math.max(520, Math.hypot(ball.vx, ball.vy) * 1.05);
      const wobble = ((ball.x - sling.ax) / 120) * 0.2;
      ball.vx = (sling.kickX + wobble) * speed;
      ball.vy = sling.kickY * speed;
    }
  } else if (type === 'dropTarget') {
    addScore(SCORE.dropTarget, data.target.x + 24, data.target.y, 'target');
    spawnParticles(data.target.x, data.target.y, PALETTE.neonGold, 6, 140);
    AudioEngine.dropTarget();
    if (TABLE.dropTargets.every((t) => t.down)) {
      addScore(SCORE.dropBankBonus, 430, 500, 'bank');
      showMessage('BANK CLEARED! +' + SCORE.dropBankBonus, PALETTE.neonGold, 2, true);
      setTimeout(() => {
        for (const t of TABLE.dropTargets) t.down = false;
      }, 1200);
    }
  } else if (type === 'rollover') {
    const lane = data.lane;
    const wasLit = lane.lit;
    lane.lit = true;
    if (G.skillTarget === data.index && now < G.skillUntil) {
      addScore(SCORE.skillShot, lane.x, lane.y + 30, 'skill');
      showMessage('SKILL SHOT! +' + SCORE.skillShot, PALETTE.neonGold, 2.2, true);
      G.skillTarget = -1;
      AudioEngine.tideRush();
    } else if (!wasLit) {
      addScore(SCORE.rollover, lane.x, lane.y + 30, 'rollover');
      AudioEngine.rollover();
    }
    if (TABLE.rollovers.every((l) => l.lit)) {
      completeTide();
    }
  } else if (type === 'spinner') {
    addScore(SCORE.spinner, TABLE.spinner.x, TABLE.spinner.y - 36, 'spinner');
    AudioEngine.spinner();
  } else if (type === 'saucer') {
    captureInSaucer(data.ball);
  } else if (type === 'rampEnter') {
    startRampRide(data.ramp, data.ball);
  }
}

function completeTide() {
  addScore(SCORE.tideComplete, 641, 200, 'tide');
  if (G.multiplierIndex < MULTIPLIERS.length - 1) G.multiplierIndex++;
  G.tideRushUntil = performance.now() + TIDE_RUSH_SECONDS * 1000;
  G.flash = 1;
  showMessage('TIDE RUSH!  2x POINTS FOR 20s', PALETTE.neonPink, 2.5, true);
  AudioEngine.tideRush();
  spawnParticles(641, 150, PALETTE.neonGold, 24, 260);
  setTimeout(() => {
    for (const lane of TABLE.rollovers) lane.lit = false;
  }, TIDE_RUSH_SECONDS * 1000);
}

function captureInSaucer(ball) {
  if (G.ballPhase === 'saucer') return;
  // The ball is immune for a moment after a kick-out, so the saucer
  // cannot swallow the same ball twice in a row.
  if (performance.now() < G.saucerImmuneUntil) return;
  G.ballPhase = 'saucer';
  G.saucerBall = ball;
  G.saucerHoldUntil = performance.now() + 900;
  ball.vx = 0;
  ball.vy = 0;
  TABLE.saucer.captures++;
  G.saucerCaptures = TABLE.saucer.captures;
  addScore(SCORE.saucer, TABLE.saucer.x, TABLE.saucer.y - 34, 'saucer');
  AudioEngine.saucer();
  if (TABLE.saucer.captures >= SAUCER_CAPTURES_FOR_MULTIBALL) {
    TABLE.saucer.captures = 0;
    G.saucerCaptures = 0;
    startMultiball();
  } else {
    showMessage('TREASURE! ' + TABLE.saucer.captures + ' / 3', PALETTE.neonGold, 1.6);
  }
}

function releaseFromSaucer() {
  const ball = G.saucerBall;
  if (!ball) return;
  ball.x = TABLE.saucer.x;
  ball.y = TABLE.saucer.y;
  ball.vx = -360;
  ball.vy = -320;
  G.saucerImmuneUntil = performance.now() + 1500;
  G.saucerBall = null;
  G.ballPhase = 'live';
}

function startMultiball() {
  G.multiball = true;
  addScore(SCORE.multiballBonus, 641, 300, 'multiball');
  G.flash = 1;
  showMessage('KRAKEN MULTIBALL!', PALETTE.neonPink, 3, true);
  AudioEngine.multiball();
  spawnParticles(641, 300, PALETTE.neonPink, 30, 300);
  // A second ball drops in from the top while the captured one is kicked out.
  const extra = createBall(641, 180);
  extra.vx = 160;
  extra.vy = 60;
  G.balls.push(extra);
}

function startRampRide(ramp, ball) {
  if (G.ballPhase === 'ramp') return;
  G.ballPhase = 'ramp';
  G.rampBall = ball;
  G.rampPath = ramp;
  G.rampTravelled = 0;
  ball.vx = 0;
  ball.vy = 0;
  // Chained ramps climb the multiplier and pay more each time.
  const now = performance.now();
  if (now < G.rampChainUntil) G.rampChain++;
  else G.rampChain = 1;
  G.rampChainUntil = now + 8000;
  const rampPoints = Math.min(
    SCORE.rampCap,
    SCORE.ramp + SCORE.rampStep * (G.rampChain - 1),
  );
  if (G.rampChain >= 2 && G.multiplierIndex < MULTIPLIERS.length - 1) {
    G.multiplierIndex++;
  }
  addScore(rampPoints, ramp.entry.x, ramp.entry.y - 26, 'ramp');
  showMessage(ramp.name + '! +' + rampPoints, PALETTE.neonCyan, 1.6);
  AudioEngine.ramp();
}

function finishRampRide() {
  const ball = G.rampBall;
  const ramp = G.rampPath;
  if (!ball || !ramp) return;
  ball.vx = ramp.exitVx;
  ball.vy = ramp.exitVy;
  G.rampBall = null;
  G.rampPath = null;
  G.ballPhase = 'live';
}

// ---- nudge and tilt -------------------------------------------------------
function nudge(direction) {
  const now = performance.now();
  if (G.state !== 'playing' || G.ballPhase !== 'live') return;
  if (now < G.tiltUntil) return;
  G.nudges = G.nudges.filter((t) => now - t < 1500);
  G.nudges.push(now);
  if (G.nudges.length >= 3) {
    G.tiltUntil = now + 2000;
    G.nudges = [];
    showMessage('TILT! FLIPPERS DEAD', PALETTE.danger, 2, true);
    AudioEngine.tilt();
    return;
  }
  for (const ball of G.balls) ball.vx += direction * 150;
}

// ---- per-frame update -----------------------------------------------------
function updateGame(dt, nowMs) {
  G.time += dt;

  // Flash and feature lights decay.
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.6);
  for (const bumper of TABLE.bumpers) {
    if (bumper.flash > 0) bumper.flash = Math.max(0, bumper.flash - dt * 3);
  }
  for (const sling of TABLE.slingshots) {
    if (sling.flash > 0) sling.flash = Math.max(0, sling.flash - dt * 3);
  }
  TABLE.spinner.angle += TABLE.spinner.spin * dt;
  TABLE.spinner.spin *= Math.pow(0.4, dt);
  if (Math.abs(TABLE.spinner.spin) < 0.05) TABLE.spinner.spin = 0;

  // Particles and floating score popups.
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    p.life -= dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (let i = G.floaters.length - 1; i >= 0; i--) {
    const f = G.floaters[i];
    f.y -= 42 * dt;
    f.life -= dt;
    if (f.life <= 0) G.floaters.splice(i, 1);
  }

  if (G.state !== 'playing') return;
  if (G.stagedFreeze) return;

  // Flippers swing toward their target angle.
  const tilted = nowMs < G.tiltUntil;
  for (const flipper of TABLE.flippers) {
    const wantUp =
      !tilted &&
      (flipper.side === 'left' ? Input.leftFlipper : Input.rightFlipper);
    const target = wantUp ? flipper.up : flipper.rest;
    const prev = flipper.angle;
    const speed = wantUp ? FLIPPER_SWING_SPEED : FLIPPER_RETURN_SPEED;
    const step = speed * dt;
    if (Math.abs(target - flipper.angle) <= step) flipper.angle = target;
    else flipper.angle += Math.sign(target - flipper.angle) * step;
    flipper.omega = (flipper.angle - prev) / dt;
  }

  // The plunger charges while Space is held.
  if (G.ballPhase === 'plunger') {
    if (G.plungerCharging) {
      G.plungerCharge = Math.min(1, G.plungerCharge + dt / 1.1);
    }
    if (G.balls.length > 0) {
      const ball = G.balls[0];
      ball.x = TABLE.plunger.x;
      ball.y = TABLE.plunger.y;
      ball.vx = 0;
      ball.vy = 0;
    }
    return;
  }

  if (G.ballPhase === 'saucer') {
    const ball = G.saucerBall;
    if (ball) {
      ball.x += (TABLE.saucer.x - ball.x) * Math.min(1, dt * 10);
      ball.y += (TABLE.saucer.y - ball.y) * Math.min(1, dt * 10);
    }
    if (nowMs >= G.saucerHoldUntil) releaseFromSaucer();
    return;
  }

  if (G.ballPhase === 'ramp') {
    const ball = G.rampBall;
    const ramp = G.rampPath;
    if (ball && ramp) {
      G.rampTravelled += G.rampSpeed * dt;
      const total = polylineLength(ramp.path);
      const pos = pointAlongPolyline(ramp.path, G.rampTravelled);
      ball.x = pos.x;
      ball.y = pos.y;
      ball.trail.push({ x: pos.x, y: pos.y });
      if (ball.trail.length > 14) ball.trail.shift();
      if (pos.done || G.rampTravelled >= total) finishRampRide();
    }
    return;
  }

  // Live balls: fixed-substep physics, then drain and stuck checks.
  // Three substeps per frame keep a full-speed ball from jumping over a
  // wall between two collision checks.
  const steps = 3;
  const sub = dt / steps;
  for (let s = 0; s < steps; s++) {
    for (let i = G.balls.length - 1; i >= 0; i--) {
      const ball = G.balls[i];
      stepBall(ball, sub, TABLE, handleTableEvent);
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 14) ball.trail.shift();
      if (ball.y > DRAIN_Y) {
        drainBall(ball);
      }
    }
  }

  // A ball that falls back into the plunger lane comes to rest on the
  // plunger, ready to launch again — a weak launch never soft-locks.
  if (G.ballPhase === 'live' && G.balls.length === 1) {
    const only = G.balls[0];
    if (
      only.x > LANE_X &&
      only.y > 640 &&
      Math.hypot(only.vx, only.vy) < 30
    ) {
      only.x = TABLE.plunger.x;
      only.y = TABLE.plunger.y;
      only.vx = 0;
      only.vy = 0;
      G.ballPhase = 'plunger';
      G.plungerCharge = 0;
    }
  }

  // Ball-stuck rescue: a nearly still ball outside the plunger, saucer
  // and ramp gets a small random nudge so the game never stalls.
  for (const ball of G.balls) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 9) {
      ball.stuckTime += dt;
      if (ball.stuckTime > 4) {
        ball.stuckTime = 0;
        ball.vx = (Math.random() - 0.5) * 320;
        ball.vy = -220 - Math.random() * 120;
      }
    } else {
      ball.stuckTime = 0;
    }
  }
}
