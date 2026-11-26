// Island Hopper — every tuning number in one place.
// The world is a seeded archipelago: an ocean plane with mountainous islands,
// a runway on the main island, and a chain of glowing rings to fly through.
// The simulation runs in fixed 1/60 s steps so a seed always replays the same flight.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** World extents (metres). The ocean is this wide; islands sit inside it. */
export const WORLD = {
  size: 5200,
  seaLevel: 0,
  islandCount: 9,
  /** Main island (the big mountain) sits north of the airfield. */
  mainIsland: { x: 0, z: 550, radius: 520, height: 200 },
  /** The airfield island: low and flat, so the runway has a clear approach over water. */
  airfieldIsland: { x: 0, z: 1250, radius: 380, height: 14 },
};

/** The aircraft's flight envelope. Speeds in m/s (shown to the player as knots). */
export const PLANE = {
  minSpeed: 22,
  cruiseSpeed: 55,
  maxSpeed: 95,
  boostSpeed: 125,
  /** How fast speed chases the throttle target (per second). */
  accel: 0.55,
  /** Pitch authority, radians per second at full stick. */
  pitchRate: 0.55,
  /** Roll authority, radians per second at full stick. */
  rollRate: 1.5,
  /** Turn rate from bank, radians per second at full bank and cruise speed. */
  turnRate: 0.42,
  /** Climb rate from pitch, m/s at full up and cruise speed. */
  climbRate: 26,
  /** Below this speed the wing stops flying: the nose drops and the stall horn sounds. */
  stallSpeed: 26,
  /** Fuel: 100 units, drained by throttle; a ring gives some back. */
  fuelCapacity: 100,
  drainIdle: 0.55,
  drainFull: 2.1,
  /** Throttle steps (Shift / Ctrl move one step). */
  throttleSteps: [0, 0.25, 0.5, 0.75, 1],
};

export const LIVES = 3;

/** A target ring: fly through it in order. */
export const RING = {
  radius: 26,
  points: 100,
  fuelBonus: 14,
  /** Landing bonus scales with fuel left and time left. */
  landBonus: 250,
  timeBonusPerSecond: 8,
};

/** The three missions. Each names its rings, fuel and (for mission 3) its clock. */
export const MISSIONS = [
  {
    name: 'ISLAND HOPPER',
    subtitle: 'Mission 1 — 5 rings, then land',
    ringCount: 5,
    fuel: 100,
    timeLimit: 0,
    ringSpread: 1500,
    ringAltitude: 160,
  },
  {
    name: 'REEF RUNNER',
    subtitle: 'Mission 2 — 8 rings, tight turns, less fuel',
    ringCount: 8,
    fuel: 78,
    timeLimit: 0,
    ringSpread: 1150,
    ringAltitude: 120,
  },
  {
    name: 'DAWN DELIVERY',
    subtitle: 'Mission 3 — rings and land before the clock runs out',
    ringCount: 6,
    fuel: 100,
    timeLimit: 150,
    ringSpread: 1300,
    ringAltitude: 140,
  },
];

/** Colours, all in one place so the terrain, sky and instruments share a style. */
export const PALETTE = {
  paper: '#0b1020',
  skyTop: '#7fb2e5',
  skyBottom: '#dfeef7',
  sun: '#ffd76a',
  ocean: '#1d6f9f',
  oceanDeep: '#14506f',
  island: '#4d8a4a',
  islandRock: '#6b7a72',
  sand: '#e3d3a1',
  runway: '#2e3138',
  runwayMark: '#f2f2f2',
  ringNext: '#ffb52e',
  ringDone: '#37d67a',
  ringFar: '#8fb8d8',
  planeBody: '#e8452c',
  planeWing: '#f4f1e8',
  planeTrim: '#1f3a5f',
  hudPanel: 'rgba(8, 14, 26, 0.78)',
  hudGlow: '#7df9ff',
  hudAmber: '#ffb52e',
  hudRed: '#ff5a4e',
  hudText: '#eaf6ff',
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'island-hopper.best';

/** A tiny seeded random generator (mulberry32): the same seed always builds the same islands. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
