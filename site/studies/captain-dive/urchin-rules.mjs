// Gathering urchins with the haenyeo: sixty seconds, no way to fail, only a best day.
// Pure rules. The page draws them and the reef reads the same record for its kelp.
import { journeyGeneration, journeyKey } from "./reef-settings.mjs?v=kid54";
import { bottom, rocks, zAt } from "./reef-sea.mjs?v=kid54";
import { outcrops, phase, restoreSites } from "./reef-restore-state.mjs?v=kid54";
import { bareRocks } from "./reef-compare.mjs?v=kid54";

export const ROUND = 60, LAST_CALL = 10;
export const FIELD = { x: 8.6, near: zAt(16.6), far: zAt(34.6) };
// REACH is measured where a thing appears on screen, like the photo button.
export const REACH = 1.6, LEAVE = 1.9, PICK = .43;
export const COUNTS = { big: 88, small: 15, abalone: 8 };
export const lines = {
  small: "작은 성게는 더 자라게 두어요.",
  abalone: "전복은 그대로 두어요.",
};
export const urchinKey = journeyKey + "-urchin";

export function randomFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const solid = [...outcrops, ...rocks, ...bareRocks.map(([x, d, w, h, r]) => [x, zAt(d), w, r, h])];
export const openBed = (p, room = .3) => Math.abs(p.x) < FIELD.x - .4 && p.z < FIELD.near - .4 && p.z > FIELD.far + .4 &&
  solid.every(([x, z, rx, rz]) => ((p.x - x) / (rx + room)) ** 2 + ((p.z - z) / (rz + room)) ** 2 > 1);

// Kelp comes up on ten patches between the five planted beds.
export const patches = [[-1.2, 21.6], [1.4, 18.9], [-4.4, 23.6], [5.9, 23.2], [-6.4, 20.2],
  [-3.6, 28.2], [6.7, 27.6], [1.9, 31.4], [-1.6, 32.6], [-7.2, 26.4]].map(([x, d]) => {
  const z = zAt(d);
  return { x, z, y: bottom(x, z) };
});

// Clusters of three to six, so that one stop fills the basket a little. What stays
// behind keeps clear of the rest: a wrong pick is a wrong look, never bad luck.
export function layout(random) {
  const things = [];
  const free = (p, kind) => openBed(p) && restoreSites.every(s => gap(s, p) > 1.35) && patches.every(s => gap(s, p) > .8) &&
    things.every(t => gap(t, p) > (kind === "big" && t.kind === "big" ? .62 : 1.02));
  const add = (kind, p) => things.push({ kind, ...p, y: bottom(p.x, p.z), turn: random() * Math.PI * 2, size: .92 + random() * .2, gone: false });
  const spot = () => ({ x: (random() * 2 - 1) * FIELD.x, z: FIELD.far + random() * (FIELD.near - FIELD.far) });
  for (const kind of ["abalone", "small"]) {
    for (let i = 0, tries = 0; i < COUNTS[kind] && tries < 900; tries++) {
      const p = spot();
      if (free(p, kind)) { add(kind, p); i++; }
    }
  }
  let left = COUNTS.big;
  for (let tries = 0; left > 0 && tries < 4000; tries++) {
    const center = spot(), wish = Math.min(left, 3 + Math.floor(random() * 4));
    for (let i = 0, near = 0; i < wish && near < 24; near++) {
      const angle = random() * Math.PI * 2, r = .3 + random() * 1.15;
      const p = { x: center.x + Math.cos(angle) * r, z: center.z + Math.sin(angle) * r };
      if (free(p, "big")) { add("big", p); i++; left--; }
    }
  }
  return things;
}

export function newRound(random = Math.random) {
  return { left: ROUND, things: layout(random), queue: [], mine: 0, theirs: 0, wait: 0, target: null, over: false };
}
// The nearest thing within reach. It keeps the choice until another is clearly closer or it is left behind.
export function reachFor(round, swimmer, onScreen = p => p) {
  const away = t => gap(swimmer, onScreen(t));
  let best = null, least = REACH;
  for (const t of round.things) {
    if (t.gone) continue;
    const d = away(t);
    if (d < least) { best = t; least = d; }
  }
  const held = round.target;
  if (held && !held.gone && away(held) <= LEAVE && (!best || away(held) < least + .22)) best = held;
  return round.target = best;
}
export const bigLeft = round => round.things.reduce((n, t) => n + (t.kind === "big" && !t.gone), 0);
// It also ends when the rock is clear: nobody waits out an empty clock.
export function stepRound(round, dt) {
  if (round.over) return false;
  round.left = Math.max(0, round.left - dt);
  round.wait = Math.max(0, round.wait - dt);
  round.over = round.left === 0 || !bigLeft(round);
  return round.over;
}
export function queuePick(round, t) {
  if (round.over || t.kind !== "big" || t.gone || round.queue.includes(t)) return false;
  round.queue.push(t);
  return true;
}
export function pick(round) {
  const t = round.queue[0];
  if (round.over || round.wait > 0 || !t || t.gone) return null;
  round.queue.shift();
  t.gone = true;
  round.mine++;
  round.wait = PICK;
  return t;
}

// The haenyeo works the far side of the bed from the captain, one urchin at a time.
export function newPartner(round) {
  return { x: 2.6, z: zAt(20.5), heading: 0, goal: null, work: 0, speed: 0, round };
}
export function stepPartner(partner, captain, dt, open = true) {
  const { round } = partner;
  if (partner.goal?.gone || round.queue.includes(partner.goal)) partner.goal = null;
  // The last ones on the rock are the captain's.
  if (open && !partner.goal && bigLeft(round) > 14) {
    let least = Infinity;
    for (const t of round.things) {
      if (t.gone || t.kind !== "big" || round.queue.includes(t) || gap(t, captain) < 3.2) continue;
      const cost = gap(t, partner) + Math.max(0, 6 - gap(t, captain)) * .8;
      if (cost < least) { least = cost; partner.goal = t; }
    }
    partner.work = 0;
  }
  const goal = partner.goal;
  let speed = 0;
  if (goal) {
    const dx = goal.x - partner.x, dz = goal.z - partner.z, d = Math.hypot(dx, dz);
    const turn = Math.atan2(dx, -dz) - partner.heading;
    partner.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
    if (d > .75) speed = Math.min(1.7, 1 + d * .5);
    else if (open) {
      partner.work += dt;
      if (partner.work >= .95) { goal.gone = true; round.theirs++; partner.goal = null; return goal; }
    }
  }
  partner.speed += (speed - partner.speed) * (1 - Math.exp(-5 * dt));
  partner.x += Math.sin(partner.heading) * partner.speed * dt;
  partner.z -= Math.cos(partner.heading) * partner.speed * dt;
  // The two never swim through each other.
  const ax = partner.x - captain.x, az = partner.z - captain.z, d = Math.hypot(ax, az);
  if (d < 1.7) {
    const push = Math.min(1.7 - d, 2.6 * dt) / (d || 1);
    partner.x += (d ? ax : 1) * push;
    partner.z += az * push;
  }
  return null;
}

// How far each patch has grown, from everything the captain has gathered so far.
export const growth = total => patches.map((_, i) => {
  const u = Math.max(0, Math.min(1, (total - i * 11) / 75));
  return u && .28 + .72 * u;
});

const whole = value => Number.isInteger(value) && value > 0 ? value : 0;
export const normalizeUrchin = value => ({ best: whole(value?.best), total: whole(value?.total), rounds: whole(value?.rounds) });
export function addRound(record, mine) {
  return { best: Math.max(record.best, mine), total: record.total + mine, rounds: record.rounds + 1 };
}
export function urchinStore(storage) {
  let generation, memory = normalizeUrchin(null);
  const belongs = store => {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  };
  const read = () => {
    try {
      const store = storage();
      if (belongs(store)) memory = normalizeUrchin(JSON.parse(store.getItem(urchinKey)));
    } catch { /* Keep this page's value. */ }
    return { ...memory };
  };
  return {
    read,
    // Read again first: another tab may have finished a round meanwhile.
    add(mine) {
      memory = addRound(read(), mine);
      try {
        const store = storage();
        if (belongs(store)) store.setItem(urchinKey, JSON.stringify(memory));
      } catch { /* The round still counts for this page. */ }
      return { ...memory };
    },
  };
}
// The haenyeo calls once the five beds are cleared and the kelp is ready to plant.
export const urchinOpen = restore => !!restore && restore.phase >= phase.plant;
