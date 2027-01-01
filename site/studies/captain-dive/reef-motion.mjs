import { zAt, zones, WHITE_Z, DEEP_Z, FOOT_Z, LIMIT_Z, reef, rocks, GROTTO, EAVE, DEN, jambs, offshoreRocks, seaweedRocks, corals } from "./reef-sea.mjs?v=kid76";
export { WHITE_Z, DEEP_Z, FOOT_Z, LIMIT_Z, reef, rocks, GROTTO, EAVE, jambs, offshoreRocks, seaweedRocks };
import { HOME, DEEP_BUOY, nearestBuoy } from "./reef-buoys.mjs?v=kid76";
import { DINGHY_LAYOUT, nearGunwale } from "./reef-dinghy-layout.mjs?v=kid76";
import { SHORT, strokeLead, strokeStep } from "./kid-stroke.mjs?v=kid76";
import { clamp } from "./rules.mjs?v=kid76";
import { HABITATS, HALF_WIDTH, homeOf, contains, reefSpecies, SPECIES_COUNT, isSpeciesId, YELLOWTAIL_ID, GREATER_AMBERJACK_ID } from "./reef-species.mjs?v=kid76";

import { reefSizes, schoolSize } from "./reef-size.mjs?v=kid76";
import { gurnardResidents } from "./reef-gurnard.mjs?v=kid76";
import { stingrayResidents } from "./reef-stingray.mjs?v=kid76";
import { catsharkResidents } from "./reef-catshark.mjs?v=kid76";
import { lionfishResidents } from "./reef-lionfish.mjs?v=kid76";

export const SPEED = Object.freeze({ factor: 1.15, shore: 2.25, water: 3.05, flee: 1.6 });
export const BRAKE = Object.freeze({ band: 1.25, stop: 0.005, rope: 3.3, ring: 1.16, slow: 0.14 });
export const BACKSTEP = Object.freeze({ angle: 60, margin: 6, seconds: 0.30, share: 0.38 });
export const STEERING = Object.freeze({
  slowDegrees: 16, // 서서 조준할 때 최저 각속도(도/초)
  fastDegrees: 105, // 헤엄 직전의 최고 조준 속도
  aimRise: 9, // 서서 돌기 가속률(초당)
  maxDegrees: 292, // 수영 중 회전 상한(도/초)
  fine: 3.55, // 작은 각도에서 엄지 떨림을 따라가는 정도
  fineEnd: .16, // 미세 조향만 쓰는 각도(라디안)
  transition: .48, // 큰 회전으로 부드럽게 바뀌는 각도 폭
  rearLock: 2.94, // 정반대 부근에서 이미 돌던 방향을 유지하는 경계
  broad: 4.45, // 큰 방향 전환의 반응률
  rise: 16, // 회전 시작과 끝의 각속도 완화율
});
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

export { HOME, DEEP_BUOY, nearestBuoy };
export const underwater = p => p.y < -0.55;
export function returnDwell(p, buoy, wentOut, seconds, dt) {
  return wentOut && Math.hypot(p.x - buoy.x, p.z - buoy.z) < BRAKE.ring ? seconds + dt : 0;
}

// South edges in order from the beach. Approach from either end of a place.
const places = zones.map(([d,name])=>[zAt(d),name]);
const placeIndex = z => places.findLastIndex(([edge]) => z <= edge);
export function placeName(z, extended = true, x) {
  if (x === undefined && !extended) return z > 9.5 ? "얕은 물가" : z < -9 ? "감태숲 안쪽" : "감태숲";
  const area = HABITATS.find(h => contains(h,x,z) && z > h.z[0]);
  return area?.name ?? places[placeIndex(z)]?.[1] ?? "물가";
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
const stripey = { s: 4, radiusX: 0.75, radiusZ: 0.5, pace: 0.6, phase: 0.4 };
const damsel = { s: 5, radiusX: 0.46, radiusZ: 0.48, pace: 0.86, phase: 0 };
const cardinal = { s: 6, radiusX: 0.48, radiusZ: 0.34, pace: 0.42, phase: 0.2 };
const opaleye = { s: 7, radiusX: 0.51, radiusZ: 0.43, pace: 1.0, phase: 0.9 };
// Chapter 2. The amberjacks lap the open water at nearly the captain's full speed
// and dashes along both long sides, so it is met by waiting ahead, not by chasing.
// cruise: units a second. dash: units covered in burst seconds. warn: seconds of notice.
// A dash tires it: over the next tired seconds it slows by up to the share slack.
// seconds: how long it is held in the fan, over as many passes as it takes.
export const LAP = Object.freeze({ radiusX: 9, radiusZ: 5, cruise: SPEED.factor * SPEED.water, dash: 7.35, burst: 1.15, tired: 3.6, slack: .39, warn: .85, lostAfter: .12, seconds: 2.65 });
// Distance swum round the loop at each of its angles, from the middle of one long side.
const lapArc = (() => {
  const steps = 360, table = [0];
  for (let i = 1; i <= steps; i++) {
    const a = (i - .5) * Math.PI / steps;
    table.push(table[i - 1] + Math.hypot(LAP.radiusX * Math.cos(a), LAP.radiusZ * Math.sin(a)) * Math.PI / steps);
  }
  return table;
})();
const halfLap = lapArc.at(-1);
export const LAP_SECONDS = 2 * (LAP.burst + (halfLap - LAP.dash) / LAP.cruise + LAP.slack * LAP.tired / 2);
// Seconds of cruising lost to tiredness so far.
function lapLag(seconds) {
  const t = Math.max(0, Math.min(LAP.tired, seconds));
  return LAP.slack * (t / 2 - LAP.tired * Math.sin(2 * Math.PI * t / LAP.tired) / (4 * Math.PI));
}
function lapAngle(swum) {
  const n = Math.floor(swum / halfLap), rest = swum - n * halfLap;
  let low = 0, high = lapArc.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (lapArc[mid] <= rest) low = mid; else high = mid;
  }
  return (n + (low + (rest - lapArc[low]) / (lapArc[high] - lapArc[low])) / (lapArc.length - 1)) * Math.PI;
}
// The mouth of the grouper's den. How it runs for it is in reef-grouper.mjs.
export const HIDE = Object.freeze({ x: DEN[0], z: DEN[1] + DEN[3] });
// `phase`: where on the loop it is at the start, in seconds after a dash.
export function lapAt(seconds, phase) {
  const half = LAP_SECONDS / 2, t = seconds + phase;
  const n = Math.floor(t / half), local = t - n * half, left = half - LAP.burst - local;
  const swum = n * halfLap + LAP.dash / 2 + LAP.cruise * (local - lapLag(local)) +
    (LAP.dash - LAP.cruise * LAP.burst) * smooth(-left / LAP.burst);
  return { angle: lapAngle(swum), darting: left <= 0, winding: left > 0 && left <= LAP.warn };
}

const amberjackLap = {
  s: YELLOWTAIL_ID, x: 9, z: zAt(70), offset: -.45, radiusX: LAP.radiusX, radiusZ: LAP.radiusZ, lap: true, phase: 1.6,
  school: [[-1.2, -.62], [1.35, .6], [.35, -1.3]],
};

// Reuse the swimmers, school formations and patrol clocks on the new transect.
export const duelEntries = [
  { ...entries[0], x: -21, z: zAt(24), offset: -0.48,
    school: [[-1.8, -0.7], [-1, -1.4], [0.15, -1.25], [-1.05, 0], [-0.88, 1.1], [0.25, 1.32]] },
  { ...entries[1], x: -19, z: zAt(25), offset: -0.45,
    school: [[-0.6, -1.18], [0.68, -1], [1.42, -0.1], [0.92, 1.07], [-0.07, 1.45]] },
  { ...entries[2], x: 16, z: zAt(22.7), offset: 0.81, radiusX: 0.36, radiusZ: 0.19 },
  { ...entries[3], x: -11.8, z: zAt(22.5), offset: 0.98 },
  { ...entries[3], x: -12, z: zAt(27), offset: 1, phase: 0.3 },
  { s: 3, x: -2, z: zAt(82), offset: 0.6, radiusX: 0.23, radiusZ: 0.4, pace: 0.46, phase: 1.5 },
  { ...stripey, x: 16, z: zAt(13), offset: 0.3, school: [[0, -1.1], [-0.47, 1.03]] },
  { ...stripey, x: 17.2, z: zAt(14), offset: 0.42, phase: 1.1, school: [[-0.9, -0.47], [0.06, 1.03]] },
  { ...damsel, x: 10, z: zAt(19), offset: 0.98, school: [[0.24, 0.76]] },
  { ...damsel, x: 9.6, z: zAt(20), offset: 0.94, phase: 0.55 },
  { ...damsel, x: 10.4, z: zAt(24), offset: 0.95, phase: 1.15, school: [[-0.2, 0.74]] },
  { ...damsel, x: 10, z: zAt(25), offset: 0.97, phase: 1.7 },
  { ...cardinal, x: 13.6, z: zAt(21), offset: 0.65, school: [[-0.78, 0.05], [-0.39, -0.95], [0.32, 0.78]] },
  { ...cardinal, x: 14, z: zAt(20), offset: 0.72, phase: 0.75, school: [[0.91, 0.1]] },
  { ...opaleye, x: -16.75, z: zAt(12), offset: 0.36, school: [[-0.72, -0.79], [0.62, -0.9]] },
  { ...opaleye, x: -14, z: zAt(11), offset: 0.5, phase: 3.6, school: [[-0.8, 0.4]] },
  // The grouper's round, just short of three body lengths out from the den mouth, at the far end of its yard.
  { s: 8, x: 11.5, z: zAt(117.7), offset: -.52, radiusX: 1, radiusZ: 0.35, pace: 0.3, phase: 0.6 },
  amberjackLap,
  ...gurnardResidents,
  ...catsharkResidents,
  ...stingrayResidents,
  ...lionfishResidents,
  { ...amberjackLap, s: GREATER_AMBERJACK_ID, z: zAt(57), school: undefined },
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
export const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
// Project one stroke onto the local slope, including a traverse across the wall.
function slopeSpeed(p, dt) {
  const dx = p.vx*dt, dz = p.vz*dt;
  const distance = Math.hypot(dx,dz);
  if (!distance || p.z > zAt(85)) return;
  const dy = routeDepth(p.z+dz,p.x+dx)-routeDepth(p.z,p.x);
  const factor = distance/Math.hypot(distance,dy);
  p.vx *= factor;
  p.vz *= factor;
}
export const DEPTH_SHIFT = 4.8 - 1.38;
function beachTerrain() {
  const routeDepth = z => 1.38 + 2.13 * smooth((4-z)/16);
  const coastMix = z => smooth((z-5.8)/8);
  const bottom = (x,z) => {
    const bed = -routeDepth(z) - 1.83 + .15*Math.sin(x*1.2+z*.47)+.09*Math.cos(z*.9-x*.62);
    return bed*(1-coastMix(z)) + (.42+.046*(z-13.8))*coastMix(z);
  };
  return {routeDepth,coastMix,bottom,waterPose:(x,z)=>smooth((-bottom(x,z)-.12)/1.62)};
}
export const beach = beachTerrain();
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
  scale: boatScale, length: DINGHY_LAYOUT.length * boatScale, beam: DINGHY_LAYOUT.beam * boatScale,
  deck: DINGHY_LAYOUT.deck * boatScale, south: 2.8 * boatScale, deepSouth: stick ? 3.05 : 2.8,
  // Keep the launch lane 1.52 from the line. The deep bow fits between two basalt outcrops.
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
  southLimit: 16, push: 0.5, ropeRadius: stick ? 0.91 : 0.86,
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
export function jumpPlace(seconds, time, home = HOME) {
  const t = clamp(seconds - BOAT.prepare, 0, BOAT.launch);
  const deck = onDeck(home, time, BOAT.inflate);
  const launchZ = home === HOME ? BOAT.landingZ : home.z - 2.55;
  const dive = smooth((t - 0.12) / 0.48);
  const glide = smooth((t - 1.22) / (BOAT.launch - 1.22));
  const sink = clamp((t - 0.75) / (BOAT.launch - 0.75), 0, 1);
  const travel = Math.min(t, 0.75) + (BOAT.launch - 0.75) * (1 - (1 - sink) ** 4) / 4;
  // Cover the extra width before splashdown; leave the initial patrol approach intact.
  const speed = stick ? (deck.z - launchZ) / (0.75 + (BOAT.launch - 0.75) / 4) : 4.1;
  const z = deck.z - speed * travel;
  const y = t < 0.75 ? (1 - t / 0.75) * (deck.y + 5.1 * BOAT.scale * t)
    : -routeDepth(z, deck.x) * (1 - (1 - sink) ** 2);
  const clearance = home === HOME ? y : Math.max(y, bottom(deck.x, z) + CAPTAIN.floor);
  return {
    ...deck, y: clearance, z, berth: home, heading: deck.heading * (1 - smooth(t / 0.27)), jump: t,
    prep: Math.min(seconds, BOAT.prepare),
    pose: smooth(t / 0.32), roll: deck.roll * (1 - dive),
    pitch: 2.32 * dive, pitchWeight: 1 - glide,
    cruise: dive * (1 - glide),
    spray: t - BOAT.splash,
  };
}
export function splashAt(home = HOME) {
  const entry = jumpPlace(BOAT.prepare + BOAT.splash, 0, home);
  return { x: entry.x, z: entry.z - 0.7 * scale };
}
export const splashPoint = splashAt();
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
function timeAtRelease(height, end, target = RETURN.releaseY) {
  let start = 0;
  for (let i = 0; i < 44; i++) {
    const t = (start + end) / 2;
    if (height(t) < target) start = t;
    else end = t;
  }
  return end;
}
// Near the beach and forest, give the grip, upward glide and side step
// separate beats. Slow the arm and the lift together on short pulls.
const SIDE_SECONDS = .72;
function shortAscent(startY, rate) {
  const hold = .18, endY = -2.60;
  const base = pullRise(RETURN.pullStart);
  const liftAt = s => startY + (pullRise(RETURN.pullStart + s) - base);
  const span = startY <= endY - .25 ? timeAtRelease(liftAt, 5, endY) : 0;
  const pull = span ? Math.max(.32, span / rate) : .18;
  const releaseAt = hold + pull;
  const duration = Math.max(2.05, releaseAt + 1.55);
  const sideAt = duration - SIDE_SECONDS;
  const phase = t => span * clamp((t - hold) / pull, 0, 1);
  return {
    duration, releaseAt, sideAt, startY,
    pullTimeAt: t => RETURN.pullStart + phase(t),
    heightAt(t) {
      if (t <= releaseAt) return liftAt(phase(t));
      // Let the fingers open before rising freely past the float.
      const rise = smooth((t - releaseAt - .16) / (duration - releaseAt - .74));
      return mix(liftAt(span), -.14, rise);
    },
  };
}
export function ropeAscent(startY, rate = ROPE_PULL_RATE) {
  rate = clamp(rate, 0.1, 1.3);
  if (startY > -10) return shortAscent(startY, rate);
  const phase = t => RETURN.pullStart + t * rate;
  const base = pullRise(phase(0));
  const held = t => startY + pullRise(phase(t)) - base;
  const free = t => riseHeight(startY, t);
  const duration = riseSeconds(-startY);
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
    const near = ascent.sideAt != null;
    const elapsed = seconds - ascent.releaseAt;
    const release = near ? smooth(elapsed / RETURN.releaseFade)
      : smooth((height - RETURN.releaseY) / RETURN.clearRise);
    const side = near ? smooth((seconds - ascent.sideAt) / SIDE_SECONDS) : release;
    const angle = Math.atan2(from.z - home.z, from.x - home.x) * (near ? 1 : 1 - smooth(t / 0.70));
    // Open the radius before circling to the surface spot. A straight chord
    // from the far side would pass through the float.
    // Back away just enough for the helmet to clear the float. No orbit
    // around the rope or lateral camera travel before the face emerges.
    const clearance = near ? smooth((elapsed - .06) / .34) : release;
    const radius = mix(RETURN.grip, Math.hypot(RETURN.surfaceX, RETURN.surfaceZ), clearance);
    const target = Math.atan2(RETURN.surfaceZ, RETURN.surfaceX);
    const azimuth = near ? angle + deltaAngle(angle,target) * side : mix(angle,target,side);
    const wave = smooth((RETURN.settle + RETURN.crestRise - surfaceIn) / RETURN.crestRise) *
      smooth(surfaceIn / RETURN.settle);
    return {
      x: home.x + radius * Math.cos(azimuth) + RETURN.flagGap * side,
      z: home.z + radius * Math.sin(azimuth),
      y: height + RETURN.crest * wave, heading: (near ? azimuth - target * side : angle * (1 - release)) - Math.PI / 2,
      sideAt: ascent.sideAt, startY: ascent.startY,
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
  // Aim at the straight part of the near gunwale.
  const startX = home.x + RETURN.surfaceX, startZ = home.z + RETURN.surfaceZ;
  const endX = boat.x + (home === HOME ? 0.88 : -0.12);
  const railPoint = nearGunwale((endX - boat.x) / BOAT.scale);
  const railZ = boat.z + BOAT.scale * railPoint.z;
  const endZ = railZ - RETURN.railGap;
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
    strokeTime: stroke, stand, railTime: rail, railZ, railY: BOAT.scale * railPoint.y,
  };
}
export function boardPlace(home, seconds, time) {
  if (kid) return surfacePlace(home, seconds, time);
  const deck = onDeck(home, time);
  const boat = boatPlace(home, time);
  const rail = nearGunwale((deck.x - boat.x) / BOAT.scale);
  const railStop = boat.z + rail.z * BOAT.scale - BOAT.railGap;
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
export const DIP_SECONDS = 1.65;
export function diveAgain(home,seconds) {
  const u = smooth((seconds-.14)/(DIP_SECONDS-.14));
  const turn = smooth(seconds/.47);
  const x=home.x+RETURN.surfaceX+RETURN.flagGap;
  const z=home.z+mix(RETURN.surfaceZ,-2.55,u);
  return { ...newSwimmer(), x, z, y:mix(-.14,-routeDepth(z,x),u),
    heading: (turn-1)*Math.PI/2, air:1, pose:1, dip:seconds };
}

function surfaceCamera(p) {
  const home = nearestBuoy(p);
  const follow = smooth((p.surface ?? 0) / (RETURN.turn + RETURN.swim));
  const x = home.x + RETURN.grip + follow * (home === HOME ? 0.94 : 2.06);
  const z = home.z + (home === HOME ? 2.10 : 0.95) * follow;
  return {
    // Keep the bowl behind the rail and above the flag in the portrait shot.
    eye: [x + mix(6.5, 7.65, follow), home === HOME ? 5.45 : 6.15, z - mix(8.1, 7.25, follow)],
    look: [x - 0.32 * (1 - follow), 0.28, z - 0.55 * follow], near: 0.25, fov: 56,
  };
}
// Extents of the home deck shot in units of viewport height, including
// bob and roll. Keep the hull and captain centred vertically. The lower
// float sets the extra clearance and the bowl sets the right edge.
const introBounds = {
  kid:     { left: -.217, right: .220, centreY: -.002, halfHeight: .154 },
  stick:   { left: -.212, right: .403, centreY: .021, halfHeight: .230 },
  captain: { left: -.241, right: .788, centreY: -.065, halfHeight: .386 },
};
export function fitIntro(width, height, area, model = CAPTAIN.model) {
  const { left, right, centreY, halfHeight } = introBounds[model];
  const availableW = area.right - area.left, availableH = area.bottom - area.top;
  const pad = Math.min(11, availableW * .04, availableH * .06);
  const zoom = Math.min((availableW - 2 * pad) / ((right - left) * height),
    (availableH - 2 * pad) / (2 * halfHeight * height), area.side ? 1.9 : 1.18);
  return {
    zoom,
    dx: (area.left + area.right - width - (left + right) * zoom * height) / 2,
    dy: (area.top + area.bottom - height) / 2 - centreY * zoom * height,
  };
}

// Cut at the waterline. Let perspective flatten as the kelp comes into reach.
export function boatCamera(p, halfHeight, model = CAPTAIN) {
  if (p.dip != null) {
    if (p.dip < .47) return surfaceCamera(p);
    // Cut under the water and flatten the lens as at the original entry.
    return boatCamera({...p,dip:undefined,jump:mix(1.08,BOAT.launch,(p.dip-.47)/(DIP_SECONDS-.47))},halfHeight,model);
  }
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
      if (home === HOME) {
        below.look[0] -= 1.8;
        below.fov += 9;
      }
      // The stern travels toward the edge of the frame during the orbit.
      below.look[0] -= 0.59 * smooth((1.9 - p.surfaceIn) / 1.0);
      if (p.sideAt != null) {
        // Stay on the underwater side of the line until the head is out.
        below.eye = [home.x + 6.7, p.startY + .36, home.z - 7.8];
        below.look = [home.x, .51 * p.startY + .35, home.z];
        below.fov = 57 + 9 * smooth((-p.startY - 4) / 3);
        below.near = 6.4;
      }
      // Move around the swimmer as the last part of the ascent brings the face above water.
      const u = 1 - smooth(p.surfaceIn / (p.sideAt == null ? .90 : SIDE_SECONDS));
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
        const boat = boatPlace(p.berth ?? HOME, 0);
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
    // Include the floating bowl beyond the stern in the portrait deck shot.
    look: [axis - 0.42 * span - (kid ? 1.4 : 0), BOAT.deck + (0.36 - 0.46 * pull) * scale - (kid ? 0.78 : 0), deck.z + (0.67 - 1.6 * pull) * span - (kid ? 0.49 : 0)],
    fov: kid ? 61.5 : 46 + 6 * pull,
  };
}
export const TRACK_RADIUS = 1.5;
export const TRACK_SECONDS = 1.2;
export const FOLLOW_TRACK = Object.freeze({
  seconds: 2.5, lost: 6.2, grace: 0.24, decay: 0.08,
  // A fish that sprinted out of the fan stays the one pursued: another fish
  // takes its place only after swap seconds outside, or once the gauge is empty.
  swap: 8,
  // A fish that has run far slows at wait, near the edge of the view. Beside
  // a swimmer who has stopped it lingers inside the reach, and backs off only
  // when it is nearer than that.
  gap: 3.86, reach: 4.8, near: 5.05, wait: 5.7, linger: 4.25, margin: 5, aside: 1.35, berth: 8,
});
// Each kind swims at its own pace, as shares of the captain's full speed:
// a jog the captain gains on, a lean and a hard tail beat (tell seconds), a
// sprint ahead and aslant (dash for at most burst seconds, veer radians to one
// side of straight away from the swimmer), then a tired spell that recovers to
// the jog. It bolts when the swimmer comes within spook of it, after calm
// seconds held in the fan, and not before rest seconds have passed since the
// last sprint. A swerve turns the later part of the sprint to the other side.
export const FOLLOW_SWIM = Object.freeze({
  0: { side: 1, jog: .75, tired: .5, recover: 1, dash: 1.5, burst: 1.1, tell: .45, veer: .8, spook: 4.6, calm: 0, rest: .2 },
  2: { side: -1, jog: .85, tired: .55, recover: .9, dash: 1.9, burst: 1.1, tell: .36, veer: .8, swerve: .75, spook: 4.1, calm: 0, rest: .2 },
  4: { side: 1, jog: .85, tired: .55, recover: .9, dash: 1.7, burst: 1.1, tell: .36, veer: .87, spook: 4.6, calm: 0, rest: .2 },
  5: { side: -1, jog: .8, tired: .5, recover: 1, dash: 1.6, burst: 1.1, tell: .36, veer: .85, spook: 4.8, calm: 0, rest: .2 },
  6: { side: 1, jog: .78, tired: .52, recover: .9, dash: 1.5, burst: 1.1, tell: .42, veer: .85, spook: 4.6, calm: 0, rest: .2 },
  7: { side: -1, jog: .8, tired: .5, recover: 1, dash: 1.6, burst: 1.1, tell: .42, veer: .75, spook: 4.4, calm: 0, rest: .2 },
});
export function followTrackStep(fill, off, inside, dt, driving = true, full = FOLLOW_TRACK.seconds) {
  if (inside && driving) return { fill: Math.min(full, fill + dt), off: 0 };
  const nextOff = off + dt;
  const decay = Math.max(0, nextOff - FOLLOW_TRACK.grace) - Math.max(0, off - FOLLOW_TRACK.grace);
  return { fill: Math.max(0, fill - FOLLOW_TRACK.decay * decay), off: nextOff };
}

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
  baitPerDive: 2,
  baitCalmSeconds: [2.2, 3.4],
  baitPuffSeconds: [0.5, 0.7],
  baitFillRate: 1.4,
});

// Three calm windows together cannot fill the bubble. Four can, with time to spare.
// The grouper is slow and heavy: long calm spells, long stands, few surprises.
export const DUEL_PROFILES = Object.freeze({
  puff: DUEL,
  shake: Object.freeze({
    ...DUEL,
    calmSeconds: [.82, .96],
    warningSeconds: { normal: .70, slow: .85 },
    puffSeconds: [.58, .78],
    speedWeights: { sudden: 0, normal: .65, slow: .35 },
  }),
  rise: Object.freeze({
    ...DUEL,
    calmSeconds: [1.45, 2.05],
    warningSeconds: { normal: .64, slow: .82 },
    puffSeconds: [.98, 1.35],
    speedWeights: { sudden: 0, normal: .45, slow: .55 },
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
    const warning = profile.warningSeconds[speed];
    const puff = sample(beforeBait ? DUEL.baitPuffSeconds : profile.puffSeconds);
    plan.push({ speed, calm, warning, puff });
    total += calm + warning + puff;
    seen.push(speed);
  }
  return plan;
}

export function newDuel(plan, fillSeconds = DUEL.fillSeconds) {
  return { plan, fillSeconds, index: 0, phase: "calm", remaining: plan[0].calm, elapsed: 0,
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
// How far the puffer is shown blown up, from 0 to 1. A ball that keeps its eyes and fins gains less on the screen than
// the whole fish made larger, so it runs a little ahead of the signal: the warning is never seen later than it comes.
// Calm again, the water runs out of it in about four tenths of a second.
export const PUFF_OUT = 9;
export function puffShown(shown, signal, dt) {
  const due = 1 - (1 - signal) ** 2, left = shown * Math.exp(-PUFF_OUT * dt);
  return due >= left || left < .01 ? due : left;
}

export function advanceDuel(state, held, seconds) {
  if (state.outcome) return state;
  const next = { ...state };
  // Split at signals so a frame crossing a boundary obeys both phases.
  while (seconds > 0 && !next.outcome) {
    const fillRate = (next.baited ? DUEL.baitFillRate : 1) / (next.fillSeconds ?? DUEL.fillSeconds);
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
export function grouperRetreat(fish, heading, refuge, signal, elapsed, fill) {
  const {turn, travel} = refugePull(signal);
  const pull = refuge.travel * travel;
  const radius = reefSizes[8].radius / .96 + .05 * fill;
  return {
    x: fish.x + refuge.x * pull, y: fish.y + .28 * travel, z: fish.z + refuge.z * pull,
    heading: heading + deltaAngle(heading, refuge.heading) * turn +
      .15 * signal * Math.sin(elapsed * 13),
    scale:1, radius, length: radius + .18 * travel, travel,
  };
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
// Going up the buoy line takes longer from deeper water.
// Comparison swimmers use the eased lift. Extend it past the former 18.63 m floor.
export const riseSeconds = depth => clamp(0.24 * depth, 1.25, 3.64) + (kid ? 0 : Math.max(0, depth - 18.63) * .19);
export function riseHeight(from, seconds, terrain = reef) {
  const t = clamp(seconds / (riseSeconds(-from) - (kid ? RETURN.settle : 0.25)), 0, 1);
  // Spread the extra depth over the stroke without increasing the peak speed.
  const ease = terrain === beach ? smooth(t) : smooth(t) + 1.5 * (t * (1 - t)) ** 2 * (1 - 2 * t);
  return mix(from, -0.14, ease);
}
export const SECTOR_REACH = 2;
export const SECTOR_HALF_ANGLE = (50 * Math.PI) / 180;
export const DUEL_REACH = 4;
export const DUEL_HALF_ANGLES = Object.freeze(reefSpecies.map(species => species.halfAngle * Math.PI / 180));
export const DUEL_SEARCH_ANGLE = Math.max(...DUEL_HALF_ANGLES);
export const DUEL_STANDOFF = 3.3;
export function rockBlocksTrack(a, b, padding = 0, footprint = 0.9, cliffs = rocks) {
  const { bottom } = ground(cliffs);
  if (cliffs === rocks) {
    for (let i=1; i<=5; i++) {
      const t=i/5;
      if (mix(a.y,b.y,t) < bottom(mix(a.x,b.x,t),mix(a.z,b.z,t))+padding) return true;
    }
  }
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
  const a = e.lap ? lapAt(time, e.phase).angle : time * e.pace * SPEED.factor + e.phase,
    z = e.z + e.radiusZ * Math.cos(a),
    x = e.x + e.radiusX * Math.sin(a) + (e.skew ?? 0) * (z - e.z);
  return {
    x, y: -routeDepth(z,x) - e.offset + 0.09 * Math.sin(a * 1.34),
    z,
  };
}
// Pause the ellipse while startled. Retrace a clear segment to the same point
// before resuming it, even if the captain circles back during the return.
export function shyFish(entry, patrol, captain, dt, heading) {
  const home = fishPlace(entry, patrol.time);
  const p = patrol.place ?? home;
  const dx = captain ? p.x - captain.x : 0, dz = captain ? p.z - captain.z : 0;
  const distance = captain ? Math.hypot(dx, dz) : Infinity;
  const profile = FOLLOW_SWIM[entry.s];
  if (profile && (patrol.place || distance < FOLLOW_TRACK.near))
    return escapeFish(entry, patrol, home, p, captain, dx, dz, distance, dt, heading, profile);
  const fleeing = distance < (patrol.fleeing ? SHY.far : SHY.near);
  if (!fleeing && !patrol.place) {
    const time = patrol.time + dt;
    const position = fishPlace(entry, time);
    if (patrol.joining && heading != null) {
      const gap = deltaAngle(heading, Math.atan2(position.x-home.x,position.z-home.z));
      if (Math.abs(gap)>.75) return {time:patrol.time,position:home,turnInPlace:heading+Math.sign(gap)*6*dt,joining:true};
    }
    return { time, position, fleeing };
  }
  // Wait at a safe distance instead of repeatedly approaching a stationary swimmer.
  if (!fleeing && captain && Math.hypot(home.x - captain.x, home.z - captain.z) < SHY.far)
    return { time: patrol.time, position: p, place: p, fleeing, dodgeSide: patrol.dodgeSide, dodgeHold: 0 };
  const length = Math.hypot(home.x - p.x, home.z - p.z);
  const dist3d = Math.hypot(home.x - p.x, home.y - p.y, home.z - p.z);
  const step = SHY.returnSpeed * dt;
  const body = reefSizes[entry.s];
  if (!fleeing && dist3d <= step) {
    const snapBearing = length > 3e-4 ? Math.atan2(home.x - p.x, home.z - p.z) : (heading ?? 0);
    const snapFacing = heading == null ? snapBearing : heading + deltaAngle(heading, snapBearing) * blend(8, dt);
    if (heading == null || fishBodyClear(home, snapFacing, body)) {
      return { time: patrol.time, position: home, fleeing: false };
    }
  }
  if (fleeing) {
    return fleeAlongRock(entry, patrol, home, p, dx, dz, distance, dt, heading);
  }
  // Smooth obstacle-clear return: lift over the seabed slope and glide around rock lips,
  // keeping the 3D step within SHY.returnSpeed * dt and never stepping into a rock or seabed.
  const dir = Math.atan2(home.x - p.x, home.z - p.z);
  const side = patrol.dodgeSide ?? 1;
  // Prefer gentle bends on both sides before steep angles, and never exceed 1.4 rad
  // from dir so the returning fish always closes toward home smoothly.
  const returnTurns = [
    0,
    side * .35, side * .70,
    -side * .35, -side * .70,
    side * 1.05, -side * 1.05,
    side * 1.40, -side * 1.40,
  ];
  for (const frac of [1, 0.5, 0.25]) {
    const subStep = step * frac;
    for (const turn of returnTurns) {
      const angle = dir + turn;
      let x = turn === 0 ? mix(p.x, home.x, Math.min(1, subStep / (length || 1))) : p.x + Math.sin(angle) * subStep;
      let z = turn === 0 ? mix(p.z, home.z, Math.min(1, subStep / (length || 1))) : p.z + Math.cos(angle) * subStep;
      const facing = heading == null ? angle : heading + deltaAngle(heading, angle) * blend(8, dt);
      const floorY = fishBodyFloor({ x, y: home.y, z }, facing, body);
      const targetY = Math.max(home.y, floorY);
      const maxDy = subStep * 0.92;
      const y = targetY > p.y ? Math.min(targetY, p.y + maxDy) : Math.max(targetY, p.y - maxDy);
      const dy = y - p.y;
      const horizStep = Math.sqrt(Math.max(0, subStep * subStep - dy * dy));
      const hDist = Math.hypot(x - p.x, z - p.z);
      if (hDist > horizStep + 1e-12) {
        const ratio = horizStep / hDist;
        x = p.x + (x - p.x) * ratio;
        z = p.z + (z - p.z) * ratio;
      }
      const needY = heading == null ? home.y : fishBodyFloor({ x, y, z }, facing, body);
      const place = { x, y: Math.max(y, needY), z };
      if (Math.hypot(place.x - p.x, place.y - p.y, place.z - p.z) <= step + 1e-8 &&
          fishClear(p, place, entry.s) && (heading == null || fishBodyClear(place, facing, body))) {
        return { time: patrol.time, position: place, place, fleeing: false, dodgeSide: turn ? Math.sign(turn) : side };
      }
      // If a low rock lip blocks direct travel at home depth, glide smoothly up and forward over it.
      if (heading != null && frac === 1 && turn === -side * .70) {
        const liftDy = Math.min(step * 0.72, Math.max(0, -0.55 - p.y));
        const liftH = Math.sqrt(Math.max(0, step * step - liftDy * liftDy));
        const lx = mix(p.x, home.x, Math.min(1, liftH / (length || 1)));
        const lz = mix(p.z, home.z, Math.min(1, liftH / (length || 1)));
        const lf = heading + deltaAngle(heading, dir) * blend(8, dt);
        const lp = { x: lx, y: Math.max(p.y + liftDy, fishBodyFloor({ x: lx, y: p.y + liftDy, z: lz }, lf, body)), z: lz };
        if (Math.hypot(lp.x - p.x, lp.y - p.y, lp.z - p.z) <= step + 1e-8 &&
            fishClear(p, lp, entry.s) && fishBodyClear(lp, lf, body)) {
          return { time: patrol.time, position: lp, place: lp, fleeing: false, dodgeSide: side };
        }
      }
    }
  }
  // If horizontal moves are blocked by a rock or slope lip, lift gently over it within step.
  const liftY = Math.min(-0.55, p.y + step);
  const lifted = { x: p.x, y: liftY, z: p.z };
  if (heading != null && liftY > p.y + 1e-6 && fishClear(p, lifted, entry.s) && fishBodyClear(lifted, heading, body)) {
    return { time: patrol.time, position: lifted, place: lifted, fleeing: false, dodgeSide: side };
  }
  return { time: patrol.time, position: p, place: p, fleeing: false, dodgeSide: -side };
}

// A pursued fish may run anywhere between the shore and the kelp, from one sea
// edge to the other, round the rocks. A habitat border is not something the
// swimmer can see, so the fish does not turn there; into the kelp it goes no
// farther than the margin.
const escapeWaters = new Map(Object.keys(FOLLOW_SWIM).map(Number).map(s => [s, {
  x: [-HALF_WIDTH, HALF_WIDTH],
  z: [Math.max(LIMIT_Z,Math.min(homeOf(s).z[0],zAt(35))-FOLLOW_TRACK.margin), zAt(0)],
}]));
export function escapeClear(from, to, id) {
  return contains(escapeWaters.get(id),to.x,to.z) && fishClear(from,to);
}

// How far the fish can swim on a course before the shore or the end of its water.
function escapeRoom(e, p, angle) {
  const h = escapeWaters.get(e.s), x = Math.sin(angle), z = Math.cos(angle);
  const south = Math.min(h.z[1],shoreLimit(p.x));
  let room = Infinity;
  if (Math.abs(x) > 1e-6) room = Math.min(room,((x > 0 ? h.x[1] : h.x[0])-p.x)/x);
  if (Math.abs(z) > 1e-6) room = Math.min(room,((z > 0 ? south : h.z[0])-p.z)/z);
  return Math.max(0,room);
}

// Local tangent planes give the nose room to turn before it reaches a bank.
function escapeCourse(e, p, face, wish, away, distance, body, old, side) {
  const h = escapeWaters.get(e.s);
  const walls = [];
  function add(x, z, gap) {
    if (gap < 2.9) walls.push({x,z,gap});
  }
  add(1,0,h.x[1]-p.x);
  add(-1,0,p.x-h.x[0]);
  add(0,1,Math.min(h.z[1],shoreLimit(p.x))-p.z);
  add(0,-1,p.z-h.z[0]);
  for (const [x,z,w,r] of bodyObstacles) {
    if (Math.abs(x-p.x)>w+4 || Math.abs(z-p.z)>r+4) continue;
    const a = (x-p.x)/w, b = (z-p.z)/r;
    const length = Math.hypot(a/w,b/r);
    if (length) add(a/w/length,b/r/length,(a*a+b*b-Math.hypot(a,b))/length-body.radius);
  }
  if (!walls.length) return wish;
  let best = Infinity, course = wish;
  // Score both exits, keeping the previous choice through a tight turn.
  for (let i = -16; i < 16; i++) {
    const angle = wish + i * Math.PI / 16;
    const x = Math.sin(angle), z = Math.cos(angle);
    let cost = 1-Math.cos(angle-wish) + .46*(1-Math.cos(angle-old)) +
      .13*(1-Math.cos(angle-face)) - .035*side*Math.sin(angle-wish);
    for (const bank of walls) {
      const inward = x*bank.x+z*bank.z;
      const overlap = inward - (bank.gap-.46)/2.25;
      if (overlap>0) cost += 16*overlap*overlap;
      if (bank.gap < .38) cost += 60*Math.max(0,inward+.16)**2;
    }
    cost += 3*Math.max(0,-Math.cos(angle-away))**2*smooth((3.1-distance)/1.7);
    if (cost<best) { best=cost; course=angle; }
  }
  return course;
}

// Find a clear pocket just beyond the fan. Swim slowly there until approached.
function waitingPocket(e, captain, p, away, body, side) {
  const h = escapeWaters.get(e.s);
  for (let i=0; i<=24; i++) {
    const angle = away + side*(i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/12;
    const x = captain.x+FOLLOW_TRACK.linger*Math.sin(angle), z = captain.z+FOLLOW_TRACK.linger*Math.cos(angle);
    if (x<h.x[0]+.42 || x>h.x[1]-.42 || z<h.z[0]+.42 || z>Math.min(shoreLimit(x),h.z[1])-.42) continue;
    const y = Math.max(p.y,bottom(x,z)+body.radius+.52);
    const q = {x,y,z};
    if (!rockBlocksTrack(p,q,body.width,1) && !rockBlocksTrack(q,q,body.radius+.48,1)) return q;
  }
  return null;
}

function escapeFish(e, patrol, home, p, captain, dx, dz, distance, dt, heading, profile) {
  const body = reefSizes[e.s];
  const ahead = fishPlace(e, patrol.time+.03);
  const face = heading ?? patrol.lastBearing ?? Math.atan2(ahead.x-home.x,ahead.z-home.z);
  const trail = patrol.trail ?? [home];
  const returning = !captain || distance > (patrol.fleeing ? FOLLOW_TRACK.lost : FOLLOW_TRACK.near);
  let course, speed;
  // The pace: which part of its own rhythm the fish is in, and for how long.
  let beat = patrol.beat ?? "jog", since = (patrol.since ?? 99) + dt, dashes = patrol.dashes ?? 0;
  let dashSide = patrol.dashSide ?? profile.side, dashCourse = patrol.dashCourse, pressed = patrol.pressed ?? 0, drift = patrol.drift;
  let axis = returning ? undefined : patrol.axis, axisTurn = returning ? 0 : patrol.axisTurn || 0;
  let lean = 0, kick = 0;
  let pocket = null, rest = 0;
  if (returning) {
    // Walk the clear waypoints back. Cut corners only across clear water.
    while (trail.length>1 && escapeClear(p,trail.at(-2),e.s) &&
        !rockBlocksTrack(p,trail.at(-2),body.radius,1)) trail.pop();
    const goal = trail.at(-1);
    const gap = Math.hypot(goal.x-p.x,goal.z-p.z,goal.y-p.y);
    if (Math.hypot(goal.x-p.x,goal.z-p.z) < 2.5 && gap > 2.65*dt && goal===trail[0]) {
      const aim = Math.atan2(goal.x-p.x,goal.z-p.z);
      const diff = deltaAngle(face,aim);
      const next = face + clamp(diff,-.75,.75)*blend(8,dt);
      const t = Math.min(1,2.65*dt/gap)*(Math.abs(diff)>.75 ? .015 : 1);
      const q = {x:mix(p.x,goal.x,t),y:mix(p.y,goal.y,t),z:mix(p.z,goal.z,t)};
      q.y = Math.max(q.y,fishBodyFloor(q,next,body));
      if (Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<=2.65*dt+1e-6 && fishBodyClear(q,next,body) && escapeClear(p,q,e.s))
        return {time:patrol.time,position:q,place:q,trail,turnInPlace:next,lastBearing:next,fleeing:false,lean:0};
    }
    if (Math.hypot(goal.x-p.x,goal.z-p.z) < .32 && trail.length>1) trail.pop();
    if (gap <= 2.65*dt && goal===trail[0] && fishBodyClear(home,face,body)) {
      const aim = Math.atan2(ahead.x-home.x,ahead.z-home.z);
      const next = face + clamp(deltaAngle(face,aim),-6*dt,6*dt);
      return {time:patrol.time,position:home,fleeing:false,turnInPlace:next,joining:true,lean:0};
    }
    course = Math.atan2(goal.x-p.x,goal.z-p.z);
    beat = "jog";
    speed = Math.min(2.65,gap/dt);
  } else {
    const away = Math.atan2(dx,dz);
    const previous = patrol.captain;
    const vx = previous ? (captain.x-previous.x)/dt : captain.vx || 0;
    const vz = previous ? (captain.z-previous.z)/dt : captain.vz || 0;
    const closing = clamp((vx*dx+vz*dz)/(distance || 1),0,7);
    const moving = captain.driving ?? Math.hypot(vx,vz)>.12;
    const full = SPEED.water*SPEED.factor;
    // It lets the swimmer come up, then bolts. Calm seconds count only while
    // it is held in the fan, so a slow hand gets them too.
    // The phone screen is narrower from side to side than it is deep, so a
    // fish off to the east or west counts as farther when it must stay in view.
    const far = Math.max(distance, FOLLOW_TRACK.aside*Math.abs(dx));
    // The line of flight is where the swimmer comes from. It follows the
    // swimmer slowly, so the whole path runs on ahead and not round the swimmer.
    axis ??= away;
    const room = escapeRoom(e,p,axis);
    if (room < FOLLOW_TRACK.berth) {
      // Well before the shore or the end of its water the line bends to the
      // roomier side, the way the fish is already going if both are alike,
      // and the fish runs on along the edge instead of into it.
      const going = beat === "jog" ? Math.sin(deltaAngle(axis,face)) : dashSide;
      axisTurn ||= escapeRoom(e,p,axis+1.1) + 3*going >= escapeRoom(e,p,axis-1.1) ? 1 : -1;
      axis += axisTurn*2*(1-room/FOLLOW_TRACK.berth)*dt;
    } else {
      axisTurn = 0;
      axis += deltaAngle(axis,away)*blend(.35,dt);
    }
    // The line never points back past the swimmer: there it turns the other way round.
    const astray = deltaAngle(away,axis);
    if (Math.abs(astray) > 1.2) {
      axis = away + Math.sign(astray)*1.2;
      if (axisTurn === Math.sign(astray)) axisTurn = -axisTurn;
    }
    const held = moving && distance < FOLLOW_TRACK.reach && (captain.heading == null ||
      inTrackRange("duel",dx,dz,captain.heading,FOLLOW_TRACK.reach,DUEL_HALF_ANGLES[e.s]));
    if (beat === "jog" && held) pressed += dt;
    if (beat === "jog" && moving && pressed >= profile.calm && since >= (profile.rest ?? 0) && distance < profile.spook) {
      beat = "tell";
      since = pressed = 0;
      // Back across the line of flight, so that the path zigzags on ahead.
      // Right on the line it mostly takes the other side than last time.
      const chance = Math.sin((dashes+1)*12.9898 + e.phase*78.233)*43758.5453;
      const off = deltaAngle(axis,away);
      dashSide = axisTurn || (Math.abs(off) > .1 ? -Math.sign(off) : dashSide*(chance - Math.floor(chance) < .72 ? -1 : 1));
      // It leans the way it can really go: towards open water, not a rock or the edge.
      const blocked = side => {
        const wish = away + side*profile.veer;
        return Math.abs(deltaAngle(wish, escapeCourse(e,p,face,wish,away,distance,body,wish,side))) +
          Math.max(0, 1-escapeRoom(e,p,wish)/FOLLOW_TRACK.berth);
      };
      if (blocked(dashSide) > .35 && blocked(-dashSide) < blocked(dashSide)) dashSide = -dashSide;
      if (axisTurn) axisTurn = dashSide;
    } else if (beat === "tell" && since >= profile.tell) {
      beat = "dash";
      since = 0;
      dashCourse = away + dashSide*profile.veer;
    } else if (beat === "dash" && (since >= profile.burst || far > FOLLOW_TRACK.wait-.15)) {
      beat = "jog";
      since = 0;
      dashes++;
      drift = patrol.course;
    }
    // It flees straight away from the swimmer, leaning a little to its line of flight.
    let wish = away + clamp(deltaAngle(away,axis),-1.1,1.1);
    // With the swimmer close, no sprint or coasting carries the fish past them.
    const open = mix(1.2,Math.PI,smooth((distance-2)/1.5));
    if (beat === "tell") {
      // The body leans and the nose starts round to the side it will take.
      const ready = smooth(since/(.7*profile.tell));
      wish += dashSide*.28*ready;
      lean = dashSide*ready;
      kick = smooth(since/.12);
      speed = full*profile.jog;
    } else if (beat === "dash") {
      const swerved = profile.swerve && since > profile.swerve*profile.burst;
      wish = swerved ? dashCourse - 2*dashSide*profile.veer : dashCourse;
      lean = swerved ? 0 : dashSide*(1-smooth(since/.3));
      kick = 1;
      wish = away + clamp(deltaAngle(away,wish),-open,open);
      // Stay in view: the sprint eases off before the fish is out of sight.
      speed = full*profile.dash*(1-.45*smooth((far-FOLLOW_TRACK.wait+.7)/.9));
    } else if (moving) {
      // Spent after a sprint, it coasts on the way it was going and comes
      // round to the line of flight as it gets its breath back.
      if (drift != null && since < profile.recover) wish += deltaAngle(wish,drift)*(1-smooth(since/profile.recover));
      wish = away + clamp(deltaAngle(away,wish),-open,open);
      // Then back to a jog the captain can gain on.
      speed = full*mix(profile.tired, profile.jog, smooth(since/profile.recover));
      // Linger near the edge of the view instead of leaving it.
      speed *= 1-.8*smooth((far-FOLLOW_TRACK.wait+.45)/.6);
      // Never be run over: at close quarters match the swimmer.
      if (distance < 2.5) speed = Math.max(speed, Math.min(closing, 1.08*full)*smooth((2.5-distance)/.5));
    } else {
      wish = away + profile.side*(Math.PI/2 + Math.atan((distance-FOLLOW_TRACK.linger)*3));
    }
    course = escapeCourse(e,p,face,wish,away,distance,body,patrol.course ?? wish,beat === "jog" ? profile.side : dashSide);
    const radial = Math.cos(course-away);
    if (beat === "jog" && moving) {
      if (radial<.25 && distance<2.7) speed = Math.max(speed,3.95);
    } else if (beat === "jog") {
      speed = clamp(.4+(FOLLOW_TRACK.linger-distance)*1.5,.34,3.35);
      if (distance < 2.65 && radial < .45) speed = Math.max(speed,2);
      rest = (patrol.rest || 0) + dt;
      if (rest>.85) {
        const side = profile.side;
        pocket = (patrol.stuck ? null : patrol.pocket) ?? waitingPocket(e,captain,p,away,body,side);
        if (pocket) {
          const x = pocket.x-p.x, z = pocket.z-p.z, gap = Math.hypot(x,z);
          const aim = Math.atan2(x,z);
          const glide = side*(Math.PI/2-Math.atan((gap-.31)*8));
          const lane = aim + glide*(1-smooth((gap-.42)/.6));
          course = away+clamp(deltaAngle(away,lane),-1.48,1.48);
          if (distance>1.64) course = lane;
          speed = clamp(gap*1.45,.35,2.3);
        }
      }
    }
    if (Math.hypot(p.x-trail.at(-1).x,p.z-trail.at(-1).z)>.7) {
      while (trail.length>1 && !rockBlocksTrack(p,trail.at(-2),body.radius,1)) trail.pop();
      trail.push(p);
    }
  }
  // Turn on the spot if the body cannot clear the lip at its present heading.
  if (patrol.stuck > .05) course = face + (patrol.turn > 0 ? 1 : -1) * 1.4;
  const gap = deltaAngle(face,course);
  const steer = Math.abs(gap)>2.8 && patrol.turn ? Math.sign(patrol.turn)*Math.PI : gap;
  const turn = clamp(steer, -.75, .75);
  const bearing = face+turn, facing = face+turn*blend(8,dt);
  const sx = Math.sin(bearing), sz = Math.cos(bearing);
  const target = returning ? trail.at(-1) : home;
  const floor = fishBodyFloor({x:p.x+sx*.52,z:p.z+sz*.52},facing,body);
  const level = !returning && !rest ? Math.max(home.y,-routeDepth(p.z,p.x)+.22) : home.y;
  const targetY = returning ? Math.max(target.y, p.y, floor+.05) :
    Math.max(level, floor+.22, fishBodyFloor(p,facing,body)+.12);
  const desired = speed*(1-.82*smooth((Math.abs(gap)-.9)/1.25));
  const prior = patrol.cruise ?? Math.min(1.35,desired);
  // Speed changes are gradual, also when the swimmer stops and the fish idles.
  // It darts off quickly, brakes into a swerve, and loses its way slowly.
  const cruise = returning ? desired : beat === "dash" ? prior + clamp(desired-prior, -16*dt, 18*dt) :
    prior + clamp((desired-prior)*blend(rest ? 9 : 6.4,dt), -9*dt, 10*dt);
  const step = cruise*dt;
  // The lean and the harder tail beat come on and go off gradually.
  lean = (patrol.lean ?? 0) + (.62*lean-(patrol.lean ?? 0))*blend(11,dt);
  kick = (patrol.kick ?? 0) + (kick-(patrol.kick ?? 0))*blend(kick ? 14 : 3.5,dt);
  if (Math.abs(lean) < 1e-4) lean = 0;
  const state = {time:patrol.time, fleeing:!returning, course, beat, since, pressed, dashes, dashSide, dashCourse, drift, axis, axisTurn, lean, kick,
    cruise, rest, pocket, turn, trail, lastBearing:facing, captain:captain && {x:captain.x,z:captain.z}};
  for (const fraction of [1,.4,.12]) {
    const length = step*fraction;
    const height = (targetY-p.y)*(returning || rest ? 1 : blend(4.4,dt));
    // A deeper fish can rise as it turns, before it reaches cruising speed.
    const rise = !returning && !rest ? Math.max(.7*length, 1.8*dt*fraction) : .7*length;
    const dy = clamp(height,-.7*length,rise);
    const travel = Math.sqrt(length*length-Math.min(dy*dy,.49*length*length));
    const q = {x:p.x+sx*travel,y:p.y+dy,z:p.z+sz*travel};
    if (escapeClear(p,q,e.s) && fishBodyClear(q,facing,body)) return {...state,position:q,place:q};
  }
  state.stuck = (patrol.stuck || 0) + dt;
  const lift = {...p,y:Math.min(-.52,p.y+dt*2.2)};
  if (lift.y>p.y && fishBodyClear(lift,face,body)) p = lift;
  const next = fishBodyClear(p,facing,body) ? facing : face;
  return {...state,position:p,place:p,lastBearing:next,turnInPlace:next};
}

function fleeAlongRock(entry, patrol, home, p, dx, dz, distance, dt, heading,
  speed = SPEED.water * SPEED.factor * SHY.share) {
  const length = speed * dt;
  const direction = distance ? Math.atan2(dx, dz) : heading ?? 0;
  const radius = Math.max(SHY.leash, entry.radiusX, entry.radiusZ * (1 + Math.abs(entry.skew ?? 0)));
  const side = patrol.dodgeSide ?? 1;
  const hold = Math.max(0, (patrol.dodgeHold ?? 0) - dt);
  const refHeading = patrol.lastBearing ?? heading;
  const sameSide = [0, side * .28, side * .55, side * .9, side * 1.35, side * 1.75, side * 2.15, side * 2.55];
  const otherSide = [-side * .28, -side * .55, -side * .9, -side * 1.35, -side * 1.75, -side * 2.15, -side * 2.55];
  const backTurns = [Math.PI];

  const tryList = (turns, minProgress, maxSwing) => {
    for (const turn of turns) {
      const angle = direction + turn;
      let x = p.x + Math.sin(angle) * length, z = p.z + Math.cos(angle) * length;
      const ratio = Math.min(1, radius / (Math.hypot(x - entry.x, z - entry.z) || 1));
      x = entry.x + (x - entry.x) * ratio;
      z = entry.z + (z - entry.z) * ratio;
      const span = Math.hypot(x - home.x, z - home.z);
      if (span > SHY.leash) {
        x = mix(home.x, x, SHY.leash / span);
        z = mix(home.z, z, SHY.leash / span);
      }
      if (Math.hypot(x - p.x, z - p.z) < length * minProgress) continue;
      const bearing = Math.atan2(x - p.x, z - p.z);
      // Do not let a leash-clamped angle deflect sharply off its intended direction or reverse travel.
      if (maxSwing != null) {
        if (Math.cos(bearing - angle) < 0.42) continue;
        if (refHeading != null && Math.abs(deltaAngle(refHeading, bearing)) > maxSwing) continue;
      }
      const facing = heading == null ? bearing : heading + deltaAngle(heading, bearing) * blend(8, dt);
      const targetY = heading != null ? Math.max(home.y, fishBodyFloor({ x, y: home.y, z }, facing, reefSizes[entry.s])) : home.y;
      const place = { x, y: targetY, z };
      if (!fishClear(home, place, entry.s) || !fishClear(p, place)) continue;
      if (heading != null && !fishBodyClear(place, facing, reefSizes[entry.s])) continue;
      const nextSide = turn && Math.abs(turn) < Math.PI - 1e-4 ? Math.sign(turn) : side;
      const reversed = maxSwing == null && refHeading != null && Math.abs(deltaAngle(refHeading, bearing)) > 1.55;
      const nextHold = nextSide !== side || reversed ? 0.65 : turn ? Math.max(hold, 0.35) : hold;
      return { time: patrol.time, position: place, place, fleeing: true, dodgeSide: nextSide, dodgeHold: nextHold, lastBearing: bearing };
    }
    return null;
  };

  return tryList(sameSide, 0.20, 1.55)
    ?? tryList(sameSide, 0.04, 1.55)
    ?? (hold <= 0 ? tryList(otherSide, 0.20, 1.55) : null)
    ?? (hold <= 0 ? tryList(otherSide, 0.04, 1.55) : null)
    ?? tryList(sameSide, 0.20, null)
    ?? tryList(backTurns, 0.20, null)
    ?? tryList(otherSide, 0.20, null)
    ?? tryList(sameSide, 0.04, null)
    ?? tryList(otherSide, 0.04, null)
    ?? tryList(backTurns, 0.04, null)
    ?? { time: patrol.time, position: p, place: p, fleeing: true, dodgeSide: side, dodgeHold: hold, lastBearing: patrol.lastBearing };
}

export function fishClear(from, to, id) {
  return (id === undefined || contains(homeOf(id), to.x, to.z)) &&
    Math.abs(to.x) <= channelWidth(true) && to.z >= LIMIT_Z && to.z <= shoreLimit(to.x) &&
    to.y >= bottom(to.x, to.z) + SHY.padding && !rockBlocksTrack(from, to, SHY.padding, 1);
}

// Drawn bodies have length. The gameplay ray, sector and shy limits still
// use their own centre-based rules.
const bodyObstacles = [...rocks, ...corals.map(([x, d, width, depth]) => [x,zAt(d),width,depth,1.54])];
const bodySamples = [-1, -.5, 0, .5, 1];
export function fishBodyFloor(place, heading, body, terrain = reef) {
  const x = Math.sin(heading), z = Math.cos(heading);
  let floor = -Infinity;
  for (const t of bodySamples) {
    const reach = Math.max(0, (t < 0 ? body.tail : body.front) - body.width) * t;
    const atX = place.x + x * reach, atZ = place.z + z * reach;
    const across = body.width * (1 - Math.abs(t) * .65);
    floor = Math.max(floor, terrain.bottom(atX, atZ),
      terrain.bottom(atX + z*across, atZ - x*across),
      terrain.bottom(atX - z*across, atZ + x*across));
  }
  return floor + body.below + .035;
}

export function fishBodyClear(place, heading, body, terrain = reef, obstacles = bodyObstacles) {
  return place.y >= fishBodyFloor(place, heading, body, terrain) - 1e-6 &&
    fishRockClear(place, heading, body, terrain, obstacles);
}

function fishRockClear(place, heading, body, terrain, obstacles = bodyObstacles) {
  const spread = Math.max(body.front, body.tail);
  const x = Math.sin(heading), z = Math.cos(heading);
  const back = Math.max(0, body.tail - body.width), front = Math.max(0, body.front - body.width);
  for (const [rx, rz, w, r, h] of obstacles) {
    if (Math.abs(place.x - rx) > w + spread || Math.abs(place.z - rz) > r + spread ||
        place.y - body.below >= terrain.bottom(rx, rz) + h) continue;
    const a = (place.x - rx) / (w + body.width), b = (place.z - rz) / (r + body.width);
    const dx = x / (w + body.width), dz = z / (r + body.width);
    const t = clamp(-(a * dx + b * dz) / (dx * dx + dz * dz), -back, front);
    if ((a + t * dx) ** 2 + (b + t * dz) ** 2 < 1) return false;
  }
  return true;
}

const youngBody = { width: .16, below: .19, front: .27, tail: .49 };
export function youngBodyClear(place, heading) {
  return fishBodyClear(place, heading, youngBody);
}

export function clearResident(place, heading, id, terrain = reef, obstacles) {
  const body = reefSizes[id];
  place.y = Math.max(place.y, fishBodyFloor(place, heading, body, terrain));
  return fishRockClear(place, heading, body, terrain, obstacles);
}

// Fit each school once against one cycle of its leader's patrol. The
// anchor carries this formation with the adult on a long escape.
export function schoolFormation(entry) {
  const slots = [];
  const period = entry.lap ? LAP_SECONDS
    : 2*Math.PI/(entry.pace*SPEED.factor);
  const samples = Array.from({length:36}, (_,i)=>fishPlace(entry,period*i/36));
  const envelope = {width:.49,below:.35,front:.49,tail:.49};
  for (const [j,[x,z]] of (entry.school ?? []).entries()) {
    let slot;
    for (const turn of [0,-.6,.6,-1.2,1.2]) {
      const reach = Math.hypot(x,z)*schoolSize;
      const direction = Math.atan2(x,z)+turn;
      for (const height of [0,.26,.52,.78,1.04]) {
        const q = {x:Math.sin(direction)*reach,y:height,z:Math.cos(direction)*reach,phase:j*2.1};
        if (Math.hypot(q.x,q.z,2*q.y)<.76 || slots.some(member =>
          Math.hypot(q.x-member.x,q.z-member.z,2*(q.y-member.y))<.61)) continue;
        if (samples.every(p => fishBodyClear({x:p.x+q.x,y:p.y+q.y,z:p.z+q.z},0,envelope))) {
          slot=q;
          break;
        }
      }
      if (slot) break;
    }
    if (slot) slots.push(slot);
  }
  return slots;
}

export function stepSchoolAnchor(anchor, leader, home, leaderHeading, dt) {
  if (!anchor.init) {
    anchor.x = leader.x;
    anchor.y = leader.y;
    anchor.z = leader.z;
    anchor.lx = leader.x;
    anchor.ly = leader.y;
    anchor.lz = leader.z;
    anchor.heading = leaderHeading;
    anchor.spread = 1;
    anchor.lagging = false;
    anchor.init = true;
    return anchor;
  }
  const excursion = Math.hypot(leader.x - home.x, leader.z - home.z);
  const away = excursion > 0.02;
  if (away || anchor.lagging) {
    anchor.lagging = true;
    let nx, ny, nz, nextSpread;
    if (away) {
      const k = blend(8.4, dt);
      nx = anchor.x + (leader.x - anchor.x) * k;
      nz = anchor.z + (leader.z - anchor.z) * k;
      const rFloor = 0.65 + 0.9 * anchor.spread;
      const floorY = fishBodyFloor({ x: nx, y: leader.y, z: nz }, 0, { width: rFloor, below: 0.34, front: rFloor + 0.65, tail: rFloor + 0.65 });
      const targetY = Math.max(leader.y, floorY);
      ny = anchor.y + (targetY - anchor.y) * k;
      const targetSpread = 1 - 0.60 * smooth(excursion / 0.85);
      nextSpread = anchor.spread + (targetSpread - anchor.spread) * blend(5.5, dt);
    } else {
      // Adult is back on normal patrol: smoothly close residual offset at capped swim speed.
      const decay = Math.exp(-3.5 * dt);
      nx = leader.x + (anchor.x - anchor.lx) * decay;
      ny = leader.y + (anchor.y - anchor.ly) * decay;
      nz = leader.z + (anchor.z - anchor.lz) * decay;
      nextSpread = 1 + (anchor.spread - 1) * decay;
    }
    const maxStep = (away ? 6.5 : 2.6) * dt;
    const stepLen = Math.hypot(nx - anchor.x, ny - anchor.y, nz - anchor.z);
    if (stepLen > maxStep && stepLen > 1e-6) {
      const s = maxStep / stepLen;
      nx = anchor.x + (nx - anchor.x) * s;
      ny = anchor.y + (ny - anchor.y) * s;
      nz = anchor.z + (nz - anchor.z) * s;
    }
    const mx = nx - anchor.x, mz = nz - anchor.z;
    const desired = Math.hypot(mx, mz) > 0.0008 ? Math.atan2(mx, mz) : leaderHeading;
    const nextHeading = anchor.heading + deltaAngle(anchor.heading, desired) * blend(5.5, dt);
    // Check one center point with the tightened school envelope; contract and rise at a rock lip.
    const r = 0.28 + 1.67 * nextSpread;
    const env = { width: r, below: 0.32, front: r, tail: r };
    const nearHome = !away && Math.hypot(nx - home.x, nz - home.z) < 0.12;
    const clear = nearHome || fishBodyClear({ x: nx, y: ny, z: nz }, 0, env);
    if (clear) {
      anchor.x = nx;
      anchor.y = ny;
      anchor.z = nz;
      anchor.spread = nextSpread;
      anchor.heading = nextHeading;
    } else {
      // A steep bed can block a large shoal envelope even on an open route.
      // Rise and contract until the group can follow, then fan out again.
      const liftY = Math.min(-.52, Math.max(ny, anchor.y + 2.5 * dt));
      const tight = Math.max(.19, anchor.spread - 1.6 * dt);
      const rTight = .28 + 1.67 * tight;
      const envTight = { width:rTight, below:.32, front:rTight, tail:rTight };
      if (fishBodyClear({ x:nx, y:liftY, z:nz }, 0, envTight)) {
        anchor.x = nx;
        anchor.z = nz;
      }
      anchor.y = liftY;
      anchor.spread = tight;
      anchor.heading = nextHeading;
    }
    if (!away && Math.hypot(leader.x - anchor.x, leader.y - anchor.y, leader.z - anchor.z) <= 0.02 && anchor.spread > 0.98) {
      anchor.x = leader.x;
      anchor.y = leader.y;
      anchor.z = leader.z;
      anchor.heading = leaderHeading;
      anchor.spread = 1;
      anchor.lagging = false;
    }
  } else {
    anchor.x = leader.x;
    anchor.y = leader.y;
    anchor.z = leader.z;
    anchor.heading = leaderHeading;
    anchor.spread = 1;
    anchor.lagging = false;
  }
  anchor.lx = leader.x;
  anchor.ly = leader.y;
  anchor.lz = leader.z;
  return anchor;
}

export function schoolMember(home, slot, time, spread = 1) {
  const phase = time*1.55+slot.phase;
  return {
    x:home.x+slot.x*spread+.055*Math.sin(phase),
    y:home.y+slot.y+.075*Math.sin(phase*.7),
    z:home.z+slot.z*spread+.045*Math.cos(phase),
  };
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
export const SHORE = { end: BOAT.southLimit };
export const shoreLimit = () => SHORE.end;
const channelWidth = wide => wide ? HALF_WIDTH : 5;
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
    const rise = cliffs === rocks ? routeDepth(p.z,p.x)-routeDepth(z+b*v/r,x+a*u/r) : 0;
    slow(Math.hypot(Math.max(0, gap), rise), u / a / length, v / b / length);
  }
  const wide = cliffs === rocks;
  const width = channelWidth(wide);
  slow(width - p.x, -1, 0);
  slow(width + p.x, 1, 0);
  slow(p.z - north, 0, 1);
  slow(south - p.z, 0, -1);
  const gain = p.buoy ? ropeSpeed(Math.hypot(p.x - p.buoy[0], p.z - p.buoy[1])) : 1;
  return { vx: vx * gain, vz: vz * gain };
}

// How a swimmer comes round to `goal`: gently for a small change, faster for a great one, and never faster than `maxDegrees`. `p.yaw` is the
// turn he already has. Okinawa's swimmer comes round the same way (yaeyama-sea.mjs).
export function comeRound(p, goal, dt) {
  let gap = deltaAngle(p.heading, goal);
  if (Math.abs(gap) > STEERING.rearLock && Math.abs(p.yaw || 0) > .2) gap = Math.sign(p.yaw) * Math.PI;
  const limit = STEERING.maxDegrees * Math.PI / 180;
  const rate = mix(STEERING.fine, STEERING.broad, smooth((Math.abs(gap) - STEERING.fineEnd) / STEERING.transition));
  const wish = clamp(gap * rate, -limit, limit);
  p.yaw = mix(p.yaw || 0, wish, blend(STEERING.rise, dt));
  p.heading += clamp(p.yaw * dt, -Math.abs(gap), Math.abs(gap));
}

export function swim(p, axisX, axisZ, dt, faceHeading, cliffs = rocks,
  north = cliffs === comparisonRocks ? -15.1 : LIMIT_Z, south = 15.8, terrain = ground(cliffs)) {
  const manual = faceHeading === undefined;
  const { bottom, waterPose, routeDepth } = terrain;
  const speed = SPEED.factor * mix(SPEED.shore, SPEED.water, waterPose(p.x, p.z));
  const push = backstep(p.heading, axisX, axisZ, p.rearTime || 0, dt);
  const guided = manual && p.handSteering;
  if (guided && p.pursuing) {
    push.reverse = false;
    if (push.elapsed) push.elapsed = BACKSTEP.seconds;
  }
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
  const arc = guided && !p.reverse;
  const thrust = Math.hypot(axisX, axisZ);
  const goal = arc && thrust > .09 ? Math.atan2(axisX, -axisZ) : p.heading;
  if (arc) {
    comeRound(p, goal, dt);
    axisX = Math.sin(p.heading) * thrust;
    axisZ = -Math.cos(p.heading) * thrust;
  } else p.yaw = 0;
  const norm = Math.max(1, Math.hypot(axisX, axisZ));
  const wx = (axisX / norm) * speed,
    wz = (axisZ / norm) * speed;
  const k = blend(Math.abs(wx) + Math.abs(wz) > 0.01 ? 10.8 : 15, dt);
  // Cancel forward momentum immediately, even for a very short flick.
  // Keep input inertia separate so the distance factor applies once, at any frame rate.
  const dx = p.driveX ?? p.vx, dz = p.driveZ ?? p.vz;
  p.driveX = p.reverse ? wx * BACKSTEP.share : dx + (wx - dx) * k;
  p.driveZ = p.reverse ? wz * BACKSTEP.share : dz + (wz - dz) * k;
  if (arc) {
    const forward = mix(Math.hypot(dx, dz), Math.hypot(wx, wz), k);
    p.driveX = Math.sin(p.heading) * forward;
    p.driveZ = -Math.cos(p.heading) * forward;
  }
  if (!gain) p.driveX = p.driveZ = 0;
  if (arc) gain *= p.clearance ?? 1;
  p.vx = p.driveX * gain;
  p.vz = p.driveZ * gain;
  if (manual) Object.assign(p, coast(p, p.vx, p.vz, cliffs, north, south));
  const oldX = p.x,
    oldZ = p.z,
    oldY = p.y;
  const wide = cliffs === rocks;
  const boatLane = wide && south === BOAT.southLimit;
  if (wide) slopeSpeed(p,dt);
  p.z = clamp(p.z + p.vz * dt, north, boatLane ? SHORE.end : south);
  const limit = channelWidth(wide);
  p.x = clamp(p.x + p.vx * dt, -limit, limit);
  slideRocks(p, CAPTAIN.padding, cliffs);
  if (wide) {
    p.z = clamp(p.z, north, boatLane ? shoreLimit(p.x) : south);
    p.x = clamp(p.x, -limit, limit);
  }
  const sink = wide ? routeDepth(p.z,p.x) - routeDepth(oldZ,oldX) : 0;
  p.y -= sink;
  const submerged = clamp(
    -routeDepth(p.z,p.x) - p.offset,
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
  const heading = arc ? goal : faceHeading ?? (Math.hypot(wx, wz) > 0.09 ? Math.atan2(wx, -wz) : p.heading);
  const angle = deltaAngle(p.heading, heading);
  p.turn = clamp(angle * 1.6, -1.3, 1.3);
  if (!arc) p.heading += angle * blend(11, dt);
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
  const seen = ["opening", "near", "joined", "bowl"].filter(key => value?.tutorial?.[key] === true);
  const taken = Array.isArray(value?.photos) ? value.photos : [];
  const photos = Array.from({ length: SPECIES_COUNT }, (_, i) => number(taken[i]));
  return {
    // Records saved when there were fewer species gain empty counts.
    counts: Array.from({ length: SPECIES_COUNT }, (_, i) => number(counts[i])),
    runs: number(value?.runs),
    ...(seen.length && { tutorial: Object.fromEntries(seen.map(key => [key, true])) }),
    target: isSpeciesId(value?.target) ? value.target : null,
    ...(value?.awaitingBoard === true && value?.giftSeen !== true && { awaitingBoard: true }),
    ...(value?.giftSeen === true && { giftSeen: true }),
    ...(value?.whiteMemoSeen === true && { whiteMemoSeen: true }),
    ...(value?.whiteRadioSeen === true && { whiteRadioSeen: true }),
    ...(value?.rockMemoSeen === true && { rockMemoSeen: true }),
    ...(value?.kelpRadioSeen === true && { kelpRadioSeen: true }),
    // Photos of protected species taken after the first one came home.
    ...(photos.some(Boolean) && { photos }),
  };
}
export function registerReturn(previous, sent) {
  const next = initialRecord(previous);
  for (const s of sent)
    next.counts[s] = Math.min(999999, next.counts[s] + 1);
  next.runs = Math.min(999999, next.runs + 1);
  return next;
}
