// A delivery belongs to one fish. Save the hull position when the fish is
// collected, so changing course later cannot swing the bubble around.
export const DELIVERY_SECONDS = 1.6;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

export function sendFish(position, boat, time, slot) {
  const { x, y, z } = position;
  const dx = boat.x - x, dz = boat.z - z;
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
  const phase = t * 2 + slot * 2.4;
  return {
    x: (column - (width - 1) / 2) * 1.22 / columns + 0.06 * Math.sin(phase),
    y: ((rows - 1) / 2 - row) * 1.22 / rows + 0.045 * Math.cos(phase),
    z: 0.09 * Math.cos(phase),
    heading: (slot % 2 ? -1 : 1) * Math.PI / 2 - 0.56 + 0.15 * Math.sin(phase),
    scale: Math.min(0.84 / columns, 1.52 / rows),
  };
}

export function sentText(name) {
  const particle = (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? "을" : "를";
  return name + particle + " 물방울에 담아 배로 보냈어요.";
}
