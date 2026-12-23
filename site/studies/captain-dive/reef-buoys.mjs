// The first berth is the launch. A tie keeps the earlier entry.
export const HOME = { x: -2, z: 6 };
export const DEEP_BUOY = { x: -21, z: -103 };
export const MIDDLE_BUOY = { x: -10, z: -54 };
export const BUOYS = [HOME, MIDDLE_BUOY, DEEP_BUOY];
export function nearestBuoy(p, homes = BUOYS) {
  let best = homes[0], distance = Infinity;
  for (const h of homes) {
    const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
    if (d < distance) {
      best = h;
      distance = d;
    }
  }
  return best;
}

export const SAIL_SPEED = 12;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ease = x => x >= 1 ? 1 : x * x * (3 - 2 * x);

// Keep the hull off floats that lie across the direct course. Pass on the
// nearer side, moving out early when the obstruction is close to a berth.
function course(start, end, homes) {
  const length = distance(start, end);
  if (!length) return [end];
  const dx = (end.x - start.x) / length, dz = (end.z - start.z) / length;
  const via = [];
  for (const h of homes) {
    const x = h.x - start.x, z = h.z - start.z;
    const along = x * dx + z * dz, cross = x * dz - z * dx;
    if (along <= 0 || along >= length || Math.abs(cross) >= 3.6) continue;
    const side = cross > 0 ? -4.5 : 4.5;
    const back = along < 5 ? -2.5 : length - along < 5 ? 2.5 : 0;
    via.push({ x: h.x + side * dz + back * dx, z: h.z - side * dx + back * dz, along });
  }
  via.sort((a, b) => a.along - b.along);
  return [...via, end];
}

// Only advance from simulation steps, never from a redraw, pause or resize.
export class BoatRoute {
  constructor(berth, homes = BUOYS) {
    this.homes = homes;
    this.berth = berth;
    this.reset();
  }
  reset(locked = false, home = this.homes[0]) {
    this.locked = locked;
    this.target = !locked && this.homes.includes(home) ? home : this.homes[0];
    this.origin = this.target;
    this.path = [];
    const start = this.berth(this.target, 0);
    this.x = start.x;
    this.z = start.z;
    this.towYaw = this.yaw = this.age = this.remaining = 0;
    this.moving = false;
  }
  follow(p, dt) {
    const goal = this.locked ? this.homes[0] : nearestBuoy(p, this.homes);
    if (goal !== this.target) {
      if (!this.moving) {
        this.origin = this.target;
        this.age = 0;
      }
      this.target = goal;
      this.path = course(this, this.berth(goal, 0), this.homes);
      this.remaining = this.path.reduce((sum, to, i) =>
        sum + distance(i ? this.path[i - 1] : this, to), 0);
      this.moving = true;
    }
    if (!this.moving || !dt) return;
    this.age += dt;
    let step = SAIL_SPEED * dt;
    while (this.path.length && step > 0) {
      const next = this.path[0], d = distance(this, next);
      if (step < d) {
        this.x += (next.x - this.x) * step / d;
        this.z += (next.z - this.z) * step / d;
        this.remaining -= step;
        break;
      }
      this.x = next.x;
      this.z = next.z;
      this.path.shift();
      step -= d;
      this.remaining -= d;
    }
    if (!this.path.length) {
      this.moving = false;
      this.towYaw = this.yaw = this.remaining = 0;
      return;
    }
    if (this.remaining < 5) {
      // After a U-turn, dock by the shorter arc even if yaw passed pi.
      const angle = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
      this.yaw = angle * ease(this.remaining / 5) / ease((this.remaining + SAIL_SPEED * dt) / 5);
    } else {
      const next = this.path[0];
      const yaw = Math.atan2(this.z - next.z, next.x - this.x);
      const turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
      this.yaw += turn * (1 - Math.exp(-9 * dt));
    }
    // Let the tow sweep around after the hull even on a mid-course reversal.
    const delta = this.yaw - this.towYaw;
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    this.towYaw = this.yaw - arc * Math.exp(-8 * dt) * ease(this.remaining / 4);
  }
}
