import { clamp } from "./rules.mjs?v=1";
import { reefSpecies, SPECIES_COUNT, isSpeciesId } from "./reef-species.mjs?v=fish10";

export const HOME = { x: 0, z: 6 };
export const DEEP_BUOY = { x: -3.1, z: -50 };
export const WHITE_Z = -15, DEEP_Z = -27.5, FOOT_Z = -31.5, LIMIT_Z = -53;
export const underwater = p => p.y < -0.55;
export function nearestBuoy(p) {
  return Math.hypot(p.x - DEEP_BUOY.x, p.z - DEEP_BUOY.z) <
    Math.hypot(p.x - HOME.x, p.z - HOME.z) ? DEEP_BUOY : HOME;
}
export function returnDwell(p, buoy, wentOut, seconds, dt) {
  return wentOut && Math.hypot(p.x - buoy.x, p.z - buoy.z) < 1.16 ? seconds + dt : 0;
}

// South edges in order from the beach. Approach from either end of a place.
const places = [
  [6.65, "감태숲 입구"], [3, "모래 물길"], [-4, "현무암 바위턱"],
  [-9, "감태숲 안쪽"], [WHITE_Z, "하얀 바위 지대"], [DEEP_Z, "깊은 바위"],
];
const placeIndex = z => places.findLastIndex(([edge]) => z <= edge);
export function placeName(z, extended = true) {
  if (!extended && z <= WHITE_Z) return "감태숲 안쪽";
  return z >= 11.85 ? "감태 해안" : z > 9.5 ? "얕은 물가" : places[placeIndex(z)]?.[1] ?? "물속으로";
}
export function entrance(z, target) {
  const here = placeIndex(z);
  if (!target) return here < 0 ? { x: 0, z: places[0][0] } : null;
  const there = placeIndex(target.z);
  if (here === there) return null;
  return { x: 0, z: places[here < there ? there : there + 1][0] };
}
export const RANGE = 4.9;
export const entries = [
  {
    s: 0,
    x: 0.78,
    z: -0.34,
    radiusX: 1.0,
    radiusZ: 0.58,
    pace: 0.75,
    phase: 0.3,
    offset: 0,
  },
  {
    s: 0,
    x: -0.8,
    z: -1.45,
    radiusX: 0.82,
    radiusZ: 0.48,
    pace: 0.67,
    phase: 2.0,
    offset: 0.02,
  },
  {
    s: 1,
    x: -0.85,
    z: -6.45,
    radiusX: 0.62,
    radiusZ: 0.6,
    pace: 0.52,
    phase: 0.82,
    offset: 0.88,
  },
  {
    s: 2,
    x: 1.0,
    z: -11.8,
    radiusX: 1.4,
    radiusZ: 0.65,
    pace: 0.97,
    phase: 2.4,
    offset: -0.22,
  },
];
// The default dive adds a second puffer, a rock bream in the channel between
// the rocks, two stripeys at the far end of the kelp and three neon damsels,
// then three cardinalfish in the shade of the first rock, two opaleyes in the
// surge on the left, a grouper under the deepest rock and a yellowtail that
// circles above the middle of the channel.
const stripey = { s: 4, x: -1.4, z: -13.2, radiusX: 0.75, radiusZ: 0.5, pace: 0.6, phase: 0.4, offset: 0.3 };
const damsel = { s: 5, x: 1.1, z: -4.2, radiusX: 0.8, radiusZ: 0.5, pace: 0.86, phase: 0, offset: 0.12 };
const cardinal = { s: 6, x: -1.55, z: 1.5, radiusX: 0.5, radiusZ: 0.34, pace: 0.42, phase: 0.2, offset: 1.0 };
const opaleye = { s: 7, x: -1.5, z: -4.5, radiusX: 0.9, radiusZ: 0.55, pace: 1.0, phase: 0.9, offset: 0.36 };
export const duelEntries = [
  ...entries,
  { ...entries[2], x: 0.05, z: -10.15, phase: 2.1 },
  { s: 3, x: -1.45, z: -36, radiusX: 0.23, radiusZ: 0.4, pace: 0.46, phase: 1.5, offset: 0.6 },
  stripey,
  { ...stripey, phase: 3.5, offset: 0.42 },
  damsel,
  { ...damsel, x: 1.22, z: -4.08, phase: 0.55, offset: 0.26 },
  { ...damsel, x: 0.98, z: -4.3, phase: 1.15, offset: 0.02 },
  cardinal,
  { ...cardinal, x: -1.43, z: 1.62, phase: 0.75, offset: 1.12 },
  { ...cardinal, x: -1.66, z: 1.4, phase: 1.4, offset: 0.9 },
  opaleye,
  { ...opaleye, phase: 3.6, offset: 0.5 },
  { s: 8, x: 1.42, z: -45, radiusX: 0.18, radiusZ: 0.2, pace: 0.3, phase: 0.6, offset: 0.85 },
  { s: 9, x: 0, z: -7.2, radiusX: 1.2, radiusZ: 2.6, pace: 0.8, phase: 2.2, offset: -0.75 },
];
// Each basalt cluster has the same footprint in the scenery and in the swim rules.
export const comparisonRocks = [
  [-4.5, 7, 1.65, 1.8, 1.42],
  [4.9, 5.6, 1.62, 2.1, 1.72],
  [-4.15, 2.4, 1.4, 2.1, 1.65],
  [4.7, 0.8, 1.55, 1.8, 1.4],
  [-4.7, -2.15, 1.65, 1.84, 1.95],
  [4.15, -3.6, 1.55, 1.9, 1.85],
  [-3.55, -7.65, 1.6, 1.62, 2.4],
  [3.15, -8.25, 1.28, 1.72, 2.1],
  [-4.72, -11.5, 1.78, 2.0, 1.6],
  [4.9, -12.4, 1.7, 2.2, 1.5],
  [-2.9, -16.1, 2.05, 1.7, 2.1],
  [1.4, -16.8, 2.45, 1.65, 2.23],
];
export const rocks = [
  ...comparisonRocks.slice(0, -2),
  [-4.25, -16.1, 2.05, 1.7, 2.1],
  [4.35, -16.8, 2.45, 1.65, 2.23],
  [-3.8, -19.7, 1.95, 1.8, 1.2],
  [5.3, -20.1, 1.55, 2.1, 1.35],
  [1.92, -22.1, 1.16, 1.35, 2.15],
  [-5.1, -23.6, 1.22, 1.45, 1.72],
  [-2.15, -25.3, 1.45, 1.65, 1.95],
  [4.1, -24.9, 1.9, 2.2, 1.52],
  [-6.4, -29.8, 2.28, 1.75, 2.18],
  [6.2, -31.4, 2.35, 2.2, 3.15],
  [-5.9, -32.2, 1.85, 1.45, 2.52],
  [5.2, -36.6, 2.3, 3.1, 2.7],
  [-6.5, -36.8, 1.9, 2.2, 2.8],
  [2.35, -40.2, 1.86, 1.55, 3.6],
  [-4.8, -41.6, 2.15, 2.5, 3.2],
  [4.5, -45, 2.03, 2.4, 2.85],
  [-5.4, -46.3, 1.86, 1.9, 2.4],
  [4, -50.2, 2.1, 2.6, 3.1],
  [-4.8, -54.4, 2.6, 1.75, 2.7],
  [0.3, -55, 3.2, 2.1, 3.5],
];
export const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const drop = 10.8;
const descent = z => smooth((DEEP_Z - z) / (DEEP_Z - FOOT_Z));
// Spend part of the stroke on depth. Use the same path in reverse on the way up.
const extra = 9; // The four-unit crossing takes thirteen units of swimming.
// Most of the extra is spent near the lip and the foot: a pause, a plunge, a soft landing.
const PLUNGE = 0.65;
const effort = u => (1 + 4 * PLUNGE) * smooth(u) -
  120 * PLUNGE * u ** 3 * (1 / 3 - u / 2 + u * u / 5);
const effortRate = u => 6 * u * (1 - u) * (1 - PLUNGE + 5 * PLUNGE * (2 * u - 1) ** 2);
function advanceZ(z, step) {
  if (Math.min(z, z + step) >= DEEP_Z || Math.max(z, z + step) <= FOOT_Z) return z + step;
  const width = DEEP_Z - FOOT_Z;
  let u = clamp((DEEP_Z - z) / width, 0, 1);
  const distance = DEEP_Z - z + extra * effort(u) - step;
  if (distance <= 0) return DEEP_Z - distance;
  if (distance >= width + extra) return DEEP_Z - distance + extra;
  // Invert the ramp from the previous position, a short step away.
  for (let i = 0; i < 6; i++)
    u = clamp(u - (width * u + extra * effort(u) - distance) / (width + extra * effortRate(u)), 0, 1);
  return DEEP_Z - width * u;
}
export const DEPTH_SHIFT = 4.8 - 1.38;
function terrain(reef) {
  const shelfDepth = z => (reef ? 4.8 : 1.38) + 2.13 * smooth((4 - z) / 16) +
    0.9 * smooth((WHITE_Z - z) / 13);
  const routeDepth = z => shelfDepth(z) + drop * descent(z);
  const coastMix = reef ? z => smooth((z - 10.4) / 2.6) : z => smooth((z - 5.8) / 8);
  const bottom = (x, z) => {
    const bed = -shelfDepth(z) - drop * smooth((DEEP_Z + 0.6 - z) / 1.1) - 1.83 +
      0.15 * Math.sin(x * 1.2 + z * 0.47) + 0.09 * Math.cos(z * 0.9 - x * 0.62);
    const coast = reef ? 0.75 + 0.16 * (z - 13.8) + 0.3 * Math.sin(x * 1.7) * Math.cos(z * 1.3)
      : 0.42 + 0.046 * (z - 13.8);
    const shore = coastMix(z);
    return bed * (1 - shore) + coast * shore;
  };
  const waterPose = (x, z) => smooth((-bottom(x, z) - 0.12) / 1.62);
  return { routeDepth, coastMix, bottom, waterPose };
}
export const reef = terrain(true), beach = terrain(false);
export const { routeDepth, bottom, waterPose } = reef;
const ground = cliffs => cliffs === comparisonRocks ? beach : reef;
export function beachStart() {
  return { ...newSwimmer(), x: 0.45, z: 14.4, y: beach.bottom(0.45, 14.4) + 1.06 };
}

export const CAPTAIN = Object.freeze({
  height: 2.15, feet: 1.06, head: "Head", crown: "perch", center: 0.65, radius: 0.97,
});
export function helmetFit(head, crown, air, model = CAPTAIN) {
  const center = head.map((value, i) => mix(value, crown[i], model.center));
  return { center, radius: model.radius * air };
}
export const BOAT = Object.freeze({
  length: 4.04, beam: 1.76, deck: 0.36, south: 2.8,
  inflate: 0.4, launch: 2.05, splash: 0.64, cut: 0.74, board: 1.4, crossing: 0.4,
  southLimit: 7.65, push: 0.5, ropeRadius: 0.86,
});
export function boatPlace(home, time) {
  return {
    x: home.x + (home === HOME ? 0.92 : 1.9),
    y: 0.065 * Math.sin(time * 1.7),
    z: home.z + BOAT.south,
    roll: 0.025 * Math.sin(time * 1.28),
  };
}
const mix = (a, b, u) => a + (b - a) * u;
const railX = home => home === HOME ? 1.52 : 1.9;
export function onDeck(home, time, seconds = 0) {
  const boat = boatPlace(home, time);
  const x = home.x + railX(home);
  const air = smooth(seconds / BOAT.inflate);
  return {
    ...newSwimmer(), x, z: boat.z - 0.27, heading: 0.55, deck: true,
    y: boat.y + BOAT.deck + CAPTAIN.feet + (x - boat.x) * Math.tan(boat.roll),
    pose: 0, air, roll: boat.roll,
  };
}
export function jumpPlace(seconds, time) {
  const t = clamp(seconds, 0, BOAT.launch);
  const deck = onDeck(HOME, time, BOAT.inflate);
  const dive = smooth((t - 0.12) / 0.48);
  const glide = smooth((t - 1.22) / (BOAT.launch - 1.22));
  const sink = clamp((t - 0.75) / (BOAT.launch - 0.75), 0, 1);
  const travel = Math.min(t, 0.75) + (BOAT.launch - 0.75) * (1 - (1 - sink) ** 4) / 4;
  const z = deck.z - 4.1 * travel;
  const y = t < 0.75 ? (1 - t / 0.75) * (deck.y + 5.1 * t)
    : -routeDepth(z) * (1 - (1 - sink) ** 2);
  return {
    ...deck, y, z, heading: deck.heading * (1 - smooth(t / 0.27)), jump: t,
    pose: smooth(t / 0.32), roll: deck.roll * (1 - dive),
    pitch: 2.32 * dive, pitchWeight: 1 - glide,
    cruise: dive * (1 - glide),
    spray: t - BOAT.splash,
  };
}
const entry = jumpPlace(BOAT.splash, 0);
export const splashPoint = { x: entry.x, z: entry.z - 0.7 };
export function swimFromBoat(p, ax, az, dt, heading) {
  if (az > 0) az *= smooth((BOAT.southLimit - p.z) / 0.85);
  swim(p, ax, az, dt, heading);
  p.z = Math.min(p.z, BOAT.southLimit);
  if (p.z > HOME.z) {
    const clearance = mix(0.53, 1.18, smooth((p.z - HOME.z) / 1.45));
    p.y = Math.max(p.y, bottom(p.x, p.z) + clearance);
  }
  // The rope stays inside the ring, leaving space to trigger the return.
  const home = nearestBuoy(p);
  const dx = p.x - home.x, dz = p.z - home.z;
  const distance = Math.hypot(dx, dz);
  if (distance < BOAT.ropeRadius) {
    const angle = Math.atan2(dz, dx);
    p.x = home.x + BOAT.ropeRadius * Math.cos(angle);
    p.z = home.z + BOAT.ropeRadius * Math.sin(angle);
  }
}
export function upRope(from, home, seconds) {
  const t = seconds / riseSeconds(-from.y);
  const turn = smooth(t / 0.78);
  const angle = Math.atan2(from.z - home.z, from.x - home.x) * (1 - turn);
  const radius = mix(Math.hypot(from.x - home.x, from.z - home.z), railX(home), smooth((t - 0.32) / 0.52));
  return {
    x: home.x + radius * Math.cos(angle),
    z: home.z + radius * Math.sin(angle) + 0.4 * smooth((t - 0.64) / 0.36),
    y: riseHeight(from.y, seconds),
    heading: from.heading + deltaAngle(from.heading, Math.PI) * turn,
    cruise: from.cruise * Math.exp(-seconds * 5), turn: from.turn * (1 - turn),
    vx: 0, vz: 0, vy: 0.5 * (1 - smooth((t - 0.7) / 0.3)),
    rope: t,
  };
}
export function boardPlace(home, seconds, time) {
  const deck = onDeck(home, time);
  const lift = smooth((seconds - 0.2) / 0.54);
  const step = smooth((seconds - 0.61) / 0.48);
  const pop = smooth((seconds - 1.14) / (BOAT.board - 1.14));
  return {
    ...deck, z: mix(mix(home.z + 0.4, home.z + 1.18, smooth(seconds / 0.44)), deck.z, step),
    y: mix(-0.14, deck.y, lift) + 0.38 * Math.sin(Math.PI * lift / 2) * (1 - step),
    pose: 1 - lift, roll: deck.roll * lift, air: 1 - pop,
    heading: mix(Math.PI, deck.heading, smooth((seconds - 0.3) / 0.68)), board: seconds, pop,
  };
}
// Cut at the waterline. Let perspective flatten as the kelp comes into reach.
export function boatCamera(p, halfHeight, model = CAPTAIN) {
  const at = (x, y, z) => [p.x + x, p.y + y, p.z + z];
  if (p.rope !== undefined) {
    const lift = smooth(p.rope / 0.45);
    return {
      eye: at(-3.7, -2.6 - 0.65 * lift, -4.6),
      look: at(0.94, 1.58, 0.92), fov: 58, near: 3.6,
    };
  }
  if (p.jump !== undefined) {
    if (p.jump < BOAT.cut) {
      const slide = smooth(p.jump / BOAT.cut);
      return {
        eye: [10.2, 2.55, 3.2 - slide],
        look: [p.x, 1.42 - 0.6 * slide, p.z + 0.16], fov: 46,
      };
    }
    const u = smooth((p.jump - 1.08) / (BOAT.launch - 1.08));
    const strength = 1 - u;
    if (strength < 0.01) return null;
    const angle = mix(0.65, Math.atan2(13.6, 13), u);
    const reach = 7.15 / strength;
    const look = at(0, 0, mix(-0.16, -0.56, u));
    const span = mix(3.85, halfHeight, u);
    return {
      eye: [p.x + 0.8 * strength, p.y + Math.sin(angle) * reach, look[2] + Math.cos(angle) * reach],
      look, fov: 360 / Math.PI * Math.atan(span / reach), reach,
    };
  }
  if (!p.deck) return null;
  const scale = model.height / 2.15;
  const pull = p.board === undefined ? 0 : 1 - smooth(p.board / 1.2);
  const deck = onDeck(nearestBuoy(p), 0);
  return {
    eye: [deck.x + (4.08 + 1.48 * pull) * scale, BOAT.deck + 2.28 * scale, deck.z - (5.93 + 1.5 * pull) * scale],
    look: [deck.x - 0.32 * scale, BOAT.deck + (0.10 - 0.46 * pull) * scale, deck.z + 0.67 - 1.6 * pull],
    fov: 46 + 6 * pull,
  };
}
export function besideBoat(home, slot, currentZ) {
  const boat = boatPlace(home, 0);
  const row = Math.floor(slot / 4);
  const z = row ? boat.z - 4.1 - (row - 1) * 1.25 : boat.z + 1.24;
  const clear = smooth((Math.abs((currentZ ?? z) - boat.z) - BOAT.beam / 2) / 0.26);
  return {
    x: boat.x + (row ? [-0.76, 0.76, -2.2, 2.2] : [1.16, -1.16, 2.52, -2.52])[slot % 4],
    y: mix(-1.08, -0.61, clear), z,
  };
}
export const TRACK_RADIUS = 1.5;
export const TRACK_SECONDS = 1.2;
export const DUEL = Object.freeze({
  hookSeconds: 0.4,
  calmSeconds: [0.8, 2.4],
  warningSeconds: { sudden: 0.2, normal: 0.35, slow: 0.8 },
  speedWeights: { sudden: 0.25, normal: 0.45, slow: 0.30 },
  maxSpeedRun: 3,
  puffSeconds: [0.7, 1.4],
  graceSeconds: 0.25,
  fillSeconds: 3,
  drainPerSecond: 0.025,
  limitSeconds: 14,
  fleeSeconds: 3,
  puffScale: 1.6,
  baitPerDive: 2,
  baitCalmSeconds: [2.2, 3.4],
  baitPuffSeconds: [0.5, 0.7],
  baitFillRate: 1.4,
});

// The rock bream thrashes sooner and more abruptly than the puffer inflates.
// The grouper is slow and heavy: long calm spells, long stands, few surprises.
export const DUEL_PROFILES = Object.freeze({
  puff: DUEL,
  shake: Object.freeze({
    ...DUEL,
    calmSeconds: [0.6, 1.7],
    puffSeconds: [0.5, 1.0],
    speedWeights: { sudden: 0.35, normal: 0.45, slow: 0.2 },
  }),
  burrow: Object.freeze({
    ...DUEL,
    calmSeconds: [1.2, 2.6],
    puffSeconds: [1.0, 1.6],
    speedWeights: { sudden: 0.1, normal: 0.35, slow: 0.55 },
  }),
});

// Draw once per encounter (and once on bait). Frame rate and button presses
// cannot change future rolls. Carry only signals already shown across bait.
export function makeDuelPlan(random, beforeBait = null, profile = DUEL) {
  const seen = beforeBait ? beforeBait.plan.slice(0,
    beforeBait.index + (beforeBait.phase === "calm" ? 0 : 1)).map(cycle => cycle.speed) : [];
  const sample = ([low, high]) => low + random() * (high - low);
  const weights = profile.speedWeights;
  const plan = [];
  let total = 0;
  while (total <= DUEL.limitSeconds + 1e-9) {
    const last = seen.at(-1);
    // With no consecutive sudden puffs, P(sudden | other) = p / (1 - p)
    // keeps the long-run sudden share at p.
    const sudden = beforeBait || last === "sudden" ? 0 :
      last ? weights.sudden / (1 - weights.sudden) : weights.sudden;
    const roll = random();
    let speed;
    if (roll < sudden) speed = "sudden";
    else if (seen.length >= DUEL.maxSpeedRun && seen.slice(-DUEL.maxSpeedRun).every(s => s === last))
      speed = last === "normal" ? "slow" : "normal";
    else {
      const normal = weights.normal / (weights.normal + weights.slow);
      speed = roll < sudden + (1 - sudden) * normal ? "normal" : "slow";
    }
    const calm = sample(beforeBait ? DUEL.baitCalmSeconds : profile.calmSeconds);
    const warning = DUEL.warningSeconds[speed];
    const puff = sample(beforeBait ? DUEL.baitPuffSeconds : profile.puffSeconds);
    plan.push({ speed, calm, warning, puff });
    total += calm + warning + puff;
    seen.push(speed);
  }
  return plan;
}

export function newDuel(plan) {
  return { plan, index: 0, phase: "calm", remaining: plan[0].calm, elapsed: 0,
    fill: 0, heldPuffed: 0, baited: false, outcome: null };
}

// Bait immediately starts a fresh calm interval, even during inflation.
export function baitDuel(state, stock, plan) {
  if (stock <= 0 || state.baited || state.outcome) return state;
  return { ...state, plan, index: 0, baited: true, phase: "calm", remaining: plan[0].calm, heldPuffed: 0 };
}

// How far the warning has come, from 0 (calm) to 1 (release now). Each
// species shows it in its own way: the puffer inflates, the rock bream shakes.
export function duelSignal(state) {
  if (state.phase === "calm") return 0;
  if (state.phase === "puffed") return 1;
  const cycle = state.plan[state.index];
  const progress = clamp(1 - state.remaining / cycle.warning, 0, 1);
  return cycle.speed === "sudden" ? Math.sqrt(progress) : progress;
}
export const duelScale = (state) => 1 + (DUEL.puffScale - 1) * duelSignal(state);

export function advanceDuel(state, held, seconds) {
  if (state.outcome) return state;
  const next = { ...state };
  // Split at signals so a frame crossing a boundary obeys both phases.
  while (seconds > 0 && !next.outcome) {
    const fillRate = (next.baited ? DUEL.baitFillRate : 1) / DUEL.fillSeconds;
    let untilOutcome = DUEL.limitSeconds - next.elapsed;
    if (held && next.phase === "calm")
      untilOutcome = Math.min(untilOutcome, (1 - next.fill) / fillRate);
    if (held && next.phase === "puffed")
      untilOutcome = Math.min(untilOutcome, DUEL.graceSeconds - next.heldPuffed);
    const dt = Math.min(seconds, next.remaining, untilOutcome);
    next.elapsed += dt;
    next.remaining -= dt;
    seconds -= dt;
    if (next.phase === "calm") {
      next.fill = clamp(next.fill + dt * (held ? fillRate : -DUEL.drainPerSecond), 0, 1);
      if (next.fill >= 1 - 1e-9) {
        next.fill = 1;
        next.outcome = "caught";
      }
    } else if (next.phase === "puffed") {
      next.heldPuffed = held ? next.heldPuffed + dt : 0;
      if (next.heldPuffed >= DUEL.graceSeconds - 1e-9) {
        next.fill = 0;
        next.outcome = "burst";
      }
    }
    if (!next.outcome && next.elapsed >= DUEL.limitSeconds - 1e-9) {
      next.elapsed = DUEL.limitSeconds;
      next.outcome = "timeout";
    }
    if (next.remaining <= 1e-9 && !next.outcome) {
      if (next.phase === "calm") {
        next.phase = "warning";
        next.remaining = next.plan[next.index].warning;
      } else if (next.phase === "warning") {
        next.phase = "puffed";
        next.remaining = next.plan[next.index].puff;
      } else {
        next.phase = "calm";
        next.index++;
        next.remaining = next.plan[next.index].calm;
        next.heldPuffed = 0;
      }
    }
  }
  return next;
}

// This excursion starts and ends on the fish's own patrol clock.
export function pufferPlace(entry, patrolTime, fleeLeft) {
  const pos = fishPlace(entry, patrolTime);
  pos.z -= 1.6 * Math.sin(Math.PI * clamp(fleeLeft / DUEL.fleeSeconds, 0, 1)) ** 2;
  return pos;
}
// The grouper's warning is a dash to the nearest basalt. Seen from above, a
// sideways dash reads far better than a dive towards the sea floor.
export function duelRefuge(fish) {
  let edge = Infinity, x = 1, z = 0;
  for (const [rx, rz, width, depth] of rocks) {
    const dx = rx - fish.x, dz = rz - fish.z, length = Math.hypot(dx, dz);
    const gap = length * (1 - 1 / Math.hypot(dx / width, dz / depth));
    if (gap >= edge) continue;
    edge = gap;
    x = dx / length;
    z = dz / length;
  }
  return { x, z, travel: clamp(edge - 0.2, 0.85, 1.25), heading: Math.atan2(x, z) };
}
// It turns its head first, then swims: both run from 0 (calm) to 1 (in the rock).
export const refugePull = (signal) => ({
  turn: smooth(signal * 2.5),
  travel: smooth((signal - 0.12) / 0.88),
});
// Where the captain swims during the dash: along with a fish that leaves, so
// that it stays in the sector, but not back from one that comes closer.
export function duelChase(station, fish, refuge) {
  const dx = fish.x - station.x, dz = fish.z - station.z;
  const away = Math.max(0, (dx * refuge.x + dz * refuge.z) / (Math.hypot(dx, dz) || 1));
  return { x: refuge.x * refuge.travel * away, z: refuge.z * refuge.travel * away };
}
// Part of that way is swum before the dash: an abrupt one outruns the captain.
export const chaseShare = (travel) => 0.45 + 0.55 * travel;
// Only a push clearly away from the fish gives a duel up. Steering towards it,
// as anyone does when it dashes off, must not lose it.
export function steersAway(x, z, dx, dz) {
  const push = Math.hypot(x, z);
  return push >= 0.5 && x * dx + z * dz < -0.5 * push * Math.hypot(dx, dz);
}
// Other fish leave the space around a duel. Each slides along one fixed
// direction, so a patrol passing the middle never flips sides.
export const DUEL_CLEARING = 2.1;
export function clearingOffset(place, home, center) {
  const hx = home.x - center.x, hz = home.z - center.z, h = Math.hypot(hx, hz);
  const ux = h > 0.01 ? hx / h : 0, uz = h > 0.01 ? hz / h : 1;
  const dx = place.x - center.x, dz = place.z - center.z;
  if (Math.hypot(dx, dz) >= DUEL_CLEARING) return { x: 0, z: 0 };
  const along = dx * ux + dz * uz;
  const push = Math.sqrt(DUEL_CLEARING ** 2 - (dx * dx + dz * dz) + along * along) - along;
  return { x: ux * push, z: uz * push };
}
// Fish that swim along with the captain stop where the water still covers them.
export const COMPANION_WAIT_Z = 9.6;
export function companionPlace(point, slot, lane = point.x, { bottom } = reef) {
  // Ashore, the line of followers spreads into rows of four to stay visible.
  const line = COMPANION_WAIT_Z - 0.8 * (Math.floor(slot / 4) % 3);
  const ashore = smooth(point.z - line), z = Math.min(point.z, line);
  const spot = lane + [0.5, -0.5, 1.5, -1.5][slot % 4];
  const x = clamp(point.x + (spot - point.x) * ashore, -5, 5);
  return { x, y: clamp(point.y, bottom(x, z) + 0.4, -0.35), z };
}
// Going up the buoy line takes longer from deeper water.
export const riseSeconds = depth => clamp(0.24 * depth, 1.25, 3.64);
export function riseHeight(from, seconds, terrain = reef) {
  const t = clamp(seconds / (riseSeconds(-from) - 0.25), 0, 1);
  // Spread the extra depth over the stroke without increasing the peak speed.
  const ease = terrain === beach ? smooth(t) : smooth(t) + 1.5 * (t * (1 - t)) ** 2 * (1 - 2 * t);
  return mix(from, -0.14, ease);
}
// Companions rise beside the captain in pairs, one pair below another.
export const risePlace = (p, slot, terrain = reef) => companionPlace({
  x: p.x + (slot % 2 ? -0.85 : 0.85),
  y: p.y - 0.1 - 0.55 * Math.floor(slot / 2),
  z: p.z + (terrain === reef ? (slot % 2 ? 0.8 : -0.8) : 0),
}, slot, p.x, terrain);
export const SECTOR_REACH = 2;
export const SECTOR_HALF_ANGLE = (50 * Math.PI) / 180;
export const DUEL_REACH = 4;
export const DUEL_HALF_ANGLES = Object.freeze(reefSpecies.map(species => species.halfAngle * Math.PI / 180));
export const DUEL_SEARCH_ANGLE = Math.max(...DUEL_HALF_ANGLES);
export const DUEL_STANDOFF = 3.3;
export function rockBlocksTrack(a, b, padding = 0, footprint = 0.9, cliffs = rocks) {
  const { bottom } = ground(cliffs);
  return cliffs.some(([x, z, rx, rz, h]) => {
    const ax = (a.x - x) / (rx + padding), az = (a.z - z) / (rz + padding);
    const dx = (b.x - a.x) / (rx + padding), dz = (b.z - a.z) / (rz + padding);
    const t = clamp(-(ax * dx + az * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return (ax + t * dx) ** 2 + (az + t * dz) ** 2 < footprint &&
      a.y + (b.y - a.y) * t < bottom(x, z) + h;
  });
}
export function duelStation(fish, swimmer) {
  const approach = Math.atan2(swimmer.x - fish.x, swimmer.z - fish.z);
  // Use the same hull clearance as slideRocks, including the lower body.
  const center = { x: fish.x, y: fish.y - 0.25, z: fish.z };
  const from = { x: swimmer.x, y: swimmer.y - 0.25, z: swimmer.z };
  let firstOpen;
  for (let degrees = 0; degrees <= 180; degrees += 15) {
    // Rather slide along a rock than swim through the fish to its far side.
    if (degrees > 90 && firstOpen) break;
    for (const sign of [1, -1]) {
      const angle = approach + sign * degrees * Math.PI / 180;
      const station = { x: fish.x + DUEL_STANDOFF * Math.sin(angle),
        y: center.y, z: fish.z + DUEL_STANDOFF * Math.cos(angle) };
      if (rockBlocksTrack(center, station, 0.31, 1)) continue;
      firstOpen ??= station;
      if (!rockBlocksTrack(from, station, 0.31, 1)) return station;
    }
  }
  return firstOpen ?? from;
}
export const isSector = (mode) => mode === "sector" || mode === "burst" || mode === "duel";
export function inTrackRange(mode, dx, dz, heading, reach = SECTOR_REACH, halfAngle = SECTOR_HALF_ANGLE) {
  const distance = Math.hypot(dx, dz);
  if (!isSector(mode)) return distance <= TRACK_RADIUS;
  const forward = dx * Math.sin(heading) - dz * Math.cos(heading);
  return (
    distance <= reach &&
    forward >= distance * Math.cos(halfAngle) - 1e-9
  );
}
// Speed up along the same curved patrol without changing position or tangent at onset.
const WINDUP = 0.2,
  DART = 0.7,
  COOLDOWN = 3.0,
  EXTRA_TIME = 2.5;
export function newPatrol() {
  return { time: 0, elapsed: Infinity, darting: false };
}
export function beginDart(patrol) {
  if (patrol.elapsed < WINDUP + DART + COOLDOWN) return false;
  patrol.elapsed = 0;
  return true;
}
export function advancePatrol(patrol, dt) {
  const u = (t) => smooth((t - WINDUP) / DART);
  const prev = patrol.elapsed;
  patrol.elapsed += dt;
  patrol.time += dt + EXTRA_TIME * (u(patrol.elapsed) - u(prev));
  patrol.darting = patrol.elapsed > WINDUP && patrol.elapsed < WINDUP + DART;
  return patrol.time;
}
export const deltaAngle = (a, b) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a));
export function newSwimmer() {
  return {
    x: HOME.x + 0.72,
    z: HOME.z - 0.17,
    y: -0.35,
    vx: 0,
    vz: 0,
    vy: 0,
    heading: 0,
    turn: 0,
    offset: 0,
    cruise: 0,
    verticalTime: 0,
  };
}
export function fishPlace(e, time, { routeDepth } = reef) {
  const a = time * e.pace + e.phase,
    z = e.z + e.radiusZ * Math.cos(a);
  return {
    x: e.x + e.radiusX * Math.sin(a),
    y: -routeDepth(z) - e.offset + 0.09 * Math.sin(a * 1.34),
    z,
  };
}
export function slideRocks(p, padding = 0.31, cliffs = rocks) {
  const { bottom } = ground(cliffs);
  for (const [x, z, rx, rz, h] of cliffs) {
    if (Math.abs(p.z - z) > rz + padding) continue;
    if (p.y - 0.25 > bottom(x, z) + h) continue;
    const dx = (p.x - x) / (rx + padding),
      dz = (p.z - z) / (rz + padding),
      l = Math.hypot(dx, dz);
    if (l >= 1) continue;
    if (l < 0.0001) {
      p.x = x + rx + padding;
      continue;
    }
    p.x = x + (dx * (rx + padding)) / l;
    p.z = z + (dz * (rz + padding)) / l;
  }
}
export function swim(p, axisX, axisZ, dt, faceHeading, cliffs = rocks) {
  const { bottom, waterPose, routeDepth } = ground(cliffs);
  const norm = Math.max(1, Math.hypot(axisX, axisZ)),
    speed = 2.25 + 0.8 * waterPose(p.x, p.z);
  const wx = (axisX / norm) * speed,
    wz = (axisZ / norm) * speed;
  const k = blend(Math.abs(wx) + Math.abs(wz) > 0.01 ? 10.8 : 15, dt);
  p.vx += (wx - p.vx) * k;
  p.vz += (wz - p.vz) * k;
  const oldX = p.x,
    oldZ = p.z,
    oldY = p.y;
  p.z = clamp(advanceZ(p.z, p.vz * dt), cliffs === comparisonRocks ? -15.1 : LIMIT_Z, 15.8);
  // Follow the sides of the chute before descending between the lower rocks.
  const wall = smooth((DEEP_Z + 0.5 - p.z) / 2.2) * smooth((p.z - FOOT_Z + 3) / 2);
  const limit = 5 - 2.25 * wall;
  p.x = clamp(p.x + p.vx * dt, -limit, limit);
  slideRocks(p, 0.31, cliffs);
  const sink = drop * (descent(p.z) - descent(oldZ));
  p.y -= sink;
  const submerged = clamp(
    -routeDepth(p.z) - p.offset,
    bottom(p.x, p.z) + 0.53,
    -0.52,
  );
  const swimming = waterPose(p.x, p.z);
  const desired =
    (bottom(p.x, p.z) + 1.06) * (1 - swimming) + submerged * swimming;
  p.y += clamp((desired - p.y) * 3.4, -1.45, 1.45) * dt;
  p.vy = (p.y - oldY) / dt;
  p.verticalTime =
    Math.abs(p.vy) > 0.31
      ? p.verticalTime + dt
      : Math.max(0, p.verticalTime - dt * 2);
  const travelled = Math.hypot(p.x - oldX, p.z - oldZ, sink) / dt;
  p.cruise += (Math.min(1, travelled / speed) - p.cruise) * blend(5, dt);
  const heading = faceHeading ?? (Math.hypot(wx, wz) > 0.09 ? Math.atan2(wx, -wz) : p.heading);
  const angle = deltaAngle(p.heading, heading);
  p.turn = clamp(angle * 1.6, -1.3, 1.3);
  p.heading += angle * blend(11, dt);
}
export function closestHit(a, b, animals) {
  const x = b.x - a.x,
    y = b.y - a.y,
    z = b.z - a.z,
    len = x * x + y * y + z * z;
  let best = null,
    first = 2;
  for (const fish of animals) {
    if (fish.caught) continue;
    const p = fish.node.position,
      u = clamp(
        ((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (len || 1),
        0,
        1,
      );
    if (u >= first) continue;
    const radius = fish.s === 1 ? 0.58 : 0.53;
    if (
      Math.hypot(p.x - a.x - u * x, p.y - a.y - u * y, p.z - a.z - u * z) <=
      radius
    ) {
      first = u;
      best = fish;
    }
  }
  return best;
}
export function initialRecord(value) {
  const number = (n) =>
    Number.isFinite(n) ? clamp(Math.floor(n), 0, 999999) : 0;
  const counts = Array.isArray(value?.counts) ? value.counts : [];
  return {
    // Records saved when there were fewer species gain empty counts.
    counts: Array.from({ length: SPECIES_COUNT }, (_, i) => number(counts[i])),
    runs: number(value?.runs),
    target: isSpeciesId(value?.target) ? value.target : null,
    ...(value?.giftSeen === true && { giftSeen: true }),
    ...(value?.whiteMemoSeen === true && { whiteMemoSeen: true }),
    ...(value?.whiteRadioSeen === true && { whiteRadioSeen: true }),
  };
}
export function registerReturn(previous, companions) {
  const next = initialRecord(previous);
  for (const s of companions)
    next.counts[s] = Math.min(999999, next.counts[s] + 1);
  next.runs = Math.min(999999, next.runs + 1);
  return next;
}
