// Island Hopper — the HUD: glowing instruments on a dark panel. Altitude in feet,
// speed in knots, a compass with N/E/S/W, a fuel gauge, the ring counter, the
// mission name, the score and the clock. The panel is DOM, so the instruments
// read crisp in a screenshot at any size, and the 3D canvas stays clean behind it.

const MPS_TO_KNOTS = 1.94384;
const M_TO_FEET = 3.28084;

function compassLetter(heading) {
  const deg = ((heading * 180) / Math.PI % 360 + 360) % 360;
  if (deg < 22.5 || deg >= 337.5) return 'N';
  if (deg < 67.5) return 'NE';
  if (deg < 112.5) return 'E';
  if (deg < 157.5) return 'SE';
  if (deg < 202.5) return 'S';
  if (deg < 247.5) return 'SW';
  if (deg < 292.5) return 'W';
  return 'NW';
}

export function createHUD() {
  const el = (id) => document.getElementById(id);
  const alt = el('hud-alt');
  const spd = el('hud-speed');
  const hdg = el('hud-heading');
  const fuelBar = el('hud-fuel-bar');
  const fuelText = el('hud-fuel-text');
  const rings = el('hud-rings');
  const mission = el('hud-mission');
  const score = el('hud-score');
  const timer = el('hud-timer');
  const message = el('hud-message');
  const stall = el('hud-stall');
  const lives = el('hud-lives');

  /** One frame of instruments, from the aircraft and the mission. */
  function update(plane, missionState, time) {
    const altitudeFt = Math.max(0, Math.round((plane.pos.y - 12) * M_TO_FEET));
    const speedKt = Math.round(plane.speed * MPS_TO_KNOTS);
    const deg = Math.round(((plane.heading * 180) / Math.PI % 360 + 360) % 360);
    alt.textContent = `${altitudeFt.toLocaleString('en-US')} FT`;
    spd.textContent = `${speedKt} KT`;
    hdg.textContent = `${String(deg).padStart(3, '0')}° ${compassLetter(plane.heading)}`;
    const fuelPct = Math.max(0, Math.min(100, Math.round(missionState.fuel)));
    fuelBar.style.width = `${fuelPct}%`;
    fuelBar.className = fuelPct < 25 ? 'fuel-fill low' : 'fuel-fill';
    fuelText.textContent = `FUEL ${fuelPct}%`;
    rings.textContent = `RING ${missionState.passed}/${missionState.rings.length}`;
    mission.textContent = missionState.name;
    score.textContent = `SCORE ${missionState.score.toLocaleString('en-US')}`;
    const def = missionState.timeLeft > 0 || missionState.index === 2;
    timer.textContent = def && missionState.timeLeft > 0
      ? `TIME ${Math.ceil(missionState.timeLeft)}s`
      : '';
    lives.textContent = '♥'.repeat(Math.max(0, missionState.lives)) + '♡'.repeat(Math.max(0, 3 - missionState.lives));
    stall.style.visibility = plane.stalled ? 'visible' : 'hidden';
    stall.style.opacity = plane.stalled ? String(0.6 + 0.4 * Math.sin(time * 10)) : '0';
    if (missionState.message) message.textContent = missionState.message;
  }

  function showMessage(text) {
    message.textContent = text;
  }

  return { update, showMessage };
}
