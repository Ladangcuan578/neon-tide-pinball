// Neon Tide Pinball — render.js
// Everything the player sees, drawn on one 1280x800 canvas with no image
// assets: the abyss background, the glowing table, the jellyfish bumpers,
// the ramps, the balls with their trails, the HUD panels and the title /
// pause / game-over overlays. System fonts only, so the game needs no
// network request at all.

function fmtScore(n) {
  return String(Math.floor(n)).padStart(6, '0');
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- background -----------------------------------------------------------
function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#03101d');
  grad.addColorStop(0.55, PALETTE.abyss);
  grad.addColorStop(1, '#02101c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Slow light rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = PALETTE.neonCyan;
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 260;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 210, VIEW_HEIGHT);
    ctx.lineTo(x + 60, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Drifting bubbles, placed by a fixed seed so the backdrop is stable.
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const bx = (i * 137.5) % VIEW_WIDTH;
    const by = (i * 211.3 + G.time * 12) % VIEW_HEIGHT;
    const br = 1.5 + ((i * 7) % 4);
    ctx.globalAlpha = 0.12 + ((i * 13) % 10) / 100;
    ctx.strokeStyle = PALETTE.neonCyan;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, VIEW_HEIGHT - by, br, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- the table ------------------------------------------------------------
function drawPlayfield(ctx, table) {
  // Playfield fill: the arch, the side walls and the bottom. The path
  // starts at the arch's right foot (922, 300) and walks the arch points
  // to the left foot, so the top edge is the curve itself, not a chord.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(TABLE_RIGHT, ARCH_CY);
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    ctx.lineTo(ARCH_CX + ARCH_R * Math.cos(a), ARCH_CY - ARCH_R * Math.sin(a));
  }
  ctx.lineTo(TABLE_LEFT, 620);
  ctx.lineTo(512, 700);
  ctx.lineTo(512, 752);
  ctx.lineTo(770, 752);
  ctx.lineTo(770, 700);
  ctx.lineTo(TABLE_RIGHT, 620);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 20, 0, 760);
  fill.addColorStop(0, '#0a3a52');
  fill.addColorStop(0.5, '#072a3d');
  fill.addColorStop(1, '#051e2d');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();

  // Neon frame: the arch and the walls, glowing.
  ctx.save();
  ctx.shadowColor = PALETTE.neonCyan;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = PALETTE.neonCyan;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(TABLE_RIGHT, ARCH_CY);
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    ctx.lineTo(ARCH_CX + ARCH_R * Math.cos(a), ARCH_CY - ARCH_R * Math.sin(a));
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(TABLE_LEFT, ARCH_CY);
  ctx.lineTo(TABLE_LEFT, 620);
  ctx.lineTo(512, 700);
  ctx.moveTo(TABLE_RIGHT, ARCH_CY);
  ctx.lineTo(TABLE_RIGHT, 620);
  ctx.lineTo(770, 700);
  ctx.stroke();
  // The plunger-lane separator and floor. The separator stops at y=210:
  // the gap above it is the gate the launched ball crosses into play.
  ctx.strokeStyle = PALETTE.neonTeal;
  ctx.shadowColor = PALETTE.neonTeal;
  ctx.beginPath();
  ctx.moveTo(LANE_X, 210);
  ctx.lineTo(LANE_X, LANE_FLOOR_Y);
  ctx.lineTo(TABLE_RIGHT, LANE_FLOOR_Y);
  ctx.stroke();
  ctx.restore();

  // Bottom apron with the game's name.
  ctx.save();
  roundRectPath(ctx, TABLE_LEFT, 754, TABLE_RIGHT - TABLE_LEFT, 38, 10);
  ctx.fillStyle = '#062033';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.font = '700 17px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N E O N   T I D E  •  DRAIN', (TABLE_LEFT + TABLE_RIGHT) / 2, 774);
  ctx.restore();
}

// ---- ramps ----------------------------------------------------------------
function drawRamps(ctx, table) {
  for (const ramp of table.ramps) {
    const pts = ramp.path;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Wide translucent tube, then a bright core line.
    ctx.globalAlpha = 0.10;
    ctx.strokeStyle = PALETTE.neonCyan;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = PALETTE.neonCyan;
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#bff6ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // The mouth: a glowing ring and the ramp's name.
    const pulse = 0.6 + 0.4 * Math.sin(G.time * 4);
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.4 * pulse;
    ctx.strokeStyle = PALETTE.neonGold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ramp.entry.x, ramp.entry.y, ramp.entry.r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.neonGold;
    ctx.font = '700 11px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ramp.name, ramp.entry.x, ramp.entry.y - ramp.entry.r - 8);
    ctx.restore();
  }
}

// ---- table features -------------------------------------------------------
function drawRollovers(ctx, table) {
  for (const lane of table.rollovers) {
    const lit = lane.lit || G.skillTarget >= 0 && table.rollovers[G.skillTarget] === lane;
    ctx.save();
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PALETTE.neonGold : '#0d2f42';
    ctx.shadowColor = lit ? PALETTE.neonGold : 'transparent';
    ctx.shadowBlur = lit ? 16 : 0;
    ctx.fill();
    ctx.strokeStyle = lit ? '#ffe9a8' : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = lit ? '#3a2a00' : PALETTE.dimText;
    ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, lane.x, lane.y + 1);
    ctx.restore();
  }
}

function drawBumpers(ctx, table) {
  for (const bumper of table.bumpers) {
    const flash = bumper.flash;
    ctx.save();
    ctx.translate(bumper.x, bumper.y);
    // Glow halo.
    ctx.globalAlpha = 0.35 + flash * 0.5;
    ctx.fillStyle = bumper.color;
    ctx.shadowColor = bumper.color;
    ctx.shadowBlur = 22 + flash * 26;
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Jellyfish dome.
    const dome = ctx.createRadialGradient(-6, -8, 2, 0, 0, bumper.r);
    dome.addColorStop(0, '#ffffff');
    dome.addColorStop(0.35, bumper.color);
    dome.addColorStop(1, '#0a2436');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    // Tentacles waving below the dome.
    ctx.strokeStyle = bumper.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    const wave = Math.sin(G.time * 3 + bumper.x) * 3;
    for (let t = -1; t <= 1; t++) {
      ctx.beginPath();
      ctx.moveTo(t * 9, bumper.r - 4);
      ctx.quadraticCurveTo(
        t * 9 + wave,
        bumper.r + 10,
        t * 9 - wave,
        bumper.r + 20,
      );
      ctx.stroke();
    }
    ctx.restore();
    if (flash > 0) {
      ctx.save();
      ctx.globalAlpha = flash;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bumper.x, bumper.y, bumper.r + 10 + (1 - flash) * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawDropTargets(ctx, table) {
  for (const target of table.dropTargets) {
    const sink = target.down ? 9 : 0;
    ctx.save();
    ctx.translate(target.x, target.y + sink);
    roundRectPath(ctx, -13, -8, 26, 16, 4);
    ctx.fillStyle = target.down ? '#12303f' : PALETTE.neonGold;
    ctx.shadowColor = target.down ? 'transparent' : PALETTE.neonGold;
    ctx.shadowBlur = target.down ? 0 : 12;
    ctx.fill();
    ctx.strokeStyle = target.down ? PALETTE.panelEdge : '#ffe9a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 11px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DROP TARGETS', 372, 432);
  ctx.restore();
}

function drawSpinner(ctx, table) {
  const s = table.spinner;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.strokeStyle = PALETTE.neonViolet;
  ctx.shadowColor = PALETTE.neonViolet;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 24);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.neonViolet;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSaucer(ctx, table) {
  const s = table.saucer;
  ctx.save();
  // The hole.
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.fillStyle = '#010a12';
  ctx.fill();
  ctx.strokeStyle = PALETTE.neonGold;
  ctx.shadowColor = PALETTE.neonGold;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 3;
  ctx.stroke();
  // A little chest inside.
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.neonGold;
  roundRectPath(ctx, s.x - 10, s.y - 4, 20, 12, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y - 4, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#3a2a00';
  ctx.fillRect(s.x - 2, s.y - 4, 4, 5);
  ctx.fillStyle = PALETTE.neonGold;
  ctx.font = '700 10px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TREASURE', s.x, s.y - s.r - 8);
  ctx.restore();
}

function drawSlingshots(ctx, table) {
  for (const sling of table.slingshots) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sling.tri[0].x, sling.tri[0].y);
    ctx.lineTo(sling.tri[1].x, sling.tri[1].y);
    ctx.lineTo(sling.tri[2].x, sling.tri[2].y);
    ctx.closePath();
    ctx.fillStyle = '#0c2f42';
    ctx.fill();
    ctx.strokeStyle = PALETTE.neonPink;
    ctx.shadowColor = PALETTE.neonPink;
    ctx.shadowBlur = 8 + sling.flash * 18;
    ctx.lineWidth = 3;
    ctx.stroke();
    // The kick face, brighter.
    ctx.beginPath();
    ctx.moveTo(sling.ax, sling.ay);
    ctx.lineTo(sling.bx, sling.by);
    ctx.strokeStyle = sling.flash > 0.4 ? '#ffffff' : PALETTE.neonPink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlippers(ctx, table) {
  for (const flipper of table.flippers) {
    const tip = flipperTip(flipper);
    const color =
      flipper.side === 'left' ? PALETTE.neonPink : PALETTE.neonCyan;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#0a2436';
    ctx.beginPath();
    ctx.arc(flipper.pivot.x, flipper.pivot.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlunger(ctx, table) {
  const p = table.plunger;
  const charge = G.plungerCharge;
  ctx.save();
  // Spring under the ball, compressing as the charge grows.
  ctx.strokeStyle = PALETTE.dimText;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const springTop = LANE_FLOOR_Y - 4;
  const springBottom = LANE_FLOOR_Y + 34 - charge * 16;
  let y = springTop;
  ctx.moveTo(p.x - 8, y);
  let side = 1;
  while (y < springBottom - 4) {
    y += 6;
    ctx.lineTo(p.x + side * 8, y);
    side = -side;
  }
  ctx.lineTo(p.x, springBottom);
  ctx.stroke();
  // Charge meter on the right of the lane.
  roundRectPath(ctx, TABLE_RIGHT + 6, 640, 12, 80, 6);
  ctx.fillStyle = '#0a2436';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (charge > 0) {
    ctx.fillStyle = charge > 0.66 ? PALETTE.neonPink : PALETTE.neonGold;
    const h = 78 * charge;
    ctx.fillRect(TABLE_RIGHT + 7, 640 + 79 - h, 10, h);
  }
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 10px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', TABLE_RIGHT + 12, 632);
  ctx.restore();
}

// ---- balls, particles, popups ---------------------------------------------
function drawBall(ctx, ball) {
  // Motion trail.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = (i / ball.trail.length) * 0.35;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.neonCyan;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_RADIUS * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = PALETTE.neonCyan;
  ctx.shadowBlur = 16;
  const grad = ctx.createRadialGradient(
    ball.x - 4,
    ball.y - 5,
    1,
    ball.x,
    ball.y,
    BALL_RADIUS + 1,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, PALETTE.ball);
  grad.addColorStop(1, '#37b6d6');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx) {
  for (const p of G.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloaters(ctx) {
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = '700 18px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 8;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// ---- HUD ------------------------------------------------------------------
function drawLeftHud(ctx) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = PALETTE.neonCyan;
  ctx.shadowColor = PALETTE.neonCyan;
  ctx.shadowBlur = 14;
  ctx.font = '800 40px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('NEON TIDE', 28, 62);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.neonPink;
  ctx.font = '700 14px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('B I O L U M I N E S C E N T   P I N B A L L', 30, 88);

  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('SCORE', 30, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 52px system-ui, "Segoe UI", monospace';
  ctx.shadowColor = PALETTE.neonCyan;
  ctx.shadowBlur = 10;
  ctx.fillText(fmtScore(G.score), 28, 200);
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('HI-SCORE', 30, 240);
  ctx.fillStyle = PALETTE.neonGold;
  ctx.font = '700 30px system-ui, "Segoe UI", monospace';
  ctx.fillText(fmtScore(Math.max(G.hiScore, G.score)), 30, 274);

  // Balls left, as little ball icons.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('BALLS', 30, 322);
  for (let i = 0; i < Math.max(0, G.ballsLeft); i++) {
    ctx.save();
    ctx.fillStyle = PALETTE.ball;
    ctx.shadowColor = PALETTE.neonCyan;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(42 + i * 30, 348, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (G.balls.length > 0) {
    ctx.fillStyle = PALETTE.neonTeal;
    ctx.font = '700 14px system-ui, "Segoe UI", sans-serif';
    ctx.fillText(`IN PLAY: ${G.balls.length}`, 150, 354);
  }

  // Multiplier.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('MULTIPLIER', 30, 408);
  ctx.fillStyle = currentMultiplier() > 1 ? PALETTE.neonPink : PALETTE.text;
  ctx.font = '800 44px system-ui, "Segoe UI", sans-serif';
  ctx.shadowColor = PALETTE.neonPink;
  ctx.shadowBlur = currentMultiplier() > 1 ? 12 : 0;
  ctx.fillText('x' + currentMultiplier(), 30, 452);
  ctx.shadowBlur = 0;

  // TIDE RUSH timer bar.
  if (tideRushActive(performance.now())) {
    const left = Math.max(0, (G.tideRushUntil - performance.now()) / 1000);
    ctx.fillStyle = PALETTE.neonPink;
    ctx.font = '800 20px system-ui, "Segoe UI", sans-serif';
    ctx.fillText('TIDE RUSH!', 30, 500);
    roundRectPath(ctx, 30, 512, 220, 14, 7);
    ctx.fillStyle = '#12303f';
    ctx.fill();
    ctx.fillStyle = PALETTE.neonPink;
    roundRectPath(ctx, 30, 512, 220 * (left / TIDE_RUSH_SECONDS), 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '700 13px system-ui, "Segoe UI", sans-serif';
    ctx.fillText(left.toFixed(0) + 's of double points', 30, 548);
  } else if (G.score >= SCORE.extraBallAt && !G.extraBallGiven) {
    ctx.fillStyle = PALETTE.neonGold;
    ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
    ctx.fillText('EXTRA BALL AT 50,000', 30, 500);
  }

  // Mini rules, bottom left.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '13px system-ui, "Segoe UI", sans-serif';
  const rules = [
    'T-I-D-E lanes: +5,000 and TIDE RUSH',
    'Treasure x3: KRAKEN MULTIBALL',
    'Ramps chain the multiplier up to x5',
    'Skill shot: land the lit lane off the launch',
  ];
  rules.forEach((line, i) => ctx.fillText(line, 30, 640 + i * 22));
  ctx.restore();
}

function drawRightHud(ctx, table) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Mute button.
  roundRectPath(ctx, MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 8);
  ctx.fillStyle = '#0a2f45';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(G.muted ? 'SOUND: OFF' : 'SOUND: ON', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 23);
  ctx.textAlign = 'left';

  // TIDE letters, big and readable.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('SPELL T-I-D-E', 960, 92);
  table.rollovers.forEach((lane, i) => {
    const x = 972 + i * 62;
    const y = 132;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? PALETTE.neonGold : '#0d2f42';
    ctx.shadowColor = lane.lit ? PALETTE.neonGold : 'transparent';
    ctx.shadowBlur = lane.lit ? 16 : 0;
    ctx.fill();
    ctx.strokeStyle = lane.lit ? '#ffe9a8' : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = lane.lit ? '#3a2a00' : PALETTE.dimText;
    ctx.font = '800 22px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, x, y + 1);
    ctx.restore();
  });

  // Treasure chest progress.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('TREASURE CHEST', 960, 200);
  for (let i = 0; i < SAUCER_CAPTURES_FOR_MULTIBALL; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(974 + i * 34, 226, 11, 0, Math.PI * 2);
    const got = i < table.saucer.captures;
    ctx.fillStyle = got ? PALETTE.neonGold : '#0d2f42';
    ctx.shadowColor = got ? PALETTE.neonGold : 'transparent';
    ctx.shadowBlur = got ? 12 : 0;
    ctx.fill();
    ctx.strokeStyle = PALETTE.neonGold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '13px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('3 captures = KRAKEN MULTIBALL', 960, 258);

  // Ramp chain.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('RAMP CHAIN', 960, 306);
  ctx.fillStyle = G.rampChain > 0 ? PALETTE.neonTeal : PALETTE.dimText;
  ctx.font = '700 20px system-ui, "Segoe UI", sans-serif';
  ctx.fillText(
    G.rampChain > 0 ? `${G.rampChain} in a row — next ramp x${currentMultiplier()}` : 'no chain yet',
    960,
    334,
  );

  // Controls.
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('CONTROLS', 960, 396);
  ctx.font = '14px system-ui, "Segoe UI", sans-serif';
  const controls = [
    'Z / Left Shift — left flipper',
    '/ / M / Right Shift — right flipper',
    'Space — hold to charge, release to launch',
    'Left / Right — nudge (3 fast = TILT)',
    'P — pause    Q — mute',
    'Mouse: click left / right half to flip',
  ];
  controls.forEach((line, i) => ctx.fillText(line, 960, 424 + i * 24));

  // The mode message, when one is live. Kept small so long messages
  // (KRAKEN MULTIBALL!) stay inside the panel.
  if (G.message && performance.now() < G.messageUntil) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = G.messageColor;
    ctx.shadowColor = G.messageColor;
    ctx.shadowBlur = 18;
    ctx.font = '800 24px system-ui, "Segoe UI", sans-serif';
    ctx.fillText(G.message, 1110, 600);
    ctx.restore();
  }
  ctx.restore();
}

// ---- overlays -------------------------------------------------------------
function drawCenterMessage(ctx) {
  if (!G.message || !G.messageBig || performance.now() >= G.messageUntil) return;
  if (G.state !== 'playing') return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = G.messageColor;
  ctx.shadowColor = G.messageColor;
  ctx.shadowBlur = 22;
  ctx.font = '800 34px system-ui, "Segoe UI", sans-serif';
  ctx.fillText(G.message, (TABLE_LEFT + TABLE_RIGHT) / 2, 250);
  ctx.restore();
}

function drawTitleOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 12, 22, 0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.shadowColor = PALETTE.neonCyan;
  ctx.shadowBlur = 30;
  ctx.font = '800 84px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('NEON TIDE', VIEW_WIDTH / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.neonPink;
  ctx.font = '700 26px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('A BIOLUMINESCENT PINBALL', VIEW_WIDTH / 2, 348);
  ctx.fillStyle = PALETTE.text;
  // Staged screenshots never blink: the prompt must be in the picture.
  const blink = G.stagedFreeze || Math.sin(G.time * 4) > -0.2;
  if (blink) {
    ctx.font = '800 30px system-ui, "Segoe UI", sans-serif';
    ctx.fillText('PRESS SPACE TO PLAY', VIEW_WIDTH / 2, 430);
  }
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '16px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('Z / Shift — left flipper      / / M / Shift — right flipper      Space — launch', VIEW_WIDTH / 2, 490);
  ctx.fillText('Spell T-I-D-E, chain the ramps, crack the Treasure Chest for the Kraken.', VIEW_WIDTH / 2, 520);
  if (G.hiScore > 0) {
    ctx.fillStyle = PALETTE.neonGold;
    ctx.font = '700 20px system-ui, "Segoe UI", sans-serif';
    ctx.fillText('HI-SCORE  ' + fmtScore(G.hiScore), VIEW_WIDTH / 2, 566);
  }
  ctx.restore();
}

function drawPausedOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 12, 22, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 56px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 380);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '20px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('Press P to resume', VIEW_WIDTH / 2, 430);
  ctx.restore();
}

function drawGameOverOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 12, 22, 0.68)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.neonPink;
  ctx.shadowColor = PALETTE.neonPink;
  ctx.shadowBlur = 24;
  ctx.font = '800 64px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 360);
  ctx.fillStyle = PALETTE.neonGold;
  ctx.font = '800 56px system-ui, "Segoe UI", monospace';
  ctx.fillText(fmtScore(G.score), VIEW_WIDTH / 2, 424);
  ctx.fillStyle = G.score >= G.hiScore && G.score > 0 ? PALETTE.neonPink : PALETTE.dimText;
  ctx.font = '700 22px system-ui, "Segoe UI", sans-serif';
  ctx.fillText(
    G.score >= G.hiScore && G.score > 0
      ? 'NEW HI-SCORE!'
      : 'HI-SCORE  ' + fmtScore(G.hiScore),
    VIEW_WIDTH / 2,
    470,
  );
  ctx.fillStyle = PALETTE.text;
  // Staged screenshots never blink: the prompt must be in the picture.
  const blink = G.stagedFreeze || Math.sin(G.time * 4) > -0.2;
  if (blink) {
    ctx.font = '800 26px system-ui, "Segoe UI", sans-serif';
    ctx.fillText('PRESS SPACE TO PLAY AGAIN', VIEW_WIDTH / 2, 540);
  }
  ctx.restore();
}

// ---- the whole frame ------------------------------------------------------
function drawScene(ctx, table) {
  drawBackground(ctx);
  drawPlayfield(ctx, table);
  drawRamps(ctx, table);
  drawRollovers(ctx, table);
  drawBumpers(ctx, table);
  drawDropTargets(ctx, table);
  drawSpinner(ctx, table);
  drawSaucer(ctx, table);
  drawSlingshots(ctx, table);
  drawPlunger(ctx, table);
  drawFlippers(ctx, table);
  for (const ball of G.balls) drawBall(ctx, ball);
  drawParticles(ctx);
  drawFloaters(ctx);
  drawLeftHud(ctx);
  drawRightHud(ctx, table);
  drawCenterMessage(ctx);

  // Table flash on big events.
  if (G.flash > 0) {
    ctx.save();
    ctx.globalAlpha = G.flash * 0.18;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.restore();
  }

  if (G.state === 'title') drawTitleOverlay(ctx);
  else if (G.state === 'paused') drawPausedOverlay(ctx);
  else if (G.state === 'gameover') drawGameOverOverlay(ctx);
}
