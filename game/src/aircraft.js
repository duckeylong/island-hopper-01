// Island Hopper — the aircraft: a small propeller plane built from Three.js
// primitives, and the arcade flight model that flies it. Pitch pulls the nose
// up and down, roll banks the wings and turns the plane, throttle sets the
// speed, and below stall speed the wing stops flying and the nose drops.
import * as THREE from '../vendor/three.module.min.js';
import { PLANE, PALETTE } from './config.js';

/** Build the plane from primitives: fuselage, wings, tail, propeller, nav lights. */
export function buildPlaneModel() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: PALETTE.planeBody, roughness: 0.45, metalness: 0.25 });
  const wingMat = new THREE.MeshStandardMaterial({ color: PALETTE.planeWing, roughness: 0.5, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: PALETTE.planeTrim, roughness: 0.5, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#22242a', roughness: 0.6 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 7.2, 12), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), bodyMat);
  nose.position.z = -3.6;
  nose.scale.set(1, 1, 0.8);
  group.add(nose);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), new THREE.MeshStandardMaterial({ color: '#9fd8ef', roughness: 0.15, metalness: 0.4 }));
  canopy.position.set(0, 0.85, -0.9);
  canopy.scale.set(1, 0.75, 1.5);
  group.add(canopy);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.28, 2.4), wingMat);
  wing.position.set(0, -0.15, -0.6);
  group.add(wing);
  const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 2.4), trimMat);
  wingTipL.position.set(-6.8, -0.15, -0.6);
  group.add(wingTipL);
  const wingTipR = wingTipL.clone();
  wingTipR.position.x = 6.8;
  group.add(wingTipR);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 1.7), wingMat);
  tailWing.position.set(0, 0.35, 3.2);
  group.add(tailWing);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 1.9), trimMat);
  tailFin.position.set(0, 1.2, 3.2);
  group.add(tailFin);
  const gearLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6), darkMat);
  gearLegL.position.set(-1.6, -1.4, -1.4);
  group.add(gearLegL);
  const gearLegR = gearLegL.clone();
  gearLegR.position.x = 1.6;
  group.add(gearLegR);
  const wheelL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12), darkMat);
  wheelL.rotation.z = Math.PI / 2;
  wheelL.position.set(-1.6, -2.2, -1.4);
  group.add(wheelL);
  const wheelR = wheelL.clone();
  wheelR.position.x = 1.6;
  group.add(wheelR);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 10), trimMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -4.6;
  group.add(spinner);
  const propeller = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.4 });
  for (const angle of [0, Math.PI]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.14), bladeMat);
    blade.rotation.z = angle;
    propeller.add(blade);
  }
  propeller.position.z = -4.7;
  group.add(propeller);
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff2d2d', emissive: '#ff2d2d', emissiveIntensity: 2 }));
  navL.position.set(-6.9, 0, -0.6);
  group.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: '#2dff5a', emissive: '#2dff5a', emissiveIntensity: 2 }));
  navR.position.set(6.9, 0, -0.6);
  group.add(navR);
  return { group, propeller };
}

export function createAircraft() {
  const model = buildPlaneModel();
  const state = {
    pos: new THREE.Vector3(0, 14, 1360),
    heading: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    throttle: 0,
    throttleIndex: 0,
    gearDown: true,
    propellerAngle: 0,
    stalled: false,
    onGround: true,
  };

  function reset(x, y, z, heading) {
    state.pos.set(x, y, z);
    state.heading = heading;
    state.pitch = 0;
    state.roll = 0;
    state.speed = 0;
    state.throttle = 0;
    state.throttleIndex = 0;
    state.gearDown = true;
    state.stalled = false;
    state.onGround = true;
  }

  /**
   * One fixed flight step. Returns 'flying' | 'stalled' | 'crashed-terrain' | 'crashed-water'.
   * pitchInput: -1 (pull up) .. +1 (push down). rollInput: -1 (left) .. +1 (right).
   */
  function step(pitchInput, rollInput, throttleStep, boost, dt, terrainHeight) {
    if (throttleStep !== 0) {
      state.throttleIndex = Math.max(0, Math.min(
        PLANE.throttleSteps.length - 1,
        state.throttleIndex + throttleStep,
      ));
      state.throttle = PLANE.throttleSteps[state.throttleIndex];
    }
    const targetSpeed = boost
      ? PLANE.boostSpeed
      : PLANE.minSpeed + state.throttle * (PLANE.maxSpeed - PLANE.minSpeed);
    state.speed += (targetSpeed - state.speed) * Math.min(1, PLANE.accel * dt);
    const speedFactor = Math.max(0.25, Math.min(1, state.speed / PLANE.cruiseSpeed));
    state.pitch += -pitchInput * PLANE.pitchRate * speedFactor * dt;
    state.pitch = Math.max(-0.6, Math.min(0.6, state.pitch));
    state.roll += rollInput * PLANE.rollRate * dt;
    state.roll = Math.max(-1.1, Math.min(1.1, state.roll));
    if (rollInput === 0) state.roll *= Math.max(0, 1 - 2.2 * dt);
    if (pitchInput === 0) state.pitch *= Math.max(0, 1 - 1.2 * dt);
    const turnRate = PLANE.turnRate * Math.sin(state.roll) * (PLANE.cruiseSpeed / Math.max(30, state.speed));
    state.heading += turnRate * dt;
    state.stalled = state.speed < PLANE.stallSpeed && !state.onGround;
    const climb = state.stalled
      ? -14
      : Math.sin(state.pitch) * PLANE.climbRate * speedFactor;
    const forward = new THREE.Vector3(Math.sin(state.heading), 0, -Math.cos(state.heading));
    state.pos.addScaledVector(forward, state.speed * dt);
    state.pos.y += climb * dt;
    const ground = terrainHeight(state.pos.x, state.pos.z);
    state.gearDown = state.speed < 45 || state.onGround;
    if (state.pos.y <= ground + 2.2) {
      state.pos.y = ground + 2.2;
      if (state.speed > 62 || Math.abs(state.pitch) > 0.35 || Math.abs(state.roll) > 0.6) {
        return 'crashed-terrain';
      }
      state.onGround = true;
      state.speed *= Math.max(0, 1 - 1.6 * dt);
      if (state.speed < 4) state.speed = 0;
    } else {
      state.onGround = false;
      if (state.pos.y <= 2.2) {
        state.pos.y = 2.2;
        return 'crashed-water';
      }
    }
    if (state.pos.y < ground + 2.2) state.pos.y = ground + 2.2;
    state.propellerAngle += (2 + state.speed * 0.55) * dt;
    return state.stalled ? 'stalled' : 'flying';
  }

  /** Place the model where the state says, banked and pitched as it flies. */
  function syncModel() {
    model.group.position.copy(state.pos);
    model.group.rotation.set(0, 0, 0);
    model.group.rotateY(state.heading);
    model.group.rotateX(state.pitch);
    model.group.rotateZ(-state.roll);
    model.propeller.rotation.z = state.propellerAngle;
    model.group.visible = true;
  }

  return { state, model, reset, step, syncModel };
}
