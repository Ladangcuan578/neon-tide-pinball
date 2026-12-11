# Neon Tide Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Ladangcuan578/neon-tide-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Ladangcuan578/neon-tide-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Neon Tide Pinball** is a complete, original pinball game set in a
bioluminescent deep sea. The table glows coral pink and cyan: three
jellyfish pop bumpers, two current ramps that carry the ball over the
top of the table, rollover lanes that spell **T-I-D-E**, a bank of drop
targets, a spinner, and a Treasure Chest saucer — crack it three times
and the **Kraken Multiball** wakes up. Chain ramps to climb the
multiplier to x5, finish TIDE for a 20-second double-points **TIDE
RUSH**, and chase the hi-score across three balls.

Everything is drawn and synthesised in code: a hand-written physics
engine (circle ball, segment walls, rotating flipper segments, guided
ramp rides), canvas art, and WebAudio sound effects and music. No
libraries, no network requests, no image or audio files — the game runs
from its own static files, offline, in desktop Chrome.

## How to play

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or open
`game/index.html` directly from the files — it plays from `file://`
too.

| Key | Action |
| --- | --- |
| `Z` / Left Shift | Left flipper |
| `/` / `M` / Right Shift | Right flipper |
| `Space` | Hold to charge the plunger, release to launch; also starts the game |
| `←` / `→` | Nudge the table (three fast nudges = TILT, flippers dead for 2s) |
| `P` | Pause |
| `Q` | Mute (or click SOUND in the corner) |
| Mouse | Click the left / right half of the table to flip |

## Rules worth chasing

- **Bumpers** 100 · **slingshots** 50 · **drop targets** 250 (clear the bank: +2,000)
- **Rollover lanes** 250 each · spell **T-I-D-E**: +5,000, multiplier up, TIDE RUSH 20s (all points x2)
- **Ramps** 500–1,000 · chained ramps climb the multiplier x2 → x3 → x5
- **Spinner** 100 per pass · **Treasure Chest** 500 per capture, three captures = Kraken Multiball (two balls, bumper points doubled)
- **Skill shot**: launch and land the lit rollover lane for +1,500
- **Extra ball** at 50,000 points · **3 balls** per game · hi-score saved locally

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — tiny static server for local playtesting
- `game/index.html` — the page, loading the scripts in dependency order
- `game/src/config.js` — every table number: geometry, physics, scores, palette
- `game/src/physics.js` — the physics engine: ball, walls, bumpers, flippers, sensors, ramps
- `game/src/table.js` — the table definition: arch, lanes, bumpers, ramps, targets, saucer
- `game/src/audio.js` — WebAudio synth: sound effects and the deep-sea bass loop
- `game/src/input.js` — keyboard and mouse input
- `game/src/render.js` — all the drawing: table, jellyfish, ramps, balls, HUD, overlays
- `game/src/game.js` — the state machine and the rules: scoring, modes, multiball, drains
- `game/src/main.js` — boot, the fixed-timestep loop, and `?shot=` staging for screenshots

## Screenshots

The four screenshots in `screenshots/` are real renders of this code in
a browser, staged with `?shot=start`, `?shot=play`, `?shot=multiball`
and `?shot=end` (see `shots.json`).

Entered on [make.fun](https://make.fun/?ref=6368wbaq&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards
