# Island Hopper

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/duckeylong/island-hopper-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/duckeylong/island-hopper-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A 3D chase-view flight game over an island archipelago. Fly a small propeller
plane through a chain of glowing rings, mind the fuel, and put it down on the
runway to finish each mission. Three missions with different goals: a gentle
first hop (5 rings), a tighter run on less fuel (8 rings), and a timed
delivery (6 rings, 150 seconds).

Built with Three.js (vendored under `game/vendor/`), no network requests, and
runs offline from static files.

## Play

Open `game/index.html` in a browser (or `node serve.ts` and visit
http://localhost:8080). Press Enter to fly.

- **Arrow keys / WASD** — pitch and roll (bank to turn)
- **Shift / Ctrl** — throttle up / down
- **Space** — boost
- **C** — cockpit view
- **P** — pause, **R** — restart

## Files

- `game/index.html` — canvas, HUD overlay, screens
- `game/src/config.js` — speeds, fuel, ring layout, mission defs
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — terrain, islands, ocean, sky, runway, rings
- `game/src/aircraft.js` — plane model + flight physics
- `game/src/missions.js` — mission flow, ring sequencing, scoring, fuel/damage
- `game/src/hud.js` — altitude, speed, heading, fuel, rings, timer
- `game/src/render.js` — Three.js scene, chase + cockpit camera, lighting
- `game/src/shots.js` — the four screenshot scenes
- `game/src/main.js` — boot, game loop, screens
- `game/vendor/three.module.min.js` — vendored Three.js
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json`
- `serve.ts` — local static server for play-testing
- `shots.json` — the four shot definitions

## Screenshots

`?shot=cover|ring|land|start` (with `&seed=N`) stages a scene
deterministically for a screenshot.

Entry for the best-flight-game-20261126-0057 bounty on make.fun.
