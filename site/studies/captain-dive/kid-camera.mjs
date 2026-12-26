import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid48";
import { SPEED } from "./reef-motion.mjs?v=kid48";

// 1 keeps the full stroke visible, 0 displays uniform travel. Neither affects play.
export const BODY_SURGE = 1;
const smooth = u => u * u * (3 - 2 * u);

export class SwimCamera {
  reset(p) {
    this.x = p.x + 0.12 * p.vx;
    this.z = p.z - 0.56 + 0.15 * p.vz;
    this.dx = this.dz = 0;
  }

  follow(p, dt, snap, strength = 1) {
    if (snap || this.x == null) this.reset(p);
    const s = p.stroke;
    let vx = p.vx, vz = p.vz;
    this.dx = this.dz = 0;
    if (s?.gain > 0) {
      // Remove only the stroke multiplier after rock/rope braking. In open
      // water this is exactly the smoothed stick velocity, including its angle.
      const glide = 1 - smooth(Math.min(1, s.glide / GLIDE));
      const lead = strokeLead(s) * glide;
      vx = p.vx / s.gain * glide;
      vz = p.vz / s.gain * glide;
      this.dx = vx * lead * strength;
      this.dz = vz * lead * strength;
    }
    // Smooth changes of intent before the normal camera follow filter.
    const k = snap ? 1 : 1 - Math.exp(-16 * dt);
    const x = (p.x - this.dx + 0.12 * vx - this.x) * k;
    const z = (p.z - this.dz - 0.56 + 0.15 * vz - this.z) * k;
    // A depth change can project the swimmer to the other edge of a rock in
    // one simulation step. Follow that correction without copying the jump.
    const limit = SPEED.factor * SPEED.water * 1.5 * dt;
    const fraction = snap ? 1 : Math.min(1, limit / (Math.hypot(x, z) || 1));
    this.x += x * fraction;
    this.z += z * fraction;
    return this;
  }

  display(p, surge = BODY_SURGE) {
    if (surge === 1 || !p.stroke) return p;
    return { ...p, x: p.x - (1 - surge) * this.dx, z: p.z - (1 - surge) * this.dz };
  }
}
