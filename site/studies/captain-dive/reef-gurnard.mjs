import { GURNARD_ID, contains, homeOf } from "./reef-species.mjs?v=kid60";
import { LIMIT_Z, bottom, corals, rocks, zAt } from "./reef-sea.mjs?v=kid60";
import { BUOYS } from "./reef-buoys.mjs?v=kid60";
import { stingrayResidents } from "./reef-stingray.mjs?v=kid60";

export const GURNARD = Object.freeze({ near: 4.95, far: 8.4, steps: 3, patience: 4, crowd: 2, walkSeconds: 5.1, pauseSeconds: 1.1 });
export const gurnardResidents = [
  { s: GURNARD_ID, x: .65, z: zAt(121.85), radius: 1.16, angle: -.9, turn: -1, idleOffset: 0 },
  { s: GURNARD_ID, x: -10.6, z: zAt(123.05), radius: 1.13, angle: .8, turn: 1, idleOffset: 2.2 },
];

const habitat = homeOf(GURNARD_ID);
const soft = x => x * x * (3 - 2 * x);
const clamp01 = x => Math.max(0, Math.min(1, x));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const mix = (a, b, t) => a + (b - a) * t;
const coralFootprints = corals.map(([x, depth, w, r]) => [x, zAt(depth), w + 1.24, r + 1.24]);
const noLanding = [
  ...BUOYS.map(({ x, z }) => [x, z, 5, 5]),
  ...stingrayResidents.map(({ x, z }) => [x, z, 4, 4]),
];

export function sandPatch(x, z) {
  const right = 3.25 + .9 * Math.sin((z + 100) * .48) + .28 * Math.sin((z + 100) * 1.09);
  return soft(clamp01((right - x) / 3.25)) *
    soft(clamp01(Math.min(x - habitat.x[0], z - habitat.z[0], habitat.z[1] - z) / 1.7));
}

export function newGurnard(entry, footY, random = Math.random) {
  const x = entry.x + entry.radius * Math.cos(entry.angle), z = entry.z + entry.radius * Math.sin(entry.angle);
  const heading = Math.atan2(-entry.turn * Math.sin(entry.angle), entry.turn * Math.cos(entry.angle));
  return {
    position: { x, z, y: bottom(x, z) - footY, heading },
    footY, random, clock: 0, age: entry.idleOffset, phase: "rest", elapsed: 0, wait: 0,
    spread: 0, bank: 0, fanLead: 0, plan: null, sidestep: null, tuck: null,
    progress: 0, misses: 0, streak: 0, attempts: 0, crowded: 0, caught: false,
  };
}

// Leave room for both the open fins and the swimmer along the whole crossing.
export function gurnardClear(from, to) {
  if (!contains(habitat, to.x, to.z) || to.z < LIMIT_Z) return false;
  return !rocks.some(([x, z, w, r]) => crossesEllipse(from, to, x, z, w + .85, r + .85));
}

function crossesEllipse(from, to, x, z, w, r) {
  const a = (from.x - x) / w, b = (from.z - z) / r;
  const dx = (to.x - from.x) / w, dz = (to.z - from.z) / r;
  const t = clamp01(-(a * dx + b * dz) / (dx * dx + dz * dz || 1));
  return (a + dx * t) ** 2 + (b + dz * t) ** 2 < 1;
}

export function gurnardLanding(from, to) {
  return sandPatch(to.x, to.z) > .38 && gurnardClear(from, to) &&
    !coralFootprints.some(([x, z, w, r]) => crossesEllipse(from, to, x, z, w, r)) &&
    noLanding.every(([x, z, w, r]) => Math.hypot((to.x - x) / w, (to.z - z) / r) > 1);
}

function chooseLanding(from, captain, random, visible) {
  const offset = random() * 2 * Math.PI;
  let best, bestScore = -Infinity;
  for (const reach of [5.7, 4.8, 4, 3.3, 2.6, 1.8, 1.4, 1]) {
    for (let i = 0; i < 28; i++) {
      const heading = offset + i * (2 * Math.PI / 28);
      const dx = Math.sin(heading), dz = Math.cos(heading);
      const to = { x: from.x + reach * dx, z: from.z + reach * dz };
      if (!visible(to) || !gurnardLanding(from, to)) continue;
      const away = distance(to, captain) - distance(from, captain);
      const score = reach + Math.min(3, away) * .44 + random() * 2.5;
      if (score <= bestScore) continue;
      best = { to, dx, dz, reach, heading };
      bestScore = score;
    }
  }
  return best;
}

function startFlight(state, captain, visible, teach) {
  const from = { ...state.position };
  const choice = chooseLanding(from, captain, state.random, visible);
  if (!choice) return;
  const help = Math.min(4, Math.floor(state.misses / 2)), first = state.attempts === 0;
  const yaw = turnTo(from.heading, choice.heading);
  // The inner mesh faces backward. Open the fin that reads on the travel
  // side once the body has turned, and lift that fin into view.
  const lead = -Math.sign(choice.dx * choice.dz || Math.sin(yaw) || 1);
  const guide = (first && teach) || state.streak >= 2;
  if (guide) state.streak = 0;
  state.plan = {
    ...choice, from, captain: { x: captain.x, z: captain.z }, moved: false, anticipated: false, alongside: false,
    yaw, guide,
    warn: (first ? 1.72 : 1.19) + .19 * state.random() + .33 * help,
    flight: Math.max(1.32, choice.reach / 3.85) + .2 * help,
    land: .62 + .09 * help,
    radius: 1.67 + .31 * help,
    side: .5 + .24 * help,
    lead, bank: -lead * (first ? .76 : .61),
  };
  state.phase = "lean";
  state.elapsed = 0;
  state.attempts++;
}

function spaceBeside(state, captain, visible, clear, dx = 0) {
  const from = { ...state.position };
  const side = Math.sign(from.x - captain.x) || Math.sign(dx) || 1;
  for (const length of [1.2, 1.75, 2.3, 2.85, 3.4]) {
    for (const turn of [0, .58, -.58, 1.12, -1.12, 1.57, -1.57, 2.14, -2.14, 2.7, -2.7, Math.PI]) {
      const heading = Math.PI + side * turn;
      const to = { x: from.x + length * Math.sin(heading), z: from.z + length * Math.cos(heading) };
      if (!visible(to) || !clear(to, 28) || !gurnardLanding(from, to)) continue;
      state.sidestep = { from, to, yaw: turnTo(from.heading, heading), age: 0 };
      return;
    }
  }
}

function settle(state, captain, visible, clear) {
  const { plan, position: p } = state;
  if (captain) {
    const along = (captain.x - p.x) * plan.dx + (captain.z - p.z) * plan.dz;
    // The story needs this fish. After `patience` misses, keeping up with it is enough:
    // a captain who only ever swims after it gets there too, just later than one who reads it.
    const read = (plan.anticipated || plan.alongside) && along >= -plan.side;
    if (plan.moved && distance(captain, p) <= plan.radius && (read || state.misses >= GURNARD.patience)) {
      state.progress++;
      state.streak = 0;
      state.caught = state.progress === GURNARD.steps;
    } else {
      state.misses++;
      state.streak++;
    }
  }
  state.plan = null;
  state.crowded = 0;
  state.phase = "rest";
  state.wait = 1.24 + state.random() * .65;
  state.spread = state.bank = state.fanLead = 0;
  if (captain && !state.caught && !clear(p, 24)) spaceBeside(state, captain, visible, clear, plan.dx);
}

function walk(state, entry, model, dt) {
  const p = state.position;
  if (state.tuck) {
    const t = state.tuck;
    t.age += dt;
    const left = 1 - soft(clamp01(t.age / .22));
    state.fanLead = left * t.lead;
    state.bank = left * t.bank;
    state.spread = left * t.spread;
    p.y = bottom(p.x, p.z) - state.footY + left * t.lift;
    if (!left) state.tuck = null;
    return;
  }
  const s = state.sidestep;
  if (s) {
    s.age += dt;
    p.heading = s.from.heading + s.yaw * soft(clamp01(s.age / .38));
    const fraction = soft(clamp01((s.age - .38) / 1.14));
    const x = mix(s.from.x, s.to.x, fraction), z = mix(s.from.z, s.to.z, fraction);
    state.clock += distance(p, { x, z }) * model.strideDuration / model.strideLength;
    Object.assign(p, { x, z, y: bottom(x, z) - state.footY });
    if (fraction === 1) state.sidestep = null;
    return;
  }
  state.age += dt;
  if (state.attempts || state.age % (GURNARD.walkSeconds + GURNARD.pauseSeconds) >= GURNARD.walkSeconds) return;
  const angle = entry.angle + entry.turn * (state.clock + dt) * model.strideLength / (model.strideDuration * entry.radius);
  const x = entry.x + entry.radius * Math.cos(angle), z = entry.z + entry.radius * Math.sin(angle);
  if (!gurnardClear(p, { x, z })) return;
  p.x = x;
  p.z = z;
  p.y = bottom(x, z) - state.footY;
  p.heading = Math.atan2(-entry.turn * Math.sin(angle), entry.turn * Math.cos(angle));
  state.clock += dt;
}

// The preparatory bank, long glide and three landings are play animation,
// not a claim about how a real gurnard behaves.
const anywhere = () => true;
export function stepGurnard(state, entry, model, captain, dt, { visible = anywhere, clear = anywhere, teach = true } = {}) {
  const p = state.position;
  if (state.caught) return;
  if (!state.plan) {
    state.wait = Math.max(0, state.wait - dt);
    if (!state.tuck && !state.sidestep && !state.wait && captain &&
        distance(captain, p) < (state.attempts ? GURNARD.far : GURNARD.near)) {
      // A captain who stays right on top of the fish would hold it down for good.
      // After `crowd` tries it takes off from underneath.
      if (visible(p) && (clear(p, 24) || state.crowded >= GURNARD.crowd)) startFlight(state, captain, to => visible(to) && clear(to, 24), teach);
      if (!state.plan) {
        state.crowded++;
        spaceBeside(state, captain, visible, clear);
        state.wait = .27;
      }
    }
    if (!state.plan) walk(state, entry, model, dt);
    return;
  }
  const { plan } = state;
  const { from, to, warn, flight, land } = plan;
  if (captain && distance(captain, plan.captain) > .64) plan.moved = true;
  state.elapsed += dt;
  state.clock += dt;
  let t = state.elapsed;
  if (t < warn && captain && (!visible(p) || !clear(p, 5))) {
    if (t >= .76) {
      // The direction has been shown. Leave as the swimmer approaches
      // instead of holding the silhouette under the helmet.
      state.elapsed = t = warn + dt;
    } else if (!visible(p) || state.crowded < GURNARD.crowd) {
      state.crowded++;
      state.tuck = { age: 0, lead: state.fanLead, bank: state.bank, spread: state.spread,
        lift: p.y - bottom(p.x, p.z) + state.footY };
      state.plan = null;
      state.phase = "rest";
      state.wait = .22;
      return;
    }
  }
  let lift;
  if (t < warn) {
    if (captain) {
      const lead = (captain.x - plan.captain.x) * plan.dx + (captain.z - plan.captain.z) * plan.dz;
      if (lead > .72) plan.anticipated = true;
    }
    const cue = soft(clamp01(t / .38));
    const facing = soft(clamp01(t / .5));
    p.heading = from.heading + plan.yaw * facing;
    state.bank = plan.bank * cue;
    state.spread = .18 * cue;
    state.fanLead = plan.lead * cue;
    lift = .62 * cue;
  } else {
    const travel = clamp01((t - warn) / flight);
    const fraction = travel * (.48 + travel * (1.56 - 1.04 * travel));
    const rise = soft(clamp01(travel / .36));
    const fold = soft(clamp01((t - warn - flight) / land));
    state.phase = travel < 1 ? "glide" : "land";
    p.x = mix(from.x, to.x, fraction);
    p.z = mix(from.z, to.z, fraction);
    state.bank = plan.bank * (1 - rise);
    state.spread = mix(.18, 1, rise) * (1 - fold);
    state.fanLead = plan.lead * (1 - rise);
    lift = (.62 + .84 * rise) * (1 - fold);
    p.heading = from.heading + plan.yaw;
    if (captain && travel >= .7 && travel < 1) {
      const rx = captain.x - p.x, rz = captain.z - p.z;
      const beside = Math.abs(rx * plan.dz - rz * plan.dx);
      const ahead = rx * plan.dx + rz * plan.dz;
      if (distance(captain, to) <= plan.radius && (ahead > .28 || (ahead >= -plan.side && beside > .82)))
        plan.alongside = true;
    }
  }
  p.y = bottom(p.x, p.z) - state.footY + lift;
  if (t >= warn + flight + land) settle(state, captain, visible, clear);
}

export const gurnardSpread = state => state.spread;
