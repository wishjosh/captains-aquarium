// The fourth chapter's meetings, met by simulated hands: one that reads the animal, one that sees everything 0.9 seconds late,
// one that only taps, one that chases, one that flails and one that does nothing. Then the lamp, the eggs and the water of the night.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid71";
import * as Sea from "../site/studies/captain-dive/yaeyama4-sea.mjs?v=kid71";
import * as H from "../site/studies/captain-dive/yaeyama4-habits.mjs?v=kid71";
import { STATE } from "../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid71";
import { newRing, stepRing } from "../site/studies/captain-dive/yaeyama-habits.mjs?v=kid71";
import { walk, newWalker, WALK } from "../site/studies/captain-dive/harbor-rules.mjs?v=kid71";

const DT = 1 / 60, FULL = 1, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const weir = { depthAt: S.depthAt, shelves: S.wallShut }, floats = (was, p, level) => S.afloat(was, S.wadingOut(weir, p, level), level);
// Goes about as the page does, at any height of the water.
function goer(at, level = 0) {
  let walker = newWalker(at.x, at.z, at.heading ?? 0), floater = null;
  if (floats(false, walker, level)) floater = S.newFloater(at.x, at.z, 0, 0, 0, level);
  return {
    get at() { const p = floater ?? walker; return { x: p.x, z: p.z, heading: p.heading, speed: floater ? Math.hypot(p.driveX, p.driveZ) : Math.hypot(p.vx, p.vz) }; },
    step(push, dt) {
      const d = push && Math.hypot(push.x, push.z), intent = d ? { mode: "walk", x: push.x / d, z: push.z / d, speed: push.speed ?? FULL } : { mode: "idle", x: 0, z: 0, speed: 0 };
      if (floater) {
        S.swim(floater, intent, dt, level);
        if (!floats(true, floater, level)) { walker = Object.assign(newWalker(floater.x, floater.z, floater.heading), { vx: floater.vx, vz: floater.vz }); floater = null; }
      } else {
        walk(walker, intent, dt, { clear: p => S.keepClear(p, level), run: WALK.run * (1 - .45 * Math.min(1, S.depthAt(walker.x, walker.z, level) / .9)) });
        if (floats(false, walker, level)) floater = S.newFloater(walker.x, walker.z, walker.heading, 0, 0, level);
      }
    },
  };
}
// The rocks in the pool and the people stand in the way, as in the sea itself.
const bodies = [{ x: Sea.HEAP.x, z: Sea.HEAP.z, r: Sea.HEAP.r - .15 }, ...Sea.HEAP_STONES.map(s => ({ x: s.x, z: s.z, r: s.s * .6 })), ...Sea.VILLAGE.filter(v => !v.to).map(v => ({ x: v.x, z: v.z, r: .3 }))];
const LIMIT = 90;
function play(scene, hand, delay = 0) {
  const s = scene(), seen = [], late = Math.round(delay / DT);
  for (let i = 0; i < LIMIT / DT; i++) {
    seen.push(s.see());
    const does = hand(seen[Math.max(0, i - late)], s.captain.at, i * DT);
    s.captain.step(does, DT);
    if (s.step(DT)) return i * DT;
  }
  return LIMIT;
}
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], worst = list => Math.max(...list);
const toward = (at, p, speed = FULL) => ({ x: at.x - p.x, z: at.z - p.z, speed });
// Round a thing that is in the way the thumb is bent a little to one side, as a child does who sees he is stuck.
function goes(speed = FULL, near = .35) {
  let last = null, still = 0, bend = 0, side = 1;
  return (to, p, pace = speed) => {
    if (gap(to, p) < near) return null;
    still = last && gap(last, p) < .012 ? still + DT : 0;
    last = { ...p };
    if (still > .3) { bend = .8; still = 0; side = -side; }
    bend = Math.max(0, bend - DT);
    const v = toward(to, p), a = bend > 0 ? 1.15 * side : 0, c = Math.cos(a), s = Math.sin(a);
    return { x: v.x * c - v.z * s, z: v.x * s + v.z * c, speed: gap(to, p) < 1 ? .5 * pace : pace };
  };
}
const taps = (t, push) => t % .6 < .24 ? push : null;
const flail = salt => (seen, p, t) => { const a = S.seed(Math.floor(t / .5) * 7 + salt * 31) * Math.PI * 2; return { x: Math.sin(a), z: -Math.cos(a), speed: FULL }; };
const none = () => null;
function table(name, scenes, hands) {
  const times = {};
  for (const [hand, [make, delay = 0]] of Object.entries(hands)) times[hand] = scenes.map((scene, i) => play(scene, make(i), delay));
  console.log(name.padEnd(8), Object.entries(times).map(([hand, list]) => `${hand} ${middle(list).toFixed(1)}s (longest ${worst(list).toFixed(1)}s)`).join(" · "));
  return times;
}
function fair(times, hands = ["read", "late", "tap"]) {
  for (const hand of hands) { assert.ok(worst(times[hand]) < 60, `${hand} is done within a minute: ${worst(times[hand])}`); assert.ok(middle(times[hand]) < 25, `${hand}: ${middle(times[hand])}`); }
  for (const hand of ["chase", "flail", "still"]) assert.ok(middle(times[hand]) > middle(times.read) * 1.5, `${hand} (${middle(times[hand])}) is no easier than reading (${middle(times.read)})`);
}
const starts = (list, make) => list.flatMap(at => [0, 1.1, 2.3, 3.7, 5.2].map(phase => () => make(at, phase)));
function among(run) { S.solids.push(...bodies); try { run(); } finally { S.solids.splice(S.solids.length - bodies.length, bodies.length); } }

test("the sergeant majors go by the one who stands still beside the children", () => among(() => {
  const scenes = starts([Sea.STARTS4.children, { x: 1.2, z: 11 }, { x: 5.4, z: 9.9 }], (at, phase) => {
    const captain = goer(at), school = H.newSergeants(phase), ring = newRing();
    return { captain, see: () => ({ ...school }), step: dt => { H.stepSergeants(school, captain.at, dt); return stepRing(ring, H.sergeantsNear(school, captain.at), dt, H.SERGEANTS.seconds); } };
  });
  const stand = () => { const go = goes(); return (s, p) => go(Sea.PLACES4.children, p, .8); }, tap = i => { const go = goes(); return (s, p, t) => taps(t, go(Sea.PLACES4.children, p)); };
  fair(table("해포리고기", scenes, { read: [stand], late: [stand, .9], tap: [tap], chase: [() => (s, p) => toward(s, p)], flail: [flail], still: [() => none] }));
}));

test("no two of the school are ever at one place, and all go the same way", () => {
  const school = H.newSergeants(.4), beside = { ...Sea.PLACES4.children, speed: 0 };
  for (let i = 0; i < 20 / DT; i++) {
    H.stepSergeants(school, i * DT > 8 ? beside : { x: 0, z: 40, speed: 0 }, DT);
    if (i % 20) continue;
    const fish = Array.from({ length: H.SERGEANTS.count }, (_, k) => H.sergeantAt(school, k));
    for (let a = 0; a < fish.length; a++) for (let b = 0; b < a; b++) assert.ok(gap(fish[a], fish[b]) > .16, `${a} and ${b} at ${i * DT}`);
    // The first and the last look round the bow between them, never against each other's way at the same place.
    for (let k = 3; k < fish.length; k++) assert.ok(Math.cos(fish[k].heading - fish[k - 3].heading) > -.2, "neighbours in the column swim alike");
  }
});

test("the yellow boxfish: wait where it comes round, do not follow", () => among(() => {
  const scenes = starts([{ x: .4, z: 9.8 }, { x: 5.4, z: 9.9 }, { x: 2.2, z: 6 }], (at, phase) => {
    const captain = goer(at), fish = H.newBoxfish(phase), ring = newRing();
    return { captain, see: () => ({ ...fish }), step: dt => { H.stepBoxfish(fish, captain.at, dt); return stepRing(ring, H.boxNear(fish, captain.at), dt, H.BOX.seconds); } };
  });
  const wait = () => { const go = goes(.8, .3); return (f, p) => f.mode === "look" ? null : go(H.boxExit(f), p); }, tap = () => { const go = goes(FULL, .3); return (f, p, t) => f.mode === "look" ? null : taps(t, go(H.boxExit(f), p)); };
  fair(table("노랑거북복", scenes, { read: [wait], late: [wait, .9], tap: [tap], chase: [() => (f, p) => toward(f, p)], flail: [flail], still: [() => none] }));
}));

test("the parrotfish shoot up while he keeps out of their circle, and wait while he is in it", () => {
  const level = S.TIDE.full, scenes = starts([Sea.STARTS4.gather, { x: 1.5, z: -9 }, { x: -1.2, z: -6.6 }], (at, phase) => {
    const captain = goer(at, level), school = H.newParrots();
    let ready = 0;
    // The picture is taken once he has seen for half a second that it is the moment.
    return { captain, school, see: () => ({ ...school }), step: dt => { H.stepParrots(school, captain.at, dt); ready = H.parrotsReady(school, captain.at) ? ready + dt : 0; return ready > .5; } };
  });
  const stand = () => { const go = goes(); return (s, p) => go(Sea.PLACES4.watch, p); }, tap = () => { const go = goes(); return (s, p, t) => taps(t, go(Sea.PLACES4.watch, p)); };
  const times = table("비늘돔", scenes, { read: [stand], late: [stand, .9], tap: [tap], chase: [() => (s, p) => toward(Sea.GROUNDS, p)] });
  for (const hand of ["read", "late", "tap"]) assert.ok(worst(times[hand]) < 40, hand + " " + worst(times[hand]));
  assert.equal(Math.min(...times.chase), LIMIT, "nobody in the circle sees it");
  assert.ok(!H.inTheWay(Sea.PLACES4.watch), "the place to watch from is clear of their way");
});
test("one who was in their way has only to go out of it", () => {
  const school = H.newParrots(1), inside = { x: Sea.GROUNDS.x, z: Sea.GROUNDS.z, speed: 0 }, outside = { ...Sea.PLACES4.watch, speed: 0 };
  for (let i = 0; i < 10 / DT; i++) H.stepParrots(school, inside, DT);
  assert.equal(school.up, -1);
  assert.ok(school.blocked && school.gathered >= H.PARROTS.least, "some stay");
  let t = 0;
  while (school.up < 0 && t < 30) { H.stepParrots(school, outside, DT); t += DT; }
  assert.ok(t < 10, "and they come again soon: " + t);
});

test("the lamp is covered by one press, by several short ones, and by taps", () => {
  const press = H.newSpawn();
  let t = 0;
  while (!H.coverLamp(press, true, DT)) t += DT;
  assert.ok(t > .8 && t < 1.6, "a press as long as one breath: " + t);
  const broken = H.newSpawn();
  let tries = 0;
  // Half a second on, a quarter off: it goes back slower than it came.
  for (; tries < 20 && !broken.out; tries++) { for (let i = 0; i < 30 && !broken.out; i++) H.coverLamp(broken, true, DT); for (let i = 0; i < 9 && !broken.out; i++) H.coverLamp(broken, false, DT); }
  assert.ok(tries <= 9, "short presses add up: " + tries);
  const tapped = H.newSpawn();
  let n = 0;
  while (!tapped.out && n < 20) { H.tapLamp(tapped); n++; for (let i = 0; i < 9; i++) H.coverLamp(tapped, false, DT); }
  assert.ok(n <= 8, "taps do it too: " + n);
});
test("the eggs are seen only by the moon, rise once and without a jump, and nothing is asked for twenty seconds", () => {
  const night = H.newSpawn();
  assert.equal(H.eggsShown(night), 0);
  let light = H.lampLight(night);
  while (!night.out) { H.coverLamp(night, true, DT); const now = H.lampLight(night); assert.ok(now <= light && light - now < .05, "it dims, it does not blink"); light = now; }
  assert.equal(light, 0);
  let up = 0, seen = 0, half = 0;
  for (let t = 0; !H.watched(night); t += DT) {
    H.stepSpawn(night, DT);
    const now = H.risen(night), shown = H.eggsShown(night);
    assert.ok(now >= up - 1e-9 && now - up < .01, `rises evenly at ${t}: ${up} ${now}`);
    assert.ok(shown >= seen && shown - seen < .05);
    if (now > .25 && now < .75) half += DT;
    up = now; seen = shown;
  }
  assert.ok(night.t >= 20 && night.t <= 30, "twenty seconds and a little: " + night.t);
  assert.equal(seen, 1);
  assert.ok(up > .97, "all have risen by then: " + up);
  assert.ok(half > 9, "for a good while they hang all over the sea: " + half);
});

// ---- The band of eggs ----
function rounds(hand, delay, chance, { limit = 240 } = {}) {
  const level = S.TIDE.full, captain = goer(Sea.STARTS4.moon, level), seen = [], late = Math.round(delay / DT), times = [], ways = [];
  let drift = H.newDrift("front", chance(), captain.at), ring = newRing(), since = 0;
  ways.push(drift.stream);
  for (let i = 0; i < limit / DT && times.length < H.DRIFT.rounds; i++) {
    seen.push({ ...drift });
    captain.step(hand(seen[Math.max(0, i - late)], captain.at, i * DT), DT);
    since += DT;
    if (H.stepDrift(drift, captain.at, DT, chance()) === "past") ways.push(drift.stream);
    if (stepRing(ring, H.driftNear(drift, captain.at), DT, H.DRIFT.seconds)) { times.push(since); since = 0; ring = newRing(); H.nextStream(drift, chance(), false, captain.at); ways.push(drift.stream); }
  }
  return { times, ways, tries: drift.tries };
}
const luck = salt => { let n = 0; return () => S.seed(salt * 17.3 + n++ * 1.7); };
// Reads the foam: picks the place on the way that he reaches well before the band, and stands there. Where Nagi is there is no room.
const nagi = { x: Sea.POSTS4.moon.x, z: Sea.POSTS4.moon.z, r: .4 };
const ahead = () => { let to = null, stream = -1; const go = goes(FULL, .3); return (d, p) => {
  if (d.stream !== stream) { stream = d.stream; to = null; }
  to ??= d.line.filter(q => q.s > 2.6 && gap(q, nagi) > S.ROOM.side + .2).map(q => ({ q, spare: (d.mode === "gather" ? H.DRIFT.gather - d.t : 0) + (q.s - d.s) / H.DRIFT.pace - gap(q, p) / 1.6 })).filter(o => o.spare > 1).sort((a, b) => gap(a.q, p) - gap(b.q, p))[0]?.q ?? null;
  return to && go(to, p);
}; };
test("the band of eggs: three times ahead of it, another way every time", () => {
  const runs = Array.from({ length: 12 }, (_, i) => i), all = (hand, delay = 0) => runs.map(i => rounds(hand(i), delay, luck(i + 1)));
  // She is in the water there too, and he swims round her.
  S.solids.push(nagi);
  S.people.push(nagi);
  const read = all(ahead), late = all(ahead, .9), tap = all(() => { const h = ahead(); return (d, p, t) => taps(t, h(d, p)); });
  const chase = all(() => (d, p) => toward(H.along(d.line, d.s), p)), still = all(() => none);
  S.solids.pop();
  S.people.pop();
  const sum = r => r.times.reduce((a, b) => a + b, 0);
  console.log("알의 띠 ", Object.entries({ read, late, tap }).map(([name, list]) => `${name} three in ${middle(list.map(sum)).toFixed(0)}s, longest one ${worst(list.flatMap(r => r.times)).toFixed(0)}s`).join(" · "), `· chase ${middle(chase.map(r => r.times.length))} · still ${middle(still.map(r => r.times.length))} of 3 in four minutes`);
  for (const [name, list] of Object.entries({ read, late, tap })) for (const r of list) { assert.equal(r.times.length, 3, name + " gets all three"); assert.ok(worst(r.times) < (name === "tap" ? 75 : 60), `${name}: each within a minute or so, ${worst(r.times)}`); }
  assert.ok(middle(chase.map(r => r.times.length)) < 3, "running after the band is not being there before it");
  for (const { ways } of [...read, ...late, ...still]) ways.forEach((w, i) => assert.ok(!i || w !== ways[i - 1], "never the same way twice running"));
});
test("it does not come of itself to one who only stands where he stood", () => {
  let by = 0, n = 0;
  Sea.STREAMS.forEach((s, i) => { for (const p of H.course(s).filter(p => p.s > 2 && Math.hypot(p.x, p.z) < 6)) for (const chance of [.1, .5, .9]) { const d = Object.assign(H.newDrift(), { stream: i }); H.nextStream(d, chance, false, p); n++; if (H.onStream(d.line.filter(q => q.s > 1.6), p).off <= H.DRIFT.wide) by++; } });
  assert.ok(by / n < .06, `${by} of ${n}`);
});
test("missed twice, it is shown where to wait, and that place is ahead of the band", () => {
  const nobody = { x: 0, z: 40, speed: 0 }, d = H.newDrift("front", .3);
  let missed = 0;
  assert.equal(H.driftHelp(d), null);
  while (missed < H.DRIFT.help) if (H.stepDrift(d, nobody, DT, .4) === "past") missed++;
  const help = H.driftHelp(d);
  assert.ok(help && H.onStream(d.line, help).s > d.s + 1, "ahead of it");
});
test("the water runs one way at every place, so the foam and the grass always tell it", () => {
  for (let i = 0; i < 6; i++) { const d = H.newDrift("front", i / 6); for (const t of Sea.TUFTS) { const f = H.flowAt(d, t.x, t.z); assert.ok(Math.abs(Math.hypot(f.dx, f.dz) - 1) < .2); } }
});

// ---- The lie of it ----
test("nobody of the village stands in another, in a coral or in the way", () => {
  const still = Sea.VILLAGE.filter(v => !v.to), walker = Sea.VILLAGE.find(v => v.to);
  for (const a of still) {
    for (const b of still) if (a !== b) assert.ok(gap(a, b) > .95, `${a.who} and ${b.who}`);
    for (const c of S.CORALS) assert.ok(gap(a, c) > c.r, a.who + " in a coral");
    for (let u = 0; u <= 1; u += .05) assert.ok(gap(a, { x: walker.x + (walker.to.x - walker.x) * u, z: walker.z + (walker.to.z - walker.z) * u }) > .9, a.who + " in the walker's way");
    for (const place of ["wash", "children"]) assert.ok(gap(a, Sea.PLACES4[place]) > .75, `${a.who} at ${place}`);
    for (const at of [Math.PI, Math.PI / 2, 0, -Math.PI / 2]) assert.ok(gap(a, H.onHeap(at, H.BOX.wait)) > .75, `${a.who} where the boxfish is waited for`);
  }
});
test("she with the basket goes on walking while he stands where a part begins", () => {
  const her = Sea.VILLAGE.find(v => v.to), long = gap(her, her.to), beside = p => Math.abs((p.x - her.x) * (her.to.z - her.z) - (p.z - her.z) * (her.to.x - her.x)) / long;
  for (const name of ["village", "children"]) assert.ok(beside(Sea.STARTS4[name]) > Sea.WAITS + .02, `${name} ${beside(Sea.STARTS4[name]).toFixed(3)}`);
});
test("he can walk to every place of the village day among them", () => among(() => {
  for (const [from, to] of [[Sea.STARTS4.village, Sea.PLACES4.wash], [Sea.STARTS4.children, Sea.PLACES4.children], [Sea.STARTS4.children, H.onHeap(0, H.BOX.wait)], [Sea.PLACES4.children, H.onHeap(Math.PI / 2, H.BOX.wait)]]) {
    const he = goer(from), go = goes(FULL, .4);
    let t = 0;
    while (gap(he.at, to) > .5 && t < 25) { he.step(go(to, he.at), DT); t += DT; }
    assert.ok(t < 25, `from ${from.x},${from.z} to ${to.x.toFixed(1)},${to.z.toFixed(1)}`);
  }
}));
test("the streams run over open sand, and the lost corals stay lost in spring", () => {
  for (const s of Sea.STREAMS) for (const p of H.course(s)) { assert.ok(!S.blocked(p.x, p.z, .1, S.TIDE.full), `${s.from}-${s.to} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
  assert.ok(Sea.CORALS_SPRING.some(state => state === STATE.lost) && Sea.CORALS_SPRING.every(state => [STATE.well, STATE.pale, STATE.lost].includes(state)));
  assert.ok(!S.FISH.some(f => gap(f, Sea.FRAME) < .5), "no damselfish lives under the frame");
});
