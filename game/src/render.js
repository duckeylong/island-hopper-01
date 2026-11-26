// Island Hopper — the renderer: a Three.js scene over the archipelago, a chase
// camera that follows the plane and banks with it, and a cockpit view (key C)
// from the pilot's seat. The camera never fights the pilot: it trails the plane
// smoothly, and a mouse drag only looks around a little before it settles back.
import * as THREE from '../vendor/three.module.min.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas, world) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fc8e8);
  world.buildScene(scene);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 12000);
  const chasePos = new THREE.Vector3(0, 30, 60);
  const chaseLook = new THREE.Vector3();

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /** A soft dust-and-spray burst where the plane touched down, and a fireball where it crashed. */
  function landingBurst(x, y, z) {
    const burst = new THREE.Group();
    for (let i = 0; i < 26; i += 1) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(1.5 + Math.random() * 3, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xd8cdb2, transparent: true, opacity: 0.75, roughness: 1 }),
      );
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 14;
      puff.position.set(x + Math.cos(a) * r, y + Math.random() * 5, z + Math.sin(a) * r);
      burst.add(puff);
    }
    scene.add(burst);
    return burst;
  }

  function crashBurst(x, y, z) {
    const burst = new THREE.Group();
    const fire = new THREE.Mesh(
      new THREE.SphereGeometry(9, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5500, emissiveIntensity: 2.2, roughness: 0.6 }),
    );
    fire.position.set(x, y + 3, z);
    burst.add(fire);
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(13, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.8, roughness: 1 }),
    );
    smoke.position.set(x, y + 12, z);
    burst.add(smoke);
    scene.add(burst);
    return burst;
  }

  /**
   * Draw one frame. `screen` is the screen to show; `cockpit` puts the camera in
   * the pilot's seat; `orbit` is the mouse-drag look-around offset, in radians.
   */
  function draw(state, screen, cockpit, orbit, time) {
    const plane = state.aircraft.state;
    const mission = state.missions.state;
    world.updateRings(mission.index, mission.nextRing, mission.passed, time);
    state.aircraft.syncModel();
    const forward = new THREE.Vector3(Math.sin(plane.heading), 0, -Math.cos(plane.heading));
    if (cockpit) {
      const eye = plane.pos.clone().addScaledVector(forward, 1.5);
      eye.y += 1.1;
      camera.position.copy(eye);
      const look = plane.pos.clone().addScaledVector(forward, 60);
      look.y += Math.sin(plane.pitch) * 30;
      camera.lookAt(look);
      camera.rotation.z = -plane.roll * 0.5;
    } else {
      const back = 34 + plane.speed * 0.12;
      const up = 13 + plane.speed * 0.03;
      const desired = plane.pos.clone().addScaledVector(forward, -back);
      desired.y += up;
      desired.x += Math.sin(orbit.yaw) * 12;
      desired.y += orbit.pitch * 10;
      if (chasePos.distanceTo(desired) > 120) chasePos.copy(desired);
      else chasePos.lerp(desired, 0.08);
      camera.position.copy(chasePos);
      chaseLook.copy(plane.pos).addScaledVector(forward, 40);
      chaseLook.y += Math.sin(plane.pitch) * 18;
      camera.lookAt(chaseLook);
      camera.rotation.z += -plane.roll * 0.18;
    }
    renderer.render(scene, camera);
  }

  return { draw, resize, landingBurst, crashBurst, scene, camera };
}
