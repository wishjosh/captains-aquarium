const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const unit = n => clamp(n, 0, 1);
const smooth = n => { const u = unit(n); return u * u * (3 - 2 * u); };

export const ENGINE = Object.freeze({ arrive: 1.62, signal: 2.06, running: 3.10, short: 3.55, end: 4.55 });
export function engineAt(age) {
  const turn = Math.max(0, age - ENGINE.signal);
  const ramp = ENGINE.running - ENGINE.signal;
  const rising = Math.min(ramp, turn);
  const speed = turn > 0 ? 2 + 23 * unit(turn / ramp) : 0;
  const angle = 2 * rising + 23 * rising * rising / (2 * ramp) + 25 * Math.max(0, turn - ramp);
  const flash = age >= ENGINE.arrive && age < ENGINE.signal
    ? .35 + .65 * Math.sin(Math.PI * unit((age - ENGINE.arrive) / (ENGINE.signal - ENGINE.arrive))) : 0;
  return { travel: smooth(age / ENGINE.arrive), speed, angle, flash };
}

export const releaseTime = .13;
export function pullBeatAt(age, power) {
  const loose = Math.max(0, age - releaseTime);
  const spring = Math.exp(-7 * loose) * Math.sin(15 * loose);
  return {
    held: age < releaseTime,
    recoil: age >= releaseTime ? spring * power : 0,
    thump: age >= releaseTime ? Math.exp(-10 * loose) * Math.sin(25 * loose) * power : 0,
  };
}

// A child's small strokes and repeated taps can help after the normal pull has had time to work.
// No time, pressed state, or weight of the boat ever supplies effort on its own.
export const newPullHelp = () => ({ age: 0, effort: 0 });
export function helpPull(help, dt, moved, taps, armed) {
  help.age += dt;
  if (!armed) { help.effort = 0; return false; }
  const assist = unit((help.age - 2.2) / 3.8);
  help.effort += assist * (Math.min(moved, .4) + .22 * taps);
  if (help.effort < 1.18 || moved + taps <= 0) return false;
  help.effort = 0;
  return true;
}

export const FOREST_PULL = Object.freeze({ notches: 2, reach: 34 });
export const newForestPull = () => ({ x: 0, y: 0, amount: 0, tension: 0, notches: 0, armed: true, last: [0, -1] });
export function forestPullStep(pull, dx, dy, released, assisted = false) {
  if (pull.notches === FOREST_PULL.notches) return false;
  const x = pull.x + dx, y = pull.y + dy;
  const length = Math.hypot(x, y);
  if (length > 0) pull.last = [x / length, y / length];
  pull.tension = unit(length / FOREST_PULL.reach);
  const reached = pull.armed && (pull.tension >= 1 && Math.hypot(dx, dy) > 0 || assisted);
  if (reached) {
    pull.notches++;
    pull.armed = false;
    pull.tension = 1;
  }
  // The grip goes back to the net when the finger lets go, or when it pushes back instead.
  pull.x = pull.last[0] * pull.tension * FOREST_PULL.reach;
  pull.y = pull.last[1] * pull.tension * FOREST_PULL.reach;
  if (!reached && (released || pull.tension < .32)) {
    pull.armed = true;
    if (released) pull.x = pull.y = pull.tension = 0;
  }
  pull.amount = (pull.notches + (pull.armed ? pull.tension : 0)) / FOREST_PULL.notches;
  return reached;
}

export function pullVibration(enabled, power) {
  if (!enabled) return;
  try { globalThis.navigator?.vibrate?.(power >= 1 ? [28, 22, 18] : Math.round(9 + power * 15)); }
  catch { /* Haptics are optional. */ }
}
