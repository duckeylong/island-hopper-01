// Island Hopper — keyboard and mouse input.
// Arrow keys / WASD fly the plane (pitch + roll), Shift / Ctrl work the throttle,
// Space boosts, P pauses, R restarts, C toggles the cockpit camera. Mouse drag
// orbits the chase camera a little; it never fights the pilot, it only looks around.

export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_COCKPIT = 'cockpit';
export const ACTION_CONFIRM = 'confirm';

/** Keys that fly the plane. Kept in one table so the help text and the code agree. */
const FLY_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'Space',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  /** Mouse-drag orbit, in radians: how far the pilot has looked around. */
  const orbit = { yaw: 0, pitch: 0 };
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function onKeyDown(event) {
    if (FLY_KEYS.has(event.code) || event.code === 'KeyP' || event.code === 'KeyR' ||
        event.code === 'KeyC' || event.code === 'Enter') {
      event.preventDefault();
    }
    if (!event.repeat) {
      held.add(event.code);
      pressed.add(event.code);
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
  }

  function onMouseMove(event) {
    if (!dragging) return;
    orbit.yaw -= (event.clientX - lastX) * 0.004;
    orbit.pitch -= (event.clientY - lastY) * 0.003;
    orbit.pitch = Math.max(-0.45, Math.min(0.35, orbit.pitch));
    orbit.yaw = Math.max(-0.9, Math.min(0.9, orbit.yaw));
    lastX = event.clientX;
    lastY = event.clientY;
  }

  function onMouseUp() {
    dragging = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  /** Pitch stick: -1 (nose up) to +1 (nose down). Up/W pulls up, Down/S pushes down. */
  function pitch() {
    const up = held.has('ArrowUp') || held.has('KeyW') ? 1 : 0;
    const down = held.has('ArrowDown') || held.has('KeyS') ? 1 : 0;
    return down - up;
  }

  /** Roll stick: -1 (bank left) to +1 (bank right). */
  function roll() {
    const left = held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0;
    const right = held.has('ArrowRight') || held.has('KeyD') ? 1 : 0;
    return right - left;
  }

  /** Throttle steps: Shift steps up, Ctrl steps down. */
  function throttleStep() {
    if (pressed.has('ShiftLeft') || pressed.has('ShiftRight')) return 1;
    if (pressed.has('ControlLeft') || pressed.has('ControlRight')) return -1;
    return 0;
  }

  function boost() {
    return held.has('Space');
  }

  /** True once for the action's key, then it is spent until the key is pressed again. */
  function consume(action) {
    const code = action === ACTION_PAUSE ? 'KeyP'
      : action === ACTION_RESTART ? 'KeyR'
      : action === ACTION_COCKPIT ? 'KeyC' : 'Enter';
    if (pressed.has(code)) {
      pressed.delete(code);
      return true;
    }
    return false;
  }

  /** Clear the one-shot presses after the frame reads them. */
  function endFrame() {
    pressed.clear();
  }

  return { pitch, roll, throttleStep, boost, consume, endFrame, orbit };
}
