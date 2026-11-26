// Island Hopper — the world: a seeded archipelago of mountainous islands in an
// ocean, a sky with sun and clouds, a runway on the main island, and the glowing
// target rings. The same seed always builds the same islands, so a screenshot
// seed replays the same flight. terrainHeight() is the ground truth the flight
// model and the landing check both read.
import * as THREE from '../vendor/three.module.min.js';
import { WORLD, MISSIONS, RING, PALETTE, mulberry32 } from './config.js';

const TWO_PI = Math.PI * 2;

/** How far a ring's glow reaches when it is the next one to fly through. */
const RING_PULSE = 0.12;

/**
 * Build one island: a jittered cone mountain with a sand ring at the waterline.
 * Returns the mesh group and records the island in `islands`.
 */
function buildIsland(random, x, z, radius, height) {
  const group = new THREE.Group();
  const geo = new THREE.ConeGeometry(radius, height, 24, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    const py = pos.getY(i);
    if (py < height / 2 - 1) {
      const jitter = 1 + (random() - 0.5) * 0.35;
      pos.setX(i, px * jitter);
      pos.setZ(i, pz * jitter);
    }
  }
  geo.computeVertexNormals();
  const mountain = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: PALETTE.island, flatShading: true, roughness: 0.95 }),
  );
  mountain.position.y = height / 2;
  group.add(mountain);
  const rock = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.45, height * 0.55, 18, 3),
    new THREE.MeshStandardMaterial({ color: PALETTE.islandRock, flatShading: true, roughness: 1 }),
  );
  rock.position.y = height * 0.72;
  group.add(rock);
  const sand = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.92, radius * 1.18, 28),
    new THREE.MeshStandardMaterial({ color: PALETTE.sand, roughness: 1 }),
  );
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = 1.2;
  group.add(sand);
  group.position.set(x, 0, z);
  return { group, x, z, radius, height };
}

function buildRunway() {
  const group = new THREE.Group();
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(36, 1.2, 420),
    new THREE.MeshStandardMaterial({ color: PALETTE.runway, roughness: 0.9 }),
  );
  strip.position.y = 0.6;
  group.add(strip);
  const markMat = new THREE.MeshStandardMaterial({ color: PALETTE.runwayMark, roughness: 0.8 });
  for (let i = -4; i <= 4; i += 1) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, 18), markMat);
    dash.position.set(0, 1.4, i * 42);
    group.add(dash);
  }
  for (const end of [-198, 198]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(30, 0.4, 6), markMat);
    bar.position.set(0, 1.4, end);
    group.add(bar);
  }
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 26, 8),
    new THREE.MeshStandardMaterial({ color: '#d8d8d8', roughness: 0.6 }),
  );
  pole.position.set(28, 13, -150);
  group.add(pole);
  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.7 }),
  );
  sock.rotation.z = Math.PI / 2;
  sock.position.set(36, 24, -150);
  group.add(sock);
  return group;
}

function buildRingMesh() {
  const geo = new THREE.TorusGeometry(RING.radius, 1.6, 12, 48);
  const mat = new THREE.MeshStandardMaterial({
    color: PALETTE.ringFar,
    emissive: PALETTE.ringFar,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    fog: false,
  });
  return new THREE.Mesh(geo, mat);
}

function buildCloud(random) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.92, fog: true,
  });
  const puffs = 3 + Math.floor(random() * 3);
  for (let i = 0; i < puffs; i += 1) {
    const r = 18 + random() * 26;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    puff.position.set((random() - 0.5) * 70, (random() - 0.5) * 10, (random() - 0.5) * 40);
    puff.scale.y = 0.45;
    group.add(puff);
  }
  return group;
}

export function createWorld(seed) {
  let random = mulberry32(seed);
  let islands = [];
  let ringMeshes = [];
  let ringLayouts = [];
  let sceneRef = null;

  /** The runway: flat strip on the low airfield island, heading north over the water. */
  const runway = { x: 0, z: 1250, heading: 0, length: 420, width: 36, elevation: 12 };

  function generateIslands() {
    islands = [];
    const main = WORLD.mainIsland;
    islands.push({ x: main.x, z: main.z, radius: main.radius, height: main.height });
    const field = WORLD.airfieldIsland;
    islands.push({ x: field.x, z: field.z, radius: field.radius, height: field.height });
    let placed = 0;
    let guard = 0;
    while (placed < WORLD.islandCount - 2 && guard < 400) {
      guard += 1;
      const angle = random() * TWO_PI;
      const dist = 900 + random() * 1500;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 200;
      const radius = 150 + random() * 270;
      const height = 60 + random() * 160;
      let clear = true;
      for (const isl of islands) {
        const dx = isl.x - x;
        const dz = isl.z - z;
        if (Math.hypot(dx, dz) < isl.radius + radius + 220) { clear = false; break; }
      }
      if (Math.hypot(x - runway.x, z - runway.z) < 520) clear = false;
      if (clear) {
        islands.push({ x, z, radius, height });
        placed += 1;
      }
    }
  }

  /** Ring layouts, one per mission: a route that threads the islands. */
  function generateRings() {
    ringLayouts = MISSIONS.map((mission, mi) => {
      const rng = mulberry32(seed + 101 + mi * 977);
      const rings = [];
      let px = runway.x;
      let pz = runway.z - runway.length / 2;
      for (let i = 0; i < mission.ringCount; i += 1) {
        const y = mission.ringAltitude + rng() * 90;
        // Keep the ring in clear air: if the terrain below it is too high
        // (a mountain in the way), try another bearing until it is clear.
        let x = px;
        let z = pz;
        let clear = false;
        for (let attempt = 0; attempt < 24 && !clear; attempt += 1) {
          const angle = rng() * TWO_PI;
          const dist = 420 + rng() * mission.ringSpread;
          x = px + Math.cos(angle) * dist;
          z = pz + Math.sin(angle) * dist - 160;
          x = Math.max(-2200, Math.min(2200, x));
          z = Math.max(-2200, Math.min(2200, z));
          if (terrainHeight(x, z) + 55 < y) clear = true;
        }
        if (!clear) {
          // No clear bearing found: lift the ring above the terrain instead.
          rings.push({ x, y: terrainHeight(x, z) + 70, z });
        } else {
          rings.push({ x, y, z });
        }
        px = x;
        pz = z;
      }
      return rings;
    });
  }

  /** Ground height at (x, z): the tallest island cone there, the runway shelf, else the sea. */
  function terrainHeight(x, z) {
    const rx = x - runway.x;
    const rz = z - runway.z;
    if (Math.abs(rx) < runway.width / 2 + 8 && Math.abs(rz) < runway.length / 2 + 8) {
      return runway.elevation;
    }
    let h = 0;
    for (const isl of islands) {
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d < isl.radius) {
        const t = 1 - (d / isl.radius) ** 2;
        h = Math.max(h, isl.height * t);
      }
    }
    return h;
  }

  function buildScene(scene) {
    sceneRef = scene;
    scene.fog = new THREE.Fog(0xa8c8e0, 1500, 6000);
    const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3f6b4a, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff2c8, 1.6);
    sun.position.set(1400, 1800, -900);
    scene.add(sun);
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(90, 32),
      new THREE.MeshBasicMaterial({ color: PALETTE.sun, fog: false }),
    );
    sunDisc.position.set(1400, 1500, -4200);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD.size * 2.4, WORLD.size * 2.4),
      new THREE.MeshPhongMaterial({ color: PALETTE.ocean, shininess: 28, specular: 0x335566 }),
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = 0;
    scene.add(ocean);
    for (const isl of islands) {
      const built = buildIsland(random, isl.x, isl.z, isl.radius, isl.height);
      scene.add(built.group);
    }
    const strip = buildRunway();
    strip.position.set(runway.x, runway.elevation, runway.z);
    scene.add(strip);
    for (let c = 0; c < 14; c += 1) {
      const cloud = buildCloud(random);
      cloud.position.set((random() - 0.5) * 4200, 330 + random() * 180, (random() - 0.5) * 4200);
      scene.add(cloud);
    }
    ringMeshes = [];
    const allRings = ringLayouts[0].concat(ringLayouts[1], ringLayouts[2]);
    for (const ring of allRings) {
      const mesh = buildRingMesh();
      mesh.position.set(ring.x, ring.y, ring.z);
      mesh.visible = false;
      scene.add(mesh);
      ringMeshes.push(mesh);
    }
  }

  /**
   * Show one mission's rings: the next ring glows amber and pulses, passed rings
   * turn green, the rest stay dim blue. Called every frame.
   */
  function updateRings(missionIndex, nextIndex, passedCount, time) {
    if (!ringMeshes.length) return;
    let offset = 0;
    for (let m = 0; m < missionIndex; m += 1) offset += ringLayouts[m].length;
    const layout = ringLayouts[missionIndex];
    for (let i = 0; i < layout.length; i += 1) {
      const mesh = ringMeshes[offset + i];
      mesh.visible = true;
      if (i < passedCount) {
        mesh.material.color.set(PALETTE.ringDone);
        mesh.material.emissive.set(PALETTE.ringDone);
        mesh.material.emissiveIntensity = 0.7;
        mesh.scale.setScalar(1);
      } else if (i === nextIndex) {
        mesh.material.color.set(PALETTE.ringNext);
        mesh.material.emissive.set(PALETTE.ringNext);
        mesh.material.emissiveIntensity = 0.9 + Math.sin(time * 5) * 0.35;
        mesh.scale.setScalar(1 + Math.sin(time * 5) * RING_PULSE * 0.4);
      } else {
        mesh.material.color.set(PALETTE.ringFar);
        mesh.material.emissive.set(PALETTE.ringFar);
        mesh.material.emissiveIntensity = 0.4;
        mesh.scale.setScalar(1);
      }
      if (i > 0) {
        const prev = layout[i - 1];
        const cur = layout[i];
        mesh.lookAt(prev.x, prev.y, prev.z);
      } else {
        mesh.lookAt(runway.x, 60, runway.z - runway.length);
      }
    }
    for (let m = 0; m < ringLayouts.length; m += 1) {
      if (m === missionIndex) continue;
      let off = 0;
      for (let k = 0; k < m; k += 1) off += ringLayouts[k].length;
      for (let i = 0; i < ringLayouts[m].length; i += 1) ringMeshes[off + i].visible = false;
    }
  }

  function reset(newSeed) {
    random = mulberry32(newSeed);
    generateIslands();
    generateRings();
  }

  generateIslands();
  generateRings();

  return {
    islands, runway, ringLayouts, terrainHeight, buildScene, updateRings, reset,
    get scene() { return sceneRef; },
  };
}
