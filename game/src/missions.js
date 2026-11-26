// Island Hopper — missions: the sortie. Fly the rings in order (each one scores
// and refuels), then land on the runway to finish. Three missions with different
// goals: a gentle first hop, a tighter second run on less fuel, and a timed
// delivery. Fuel is a decision: throttle hard and it drains, and running dry
// means gliding home or going down. A crash costs a life and puts the plane
// back at the last ring it cleared.
import { MISSIONS, RING, LIVES, PLANE } from './config.js';

export const MISSION_FLYING = 'flying';
export const MISSION_LANDED = 'landed';
export const MISSION_CRASHED = 'crashed';
export const MISSION_COMPLETE = 'complete';
export const MISSION_OUT_OF_FUEL = 'out-of-fuel';

export function createMissions(world) {
  const state = {
    index: 0,
    name: MISSIONS[0].name,
    subtitle: MISSIONS[0].subtitle,
    rings: world.ringLayouts[0],
    nextRing: 0,
    passed: 0,
    score: 0,
    fuel: MISSIONS[0].fuel,
    lives: LIVES,
    timeLeft: MISSIONS[0].timeLimit,
    status: MISSION_FLYING,
    message: '',
    landed: false,
  };

  function startMission(index) {
    const def = MISSIONS[index];
    state.index = index;
    state.name = def.name;
    state.subtitle = def.subtitle;
    state.rings = world.ringLayouts[index];
    state.nextRing = 0;
    state.passed = 0;
    state.fuel = def.fuel;
    state.timeLeft = def.timeLimit;
    state.status = MISSION_FLYING;
    state.message = def.subtitle;
    state.landed = false;
  }

  function ringTarget() {
    return state.nextRing < state.rings.length ? state.rings[state.nextRing] : null;
  }

  /** True when the plane is lined up to land: slow, low, over the runway, gear down. */
  function landingWindow(plane, world) {
    const r = world.runway;
    const dx = Math.abs(plane.pos.x - r.x);
    const dz = Math.abs(plane.pos.z - r.z);
    return dx < r.width / 2 + 14 && dz < r.length / 2 + 10 &&
      plane.pos.y < r.elevation + 26 && plane.speed < 62;
  }

  /**
   * One mission step. Reads the aircraft and the flight result, and returns an
   * event string the screens can announce: 'ring' | 'landed' | 'crashed' |
   * 'out-of-fuel' | 'complete' | ''. Fuel drains with throttle; a ring refuels.
   */
  function step(plane, flightResult, world, dt) {
    if (state.status !== MISSION_FLYING) return '';
    const def = MISSIONS[state.index];
    state.fuel -= (PLANE.drainIdle + state.fuel * 0 + plane.throttle * (PLANE.drainFull - PLANE.drainIdle)) * dt;
    if (def.timeLimit > 0) state.timeLeft -= dt;
    if (state.fuel <= 0) {
      state.fuel = 0;
      state.lives -= 1;
      state.status = MISSION_CRASHED;
      state.message = 'OUT OF FUEL — the plane went down. One life lost.';
      return 'crashed';
    }
    if (def.timeLimit > 0 && state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.status = MISSION_CRASHED;
      state.message = 'TIME UP — the delivery missed its window.';
      return 'crashed';
    }
    const target = ringTarget();
    if (target) {
      const dx = plane.pos.x - target.x;
      const dy = plane.pos.y - target.y;
      const dz = plane.pos.z - target.z;
      if (Math.hypot(dx, dy, dz) < RING.radius * 0.95) {
        state.passed += 1;
        state.nextRing += 1;
        state.score += RING.points;
        state.fuel = Math.min(PLANE.fuelCapacity, state.fuel + RING.fuelBonus);
        state.message = `RING ${state.passed}/${state.rings.length} — +${RING.points} pts, +${RING.fuelBonus} fuel`;
        return 'ring';
      }
    }
    if (flightResult === 'crashed-terrain' || flightResult === 'crashed-water') {
      state.lives -= 1;
      state.status = MISSION_CRASHED;
      state.message = flightResult === 'crashed-water'
        ? 'DITCHED IN THE SEA — one life lost.'
        : 'CRASHED INTO TERRAIN — one life lost.';
      return 'crashed';
    }
    if (plane.onGround && state.nextRing >= state.rings.length && landingWindow(plane, world)) {
      state.landed = true;
      state.status = MISSION_LANDED;
      const timeBonus = def.timeLimit > 0 ? Math.round(state.timeLeft) * RING.timeBonusPerSecond : 0;
      const fuelBonus = Math.round(state.fuel * 2);
      const bonus = RING.landBonus + timeBonus + fuelBonus;
      state.score += bonus;
      state.message = `LANDED — mission complete! +${bonus} pts bonus.`;
      if (state.index + 1 < MISSIONS.length) {
        state.status = MISSION_COMPLETE;
        return 'complete';
      }
      return 'landed';
    }
    return '';
  }

  /** After a crash, put the plane back at the last ring it cleared (or the runway). */
  function respawnPoint(world) {
    if (state.passed > 0) {
      const ring = state.rings[state.passed - 1];
      return { x: ring.x, y: ring.y + 30, z: ring.z + 120, heading: 0 };
    }
    const r = world.runway;
    return { x: r.x, y: r.elevation + 3, z: r.z + r.length / 2 - 30, heading: 0 };
  }

  function respawn() {
    state.status = MISSION_FLYING;
    state.message = state.lives > 0 ? `Back in the air — ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left.` : '';
  }

  return { state, startMission, ringTarget, landingWindow, step, respawnPoint, respawn };
}
