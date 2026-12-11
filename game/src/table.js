// Neon Tide Pinball — table.js
// The table itself: every wall segment, bumper, lane, target, ramp and
// flipper, built from the numbers in config.js. The physics in physics.js
// reads this object; the renderer in render.js draws it. Nothing here
// knows about the score — that is game.js's job.

// The outer arch is a polyline over the top of the table, one segment per
// 7.5 degrees, so the ball rolls smoothly around the curve.
function buildArchSegments() {
  const segments = [];
  const steps = 24;
  let prevX = ARCH_CX + ARCH_R * Math.cos(0);
  let prevY = ARCH_CY - ARCH_R * Math.sin(0);
  for (let i = 1; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    const x = ARCH_CX + ARCH_R * Math.cos(a);
    const y = ARCH_CY - ARCH_R * Math.sin(a);
    segments.push({ ax: prevX, ay: prevY, bx: x, by: y });
    prevX = x;
    prevY = y;
  }
  return segments;
}

function buildTable() {
  const walls = [];

  // The round arch over the top, from the right wall to the left wall.
  walls.push(...buildArchSegments());

  // Left wall, then the slanted guide that feeds the left flipper.
  walls.push({ ax: TABLE_LEFT, ay: ARCH_CY, bx: TABLE_LEFT, by: 620 });
  walls.push({ ax: TABLE_LEFT, ay: 620, bx: 512, by: 700 });

  // Separator between the playfield and the plunger lane. It stops well
  // below the arch (y=210, not up at the arch itself): the gap at the top
  // is the gate the launched ball crosses from the lane into the table.
  walls.push({ ax: LANE_X, ay: 210, bx: LANE_X, by: LANE_FLOOR_Y });

  // Right wall of the plunger lane, and the lane floor the ball rests on.
  walls.push({ ax: TABLE_RIGHT, ay: ARCH_CY, bx: TABLE_RIGHT, by: LANE_FLOOR_Y });
  walls.push({ ax: LANE_X, ay: LANE_FLOOR_Y, bx: TABLE_RIGHT, by: LANE_FLOOR_Y });

  // Right slanted guide: from the separator down to the right flipper.
  walls.push({ ax: LANE_X, ay: 640, bx: 770, by: 700 });

  // Three jellyfish pop bumpers in a triangle above the middle.
  const bumpers = [
    { x: 545, y: 320, r: 26, color: PALETTE.neonPink, flash: 0 },
    { x: 737, y: 320, r: 26, color: PALETTE.neonCyan, flash: 0 },
    { x: 641, y: 425, r: 26, color: PALETTE.neonTeal, flash: 0 },
  ];

  // Two slingshot triangles above the flippers. Only the kick face is a
  // physics segment; the rest is drawn. The kick direction points down
  // toward the matching flipper.
  const slingshots = [
    {
      side: 'left',
      ax: 470, ay: 550, bx: 550, by: 635, // kick face
      tri: [
        { x: 505, y: 542 },
        { x: 558, y: 640 },
        { x: 452, y: 640 },
      ],
      kickX: 0.42,
      kickY: 0.91,
      flash: 0,
    },
    {
      side: 'right',
      ax: 812, ay: 550, bx: 732, by: 635,
      tri: [
        { x: 777, y: 542 },
        { x: 724, y: 640 },
        { x: 830, y: 640 },
      ],
      kickX: -0.42,
      kickY: 0.91,
      flash: 0,
    },
  ];

  // A bank of three drop targets on the left wall.
  const dropTargets = [
    { x: 398, y: 452, r: 12, down: false },
    { x: 398, y: 494, r: 12, down: false },
    { x: 398, y: 536, r: 12, down: false },
  ];

  // Four rollover lanes under the arch, spelling T-I-D-E.
  const rollovers = ['T', 'I', 'D', 'E'].map((letter, i) => ({
    letter: letter,
    x: 480 + i * 95,
    y: 150,
    r: 13,
    lit: false,
    touched: false,
  }));

  // The spinner: a little gate in the middle that spins when the ball
  // passes through it.
  const spinner = { x: 641, y: 570, angle: 0, spin: 0, lastHit: 0 };

  // The Treasure Chest saucer: a hole that swallows the ball and kicks it
  // back out. Three captures open the Kraken multiball.
  const saucer = { x: 795, y: 500, r: 22, captures: 0 };

  // Two ramps, drawn as glowing currents over the top of the table. A
  // ball that enters a mouth while moving up is locked onto the polyline
  // and released at the far end above the opposite flipper.
  const ramps = [
    {
      id: 'left',
      name: 'TIDE CURRENT',
      entry: { x: 445, y: 380, r: 18 },
      path: [
        { x: 445, y: 380 },
        { x: 420, y: 300 },
        { x: 430, y: 200 },
        { x: 500, y: 130 },
        { x: 641, y: 105 },
        { x: 780, y: 140 },
        { x: 845, y: 220 },
        { x: 855, y: 320 },
        { x: 840, y: 450 },
        { x: 800, y: 560 },
      ],
      exitVx: -178,
      exitVy: 489,
    },
    {
      id: 'right',
      name: 'REEF RUN',
      entry: { x: 835, y: 380, r: 18 },
      path: [
        { x: 835, y: 380 },
        { x: 860, y: 300 },
        { x: 850, y: 200 },
        { x: 780, y: 130 },
        { x: 641, y: 100 },
        { x: 500, y: 135 },
        { x: 435, y: 220 },
        { x: 425, y: 320 },
        { x: 440, y: 450 },
        { x: 480, y: 560 },
      ],
      exitVx: 178,
      exitVy: 489,
    },
  ];

  // The two flippers.
  const flippers = [
    {
      side: 'left',
      pivot: { x: LEFT_FLIPPER_PIVOT.x, y: LEFT_FLIPPER_PIVOT.y },
      angle: FLIPPER_REST_LEFT,
      rest: FLIPPER_REST_LEFT,
      up: FLIPPER_UP_LEFT,
      omega: 0,
      pressed: false,
    },
    {
      side: 'right',
      pivot: { x: RIGHT_FLIPPER_PIVOT.x, y: RIGHT_FLIPPER_PIVOT.y },
      angle: FLIPPER_REST_RIGHT,
      rest: FLIPPER_REST_RIGHT,
      up: FLIPPER_UP_RIGHT,
      omega: 0,
      pressed: false,
    },
  ];

  // The plunger at the bottom of the right-hand lane.
  const plunger = { x: 891, y: LANE_FLOOR_Y - BALL_RADIUS, charge: 0 };

  return {
    walls: walls,
    bumpers: bumpers,
    slingshots: slingshots,
    dropTargets: dropTargets,
    rollovers: rollovers,
    spinner: spinner,
    saucer: saucer,
    ramps: ramps,
    flippers: flippers,
    plunger: plunger,
  };
}
