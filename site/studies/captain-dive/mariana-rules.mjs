// The rules of the dive into the Mariana Trench: how deep it is, how the submersible sinks, what its lamp does, how the
// animals take the light, which face of each has been seen, and what comes next. No picture, no page and no clock in here.
// Lengths are in the units of the picture: `x` to the right, `d` downward from the face of the sea.
// The slope (movement to be read) and the floor (one thing to do by hand) are in files of their own.
import { SLOPE, slope } from "./mariana-rules-slope.mjs?v=kid63";
import { FLOOR, floor } from "./mariana-rules-floor.mjs?v=kid63";
import { LAMP, SUB, clamp, ease, facing, finish, look, moment, reachOf, smooth, toward } from "./mariana-rules-kit.mjs?v=kid63";
export { LAMP, SUB, clamp, reachOf, smooth };

// ---- Depth ----
// The way down is short, the depths are not. `from`, `to`: metres; `long`: about how far it is in the picture; `sink`: units a second.
// A zone may last longer: the metres then run slower, and always reach `to` together with its end.
export const ZONES = Object.freeze([
  { id: "top", from: 0, to: 0, long: 0, sink: 0 },
  { id: "blue", from: 0, to: 200, long: 17, sink: .85 },
  { id: "dusk", from: 200, to: 1000, long: 46, sink: .56 },
  { id: "night", from: 1000, to: 4000, long: 34, sink: .56 },
  { id: "quiet", from: 4000, to: 6000, long: 22, sink: .62 },
  { id: "slope", from: 6000, to: 7600, long: 20, sink: .52 },
  { id: "below", from: 7600, to: 10900, long: 12, sink: .85 },
  { id: "floor", from: 10900, to: 10900, long: 0, sink: 0 },
].map(Object.freeze));
export const zoneOf = id => ZONES.find(zone => zone.id === id);
const after = id => ZONES[ZONES.findIndex(zone => zone.id === id) + 1]?.id;
export const FISH_END = 8200;
// The drop hung outside grows smaller all the way: a scale that is seen, not read. True air would shrink faster near the top.
const drops = [[0, 1], [200, .80], [1000, .64], [4000, .50], [6000, .44], [8200, .39], [10900, .33]];
export function dropAt(metres) {
  const i = Math.max(1, drops.findIndex(([m]) => m >= metres)), [[m0, a], [m1, b]] = metres >= 10900 ? [drops.at(-1), [10901, drops.at(-1)[1]]] : [drops[i - 1], drops[i]];
  return a + (b - a) * clamp((metres - m0) / (m1 - m0));
}

/** How much the flakes in the water are snow, 0 to 1: from 4,000 to 6,000 metres and nowhere else, down and up. On the slope they show the way instead. */
export const snowAt = s => s.phase === "dive" ? +(s.zone === "quiet") : smooth((s.metres - 4000) / 300) * (1 - smooth((s.metres - 5700) / 300));

// ---- The animals of the open water ----
// `parts`: where its body is, from its own place (away from the middle is +x); for the chain, at how many points along it.
// `front`: the bells of the chain, its foremost part: how far along it, and how wide and high from there. It is this that is never hidden.
// `whole`: how many of them must stand in the light for the body to be seen; `clear`: the share of the light that shows it well
// enough (at the edge a body is only guessed). `half`: how wide and high it is from its middle.
// The light of the anglerfish hangs at its place; the great body is behind and below it, and all of it must be in the light.
const chain = Object.freeze({ units: 27, length: 7.6, rise: 1.9, bend: .95 });
export function chainAt(share, time = 0) {
  const s = share - .5;
  return { x: chain.length * s, d: -chain.rise * s + chain.bend * Math.sin(s * 6.1 + time * .3) * (.55 + .45 * Math.cos(s * 3)) };
}
export const CHAIN = chain;
export const KINDS = Object.freeze({
  comb: { name: "빗해파리", zone: "dusk", must: true, parts: [[0, 0]], clear: .72, whole: 1, half: [.62, .84] },
  chain: { name: "관해파리", zone: "dusk", parts: 9, clear: .76, whole: 3, front: [.89, .72, .62] },
  hatchet: { name: "도끼고기", zone: "dusk", parts: [[-.8, .5], [.4, 0], [.2, 1.1]], clear: .74, whole: 2, half: [1.4, 1.1] },
  lantern: { name: "샛비늘치", zone: "dusk", parts: [[-1.1, .2], [0, -.3], [0, .5], [1.1, .1]], clear: .76, whole: 3, half: [1.7, .9] },
  angler: { name: "심해아귀", zone: "night", must: true, parts: [[.6, .9], [1.6, 1.9], [2.7, 1.2]], clear: .86, whole: 3, body: [1.5, 1.0, 1.45, 1.2], heavy: 5 },
  atolla: { name: "왕관해파리", short: "왕관\u200b해파리", zone: "night", parts: [[0, 0]], clear: .74, whole: 1, half: [1, .8] },
  amphipod: { name: "옆새우", zone: "slope", must: true },
  snailfish: { name: "마리아나 꼼치", zone: "slope", must: true },
  holothurian: { name: "해삼", zone: "floor" },
  xeno: { name: "커다란 홑세포 생물", short: "홑세포 생물", zone: "floor" },
});
export const ids = Object.freeze(Object.keys(KINDS));
export const idsOf = zone => ids.filter(id => KINDS[id].zone === zone);
export const SHY = Object.freeze({
  after: 3.6,    // seconds of near light it takes calmly
  leave: 1.5, away: 5.2, // units a second, and how far it goes
  back: 1.4, home: 1.9,  // seconds of dark before it turns round, and its speed home
});
export const SEE = Object.freeze({
  far: 8.6,      // a light is made out from here
  dark: 1.2,     // seconds in the dark for the one face
  body: .75,     // seconds in the light for the other
  view: [-4, 9.4], // how far up and down the picture goes from the submersible
});

function animal(id, d, x, more) {
  return { id, d, x, homeX: x, homeD: d, side: facing(x), glare: 0, dark: 9, away: 0, mode: "home", lit: 0, startle: 0, shown: 0, seen: false, ...more };
}
export function partsOf(it, time = 0) {
  const { parts } = KINDS[it.id];
  // The chain swims outward: its bells are on the side it lives on.
  if (typeof parts === "number") return Array.from({ length: parts }, (_, i) => { const p = chainAt((i + .5) / parts, time); return { x: it.x + p.x * it.side, d: it.d + p.d }; });
  return parts.map(([x, d]) => ({ x: it.x + x * it.side, d: it.d + d }));
}
const gap = (s, p) => Math.hypot(p.x - s.x, p.d - s.d);
const fromLamp = (s, p) => Math.hypot(p.x - s.x, p.d - s.d - LAMP.below);
/** How near the animal's nearest part is to the submersible. The light of the anglerfish counts too. */
export const nearest = (s, it) => Math.min(...partsOf(it, s.time).map(p => gap(s, p)), it.id === "angler" ? gap(s, it) : 99);
/** How many parts of the body stand in the light, and the share of what must be seen, 0 to 1. */
export function litParts(s, it) { const reach = reachOf(s.lamp) * KINDS[it.id].clear; return partsOf(it, s.time).map(p => fromLamp(s, p) < reach); }
export const litShare = (s, it) => clamp(litParts(s, it).filter(Boolean).length / KINDS[it.id].whole) * smooth((s.lamp - .2) / .5);

// ---- The dive ----
export const emptyCards = () => Object.fromEntries(ids.map(id => [id, { dark: 0, body: 0 }]));
export const full = card => card.dark >= 1 && card.body >= 1;
/**
 * `from`: a zone's name ("meet" and "bag" are places inside one), or what `keepDive` gave when he went up on the way ({ zone, cards, … }).
 * `seed`: which way round the trench lies and who is on which side.
 */
export function newDive(from = "top", { seed = 0 } = {}) {
  const kept = typeof from === "string" ? { zone: just[from]?.[0] ?? from } : from, zone = zoneOf(kept.zone) ? kept.zone : "top", { from: metres } = zoneOf(zone);
  const s = {
    from: zone, zone, phase: "dive", time: 0, x: 0, d: 0, vx: 0, vd: 0, sea: 0, metres, seed: kept.seed ?? seed,
    lo: -4.4, hi: 4.4, deepest: Infinity, hung: zone !== "top", night: metres >= 6000, seaside: 1,
    lamp: 0, lampOn: false, peak: 0, held: false, heat: 0, nap: 0, saw: false, mine: false, auto: 0, sure: false, rest: 0, stay: SUB.stay, free: 0, tired: false, waiting: false,
    answers: {}, answer: null, animals: [], cards: emptyCards(), told: {}, moments: { ...kept.moments }, feats: { ...kept.feats },
    looks: 0, darkTime: 0, naps: 0, lost: 0, step: null, top: 0, foot: 0, done: false,
  };
  for (const id of ids) if (kept.cards?.[id]) Object.assign(s.cards[id], kept.cards[id]);
  // Whoever has met somebody in the lamp knows how it is lit, and is not told again after a while in the dark.
  if (ids.some(id => s.cards[id].body >= 1)) s.told.never = true;
  // Below, the face of the sea is far above him.
  if (zone !== "top") s.d = 60;
  // Whoever goes on from a depth where somebody was speaking hears it from the beginning: the first step tells it.
  const begun = [];
  enter(s, zone, begun);
  s.begun = just[from] ? [] : begun.filter(event => event.type === "moment" && event.id !== "start");
  just[from]?.[1](s);
  return s;
}
// Two places inside a zone that can be opened by themselves, for the check room: before the snailfish comes, and before the bag.
const just = {
  meet: ["slope", s => { s.trail.leg = 1; s.x = s.trail.to = -s.seaside * SLOPE.food; s.d = s.deepest - .4; }],
  bag: ["floor", s => { s.x = s.bag.x - s.seaside * (FLOOR.near + 1.2); }],
};
/** What to keep when he goes up on the way: the next dive starts at that depth. Plain data. */
export const keepDive = s => ({
  zone: s.phase === "dive" ? s.zone : s.left ?? "top", seed: s.seed, moments: Object.fromEntries(Object.keys(s.moments).filter(id => !["rise", "stars", "back"].includes(id)).map(id => [id, true])), feats: { ...s.feats },
  cards: Object.fromEntries(ids.filter(id => s.cards[id].dark || s.cards[id].body).map(id => [id, { dark: +full1(s.cards[id].dark), body: +full1(s.cards[id].body) }])),
});
const full1 = share => share >= 1;
/** He goes up now, from wherever he is. */
export function goUp(s, events = []) {
  if (s.phase !== "dive" || s.zone === "top") return events;
  s.left = s.zone;
  rise(s, events, false);
  return events;
}

function enter(s, id, events) {
  const zone = zoneOf(id);
  Object.assign(s, { zone: id, metres: zone.from, top: s.d, foot: s.d + zone.long, done: false, step: { t: 0 }, animals: s.animals.filter(it => !it.gone) });
  zones[id].enter?.(s, events);
  events.push({ type: "zone", id });
  if (["dusk", "night", "quiet"].includes(id)) moment(s, events, id);
}

// The light of the whole sea that is asked for, once for each layer: the first time in full, then weaker. In the trench nobody answers.
export const answerShare = times => [1, .5, .28, .16][times] ?? .1;
const answers = new Set(["blue", "dusk", "night", "quiet"]);

/**
 * One moment. `hand`: { x: -1..1, d: -1..1 (up is less), lamp: whether the submersible is held, grab: what the fingers do to a thing }.
 * Returns what happened in it: [{ type, id }], for the page's sound and pictures.
 */
export function stepDive(s, hand, dt) {
  const events = s.phase === "dive" ? s.begun : [];
  s.begun = [];
  s.time += dt;
  if (s.phase === "over") return events;
  const still = s.waiting, rising = s.phase === "rise";
  if (still) hand = { x: 0, d: 0, lamp: false };
  if (!still) s.step.t += dt;
  light(s, hand, dt, events);
  if (rising) goingUp(s, hand, dt, events);
  else {
    sinking(s, hand, dt);
    if (!still) zones[s.zone].step?.(s, hand, dt, events);
  }
  for (const it of s.animals) stepAnimal(s, it, dt, events);
  s.animals = s.animals.filter(it => rising ? it.homeD - s.d < 13 : s.d - it.homeD < 13);
  if (!rising && s.phase === "dive") {
    if (!still) hints(s, dt, events);
    if (s.step.leave) rise(s, events);
    else deeper(s, dt, events);
  }
  return events;
}

function light(s, hand, dt, events) {
  // The hand holds the lamp, or Jin tries it himself (`auto`; `sure`: whatever the hand does). `bar`: nobody may light it now.
  s.auto = hand.lamp && !s.sure ? 0 : Math.max(0, s.auto - dt);
  if (!s.auto) s.sure = false;
  const held = !!hand.lamp && !s.bar, want = !s.bar && (held || s.auto > 0);
  s.held = held;
  // A lamp that burns on and on grows tired. A moment's letting go does not rest it.
  if (s.nap > 0) { s.nap = Math.max(0, s.nap - dt); if (!s.nap) s.heat = 0; }
  else {
    s.heat = clamp(s.heat + (held ? dt : -2 * dt), 0, LAMP.tire);
    if (s.heat >= LAMP.tire && s.phase === "dive" && !s.meet) { s.nap = LAMP.nap; events.push({ type: "nap" }); }
  }
  const on = want && !s.nap;
  if (on && !s.lampOn) events.push({ type: "lamp-on", own: held });
  if (!on && s.lampOn) {
    events.push({ type: "lamp-off" });
    s.rest = s.peak > .15 ? SUB.rest : 0;
    if (s.peak >= LAMP.lit) {
      if (s.mine) s.looks++;
      const times = s.answers[s.zone] ?? 0;
      if (answers.has(s.zone) && s.phase === "dive") {
        s.answers[s.zone] = times + 1;
        s.answer = { at: s.time, x: s.x, d: s.d, share: answerShare(times) };
        events.push({ type: "answer", share: s.answer.share, zone: s.zone });
      }
      events.push({ type: "looked", saw: s.saw });
    }
    s.peak = 0;
    s.saw = s.mine = false;
  }
  if (on && held) s.mine = true;
  s.lampOn = on;
  s.lamp = toward(s.lamp, on ? 1 : 0, dt / (on ? LAMP.on : s.fade ?? LAMP.off));
  s.peak = on ? Math.max(s.peak, s.lamp) : 0;
  s.rest = on ? 0 : Math.max(0, s.rest - dt);
  s.darkTime = on ? 0 : s.darkTime + dt;
}

function sinking(s, hand, dt) {
  const zone = zoneOf(s.zone), on = s.lampOn;
  // A look stops it where it is, for as long as a look takes.
  s.free = on || s.rest > 0 && !s.tired ? 0 : s.free + dt;
  if (!s.free) s.stay = Math.max(0, s.stay - dt);
  if (!s.stay) s.tired = true;
  if (s.free > SUB.free) { s.tired = false; s.stay = Math.min(SUB.stay, s.stay + dt * 3); }
  const up = clamp(-hand.d), down = clamp(hand.d), fast = zone.sink ? SUB.fast : 0;
  const still = s.waiting || s.hover || !s.tired && (on || s.rest > 0 && !down);
  let speed = still ? 0 : on ? Math.min(SUB.creep, zone.sink) : zone.sink + (fast - zone.sink) * down - zone.sink * smooth(up / .6);
  // Over the ledge and over the floor it comes to rest.
  speed = Math.min(speed, Math.max(0, (s.deepest - s.d) * 1.1));
  s.vd += (speed - s.vd) * ease(on ? 4.5 : 2.4, dt);
  // `drift`: the water itself carries it, lamp or no lamp. `park`: the place it comes to rest at.
  const go = s.waiting ? 0 : s.hover ? s.park === undefined ? 0 : clamp((s.park - s.x) * 1.6, -1.2, 1.2) : (on ? 0 : clamp(hand.x, -1, 1) * SUB.side) + (s.drift ?? 0);
  s.vx += (go - s.vx) * ease(on ? 5 : 3.4, dt);
  s.d += s.vd * dt;
  s.x += s.vx * dt;
  if (s.x < s.lo || s.x > s.hi) { const to = clamp(s.x, s.lo, s.hi); s.x += (to - s.x) * ease(4, dt); if (Math.abs(to - s.x) > .001) s.vx *= 1 - ease(6, dt); }
}
function deeper(s, dt, events) {
  const zone = zoneOf(s.zone);
  if (!zone.long) return;
  if (!s.done) s.foot = Math.max(s.foot, s.d + 2.5);
  s.metres += (zone.to - s.metres) * clamp(s.vd * dt / Math.max(.3, s.foot - s.d));
  if (s.done && s.d >= s.foot - .3) enter(s, after(s.zone), events);
}

// ---- One animal ----
function stepAnimal(s, it, dt, events) {
  const kind = KINDS[it.id], card = s.cards[it.id], close = nearest(s, it), light = s.lamp * +(Math.min(...partsOf(it, s.time).map(p => fromLamp(s, p))) < reachOf(s.lamp));
  it.lit = litShare(s, it);
  it.shown = Math.max(it.shown, s.lamp >= LAMP.lit ? litParts(s, it).filter(Boolean).length : 0);
  // The crown jelly turns its wheel of light when it was startled: by the lamp, or by somebody who comes too close.
  if (it.id === "atolla") it.startle = light > .3 || close < 2.5 ? 1 : Math.max(0, it.startle - dt / 6);
  // The two faces. The lamp drowns the light of the animals, so only one of them is seen at a time.
  if (s.phase === "dive") {
    const shines = it.id !== "atolla" || it.startle > .25;
    if (!it.met && close < SEE.far && s.lamp < .12) { it.met = true; if (it.id === "angler") moment(s, events, "lure"); else moment(s, events, "light"); }
    if (card.dark < 1 && shines && s.lamp < .12 && close < SEE.far && look(card, "dark", dt / SEE.dark)) events.push({ type: "face", id: it.id, face: "dark" });
    if (card.body < 1 && it.lit >= 1 && look(card, "body", dt / SEE.body)) {
      events.push({ type: "face", id: it.id, face: "body" });
      moment(s, events, it.id === "angler" ? "angler" : "body");
    }
    if (it.lit >= 1) it.seen = s.saw = true;
    // A part of the great body only: the card shows as much.
    if (it.id === "angler" && it.shown > (card.part ?? 0) && it.shown < kind.whole) { card.part = it.shown; events.push({ type: "part", id: it.id, share: it.shown / kind.whole }); }
  }
  // Light that lasts is too much for it: it draws off and comes home in the dark. Right in the face it is too much at once.
  const face = it.id === "angler" ? 1 + 2.6 * smooth((3.1 - gap(s, partsOf(it)[0])) / 1.0) : 1;
  it.glare = light > .3 ? it.glare + dt * face * (it.calm ? .45 : 1) : Math.max(0, it.glare - dt * 1.5);
  it.dark = s.lamp > .2 ? 0 : it.dark + dt;
  if (it.mode === "home" && it.glare > SHY.after) {
    it.mode = "away";
    it.off = it.id === "angler" ? { x: facing(it.x - s.x) * .8, d: -.5 } : it.id === "atolla" ? { x: facing(it.x - s.x) * .5, d: 1 } : { x: facing(it.x - s.x), d: -.35 };
    events.push({ type: "shy", id: it.id });
  } else if (it.mode === "away" && it.dark > SHY.back) {
    it.mode = "back";
    events.push({ type: "back", id: it.id });
  } else if (it.mode === "back" && !it.away) it.mode = "home";
  it.away = toward(it.away, it.mode === "away" ? SHY.away : 0, dt * (it.mode === "away" ? SHY.leave : SHY.home));
  // The one on the other side that was not looked at slips away, and is met again.
  if (it.hides) { it.homeX += facing(it.homeX - s.x) * 1.7 * dt; it.homeD += .35 * dt; it.dim = Math.max(0, (it.dim ?? 1) - dt / 2.2); }
  // It drifts aside before the submersible, and so is never hidden behind it.
  const far = it.away, along = it.off ? Math.hypot(it.off.x, it.off.d) : 1, bells = kind.front && chainAt(kind.front[0], s.time);
  const [mx, md, hx, hy] = bells ? [bells.x * it.side, bells.d, ...kind.front.slice(1)] : kind.body ? [kind.body[0] * it.side, ...kind.body.slice(1)] : [0, 0, ...(kind.half ?? [])];
  if (hx && far < .5) {
    const dx = it.x + mx - s.x, dy = it.d + md - s.d, wide = SUB.x + hx + .12, high = (dy < 0 ? SUB.up : SUB.down) + hy + .1;
    if (Math.abs(dy) < high && Math.abs(dx) < wide) {
      // The great one sinks a while before him, so that there is time to look; everybody else goes to the side at once.
      const low = dy > 0 && (it.sunk ?? 0) < (kind.heavy ?? 0) ? high * Math.sqrt(1 - (dx / wide) ** 2) - dy : 0;
      if (low > 0) { const by = low * ease(5, dt); it.homeD += by; it.sunk = (it.sunk ?? 0) + by; }
      else it.homeX += (dx < 0 ? -1 : 1) * Math.max(0, wide * Math.sqrt(1 - (dy / high) ** 2) - Math.abs(dx)) * ease(2.6, dt);
    }
  }
  it.x = it.homeX + (it.off ? it.off.x / along * far : 0);
  it.d = it.homeD + (it.off ? it.off.d / along * far : 0);
}

// ---- Who comes next, in the dusk and in the night ----
const passed = (s, it) => s.d - it.homeD > (it.id === "angler" ? 3.2 : 3.4);
/** Two at a time, one on each side: those still to be met first, and one that is known, to choose between. */
function pair(s, zone, decoys) {
  const here = s.animals.filter(it => !it.gone).map(it => it.id), met = s.step.met, wants = idsOf(zone).filter(id => !full(s.cards[id])), rank = id => (met[id] ?? 0) + (here.includes(id) ? .5 : 0);
  wants.sort((a, b) => rank(a) - rank(b));
  const list = wants.slice(0, 2);
  if (list.length === 1) { const other = decoys.filter(id => id !== list[0] && !here.includes(id)); if (other.length) list.push(other[(s.step.row + s.seed) % other.length]); }
  return list;
}
function place(s, list, d, events) {
  const flip = (s.step.row + s.seed) % 2 ? -1 : 1;
  list.forEach((id, i) => {
    const side = flip * (i ? -1 : 1), turn = s.step.met[id] = (s.step.met[id] ?? 0) + 1;
    // Nearer to the way he goes, every time it is met again. The great body of the anglerfish lies toward the outside of its light.
    const last = KINDS[id].must && turn > 2;
    const x = id === "angler" ? last ? clamp(s.x, -2, 2) - side * 1.5 : clamp(s.x * .4 + side * 1.1, -1.6, 1.6) : last ? clamp(s.x, -2.4, 2.4) + side * 1.2 : id === "chain" ? side * .25 : side * [3.3, 2.7, 2.2][Math.min(2, turn - 1)];
    // The chain is as long as the picture is wide: the other one lies under it, not across it.
    s.animals.push(animal(id, d + (list.includes("chain") ? id === "chain" ? 0 : 1.7 : i * .5), x, { side, turn, calm: last }));
    events.push({ type: turn > 1 ? "again" : "comes", id });
  });
  s.step.last = d;
  s.step.row++;
}
/** Jin tries the lamp himself when the one that must be met is there for the last time and nobody has. */
function jinLooks(s, dt) {
  const it = s.animals.find(one => !one.gone && KINDS[one.id].must && s.cards[one.id].body < 1);
  if (!it || s.auto || it.away > .5) return;
  if (!partsOf(it, s.time).every(p => fromLamp(s, p) < LAMP.reach * KINDS[it.id].clear - .1)) return;
  it.wait = (it.wait ?? 0) + dt;
  if (it.wait > 1.6) Object.assign(s, { auto: 2.8, sure: true });
}
function rows(zone, { first, gap: apart, most, decoys }) {
  return {
    enter(s) { Object.assign(s.step, { row: 0, met: {}, last: null, wait: first }); },
    step(s, hand, dt, events) {
      const { step } = s, must = idsOf(zone).filter(id => KINDS[id].must && !full(s.cards[id]));
      for (const it of s.animals) if (!it.gone && passed(s, it)) it.gone = true;
      const left = idsOf(zone).filter(id => !full(s.cards[id]));
      if (s.done) return;
      if (must.length && s.animals.some(it => it.calm)) jinLooks(s, dt);
      // Two at a time to choose between: whoever looks at one sends the other away. It comes again.
      if (events.some(event => event.type === "looked" && event.saw)) for (const it of s.animals) if (!it.gone && !it.seen && !it.shown) { it.hides = it.gone = true; events.push({ type: "hide", id: it.id }); }
      // The next ones come up as soon as nobody new is here any more.
      const here = s.animals.some(it => !it.gone && !full(s.cards[it.id]));
      if (step.last !== null && (here ? s.d < step.last - 1.5 : s.lamp > .05 || s.d < step.last - 4)) return;
      if (!left.length || step.row >= most) {
        // The next zone begins when the last ones have been passed, or at once when nothing is left to be seen.
        if (step.last === null || !here || s.d > step.last + 3) finish(s, 3.4);
        return;
      }
      if (!step.row) return place(s, zone === "dusk" ? [left[0]] : must.length ? must : left.slice(0, 1), s.d + step.wait, events);
      // At the last two rows the one that must be met is there again.
      let list = step.row >= most - 2 && must.length ? [must[0]] : pair(s, zone, decoys);
      if (list.includes("angler")) list = ["angler"];
      // There is one great anglerfish. While it is still beside him no other comes: somebody else instead, or at the last rows nobody until it has been passed.
      if (list[0] === "angler" && s.animals.some(it => it.id === "angler" && (it.gone ? (it.dim ?? 1) > .05 && Math.abs(it.d - s.d) < 4.8 : true))) list = step.row >= most - 2 ? [] : left.filter(id => id !== "angler" && !s.animals.some(it => it.id === id && !it.gone)).slice(0, 1);
      if (list.length) place(s, list, here ? Math.max(step.last + apart, s.d + 8) : s.d + 7.2, events);
    },
  };
}

const zones = {
  // On the face of the sea: a drop of water is hung outside the window. If nobody does it, it finds its way by itself.
  top: {
    enter(s, events) { s.bead = { x: TOP.rest[0], y: TOP.rest[1], held: false }; moment(s, events, "start"); },
    step(s, hand, dt, events) {
      const { bead, step } = s;
      if (s.hung) { if (step.t > step.hungAt + 2.2) { moment(s, events, "leave"); enter(s, "blue", events); } return; }
      const own = step.t > TOP.alone;
      if (hand.grab) { bead.x = clamp(hand.grab.x - s.x, -3.6, 3.6); bead.y = clamp(hand.grab.y + s.d, -2.6, 3); bead.held = true; }
      else {
        bead.held = false;
        const [x, y] = own ? TOP.hook : TOP.rest, k = ease(own ? 1.1 : 1.6, dt);
        bead.x += (x - bead.x) * k;
        bead.y += (y - bead.y) * k;
      }
      const far = Math.hypot(bead.x - TOP.hook[0], bead.y - TOP.hook[1]);
      if (far < (bead.held ? .45 : own ? .12 : 1)) { s.hung = true; step.hungAt = step.t; events.push({ type: "hung" }); moment(s, events, "hung"); }
    },
  },
  // Only blue is left. Its orange has gone grey, and the lamp brings it back: the first use of it.
  blue: {
    step(s, hand, dt, events) {
      const { step } = s;
      if (s.metres > 90) moment(s, events, "grey");
      if (s.metres > 100 && step.asked === undefined) step.asked = step.t;
      if (step.asked === undefined) return;
      if (s.lamp > .6 && !step.lit) { step.lit = step.t; moment(s, events, "colour"); }
      if (!step.lit && !s.auto && step.t - step.asked > 11) s.auto = 2;
      if (step.lit && step.t - step.lit > 1.5) finish(s, 5);
    },
  },
  dusk: rows("dusk", { first: 7.5, gap: 9.5, most: 7, decoys: ["comb", "chain", "hatchet", "lantern"] }),
  night: rows("night", { first: 9, gap: 11, most: 5, decoys: ["chain", "comb"] }),
  // Nobody to look for. Flakes fall like snow, a voice comes down from the ship, one light goes by far away.
  quiet: {
    step(s, hand, dt, events) {
      const went = s.d - s.top;
      if (went > 5) { moment(s, events, "sunset"); s.night = true; }
      if (went > 11 && !s.step.star) { s.step.star = { at: s.time, d: s.d + 4.6, side: s.seed % 2 ? 1 : -1 }; events.push({ type: "star" }); }
      if (went > 17) finish(s, 5);
    },
  },
  slope,
  // Deeper than any fish. Then the pale floor comes up.
  below: {
    enter(s) { s.deepest = s.d + zoneOf("below").long; s.foot = s.deepest; s.done = true; s.drift = 0; },
    step(s, hand, dt, events) { if (s.metres > FISH_END) moment(s, events, "fishend"); },
  },
  floor,
};
// `rest`: where the drop lies on the water, from the submersible. `hook`: the rod it is hung on. `alone`: after so long it goes there by itself.
export const TOP = Object.freeze({ alone: 14, rest: [-3.05, -.36], hook: [1.93, .72] });

// ---- Up again ----
export const RISE = Object.freeze({ slow: 3, speed: 2.3, float: 5.5 });
// Those he met on the way down, seen once more as lights on the way up.
const lights = [["atolla", 3000], ["angler", 1300], ["chain", 850], ["lantern", 620], ["hatchet", 480], ["comb", 330]];
export function rise(s, events, whole = true) {
  const at = ZONES.findIndex(zone => zone.id === s.zone), units = whole ? 74 : 12 + at * 5;
  Object.assign(s, { phase: "rise", whole, sea: s.d - units, start: { d: s.d, metres: s.metres }, step: { t: 0, pass: lights.filter(([, m]) => m < s.metres - 120) }, deepest: Infinity, hover: false, drift: 0, bar: false, fade: undefined, auto: 0, meet: null });
  events.push({ type: "rise" });
  if (whole) moment(s, events, "rise");
}
function goingUp(s, hand, dt, events) {
  const { step, start } = s, left = s.d - s.sea, all = start.d - s.sea;
  if (left > .02) {
    const speed = -RISE.speed * smooth(step.t / RISE.slow) * clamp(.18 + left / 5);
    s.vd += (speed - s.vd) * ease(2, dt);
    s.d = Math.max(s.sea, s.d + s.vd * dt);
    // The metres run fast in the deep and slowly near the top, as the way down was drawn.
    s.metres = start.metres * clamp((s.d - s.sea) / all) ** 2.8;
    step.up = 0;
  } else {
    s.vd = 0;
    s.metres = 0;
    if (!step.up) { events.push({ type: "top" }); moment(s, events, s.night ? "stars" : "back"); }
    step.up += dt;
    if (step.up > RISE.float) { s.phase = "over"; events.push({ type: "over" }); }
  }
  s.vx += ((s.lampOn ? 0 : clamp(hand.x, -1, 1) * SUB.side * .8) - s.vx) * ease(3.4, dt);
  s.x += s.vx * dt;
  s.x += (clamp(s.x, -3.6, 3.6) - s.x) * ease(1.6, dt);
  while (step.pass.length && s.metres < step.pass[0][1]) {
    const [id] = step.pass.shift(), side = step.pass.length % 2 ? 1 : -1;
    s.animals.push(animal(id, s.d - 9.5, side * (id === "chain" ? .25 : 3.2), { side, startle: 1, passing: true }));
  }
}

// ---- One word of help, only for the one who is lost ----
export const HELP = Object.freeze({ never: 26, always: 2 });
function hints(s, dt, events) {
  const tell = kind => { if (!s.told[kind]) { s.told[kind] = true; events.push({ type: "help", kind }); } };
  if (s.zone === "top" || s.meet) return;
  if (s.zone === "blue" && !s.step.asked) return;
  // The dark time of one who never pressed; and the lamp that had to rest a second time.
  // A press too short to light anything is no look: the clock runs on.
  s.lost = s.looks || s.held && s.lamp >= LAMP.lit ? 0 : s.lost + dt;
  if (s.lost > HELP.never) tell("never");
  if (events.some(event => event.type === "nap") && ++s.naps >= HELP.always) tell("always");
}

/** Whether there is something new to do or to look at now: for the tests, and for whoever measures the dive. */
export function todo(s) {
  if (s.phase !== "dive" || s.zone === "top") return s.phase === "dive" || s.animals.length > 0 || s.d - s.sea < 6;
  if (s.zone === "blue") return s.step.asked !== undefined && !s.step.lit;
  if (s.zone === "quiet") { const went = s.d - s.top; return went < 2.5 || went > 5 && went < 8 || !!s.step.star && s.time - s.step.star.at < 9; }
  if (s.zone === "slope") return s.d - s.top > 2 && !s.done;
  if (s.zone === "below") return !!s.moments.fishend && s.metres < 9400;
  if (s.zone === "floor") return !s.bag.packed;
  return s.animals.some(it => !it.gone && !full(s.cards[it.id]) && it.homeD - s.d < SEE.view[1] && it.homeD - s.d > SEE.view[0]);
}
