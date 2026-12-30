// Winter's three passes. Fish, waiting places and wake all share one course.
// The shoal's warning, the wake and the ring are staged for the game.
import { zAt } from "./reef-sea.mjs?v=kid63";

const TAU = 2 * Math.PI, TICK = 1 / 120;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const ease = u => { const t = clamp(u); return t * t * (3 - 2 * t); };
const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const WINTER = Object.freeze({
  center: { x: 4.4, z: zAt(74) }, reach: 8.7, leave: 18,
  prey: 18, count: 4, calm: 4.1, signal: [4.9, 4.55, 4.2],
  pass: 7.8, recover: 4.25, ring: 6.3, met: 5.3,
  still: .64, slow: .22, wait: 1.25, core: 1.15, aside: 2.1,
  ride: 2, steer: .43, late: 1.1, width: 1.02, tail: 6.9, nose: .95,
});

function gate(x, z, h, side, bend) {
  const fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h);
  const at = (a, b) => ({ x: x + a * fx + b * rx, z: z + a * fz + b * rz });
  return { x, z, h, side, bend, fx, fz, rx, rz, at, wait: at(.4, side * WINTER.aside) };
}

export const GATES = Object.freeze([
  gate(-1.2, zAt(71), 1.29, -1, .073),
  gate(4.5, zAt(79), 2.95, 1, -.074),
  gate(10.7, zAt(74), -2.00, 1, -.066),
]);

export const GATE_ROCKS = GATES.flatMap(g => [-1, 1].map(side => {
  const p = g.at(-1.35, side * 2.72);
  return [p.x, p.z, 1.13, 1.03, side === g.side ? 1.2 : 1.65];
}));

const preyPlaces = Array.from({ length: WINTER.prey }, (_, i) => {
  const phase = i * 2.39996, r = Math.sqrt((i + .5) / WINTER.prey);
  return { phase, x: r * Math.cos(phase) * 2.25, z: r * Math.sin(phase) * 1.65, y: .23 * Math.sin(i * 1.83) };
});
const formation = [[.55, -.58], [-.72, .65], [-2.07, -.64], [-3.45, .53]];

export function newYellowtail() {
  const { x, z } = WINTER.center;
  return {
    clock: 0, remainder: 0, mode: "calm", age: 0, gate: 0, cleared: [], misses: 0,
    away: 0, nearby: false, still: 0, hidden: 0, detour: 0, listened: false, signal: 0,
    run: 0, ride: 0, riding: false, scored: false, startRide: null, events: [],
    prey: preyPlaces.map(p => ({ x: x + p.x, z: z + p.z, y: p.y, h: .45 + p.phase * .1, glint: 0 })),
    fish: formation.map(() => ({ x, z, h: 0 })), from: [], center: { x, z }, bubble: 0, visibility: 0, shadow: 0,
  };
}

export const winterEase = state => Math.min(2, Math.floor(state.misses / 2));

// `s` is progress along the gate's original axis. The wake runs along one flank of the fish.
export function winterCourse(g, s, detour = 0, offset = 0) {
  const curve = Math.max(0, s), dodge = ease((s + 4) / 6);
  const b = g.bend * curve * curve / 2 + detour * dodge + offset;
  const p = g.at(s, b), u = clamp((s + 4) / 6);
  const slope = g.bend * curve + detour * u * (1 - u);
  return { ...p, h: g.h + Math.atan(slope) };
}

export function wakeAt(state, s) {
  const g = GATES[state.gate];
  return winterCourse(g, s, state.detour, g.side * WINTER.aside);
}

function along(g, c) {
  return (c.x - g.x) * g.fx + (c.z - g.z) * g.fz;
}

export function wakeFit(state, c) {
  const g = GATES[state.gate], s = along(g, c), at = wakeAt(state, s);
  const kind = winterEase(state);
  const early = state.listened || state.age >= WINTER.late - .17 * kind;
  const behind = state.run - s, heading = Math.atan2(c.vx, -c.vz);
  return early && s >= -.9 && behind >= WINTER.nose && behind <= WINTER.tail + kind * .7 &&
    distance(at, c) < WINTER.width + kind * .23 && c.pace >= .38 && Math.hypot(c.vx, c.vz) > 1.05 &&
    Math.abs(angle(heading, at.h)) < WINTER.steer + kind * .075;
}

function mode(state, next) {
  state.mode = next;
  state.age = 0;
  state.events.push(next);
}

function nextGate(state) {
  for (let offset = 1; offset <= GATES.length; offset++) {
    const k = (state.gate + offset) % GATES.length;
    if (!state.cleared.includes(k)) return k;
  }
  return 0;
}

function waitAtGate(state, c, g, dt) {
  const a = c ? along(g, c) : Infinity;
  const b = c ? (c.x - g.x) * g.rx + (c.z - g.z) * g.rz : Infinity;
  const beside = c && Math.abs(b) > WINTER.core + .19 && distance(c, g.wait) <= WINTER.wait + winterEase(state) * .15;
  const quiet = beside && c.pace <= WINTER.slow && Math.hypot(c.vx, c.vz) < .58;
  state.still = quiet ? state.still + dt : 0;
  const hiding = quiet && state.still >= WINTER.still;
  if (hiding && state.hidden < .05) state.events.push("hidden");
  state.hidden += ((hiding ? 1 : 0) - state.hidden) * (1 - Math.exp(-dt * 8));
  // Give a swimmer or an occupied mouth room. The tail of the diverted wake can still be reached.
  const blocks = Math.abs(b) < WINTER.core || !hiding && Math.abs(b) < 3.5;
  const detour = blocks && Math.abs(a) < 3.4 ? -Math.sign(b || g.side) * 2.15 : 0;
  state.detour += (detour - state.detour) * (1 - Math.exp(-dt * 7));
  if (state.age < state.signal) return;
  state.listened = hiding;
  state.run = state.ride = 0;
  state.riding = state.scored = false;
  state.startRide = null;
  mode(state, "pass");
}

function ridePass(state, c, dt) {
  const t = state.age;
  state.run = 3.27 * t + 1.27 * (1 - Math.exp(-t * 2.4));
  const fits = !!c && !state.scored && wakeFit(state, c);
  if (fits && !state.riding) {
    state.startRide ??= t;
    state.events.push("wake");
  }
  state.riding = fits;
  if (!state.scored) state.ride = clamp(state.ride + (fits ? dt : -2.6 * dt), 0, WINTER.ride);
  if (state.ride >= WINTER.ride && !state.scored) {
    state.scored = true;
    state.cleared.push(state.gate);
    state.wonAt = t;
    state.events.push("together");
  }
  if (state.cleared.length === GATES.length && t >= state.wonAt + .9) {
    state.from = state.fish.map(f => ({ ...f }));
    const lead = state.from[0];
    state.ringFrom = Math.atan2(lead.x - state.center.x, state.center.z - lead.z);
    mode(state, "ring");
  } else if (t >= WINTER.pass) {
    if (!state.scored) {
      state.misses++;
      state.events.push("missed");
    }
    mode(state, "recover");
  }
}

function advance(state, c, dt) {
  if (c && distance(c, WINTER.center) <= WINTER.reach) state.nearby = true;
  if (state.nearby) state.away = c && distance(c, WINTER.center) < WINTER.leave ? 0 : state.away + dt;
  if (state.away > 3 && state.mode !== "ring" && state.mode !== "met") {
    // Keep completed passes. Signal anew when the captain swims back into the clearing.
    state.nearby = false;
    state.riding = false;
    state.hidden = state.still = state.age = state.away = 0;
    if (state.cleared.includes(state.gate)) state.gate = nextGate(state);
    state.mode = "calm";
  }
  if (!state.nearby) return;
  state.age += dt;
  const t = state.age, g = GATES[state.gate];
  if (state.mode !== "signal") state.hidden *= Math.exp(-7 * dt);
  if ((state.mode === "calm" && t >= WINTER.calm) || (state.mode === "recover" && t >= WINTER.recover)) {
    if (state.mode === "recover") state.gate = nextGate(state);
    state.signal = WINTER.signal[state.cleared.length];
    state.detour = state.still = 0;
    mode(state, "signal");
  } else if (state.mode === "signal") waitAtGate(state, c, g, dt);
  else if (state.mode === "pass") ridePass(state, c, dt);
  else if (state.mode === "ring" && t >= WINTER.ring) {
    state.from = state.fish.map(f => ({ ...f }));
    mode(state, "met");
  } else if (state.mode === "met" && t >= WINTER.met) {
    state.cleared.length = 0;
    state.misses = 0;
    mode(state, "recover");
  }
}

function movePrey(state, dt) {
  const t = state.age, g = GATES[state.gate], center = WINTER.center, kind = winterEase(state);
  const threat = state.mode === "signal" ? ease(t / .85) : state.mode === "pass" ? 1 - ease((t - 3) / 3.5) : 0;
  const toward = Math.atan2(g.x - center.x, center.z - g.z);
  const ox = -Math.sin(toward), oz = Math.cos(toward), jolt = threat * (1.85 + .33 * kind);
  const sway = state.clock * .55, follow = 1 - Math.exp(-dt * 3.7);
  for (const [i, f] of state.prey.entries()) {
    const p = preyPlaces[i], a = sway + p.phase;
    const spread = 1 - .54 * threat + .8 * threat * (state.mode === "pass" ? Math.sin(Math.PI * clamp(t / 4.7)) : 0);
    const x = center.x + p.x * spread + Math.cos(a) * .67 + ox * jolt;
    const z = center.z + p.z * spread + Math.sin(a) * .56 + oz * jolt;
    const dx = x - f.x, dz = z - f.z;
    const h = Math.hypot(dx, dz) < .06 ? a + Math.PI : Math.atan2(dx, -dz);
    f.x += dx * follow;
    f.z += dz * follow;
    f.h += angle(f.h, h) * (1 - Math.exp(-dt * 4.5));
    f.y = p.y + .12 * Math.sin(a * 1.3) - .36 * threat;
    const pulse = Math.max(0, Math.sin(t * (3.2 + kind * .55) - i * .43)) ** 8;
    const firstFlash = Math.max(0, 1 - Math.abs(t - .46 - i * .028) * 4);
    f.glint = threat * Math.max(pulse, firstFlash) * (.8 + kind * .1);
  }
}

function avoidCaptain(f, c, length) {
  if (!c) return;
  const dx = f.x - c.x, dz = f.z - c.z;
  const fx = Math.sin(c.h), fz = -Math.cos(c.h);
  const a = clamp(dx * fx + dz * fz, -2.1, .7);
  const x = dx - a * fx, z = dz - a * fz, d = Math.hypot(x, z);
  const across = Math.abs(Math.sin(f.h - c.h));
  const reach = 1.32 + across * length * .36;
  if (d < reach) {
    f.x += (d > .001 ? x / d : Math.cos(c.h)) * (reach - d);
    f.z += (d > .001 ? z / d : Math.sin(c.h)) * (reach - d);
  }
}

function moveYellowtail(state, c, dt) {
  const t = state.age, g = GATES[state.gate], { mode: phase, center } = state;
  if (c) {
    const k = 1 - Math.exp(-dt * 9);
    center.x += (c.x - center.x) * k;
    center.z += (c.z - center.z) * k;
  }
  state.visibility = phase === "ring" || phase === "met" ? 1 : 0;
  state.shadow = 0;
  state.bubble = phase === "met" ? ease((t - .48) / .72) * (1 - ease((t - WINTER.met + .8) / .8)) : 0;
  if (phase === "signal") {
    const u = clamp((t - state.signal + 2.9) / 2.9);
    state.visibility = ease(u * 4);
    state.shadow = 1 - ease((u - .45) / .55);
    state.run = -13.1 * (1 - u);
  } else if (phase === "pass") state.visibility = 1 - ease((t - WINTER.pass + 1.5) / 1.5);
  if (state.visibility <= 0) return;

  state.fish.forEach((f, i) => {
    let p;
    if (phase === "ring") {
      const join = ease(t / 1.35), a = state.ringFrom + i * TAU / WINTER.count + TAU * clamp((t - .65) / (WINTER.ring - .65));
      const from = state.from[i], x = center.x + Math.sin(a) * 3.55, z = center.z - Math.cos(a) * 3.55;
      p = { x: mix(from.x, x, join), z: mix(from.z, z, join), h: from.h + angle(from.h, a + Math.PI / 2) * join };
    } else if (phase === "met") {
      const from = state.from[i], a = from.h, h = c?.h ?? 0, join = ease(t / 1.38);
      const side = state.metSide ??= (from.x - center.x) * Math.cos(h) + (from.z - center.z) * Math.sin(h) >= 0 ? 1 : -1;
      p = i === 0 ? { x: mix(from.x, center.x + side * Math.cos(h) * 1.95, join),
        z: mix(from.z, center.z + side * Math.sin(h) * 1.95, join), h: a + angle(a, h) * join }
        : { x: from.x + Math.sin(a) * t * 2.8, z: from.z - Math.cos(a) * t * 2.8, h: a };
    } else {
      const [along, side] = formation[i];
      p = winterCourse(g, state.run + along, state.detour, side + .13 * Math.sin(state.clock * 2.9 + i));
    }
    if (i !== 0 || phase !== "met") avoidCaptain(p, c, 2.4);
    Object.assign(f, p);
  });
  if (phase !== "met") state.metSide = null;
}

// `captain` supplies position, heading, velocity and the share of the stick pushed.
export function stepYellowtail(state, captain, dt) {
  state.events.length = 0;
  state.remainder += Math.min(dt, .25);
  const c = captain && { ...captain, h: captain.heading };
  while (state.remainder + 1e-9 >= TICK) {
    state.remainder -= TICK;
    state.clock += TICK;
    advance(state, c, TICK);
    movePrey(state, TICK);
    moveYellowtail(state, c, TICK);
  }
  return state.events;
}

export const winterWords = Object.freeze({
  read: "전갱이 떼가 물러서는 쪽을 봐요.", wait: "바위 곁에서 손을 떼요.", hidden: "조용히 숨었어요.",
  go: "방어가 지나가요! 물살을 따라요.", hit: ["물살을 탔어요! 1/3", "또 탔어요! 2/3", "세 길목에서 해냈어요!"],
  miss: "다시 올 거예요. 떼를 봐요.", hint: "방어는 크게 돌아 다시 온단다. 길목에서 기다려 보렴.",
  met: "방어를 만났어요!",
});
