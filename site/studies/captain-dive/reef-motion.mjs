import { SHORT, strokeLead, strokeStep } from "./kid-stroke.mjs";
import { clamp } from "./rules.mjs?v=1";
import { HABITATS, HALF_WIDTH, FOREST_EDGE, homeOf, contains, reefSpecies, SPECIES_COUNT, isSpeciesId } from "./reef-species.mjs?v=kid3";

export const SPEED = Object.freeze({ factor: 1.15, shore: 2.25, water: 3.05, flee: 1.6 });
export const BRAKE = Object.freeze({ band: 1.25, stop: 0.005, rope: 3.3, ring: 1.16, slow: 0.14 });
export const BACKSTEP = Object.freeze({ angle: 60, margin: 6, seconds: 0.30, share: 0.38 });
export const SHY = Object.freeze({
  near: 3, far: 3.45, leash: 2.5, share: 0.54, returnSpeed: 0.85, padding: 0.18,
});
// Preserve the comparison studies and the explicit ?who=stick / ?who=captain routes.
const query = new URLSearchParams(globalThis.location?.search);
const study = query.get("study") ?? "duel";
const who = query.get("who") ?? (globalThis.document ? (study === "duel" ? "kid" : "stick") : "captain");
const kid = who === "kid" && study === "duel";
const stick = kid || who === "stick"; // shared dimensions, boat and camera
const scale = stick ? 1.25 : 1;
export const CAPTAIN = Object.freeze({
  scale, height: 2.15 * scale, feet: 1.06 * scale, padding: 0.31 * scale,
  floor: stick ? 1.38 : 0.53, head: "Head", crown: "perch",
  center: stick ? 0.5 : 0.6,
  radius: kid ? 0.645 : stick ? 0.28 * scale : 0.97,
  model: kid ? "kid" : stick ? "stick" : "captain",
});

export const HOME = { x: 0, z: 6 };
export const DEEP_BUOY = { x: -3.1, z: -50 };
export const WHITE_Z = -15, DEEP_Z = -27.5, FOOT_Z = -31.5, LIMIT_Z = -53;
export const underwater = p => p.y < -0.55;
export function nearestBuoy(p) {
  return Math.hypot(p.x - DEEP_BUOY.x, p.z - DEEP_BUOY.z) <
    Math.hypot(p.x - HOME.x, p.z - HOME.z) ? DEEP_BUOY : HOME;
}
export function returnDwell(p, buoy, wentOut, seconds, dt) {
  return wentOut && Math.hypot(p.x - buoy.x, p.z - buoy.z) < BRAKE.ring ? seconds + dt : 0;
}

// South edges in order from the beach. Approach from either end of a place.
const places = [
  [6.65, "감태숲 입구"], [3, "모래 물길"], [-4, "현무암 바위턱"],
  [-9, "감태숲 안쪽"], [WHITE_Z, "하얀 바위 지대"], [DEEP_Z, "깊은 바위"],
];
const placeIndex = z => places.findLastIndex(([edge]) => z <= edge);
export function placeName(z, extended = true, x) {
  if (x !== undefined && z >= FOREST_EDGE) {
    const area = HABITATS.find(h => contains(h, x, z));
    if (area) return area.name;
    if (z > 6.65) return "감태숲 입구";
  }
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
// Small schoolmates are scenery. Only full-sized fish take part in tracking.
const stripey = { s: 4, x: 10.5, z: 9.1, radiusX: 0.75, radiusZ: 0.5, pace: 0.6, phase: 0.4, offset: 0.3 };
const damsel = { s: 5, x: -4.12, z: 3.75, radiusX: 0.46, radiusZ: 0.48, pace: 0.86, phase: 0, offset: 0.98 };
const cardinal = { s: 6, x: 8.0, z: -6.15, radiusX: 0.48, radiusZ: 0.34, pace: 0.42, phase: 0.2, offset: 0.65 };
const opaleye = { s: 7, x: -11.42, z: 8.23, radiusX: 0.51, radiusZ: 0.43, pace: 1.0, phase: 0.9, offset: 0.36 };
export const duelEntries = [
  { ...entries[0], x: -10.4, z: -4.7, offset: -0.34,
    school: [[-1.8, -0.7], [-1, -1.4], [0.15, -1.25], [-1.05, 0], [-0.88, 1.1], [0.25, 1.32]] },
  { ...entries[1], x: -8.1, z: -5.6, offset: -0.44,
    school: [[-0.6, -1.18], [0.68, -1], [1.42, -0.1], [0.92, 1.07], [-0.07, 1.45]] },
  { ...entries[2], x: 11.05, z: -0.17, radiusX: 0.36, radiusZ: 0.19, offset: 0.81 },
  { ...entries[3], x: 1.55, z: 1.25 },
  { ...entries[3], x: -2.2, z: -2.65, phase: 0.3 },
  { s: 3, x: -1.45, z: -36, radiusX: 0.23, radiusZ: 0.4, pace: 0.46, phase: 1.5, offset: 0.6 },
  { ...stripey, school: [[0, -1.1], [-0.47, 1.03]] },
  { ...stripey, x: 9.0, z: 8.35, phase: 1.1, offset: 0.42, school: [[-0.9, -0.47], [0.06, 1.03]] },
  { ...damsel, school: [[0.24, 0.76]] },
  { ...damsel, x: -3.64, z: 3.02, phase: 0.55, offset: 0.94 },
  { ...damsel, x: 4.12, z: -1.05, phase: 1.15, offset: 0.95, school: [[-0.2, 0.74]] },
  { ...damsel, x: 3.71, z: -1.84, phase: 1.7, offset: 0.97 },
  { ...cardinal, school: [[-0.78, 0.05], [-0.39, -0.95], [0.32, 0.78]] },
  { ...cardinal, x: 9.1, z: -6.95, phase: 0.75, offset: 0.72, school: [[0.91, 0.1]] },
  { ...opaleye, school: [[-0.72, -0.79], [0.62, -0.9]] },
  { ...opaleye, x: -8.36, z: 6.72, phase: 3.6, offset: 0.5, school: [[-0.8, 0.4]] },
  { s: 8, x: 1.42, z: -45, radiusX: 0.18, radiusZ: 0.2, pace: 0.3, phase: 0.6, offset: 0.85 },
  // Skew the circuit around the tall chalk pillar without moving any of the rocks.
  { s: 9, x: 0.95, z: -21.92, radiusX: 2.34, radiusZ: 2.86, skew: 0.22, pace: 0.8, phase: 2.2, offset: -0.92 },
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
export const GROTTO = [11.05, -3.35, 2.82, 2.32, 3.55];
export const EAVE = [13.25, 7.85, 1.58, 2.05, 3.25];
export const offshoreRocks = [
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
export const seaweedRocks = [
  [-13.85, 7.25, 0.86, 1.24, 2.34],
  [-12.95, 9.9, 0.74, 0.88, 1.98],
  [-7.32, 5.16, 0.8, 0.82, 1.89],
];
export const jambs = [-1, 1].map(sign => [GROTTO[0] + sign * 2, -1.35, 0.87, 1.38, 2.28]);
export const rocks = [
  GROTTO, EAVE,
  [-4.15, -7.8, 0.92, 1.18, 1.74],
  [3.15, -8.25, 1.28, 1.72, 2.1],
  ...seaweedRocks, ...jambs,
  ...offshoreRocks,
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
  // Crossing the cliff still costs the old number of seconds, including partial steps.
  const before = DEEP_Z - z - width * u;
  const distance = width * u + extra * effort(u) + (before - step) / SPEED.factor;
  if (distance <= 0) return DEEP_Z - distance * SPEED.factor;
  if (distance >= width + extra) return FOOT_Z - (distance - width - extra) * SPEED.factor;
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
  return { ...newSwimmer(), x: 0.45, z: 14.4, y: beach.bottom(0.45, 14.4) + CAPTAIN.feet };
}

export function helmetFit(head, crown, air, model = CAPTAIN) {
  const center = head.map((value, i) => mix(value, crown[i], model.center));
  return { center, radius: model.radius * air };
}
// Scale the whole open hull independently of the captain.
const boatScale = stick ? 1.5 : 1;
const stock = Object.freeze({ length: 4.04, beam: 1.76, deck: 0.08 });
// Measured in the standing bind pose. Deck fittings and the actor use one scale.
export const KID_UNIT = CAPTAIN.height / 0.99913636217;
const prepare = kid ? 0.68 : 0;
export const ROPE_PULL_RATE = 1.25;
export const RETURN = Object.freeze({
  releaseY: -2.94, clearRise: 1.48, releaseFade: 0.22,
  crest: 0.20, crestRise: 0.16, settle: 0.25, breath: 0.36, flagGap: 0.12,
  turn: 0.32, swim: SHORT, rail: 0.90, seated: 0.24,
  grip: 0.210 * KID_UNIT, pullStart: 14 / 60,
  surfaceX: 1.48, surfaceZ: 0.38,
  railGap: 0.292 * KID_UNIT, railHeight: 0.860, catchTime: 11 / 30,
});
const cutToSeat = RETURN.breath + RETURN.turn + RETURN.swim + RETURN.rail;
export const BOAT = Object.freeze({
  stock, scale: boatScale, length: stock.length * boatScale, beam: stock.beam * boatScale,
  deck: stock.deck * boatScale, south: 2.8 * boatScale, deepSouth: stick ? 3.05 : 2.8,
  // Leave the launch lane at x=1.52. The deep bow fits between two basalt outcrops.
  homeX: 1.52 - 0.60 * boatScale, deepX: stick ? 2.74 : 1.9,
  riseEnd: 0.4 * scale, railGap: stick ? 0.92 : 0.74, deckInset: kid ? 0 : stick ? 0.14 * boatScale : 0.27,
  seat: 0.15968 * KID_UNIT, prepare, stand: 0.50,
  railLift: stick ? 0.92 : 0.38,
  landingZ: 4.2525,
  // Seconds reserved at the surface for the transfer from the line to the rail.
  transfer: 0.44, deepTransfer: 0.55, grip: 0.92,
  deckView: stick ? 1.4 : 1,
  inflate: 0.4, launch: 2.05, splash: 0.64, cut: 0.74,
  board: kid ? cutToSeat + RETURN.seated : 1.4, crossing: 0.4,
  southLimit: 7.65, push: 0.5, ropeRadius: stick ? 0.91 : 0.86,
});
export function boatPlace(home, time) {
  return {
    x: home.x + (home === HOME ? BOAT.homeX : BOAT.deepX),
    y: 0.065 * Math.sin(time * 1.7),
    z: home.z + (home === HOME ? BOAT.south : BOAT.deepSouth),
    roll: 0.025 * Math.sin(time * 1.28),
  };
}
const mix = (a, b, u) => a + (b - a) * u;
const railX = home => home === HOME ? BOAT.homeX + 0.60 * BOAT.scale : BOAT.deepX;
export function onDeck(home, time, seconds = 0) {
  const boat = boatPlace(home, time);
  const x = home.x + railX(home);
  const air = smooth(seconds / BOAT.inflate);
  return {
    ...newSwimmer(), x, z: boat.z - BOAT.deckInset, heading: kid ? 0 : 0.55, deck: true,
    y: boat.y + BOAT.deck + CAPTAIN.feet + (x - boat.x) * Math.tan(boat.roll),
    pose: 0, air, roll: boat.roll,
  };
}
export function jumpPlace(seconds, time) {
  const t = clamp(seconds - BOAT.prepare, 0, BOAT.launch);
  const deck = onDeck(HOME, time, BOAT.inflate);
  const dive = smooth((t - 0.12) / 0.48);
  const glide = smooth((t - 1.22) / (BOAT.launch - 1.22));
  const sink = clamp((t - 0.75) / (BOAT.launch - 0.75), 0, 1);
  const travel = Math.min(t, 0.75) + (BOAT.launch - 0.75) * (1 - (1 - sink) ** 4) / 4;
  // Cover the extra width before splashdown; leave the initial patrol approach intact.
  const speed = stick ? (deck.z - BOAT.landingZ) / (0.75 + (BOAT.launch - 0.75) / 4) : 4.1;
  const z = deck.z - speed * travel;
  const y = t < 0.75 ? (1 - t / 0.75) * (deck.y + 5.1 * BOAT.scale * t)
    : -routeDepth(z) * (1 - (1 - sink) ** 2);
  return {
    ...deck, y, z, heading: deck.heading * (1 - smooth(t / 0.27)), jump: t,
    prep: Math.min(seconds, BOAT.prepare),
    pose: smooth(t / 0.32), roll: deck.roll * (1 - dive),
    pitch: 2.32 * dive, pitchWeight: 1 - glide,
    cruise: dive * (1 - glide),
    spray: t - BOAT.splash,
  };
}
const entry = jumpPlace(BOAT.prepare + BOAT.splash, 0);
export const splashPoint = { x: entry.x, z: entry.z - 0.7 * scale };
export function swimFromBoat(p, ax, az, dt, heading, north = LIMIT_Z) {
  swim(p, ax, az, dt, heading, rocks, north, BOAT.southLimit);
  if (p.z > HOME.z) {
    const clearance = mix(CAPTAIN.floor, 1.18 * scale, smooth((p.z - HOME.z) / 1.45));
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
// 9th rig, rope-pull.json samples[].rise in game units at 60 Hz.
// The two frames of shared grip count once. The last sample closes the cycle.
const lift = [
  0, 0.016570583, 0.033141795, 0.051501262, 0.073315495, 0.100015479,
  0.132699853, 0.172057929, 0.218325968, 0.271267558, 0.330193423, 0.39400567,
  0.461271775, 0.530326667, 0.599381622, 0.666648382, 0.730459961, 0.789385917,
  0.842327923, 0.888595612, 0.927954213, 0.960638024, 0.987337567, 1.009152432,
  1.027511804, 1.044082394, 1.060653723, 1.079013032, 1.100827302, 1.127527296,
  1.160211621, 1.199569712, 1.245837637, 1.298779218, 1.357705199, 1.421517564,
  1.488783333, 1.557838298, 1.626893323, 1.694160012, 1.75797155, 1.816897644,
  1.869839695, 1.916107468, 1.955465919, 1.988149888, 2.01484934, 2.036664058,
  2.055023546,
];
function pullRise(time) {
  const last = lift.length - 1, frame = 60 * time;
  const cycles = Math.floor(frame / last), part = frame - cycles * last;
  const i = Math.floor(part);
  return cycles * lift[last] + mix(lift[i], lift[i + 1], part - i);
}
function timeAtRelease(height, end) {
  let start = 0;
  for (let i = 0; i < 44; i++) {
    const t = (start + end) / 2;
    if (height(t) < RETURN.releaseY) start = t;
    else end = t;
  }
  return end;
}
export function ropeAscent(startY, rate = ROPE_PULL_RATE) {
  rate = clamp(rate, 0.1, 1.3);
  const phase = t => RETURN.pullStart + t * rate;
  const base = pullRise(phase(0));
  const held = t => startY + pullRise(phase(t)) - base;
  const free = t => riseHeight(startY, t);
  const duration = riseSeconds(-startY);
  if (startY >= RETURN.releaseY) {
    return { duration, releaseAt: 0, heightAt: free, pullTimeAt: () => phase(0) };
  }
  const cycles = Math.ceil((RETURN.releaseY - startY) / lift.at(-1));
  const releaseAt = timeAtRelease(held, cycles * (lift.length - 1) / (60 * rate));
  const join = timeAtRelease(free, duration - RETURN.settle);
  // Start the free rise at the outgoing palm speed. Integrating a smoothstep
  // brings its clock back to normal before the crest and the breathing pause.
  const h = 1e-6;
  const ratio = (held(releaseAt) - held(releaseAt - h)) / (free(join + h) - free(join));
  const blend = 0.24, delay = blend * (1 - ratio) / 2;
  return {
    duration: releaseAt + duration - join + delay,
    releaseAt,
    pullTimeAt: t => phase(Math.min(t, releaseAt)),
    heightAt(t) {
      if (t < releaseAt) return held(t);
      const dt = t - releaseAt, u = dt / blend;
      const advance = dt >= blend ? dt - delay :
        blend * (ratio * u + (1 - ratio) * u ** 3 * (1 - 0.5 * u));
      return free(join + advance);
    },
  };
}
export function upRope(from, home, seconds) {
  const ascent = kid ? from.ascent ?? ropeAscent(from.y) : null;
  const duration = ascent?.duration ?? riseSeconds(-from.y), t = seconds / duration;
  if (kid) {
    // Release by root height, independently of the head pose and gift size.
    const height = ascent.heightAt(seconds), surfaceIn = duration - seconds;
    const release = smooth((height - RETURN.releaseY) / RETURN.clearRise);
    const angle = Math.atan2(from.z - home.z, from.x - home.x) * (1 - smooth(t / 0.70));
    // Open the radius before circling to the surface spot. A straight chord
    // from the far side would pass through the float.
    const radius = mix(RETURN.grip, Math.hypot(RETURN.surfaceX, RETURN.surfaceZ), release);
    const azimuth = mix(angle, Math.atan2(RETURN.surfaceZ, RETURN.surfaceX), release);
    const wave = smooth((RETURN.settle + RETURN.crestRise - surfaceIn) / RETURN.crestRise) *
      smooth(surfaceIn / RETURN.settle);
    return {
      x: home.x + radius * Math.cos(azimuth) + RETURN.flagGap * release,
      z: home.z + radius * Math.sin(azimuth),
      y: height + RETURN.crest * wave, heading: angle * (1 - release) - Math.PI / 2,
      vx: 0, vy: 0, vz: 0, cruise: 0, turn: 0, stroke: null,
      pullTime: ascent.pullTimeAt(seconds), releaseAt: ascent.releaseAt,
      rope: t, ropeSeconds: seconds, release, buoy: [home.x, home.z],
      returnStage: "line", surfaceIn,
    };
  }
  const transfer = home === DEEP_BUOY ? BOAT.deepTransfer : BOAT.transfer;
  const release = smooth((seconds - (duration - transfer)) / transfer);
  const turn = smooth(stick ? seconds / (duration - transfer) : t / 0.78);
  const angle = Math.atan2(from.z - home.z, from.x - home.x) * (1 - turn);
  const start = Math.hypot(from.x - home.x, from.z - home.z);
  // Circle within arm's reach and face the line until the head clears the water.
  const grip = mix(start, BOAT.grip, smooth(seconds / 0.14));
  const radius = stick ? mix(grip, railX(home), release)
    : mix(start, railX(home), smooth((t - 0.32) / 0.52));
  const facing = angle - Math.PI / 2;
  return {
    x: home.x + radius * Math.cos(angle),
    z: home.z + radius * Math.sin(angle) + BOAT.riseEnd * (stick ? release : smooth((t - 0.64) / 0.36)),
    y: riseHeight(from.y, seconds),
    heading: stick ? facing + deltaAngle(facing, Math.PI) * release
      : from.heading + deltaAngle(from.heading, Math.PI) * turn,
    release: stick ? release : undefined,
    cruise: from.cruise * Math.exp(-seconds * 5), turn: from.turn * (1 - turn),
    vx: 0, vz: 0, vy: 0.5 * (1 - smooth((t - 0.7) / 0.3)),
    rope: t, ropeSeconds: seconds,
  };
}
function surfacePlace(home, seconds, time) {
  if (seconds > cutToSeat) {
    const pop = smooth((seconds - cutToSeat) / RETURN.seated);
    return { ...onDeck(home, time), returnStage: "seated", air: 1 - pop, pop };
  }
  const boat = boatPlace(home, time);
  // Keep the existing camera, parrot and swimming clocks at zero during the breath.
  const surface = Math.max(0, seconds - RETURN.breath);
  const turn = smooth(surface / RETURN.turn);
  const stroke = clamp(surface - RETURN.turn, 0, RETURN.swim);
  const rail = Math.max(0, surface - RETURN.turn - RETURN.swim);
  // Aim at the straight part of the near gunwale, clear of the oarlocks.
  const startX = home.x + RETURN.surfaceX, startZ = home.z + RETURN.surfaceZ;
  const endX = boat.x + (home === HOME ? 0.88 : -0.12);
  const endZ = boat.z - BOAT.beam / 2 - RETURN.railGap;
  const course = Math.atan2(endX - startX, startZ - endZ);
  const facing = -Math.PI / 2 + deltaAngle(-Math.PI / 2, course) * turn;
  const stand = smooth((stroke - 1.00) / (RETURN.swim - 1.00));
  // Integrate the same kick and pull pulses as free swimming over this short route.
  const travel = (stroke + strokeLead({ time: stroke, period: RETURN.swim })) / RETURN.swim;
  return {
    ...newSwimmer(), air: 1, pose: 1,
    // Clear the leaning flag with the larger helmet. Rejoin the original path
    // during the turn, before the first stroke and the parrot's takeoff.
    x: mix(startX, endX, travel) + RETURN.flagGap * (1 - turn),
    z: mix(startZ, endZ, travel), y: -0.14,
    heading: facing + deltaAngle(facing, -Math.PI) * stand,
    returnStage: seconds < RETURN.breath ? "breath" : surface < RETURN.turn ? "turn" :
      seconds < cutToSeat - RETURN.rail ? "swim" : "rail",
    surface, breathLeft: Math.max(0, RETURN.breath - seconds),
    strokeTime: stroke, stand, railTime: rail, railZ: endZ + RETURN.railGap,
  };
}
export function boardPlace(home, seconds, time) {
  if (kid) return surfacePlace(home, seconds, time);
  const deck = onDeck(home, time);
  const railStop = deck.z + BOAT.deckInset - BOAT.beam / 2 - BOAT.railGap;
  const lift = smooth((seconds - 0.2) / 0.54);
  const step = smooth((seconds - 0.61) / (stick ? 0.55 : 0.48));
  const settle = stick ? smooth((seconds - 0.93) / 0.26) : step;
  const pop = smooth((seconds - 1.14) / (BOAT.board - 1.14));
  return {
    ...deck, z: mix(mix(home.z + BOAT.riseEnd, railStop, smooth(seconds / 0.44)), deck.z, step),
    y: mix(-0.14, deck.y, lift) + BOAT.railLift * Math.sin(Math.PI * lift / 2) * (1 - settle),
    pose: 1 - lift, roll: deck.roll * lift, air: 1 - pop,
    heading: mix(Math.PI, deck.heading, smooth((seconds - 0.3) / 0.68)), board: seconds, pop,
  };
}
function surfaceCamera(p) {
  const home = nearestBuoy(p);
  const follow = smooth((p.surface ?? 0) / (RETURN.turn + RETURN.swim));
  const x = home.x + RETURN.grip + follow * (home === HOME ? 0.94 : 2.06);
  const z = home.z + (home === HOME ? 2.10 : 0.95) * follow;
  return {
    // Ease sideways on the swim so the hat no longer hides the far hand.
    eye: [x + mix(8.8, 10.1, follow), 3.45, z - mix(5.2, 1.55, follow)],
    look: [x - 0.32 * (1 - follow), 0.28, z + 0.25 * follow], near: 0.25, fov: 50,
  };
}
// Cut at the waterline. Let perspective flatten as the kelp comes into reach.
export function boatCamera(p, halfHeight, model = CAPTAIN) {
  if (p.surface != null) return surfaceCamera(p);
  const scale = model.height / 2.15;
  const at = (x, y, z) => [p.x + x, p.y + y, p.z + z];
  if (p.rope !== undefined) {
    const lift = smooth(p.rope / 0.45);
    if (stick) {
      const home = nearestBuoy(p), boat = boatPlace(home, 0);
      const depth = Math.max(0, -p.y);
      // At the deep buoy the rope is off the stern. Keep both ends of the climb in view.
      const wide = home === DEEP_BUOY ? 1 - smooth((p.rope - 0.38) / 0.54) : 0;
      const axis = boat.x + 0.60 * wide * (p.x - boat.x);
      const below = {
        eye: [axis - 0.75, p.y - 4.4 - 0.5 * lift, boat.z - 13.5 - 3.5 * wide],
        look: [axis - 0.12, p.y + 0.75 + depth * (0.38 - 0.19 * wide), boat.z - 2.3],
        // Clip foreground rocks at the foot of the deep rope.
        fov: 61 + 4 * wide, near: 3.6 + 7.8 * wide,
      };
      if (!kid) return below;
      below.look[0] = mix(below.look[0], home.x + 0.18, smooth(p.rope / 0.56));
      // Move around the swimmer as the last part of the ascent brings the face above water.
      const u = 1 - smooth(p.surfaceIn / 0.90);
      const top = surfaceCamera(p);
      for (const key of ["eye", "look"]) {
        below[key] = below[key].map((v, i) => mix(v, top[key][i], u));
      }
      below.fov = mix(below.fov, top.fov, u);
      below.near = mix(below.near, top.near, u);
      return below;
    }
    return {
      eye: at(-3.7 * scale, (-2.6 - 0.65 * lift) * scale, -4.6 * scale),
      look: at(0.94, 1.58, 0.92), fov: 58, near: 3.6,
    };
  }
  if (p.jump !== undefined) {
    if (p.jump < BOAT.cut) {
      const slide = smooth(p.jump / BOAT.cut);
      if (stick) {
        const boat = boatPlace(HOME, 0);
        return {
          eye: [boat.x + 15.9, 4.6, boat.z - 8.0],
          look: [boat.x, 1.7 - 0.65 * slide, boat.z - 0.8 - 0.55 * slide], fov: 46,
        };
      }
      return {
        eye: [p.x + (10.2 - 1.52) * scale, 2.55 * scale, 3.2 - slide * scale],
        look: [p.x, 1.42 * scale - 0.6 * slide, p.z + 0.16 * scale], fov: 46,
      };
    }
    const u = smooth((p.jump - 1.08) / (BOAT.launch - 1.08));
    const strength = 1 - u;
    if (strength < 0.01) return null;
    const angle = mix(0.65, Math.atan2(13.6, 13), u);
    const reach = 7.15 / strength;
    const look = at(0, 0, mix(-0.16, -0.56, u));
    const span = mix(3.85 * scale, halfHeight, u);
    return {
      eye: [p.x + 0.8 * strength, p.y + Math.sin(angle) * reach, look[2] + Math.cos(angle) * reach],
      look, fov: 360 / Math.PI * Math.atan(span / reach), reach,
    };
  }
  if (!p.deck) return null;
  const pull = p.board === undefined ? 0 : 1 - smooth(p.board / 1.2);
  const home = nearestBuoy(p), deck = onDeck(home, 0);
  const span = stick ? BOAT.scale : scale;
  const framing = span * BOAT.deckView;
  const axis = stick ? boatPlace(home, 0).x + 0.10 : deck.x;
  return {
    eye: [axis + (3.7 + 1.48 * pull) * framing, BOAT.deck + (stick ? 3.85 : 3.2) * framing, deck.z - (5.7 + 1.5 * pull) * framing],
    look: [axis - 0.42 * span, BOAT.deck + (0.36 - 0.46 * pull) * scale, deck.z + (0.67 - 1.6 * pull) * span],
    fov: 46 + 6 * pull,
  };
}
export function besideBoat(home, slot, currentZ) {
  const boat = boatPlace(home, 0);
  const row = Math.floor(slot / 4);
  let z = row ? boat.z - 4.1 - (row - 1) * 1.25 : boat.z + BOAT.beam / 2 + 0.36;
  let x = boat.x + (row ? [-0.76, 0.76, -2.2, 2.2] : [1.16, -1.16, 2.52, -2.52])[slot % 4];
  if (stick) {
    // Keep late arrivals inside the deep boundary and leave a lane for the rope.
    const south = !row || (home === DEEP_BUOY && row >= 3);
    const lane = south ? boat.x : home === HOME ? home.x : boat.x + 0.32;
    const east = home === DEEP_BUOY && row === 2 ? 1.60 : 2.10;
    x = lane + [0.82, -0.82, east, -2.10][slot % 4];
    const gap = BOAT.beam / 2 + 0.52;
    z = boat.z + (south ? gap + Math.max(0, row - 2) * 1.30 : -gap - (row - 1) * 1.30);
  }
  const clear = smooth((Math.abs((currentZ ?? z) - boat.z) - BOAT.beam / 2) / 0.26);
  return {
    x, y: mix(-1.08 * scale, -0.61, clear), z,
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
  // Finish the out-and-back sooner, retaining the patrol envelope and cooldown.
  const elapsed = DUEL.fleeSeconds - fleeLeft;
  const progress = clamp(elapsed * SPEED.factor / DUEL.fleeSeconds, 0, 1);
  // The puffer darts out through the opening. The deep fish keep their old path.
  pos.z += (entry.s === 1 ? 1 : -1) * SPEED.flee * Math.sin(Math.PI * progress) ** 2;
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
  const width = bottom === reef.bottom && z >= FOREST_EDGE ? HALF_WIDTH : 5;
  const x = clamp(point.x + (spot - point.x) * ashore, -width, width);
  return { x, y: clamp(point.y, bottom(x, z) + 0.4, -0.35), z };
}
// Going up the buoy line takes longer from deeper water.
export const riseSeconds = depth => clamp(0.24 * depth, 1.25, 3.64);
export function riseHeight(from, seconds, terrain = reef) {
  const t = clamp(seconds / (riseSeconds(-from) - (kid ? RETURN.settle : 0.25)), 0, 1);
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
  const center = { x: fish.x, y: fish.y - 0.25 * scale, z: fish.z };
  const from = { x: swimmer.x, y: swimmer.y - 0.25 * scale, z: swimmer.z };
  let firstOpen;
  for (let degrees = 0; degrees <= 180; degrees += 15) {
    // Rather slide along a rock than swim through the fish to its far side.
    if (degrees > 90 && firstOpen) break;
    for (const sign of [1, -1]) {
      const angle = approach + sign * degrees * Math.PI / 180;
      const station = { x: fish.x + DUEL_STANDOFF * Math.sin(angle),
        y: center.y, z: fish.z + DUEL_STANDOFF * Math.cos(angle) };
      if (rockBlocksTrack(center, station, CAPTAIN.padding, 1)) continue;
      firstOpen ??= station;
      if (!rockBlocksTrack(from, station, CAPTAIN.padding, 1)) return station;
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
  const a = time * e.pace * SPEED.factor + e.phase,
    z = e.z + e.radiusZ * Math.cos(a);
  return {
    x: e.x + e.radiusX * Math.sin(a) + (e.skew ?? 0) * (z - e.z),
    y: -routeDepth(z) - e.offset + 0.09 * Math.sin(a * 1.34),
    z,
  };
}
// Pause the ellipse while startled. Retrace a clear segment to the same point
// before resuming it, even if the captain circles back during the return.
export function shyFish(entry, patrol, captain, dt) {
  const home = fishPlace(entry, patrol.time);
  const p = patrol.place ?? home;
  const dx = captain ? p.x - captain.x : 0, dz = captain ? p.z - captain.z : 0;
  const distance = captain ? Math.hypot(dx, dz) : Infinity;
  const fleeing = distance < (patrol.fleeing ? SHY.far : SHY.near);
  if (!fleeing && !patrol.place) {
    const time = patrol.time + dt;
    return { time, position: fishPlace(entry, time), fleeing };
  }
  // Wait at a safe distance instead of repeatedly approaching a stationary swimmer.
  if (!fleeing && captain && Math.hypot(home.x - captain.x, home.z - captain.z) < SHY.far)
    return { time: patrol.time, position: p, place: p, fleeing };
  const length = Math.hypot(home.x - p.x, home.z - p.z);
  if (!fleeing && length <= SHY.returnSpeed * dt)
    return { time: patrol.time, position: home, fleeing };
  let x, z;
  if (fleeing) {
    const step = SPEED.water * SPEED.factor * SHY.share * dt;
    x = p.x + step * dx / (distance || 1);
    z = p.z + step * dz / (distance || 1);
    // Include the long axis of the offshore patrol.
    const radius = Math.max(SHY.leash, entry.radiusX, entry.radiusZ * (1 + Math.abs(entry.skew ?? 0)));
    const ratio = Math.min(1, radius / (Math.hypot(x - entry.x, z - entry.z) || 1));
    x = entry.x + (x - entry.x) * ratio;
    z = entry.z + (z - entry.z) * ratio;
    const span = Math.hypot(x - home.x, z - home.z);
    if (span > SHY.leash) {
      x = mix(home.x, x, SHY.leash / span);
      z = mix(home.z, z, SHY.leash / span);
    }
  } else {
    x = mix(p.x, home.x, SHY.returnSpeed * dt / length);
    z = mix(p.z, home.z, SHY.returnSpeed * dt / length);
  }
  let place = { x, y: home.y, z };
  if (fleeing && (!fishClear(home, place, entry.s) || !fishClear(p, place))) place = p;
  return { time: patrol.time, position: place, place, fleeing };
}

export function fishClear(from, to, id) {
  return (id === undefined || contains(homeOf(id), to.x, to.z)) &&
    Math.abs(to.x) <= channelWidth(to.z, true) && to.z >= LIMIT_Z && to.z <= shoreLimit(to.x) &&
    to.y >= bottom(to.x, to.z) + SHY.padding && !rockBlocksTrack(from, to, SHY.padding, 1);
}

// A young fish follows its leader but compresses the formation against a bank.
// A null result hides this fish until there is room again.
export function schoolPlace(leader, id, x, z, phase) {
  const dx = x + 0.13 * Math.sin(phase), dz = z + 0.1 * Math.cos(phase);
  const y = leader.y + 0.22 * Math.sin(phase * 0.7);
  const q = { x: leader.x + dx, y, z: leader.z + dz };
  if (fishClear(leader, q, id)) return q;
  q.x = leader.x + dx * 0.5;
  q.z = leader.z + dz * 0.5;
  return fishClear(leader, q, id) ? q : null;
}

export function slideRocks(p, padding = 0.31, cliffs = rocks) {
  const { bottom } = ground(cliffs);
  for (const [x, z, rx, rz, h] of cliffs) {
    if (Math.abs(p.z - z) > rz + padding) continue;
    if (p.y - 0.25 * scale > bottom(x, z) + h) continue;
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
// Latch the first rearward push. After the delay, don't restart it during the turn.
export function backstep(heading, x, z, elapsed, dt) {
  const length = Math.hypot(x, z);
  const limit = BACKSTEP.angle + (elapsed > 0 ? BACKSTEP.margin : 0);
  const rear = length > 0.09 &&
    z * Math.cos(heading) - x * Math.sin(heading) >= length * Math.cos(limit * Math.PI / 180) - 1e-9;
  const reverse = rear && elapsed < BACKSTEP.seconds - 1e-9;
  return { reverse, elapsed: rear ? Math.min(BACKSTEP.seconds, elapsed + dt) : 0 };
}

// Ease into the band and stop at a small tolerance instead of creeping indefinitely.
export function boundarySpeed(gap, width = BRAKE.band) {
  return gap <= BRAKE.stop ? 0 : 1 - Math.max(0, 1 - gap / width) ** 2;
}
export function ropeSpeed(distance) {
  return mix(BRAKE.slow, 1, smooth((distance - BRAKE.ring) / (BRAKE.rope - BRAKE.ring)));
}
// A shallow diagonal on each side connects the boat lane to the rocky shore.
export const SHORE = { lane: 5.35, end: 11.25 };
export const shoreLimit = x =>
  Math.min(SHORE.end, BOAT.southLimit + Math.max(0, Math.abs(x) - SHORE.lane));
function channelWidth(z, wide) {
  if (wide && z >= FOREST_EDGE) return HALF_WIDTH;
  const wall = smooth((DEEP_Z + 0.5 - z) / 2.2) * smooth((z - FOOT_Z + 3) / 2);
  return 5 - 2.25 * wall;
}
// Only the component aimed into a surface loses speed. Keep the tangent for steering.
export function coast(p, vx, vz, cliffs = rocks, north = LIMIT_Z, south = BOAT.southLimit) {
  const { bottom } = ground(cliffs);
  const slow = (gap, nx, nz) => {
    const inward = -(vx * nx + vz * nz);
    if (inward <= 0) return;
    const loss = inward * (1 - boundarySpeed(gap));
    vx += loss * nx;
    vz += loss * nz;
  };
  for (const [x, z, rx, rz, h] of cliffs) {
    const a = rx + CAPTAIN.padding, b = rz + CAPTAIN.padding;
    if (Math.abs(p.z - z) > b + BRAKE.band || Math.abs(p.x - x) > a + BRAKE.band) continue;
    if (p.y - 0.25 * scale > bottom(x, z) + h) continue;
    const u = (p.x - x) / a, v = (p.z - z) / b, r = Math.hypot(u, v);
    if (r < 1e-6) continue;
    // Distance to the tangent at the radial point on the padded ellipse.
    const length = Math.hypot(u / a, v / b);
    // A ledge above the chute is still a vertical swim away.
    const gap = (r - 1) * r / length;
    const rise = drop * (descent(p.z) - descent(z + b * v / r));
    slow(Math.hypot(Math.max(0, gap), rise), u / a / length, v / b / length);
  }
  const wide = cliffs === rocks;
  const width = channelWidth(p.z, wide);
  if (wide && Math.abs(p.x) > 5) north = Math.max(north, FOREST_EDGE);
  if (wide && south === BOAT.southLimit) {
    south = shoreLimit(p.x);
    if (south > BOAT.southLimit && south < SHORE.end) {
      slow((south - p.z) * Math.SQRT1_2, Math.sign(p.x) * Math.SQRT1_2, -Math.SQRT1_2);
      south = SHORE.end;
    }
  }
  slow(width - p.x, -1, 0);
  slow(width + p.x, 1, 0);
  slow(p.z - north, 0, 1);
  slow(south - p.z, 0, -1);
  const gain = p.buoy ? ropeSpeed(Math.hypot(p.x - p.buoy[0], p.z - p.buoy[1])) : 1;
  return { vx: vx * gain, vz: vz * gain };
}

export function swim(p, axisX, axisZ, dt, faceHeading, cliffs = rocks,
  north = cliffs === comparisonRocks ? -15.1 : LIMIT_Z, south = 15.8) {
  const manual = faceHeading === undefined;
  const { bottom, waterPose, routeDepth } = ground(cliffs);
  const speed = SPEED.factor * mix(SPEED.shore, SPEED.water, waterPose(p.x, p.z));
  const push = backstep(p.heading, axisX, axisZ, p.rearTime || 0, dt);
  // Automatic steering (duel or forest boundary) owns both motion and heading.
  const turningFromRear = kid && p.reverse && p.rearTime >= BACKSTEP.seconds - 1e-9;
  p.reverse = manual && push.reverse;
  p.rearTime = manual ? push.elapsed : 0;
  if (p.reverse) faceHeading = p.heading;
  let gain = 1;
  if (kid && manual && !p.reverse) {
    const drive = strokeStep(p, axisX, axisZ, dt);
    axisX = drive.x;
    axisZ = drive.z;
    gain = drive.gain;
    if (p.stroke) {
      p.stroke.gain = gain;
      if (turningFromRear) p.stroke.turning = true;
    }
  } else if (kid) p.stroke = null;
  const norm = Math.max(1, Math.hypot(axisX, axisZ));
  const wx = (axisX / norm) * speed,
    wz = (axisZ / norm) * speed;
  const k = blend(Math.abs(wx) + Math.abs(wz) > 0.01 ? 10.8 : 15, dt);
  // Cancel forward momentum immediately, even for a very short flick.
  // Keep input inertia separate so the distance factor applies once, at any frame rate.
  const dx = p.driveX ?? p.vx, dz = p.driveZ ?? p.vz;
  p.driveX = p.reverse ? wx * BACKSTEP.share : dx + (wx - dx) * k;
  p.driveZ = p.reverse ? wz * BACKSTEP.share : dz + (wz - dz) * k;
  if (!gain) p.driveX = p.driveZ = 0;
  p.vx = p.driveX * gain;
  p.vz = p.driveZ * gain;
  if (manual) Object.assign(p, coast(p, p.vx, p.vz, cliffs, north, south));
  const oldX = p.x,
    oldZ = p.z,
    oldY = p.y;
  const wide = cliffs === rocks;
  const boatLane = wide && south === BOAT.southLimit;
  if (wide && Math.abs(oldX) > 5) north = Math.max(north, FOREST_EDGE);
  p.z = clamp(advanceZ(p.z, p.vz * dt), north, boatLane ? SHORE.end : south);
  const limit = channelWidth(p.z, wide);
  // Follow the tapering chute toward its centre without braking the descent.
  const width = channelWidth(oldZ, wide);
  if (manual && limit < width && width <= 5) {
    const follow = 1 - boundarySpeed(width - Math.abs(p.x));
    p.x += Math.sign(p.x) * (limit - width) * follow;
  }
  p.x = clamp(p.x + p.vx * dt, -limit, limit);
  slideRocks(p, CAPTAIN.padding, cliffs);
  if (wide) {
    p.z = clamp(p.z, north, boatLane ? shoreLimit(p.x) : south);
    if (oldZ >= FOREST_EDGE && Math.abs(p.x) > 5) p.z = Math.max(p.z, FOREST_EDGE);
    const edge = channelWidth(p.z, true);
    p.x = clamp(p.x, -edge, edge);
  }
  const sink = drop * (descent(p.z) - descent(oldZ));
  p.y -= sink;
  const submerged = clamp(
    -routeDepth(p.z) - p.offset,
    bottom(p.x, p.z) + CAPTAIN.floor,
    -0.52,
  );
  const swimming = waterPose(p.x, p.z);
  const desired =
    (bottom(p.x, p.z) + CAPTAIN.feet) * (1 - swimming) + submerged * swimming;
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
  if (p.stroke?.turning && Math.abs(deltaAngle(p.heading, heading)) <= LIE_DOWN_ANGLE)
    p.stroke.turning = false;
}
// Only the pose waits. The steering, travel and kick clocks run unchanged.
export const LIE_DOWN_ANGLE = 15 * Math.PI / 180;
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
