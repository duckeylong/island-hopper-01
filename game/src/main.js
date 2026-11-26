// Island Hopper — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over (plus a
// win screen when the last mission is landed).
//
// ?seed=N fixes the islands and the rings. ?shot=cover|ring|land|start (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createWorld } from './world.js';
import { createAircraft } from './aircraft.js';
import { createMissions, MISSION_CRASHED, MISSION_COMPLETE, MISSION_LANDED } from './missions.js';
import { createHUD } from './hud.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { createInput, ACTION_PAUSE, ACTION_RESTART, ACTION_COCKPIT, ACTION_CONFIRM } from './input.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const aircraft = createAircraft();
const missions = createMissions(world);
const renderer = createRenderer(canvas, world);
renderer.scene.add(aircraft.model.group);
const hud = createHUD();
const game = { world, aircraft, missions };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function resize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

function showScreen(name) {
  for (const id of ['screen-title', 'screen-paused', 'screen-over', 'screen-win']) {
    document.getElementById(id).classList.toggle('hidden', id !== `screen-${name}`);
  }
  document.getElementById('hud').classList.toggle('hidden', name === 'title');
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    const mission = missions.state;
    hud.update(aircraft.state, mission, performance.now() / 1000);
    showScreen(scene.screen === SCREEN_TITLE ? 'title' : 'play');
    renderer.draw(game, scene.screen, false, { yaw: 0, pitch: 0 }, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let cockpit = false;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let burst = null;
  let burstTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function placeOnRunway() {
    const r = world.runway;
    const first = missions.state.rings[0];
    const sx = r.x;
    const sz = r.z + r.length / 2 - 30;
    const heading = first ? Math.atan2(first.x - sx, -(first.z - sz)) : 0;
    aircraft.reset(sx, r.elevation + 2.2, sz, heading);
  }

  function startGame() {
    missions.startMission(0);
    placeOnRunway();
    accumulator = 0;
    screen = SCREEN_PLAY;
    showScreen('play');
    announce(`Playing ${missions.state.name}. ${missions.state.rings.length} rings, then land.`);
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    showScreen(won ? 'win' : 'over');
    if (missions.state.score > best) {
      best = missions.state.score;
      saveBest(best);
    }
    document.getElementById('over-score').textContent = `Score ${missions.state.score} — Best ${best}`;
    document.getElementById('win-score').textContent = `Final score ${missions.state.score} — Best ${best}`;
    announce(won ? `All missions complete. Score ${missions.state.score}.` : `Game over. Score ${missions.state.score}.`);
  }

  function crashSequence(kind) {
    burst = renderer.crashBurst(aircraft.state.pos.x, aircraft.state.pos.y, aircraft.state.pos.z);
    burstTimer = 1.6;
    if (missions.state.lives <= 0) {
      endGame(false);
      return;
    }
    const spot = missions.respawnPoint(world);
    aircraft.reset(spot.x, spot.y, spot.z, spot.heading);
    aircraft.state.speed = 50;
    aircraft.state.throttleIndex = 2;
    aircraft.state.throttle = 0.5;
    aircraft.state.onGround = false;
    missions.respawn();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (input.consume(ACTION_PAUSE)) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        showScreen('paused');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        showScreen('play');
      }
    }
    if (input.consume(ACTION_RESTART)) {
      if (screen === SCREEN_OVER || screen === SCREEN_WIN || screen === SCREEN_PAUSED) startGame();
    }
    if (input.consume(ACTION_COCKPIT)) cockpit = !cockpit;
    if (screen === SCREEN_TITLE && input.consume(ACTION_CONFIRM)) startGame();
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        time += STEP;
        const plane = aircraft.state;
        const result = aircraft.step(
          input.pitch(), input.roll(), input.throttleStep(), input.boost(), STEP, world.terrainHeight,
        );
        const event = missions.step(plane, result, world, STEP);
        if (event === 'ring' || event === 'out-of-fuel' || event === 'complete' || event === 'landed') {
          hud.showMessage(missions.state.message);
        }
        if (event === 'crashed') {
          crashSequence(result);
          if (missions.state.lives <= 0) break;
        }
        if (event === 'complete') {
          const next = missions.state.index + 1;
          if (next < 3) {
            missions.startMission(next);
            placeOnRunway();
            hud.showMessage(missions.state.message);
          } else {
            endGame(true);
          }
        }
        if (event === 'landed') endGame(true);
      }
      if (burst) {
        burstTimer -= dt;
        if (burstTimer <= 0) {
          renderer.scene.remove(burst);
          burst = null;
        }
      }
      hud.update(aircraft.state, missions.state, time);
    }
    renderer.draw(game, screen, cockpit, input.orbit, time);
    input.endFrame();
  }

  showScreen('title');
  document.getElementById('title-best').textContent = best > 0 ? `Best score: ${best}` : '';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
