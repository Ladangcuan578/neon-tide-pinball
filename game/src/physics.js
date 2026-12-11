// Neon Tide Pinball — physics.js
// The whole physics engine, written from scratch: a circle ball, gravity,
// segment walls, circle bumpers, flippers as rotating segments, and the
// sensor checks (rollovers, spinner, saucer, ramp mouths) that report
// events back to game.js instead of scoring themselves.
//
// Units are canvas units; time is seconds. The step is fixed at 1/120 s
// so the ball never tunnels through a wall at full speed.

// ---- ball -----------------------------------------------------------------
function createBall(x, y) {
  return {
    x: x,
    y: y,
    vx: 0,
    vy: 0,
    r: BALL_RADIUS,
    trail: [], // recent positions, for the motion trail
    stuckTime: 0,
  };
}

function clampBallSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL_MAX_SPEED) {
    ball.vx = (ball.vx / speed) * BALL_MAX_SPEED;
    ball.vy = (ball.vy / speed) * BALL_MAX_SPEED;
  }
}

function integrateBall(ball, dt) {
  ball.vy += GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  clampBallSpeed(ball);
}

// ---- segment helpers ------------------------------------------------------
function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, y: ay + dy * t, t: t };
}

// Push the ball out of a wall segment and bounce it. `surface` is the
// velocity of the wall at the contact point (zero for a still wall, the
// flipper's swing for a flipper). Returns the impact speed along the
// normal, or 0 when there was no contact.
function collideBallSegment(ball, ax, ay, bx, by, restitution, surface) {
  const near = closestPointOnSegment(ball.x, ball.y, ax, ay, bx, by);
  let nx = ball.x - near.x;
  let ny = ball.y - near.y;
  let dist = Math.hypot(nx, ny);
  if (dist >= ball.r) return 0;
  if (dist < 0.0001) {
    nx = 0;
    ny = -1;
    dist = 1;
  }
  nx /= dist;
  ny /= dist;
  // Push the ball out so it rests exactly on the wall.
  ball.x = near.x + nx * ball.r;
  ball.y = near.y + ny * ball.r;
  const svx = surface ? surface.vx : 0;
  const svy = surface ? surface.vy : 0;
  const relVx = ball.vx - svx;
  const relVy = ball.vy - svy;
  const closing = relVx * nx + relVy * ny;
  if (closing >= 0) return 0; // already moving away
  const bounce = -closing * (1 + restitution);
  ball.vx += bounce * nx;
  ball.vy += bounce * ny;
  return -closing;
}

// Circle obstacle (a bumper or a post): bounce the ball off it. Returns
// the impact speed, or 0 when there was no contact.
function collideBallCircle(ball, cx, cy, radius, restitution) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  let dist = Math.hypot(nx, ny);
  const touch = ball.r + radius;
  if (dist >= touch) return 0;
  if (dist < 0.0001) {
    nx = 0;
    ny = -1;
    dist = 1;
  }
  nx /= dist;
  ny /= dist;
  ball.x = cx + nx * touch;
  ball.y = cy + ny * touch;
  const closing = ball.vx * nx + ball.vy * ny;
  if (closing >= 0) return 0;
  const bounce = -closing * (1 + restitution);
  ball.vx += bounce * nx;
  ball.vy += bounce * ny;
  return -closing;
}

// ---- flippers -------------------------------------------------------------
// A flipper is a segment from its pivot, at its current angle. The tip
// point and the surface velocity at any point on it come from the angle
// and the angular velocity, so a snapping flipper really throws the ball.
function flipperTip(flipper) {
  return {
    x: flipper.pivot.x + Math.cos(flipper.angle) * FLIPPER_LENGTH,
    y: flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER_LENGTH,
  };
}

function flipperSurfaceVelocity(flipper, px, py) {
  const rx = px - flipper.pivot.x;
  const ry = py - flipper.pivot.y;
  // v = omega x r, in y-down canvas coordinates.
  return { vx: -flipper.omega * ry, vy: flipper.omega * rx };
}

function collideBallFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const near = closestPointOnSegment(
    ball.x,
    ball.y,
    flipper.pivot.x,
    flipper.pivot.y,
    tip.x,
    tip.y,
  );
  const surface = flipperSurfaceVelocity(flipper, near.x, near.y);
  return collideBallSegment(
    ball,
    flipper.pivot.x,
    flipper.pivot.y,
    tip.x,
    tip.y,
    FLIPPER_BOUNCE,
    surface,
  );
}

// ---- one physics step -----------------------------------------------------
// Moves one ball and resolves it against the whole table. Every scoring
// event is reported through `emit(type, data)` so game.js can score it;
// physics itself never touches the score.
function stepBall(ball, dt, table, emit) {
  integrateBall(ball, dt);

  for (const wall of table.walls) {
    collideBallSegment(ball, wall.ax, wall.ay, wall.bx, wall.by, WALL_BOUNCE, null);
  }

  // Arch guard: the ball must stay inside the top circle. A very fast
  // ball can cross a thin arch segment between two substeps and then be
  // resolved to the wrong side of the line; the radial check below has no
  // such failure, because it always pushes the ball back toward the
  // centre of the arch. It only applies above the arch's centre line.
  if (ball.y < ARCH_CY) {
    const dx = ball.x - ARCH_CX;
    const dy = ball.y - ARCH_CY;
    const dist = Math.hypot(dx, dy);
    const limit = ARCH_R - ball.r;
    if (dist > limit) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = ARCH_CX + nx * limit;
      ball.y = ARCH_CY + ny * limit;
      const closing = ball.vx * nx + ball.vy * ny;
      if (closing > 0) {
        ball.vx -= (1 + WALL_BOUNCE) * closing * nx;
        ball.vy -= (1 + WALL_BOUNCE) * closing * ny;
      }
    }
  }

  for (const bumper of table.bumpers) {
    const impact = collideBallCircle(ball, bumper.x, bumper.y, bumper.r, 0.2);
    if (impact > 0) {
      // A jellyfish bumper kicks the ball away hard, faster than it came in.
      const nx = (ball.x - bumper.x) / Math.max(1, Math.hypot(ball.x - bumper.x, ball.y - bumper.y));
      const ny = (ball.y - bumper.y) / Math.max(1, Math.hypot(ball.x - bumper.x, ball.y - bumper.y));
      const kick = Math.max(620, Math.hypot(ball.vx, ball.vy) * 0.9);
      ball.vx = nx * kick;
      ball.vy = ny * kick;
      bumper.flash = 1;
      emit('bumper', { bumper: bumper, impact: impact });
    }
  }

  for (const sling of table.slingshots) {
    const hit = collideBallSegment(
      ball,
      sling.ax,
      sling.ay,
      sling.bx,
      sling.by,
      0.3,
      null,
    );
    if (hit > 0) {
      sling.flash = 1;
      emit('slingshot', { sling: sling, ball: ball });
    }
  }

  for (const target of table.dropTargets) {
    if (target.down) continue;
    const impact = collideBallCircle(ball, target.x, target.y, target.r, 0.45);
    if (impact > 0) {
      target.down = true;
      emit('dropTarget', { target: target });
    }
  }

  for (const flipper of table.flippers) {
    collideBallFlipper(ball, flipper);
  }

  // Sensors: rollovers, spinner, saucer and ramp mouths never block the
  // ball, they only notice it passing.
  for (let i = 0; i < table.rollovers.length; i++) {
    const lane = table.rollovers[i];
    const d = Math.hypot(ball.x - lane.x, ball.y - lane.y);
    if (d < lane.r + ball.r && !lane.touched) {
      lane.touched = true;
      emit('rollover', { index: i, lane: lane });
    } else if (d >= lane.r + ball.r + 6) {
      lane.touched = false;
    }
  }

  const spinner = table.spinner;
  const spinD = Math.hypot(ball.x - spinner.x, ball.y - spinner.y);
  if (spinD < 30 && performance.now() - spinner.lastHit > 350) {
    spinner.lastHit = performance.now();
    spinner.spin += 9;
    emit('spinner', {});
  }

  const saucer = table.saucer;
  if (Math.hypot(ball.x - saucer.x, ball.y - saucer.y) < saucer.r - 2) {
    emit('saucer', { ball: ball });
  }

  for (const ramp of table.ramps) {
    if (
      ball.vy < -60 &&
      Math.hypot(ball.x - ramp.entry.x, ball.y - ramp.entry.y) < ramp.entry.r + ball.r
    ) {
      emit('rampEnter', { ramp: ramp, ball: ball });
    }
  }
}

// Length of a polyline path, used to time a ramp ride.
function polylineLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
  }
  return total;
}

// Point on a polyline at a given travelled distance.
function pointAlongPolyline(points, travelled) {
  let left = travelled;
  for (let i = 1; i < points.length; i++) {
    const seg = Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
    if (left <= seg || i === points.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, left / seg);
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
        done: i === points.length - 1 && t >= 1,
      };
    }
    left -= seg;
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, done: true };
}
