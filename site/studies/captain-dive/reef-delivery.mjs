// A delivery belongs to one fish. Save its destination when the fish is
// collected, so changing course later cannot swing the bubble around.
export const DELIVERY_SECONDS = 1.6;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// The far gunwale at HOME faces the basalt beach. Tow from its aft corner
// instead. Coordinates are world units, like BoatRoute, independent of redraws.
export const BOWL = Object.freeze({ radius: 1.14, aft: 5.9, offset: -0.52, lag: 0.42 });
export function bowlPlace(route, time) {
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
    const free = BOWL.radius + .65;
    if (gap >= free + .65) continue;
    const push = (free + .65 - gap) ** 2 / 2.6;
    const move = gap < free-.65 ? free-gap : push;
    x += move*(gap ? dx/gap : 1);
    z += move*(gap ? dz/gap : 0);
  }
  return { x, y: 0.055 * Math.sin(2.05 * time + 0.6), z };
}

export function sendFish(position, destination, time, slot) {
  const { x, y, z } = position;
  const dx = destination.x - x, dz = destination.z - z;
  const distance = Math.hypot(dx, dz);
  // Toward the top of the screen, lift and travel add together. Shorten
  // the visible leg before it reaches the guidance text, keeping its bearing.
  const share = distance ? Math.min(1, 6.6 / distance, dz < 0 ? 3 / -dz : 1) : 0;
  return { x, y, z, dx: dx * share, dz: dz * share,
    lift: Math.min(1.85, Math.max(0, -0.12 - y)), time, slot };
}

export function bubblePose(send, now) {
  const age = now - send.time;
  if (age >= DELIVERY_SECONDS - 1e-9) return null;
  const travel = ease((age - 0.24) / (DELIVERY_SECONDS - 0.24));
  const scale = 1 - ease((age - 0.66) / (DELIVERY_SECONDS - 0.66));
  return {
    x: send.x + send.dx * travel,
    y: send.y + send.lift * ease(age / 1.08),
    z: send.z + send.dz * travel,
    radius: (0.78 + 0.17 * ease(age / 0.23)) * scale,
    scale,
  };
}

// Slots are expressed in bowl radii. A larger haul shares the same bowl.
export function bowlSlot(slot, count, t) {
  const columns = Math.ceil(Math.sqrt(count / 2)), rows = Math.ceil(count / columns);
  const row = Math.floor(slot / columns), column = slot % columns;
  const width = Math.min(columns, count - row * columns);
  const phase = t * 1.12 + slot * 2.4;
  const drift = columns === 1 ? 0.17 : 0.064;
  return {
    x: (column - (width - 1) / 2) * 1.30 / columns + drift * Math.sin(phase),
    y: ((rows - 1) / 2 - row) * 1.28 / rows + 0.038 * Math.cos(phase),
    z: 0.074 * Math.cos(phase),
    heading: (slot % 2 ? -1 : 1) * Math.PI / 2 - 0.56 + 0.15 * Math.sin(phase),
    scale: Math.min(0.94, 0.90 / columns, 1.52 / rows),
  };
}

export function sentText(name) {
  const particle = (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? "을" : "를";
  return name + particle + " 물방울에 담아 배로 보냈어요.";
}
