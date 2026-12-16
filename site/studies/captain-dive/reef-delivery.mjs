const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// The far gunwale at HOME faces the basalt beach. Tow from its aft corner
// instead. Coordinates are world units, like BoatRoute, independent of redraws.
export const BOWL = Object.freeze({ radius: 1.14, aft: 5.9, offset: -0.52, lag: 0.42 });
const factor = n => n < 1 ? .9 : 1 + Math.min(6, n - 1) / 12;
export const BOWL_SWELL = .40;
export function bowlRadius(count, age = Infinity) {
  const u = Math.min(1, Math.max(0, age / BOWL_SWELL));
  const before = factor(count - 1), after = factor(count);
  // A small rebound remains visible even at the seven-fish limit.
  const ripple = count && u < 1 ? .026 * Math.sin(Math.PI * ease((u - .28) / .72)) : 0;
  return BOWL.radius * (before + (after - before) * ease(u / .68) + ripple);
}
export function bowlPlace(route, time, radius = BOWL.radius) {
  const age = route.moving ? route.age : 0;
  const tow = ease(age / 0.65) * ease((route.remaining ?? 0) / 7);
  const length = BOWL.aft + BOWL.lag * tow + 0.035 * Math.cos(1.31 * time);
  // Swing around the deep float on departure.
  const swing = route.origin?.z < 0 ? ease(age / 0.14) * (1 - ease((age - 0.27) / 0.40)) : 0;
  const side = BOWL.offset + 0.06 * Math.sin(1.63 * time) + 2.05 * swing;
  // The new shore leaves room for the full swing behind the stern.
  const angle = route.towYaw ?? route.yaw ?? 0;
  let x = route.x - length * Math.cos(angle) + side * Math.sin(angle);
  let z = route.z + length * Math.sin(angle) + side * Math.cos(angle);

  // The tow can cut inside the boat's curved path on an early reversal.
  // Ease it away from the line while keeping at least a float radius free.
  for (const b of route.homes ?? []) {
    const dx=x-b.x, dz=z-b.z, gap=Math.hypot(dx,dz);
    const free = radius + .65;
    if (gap >= free + .65) continue;
    const push = (free + .65 - gap) ** 2 / 2.6;
    const move = gap < free-.65 ? free-gap : push;
    x += move*(gap ? dx/gap : 1);
    z += move*(gap ? dz/gap : 0);
  }
  return { x, y: 0.055 * Math.sin(2.05 * time + 0.6), z };
}

// Slots are expressed in bowl radii. Divide by the growth factor to keep the change in world length linear.
export function bowlSlot(slot, count, t) {
  const columns = Math.ceil(Math.sqrt(count / 2)), rows = Math.ceil(count / columns);
  const row = Math.floor(slot / columns), column = slot % columns;
  const width = Math.min(columns, count - row * columns);
  const phase = t * 1.12 + slot * 2.4;
  const drift = columns === 1 ? 0.17 : 0.064;
  return {
    x: (column - (width - 1) / 2) * 1.23 / columns + drift * Math.sin(phase),
    y: ((rows - 1) / 2 - row) * 1.20 / rows + 0.038 * Math.cos(phase),
    z: 0.074 * Math.cos(phase),
    heading: (slot % 2 ? -1 : 1) * Math.PI / 2 - 0.56 + 0.15 * Math.sin(phase),
    scale: count <= 10 ? (.90 - .052 * (count - 1)) / factor(count) : .28,
  };
}
