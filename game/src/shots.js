// Island Hopper — the screenshot scenes behind ?shot=cover|ring|land|start.
// Each one sets the real game to a fixed, deterministic moment (a fresh world
// from the seed, the plane placed where the scene needs it, the mission set),
// then steps the flight model a few beats so the propeller spins and the plane
// sits naturally — so the frame is what a short game really looks like, and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY } from './render.js';

/**
 * Set the game to the named scene and return the screen to draw over it and the
 * best score to show. cover: chase view through a glowing ring with the runway
 * ahead. ring: low pass over the water between islands. land: final approach,
 * gear down. start: the title screen, plane on the runway.
 */
export function stageShot(name, game) {
  const { world, aircraft, missions } = game;
  missions.startMission(0);
  const plane = aircraft.state;
  const runway = world.runway;
  if (name === 'land') {
    missions.state.passed = missions.state.rings.length;
    missions.state.nextRing = missions.state.rings.length;
    const approach = { x: runway.x - 30, y: runway.elevation + 85, z: runway.z + 700 };
    aircraft.reset(approach.x, approach.y, approach.z, 0);
    plane.speed = 46;
    plane.throttleIndex = 2;
    plane.throttle = 0.5;
    plane.gearDown = true;
    plane.onGround = false;
    for (let i = 0; i < 30; i += 1) {
      aircraft.step(0.1, 0, 0, false, STEP, world.terrainHeight);
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'ring') {
    missions.state.passed = 2;
    missions.state.nextRing = 2;
    const ring = missions.state.rings[2];
    aircraft.reset(ring.x - 190, ring.y + 6, ring.z + 260, 0.6);
    plane.speed = 62;
    plane.throttleIndex = 3;
    plane.throttle = 0.75;
    plane.onGround = false;
    for (let i = 0; i < 24; i += 1) {
      aircraft.step(0, 0, 0, false, STEP, world.terrainHeight);
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'start') {
    aircraft.reset(runway.x, runway.elevation + 2.2, runway.z + runway.length / 2 - 30, 0);
    plane.speed = 0;
    plane.onGround = true;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const ring = missions.state.rings[0];
  const dx = ring.x - runway.x;
  const dz = ring.z - (runway.z - runway.length / 2);
  const heading = Math.atan2(dx, -dz);
  const back = 110;
  const sx = ring.x - Math.sin(heading) * back;
  const sz = ring.z + Math.cos(heading) * back;
  aircraft.reset(sx, ring.y + 4, sz, heading);
  plane.speed = 58;
  plane.throttleIndex = 3;
  plane.throttle = 0.75;
  plane.onGround = false;
  for (let i = 0; i < 18; i += 1) {
    aircraft.step(0, 0, 0, false, STEP, world.terrainHeight);
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
