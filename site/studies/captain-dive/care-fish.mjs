// How the three young fish swim in the care tank: rules only, no page and no drawing.
// Places are shares of the tank, 0 to 1; speeds are lengths of its shorter side a second.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const SIDE = 1.47; // The whole flank shows, turned a little toward the glass.
export const SWIM = Object.freeze({ idle: .15, food: .62, den: .5, line: .8, turn: 7 });

// The fish swims to `goal` nose first: it gathers speed, slows as it arrives, and turns round
// through the front of the tank. It never slides backward or flips over in one frame.
// `box`: the tank in pixels. `goal.face`: which way to look once there, -1 left, 1 right.
export function swimTo(fish, goal, dt, box, speed = SWIM.idle) {
  const unit = Math.min(box.w, box.h), dx = (goal.x - fish.x) * box.w / unit, dy = (goal.y - fish.y) * box.h / unit;
  const far = Math.hypot(dx, dy), wish = Math.min(speed, far * 3.4), k = ease(speed > .3 ? 7 : 3, dt);
  const face = Math.abs(dx) > .035 && Math.abs(dx) > Math.abs(dy) * .25 ? Math.sign(dx) : far < .07 && goal.face ? goal.face : fish.face;
  fish.face = face;
  const yaw = clamp((face * SIDE - fish.turn) * 9, -SWIM.turn, SWIM.turn) * dt;
  fish.turn = Math.abs(yaw) > Math.abs(face * SIDE - fish.turn) ? face * SIDE : fish.turn + yaw;
  // While it is still turning round it hardly moves along.
  const ahead = clamp(fish.turn * face / SIDE, 0, 1);
  fish.vx += ((far ? dx / far * wish : 0) * (.12 + .88 * ahead) - fish.vx) * k;
  fish.vy += ((far ? dy / far * wish : 0) - fish.vy) * k;
  fish.x += fish.vx * dt * unit / box.w;
  fish.y += fish.vy * dt * unit / box.h;
  fish.z += ((goal.z ?? 25) - fish.z) * ease(5, dt);
  fish.pitch += (clamp(fish.vy * 1.1, -.34, .34) - fish.pitch) * ease(6, dt);
  fish.swim += dt * (.6 + 2.3 * Math.hypot(fish.vx, fish.vy));
  return far;
}

const dice = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
// Left to itself each fish strolls through its own water and rests a moment at every turn.
export const waters = Object.freeze([[.12, .88, .24, .38], [.50, .88, .56, .66], [.12, .80, .44, .56]]);
export function stroll(fish, i, clock, margin) {
  if (!fish.way || fish.restUntil && clock >= fish.restUntil) {
    fish.steps = (fish.steps ?? 0) + 1;
    const [left, right, top, low] = waters[i], a = dice(fish.steps * 3 + i), b = dice(fish.steps * 5 + i * 7);
    // Alternate sides, so that a stroll is a swim and not a jitter on the spot.
    const mid = (left + right) / 2, half = (right - left) / 2;
    fish.way = { x: clamp((fish.steps + i) % 2 ? mid + half * a : mid - half * a, margin, 1 - margin), y: top + (low - top) * b };
    fish.restUntil = 0;
  }
  return fish.way;
}
export function strolled(fish, far, i, clock) {
  if (far < .06 && !fish.restUntil) fish.restUntil = clock + .5 + 1.4 * dice(fish.steps + i * 3);
}
