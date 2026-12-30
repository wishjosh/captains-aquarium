// The rules of the outer reef: the lie of the edge, the count behind the red school, the night and the dawn.
import test from "node:test";
import assert from "node:assert/strict";
const at = "../site/studies/captain-dive/";
const land = await import(at + "palau2-land.mjs"), count = await import(at + "palau2-rules.mjs"), night = await import(at + "palau4-night-rules.mjs"), dawn = await import(at + "palau5-rules.mjs");
const { newSwimmer, swimOn, stirs } = await import(at + "palau-swim-rules.mjs"), { newWater, strike, stepWater } = await import(at + "palau-ripple-rules.mjs");
const { reefWords } = await import(at + "palau2-words.mjs");
const DT = 1 / 60, { COUNT } = count;

// A hand on the water, near the school: `pull(t)` says whether the thumb is held.
function swim({ seconds, from = [15, 1], pull, way = [1, 0] }) {
  const p = land.spot(...from), him = newSwimmer(p.x, p.z, .43), water = newWater(), school = count.newSchool(), list = count.newWrasses();
  let away = 0, seen = 0, looked = 0, back = null;
  for (let t = 0, n = 0; t < seconds; t += DT, n++) {
    const held = pull(t);
    for (let i = swimOn(him, { mode: held ? "walk" : "idle", x: way[0], z: way[1], speed: held ? 1 : 0 }, DT, water.level, land.keepClear); i > 0; i--) strike(water, him.x, him.z, him.push);
    stepWater(water, DT, stirs(him));
    count.stepSchool(school, DT, water);
    count.stepWrasses(list, DT, water, school.broken);
    if (school.broken) { away += DT; back = null; } else back ??= t;
    if (n % 12 === 0) for (const w of list) { looked++; if (count.open(w) && count.free(w, school.fish) > .55) seen++; }
  }
  return { him, water, school, list, away, back, seen: seen / looked };
}

test("a place along the edge can be told in two ways, and the edge falls away at once", () => {
  for (let s = 0; s <= land.LONG; s += 1.7) for (const out of [-4, -1, .5, 3, 6]) {
    const p = land.spot(s, out), q = land.placeOf(p.x, p.z);
    assert.ok(Math.abs(q.s - s) < .8 && Math.abs(q.out - out) < .8, `${s} ${out}`);
  }
  for (const s of [2, 8, 16, 24, 30]) {
    const inside = land.spot(s, -.6), beyond = land.spot(s, 2.6);
    assert.ok(land.bottom(inside.x, inside.z) > -2.1, "the flat is shallow");
    assert.ok(land.bottom(beyond.x, beyond.z) < -6, "and right beside it the wall goes down");
  }
});
test("he stays over the reef and its edge", () => {
  for (const [x, z] of [[-30, 0], [30, -10], [0, 40], [5, -60]]) {
    const p = { x, z };
    assert.ok(land.keepClear(p));
    const at = land.placeOf(p.x, p.z);
    assert.ok(at.out >= land.FIELD.flat - .9 && at.out <= land.FIELD.deep + .9 && at.s >= -.5 && at.s <= land.LONG + .9);
  }
});

test("one stroke in quiet water never startles the school, wherever it is swum", () => {
  for (const out of [-1, 1, 3]) for (const s of [12, 16, 20]) {
    const run = swim({ seconds: 8, from: [s, out], pull: t => t < .2 });
    assert.equal(run.school.times, 0, `${s} ${out}`);
    assert.ok(run.list.every(w => w.shy === 0));
  }
});
test("a stroke and a rest, again and again, passes the school without breaking it", () => {
  const run = swim({ seconds: 40, from: [9, 1.2], way: [.42, -.91], pull: t => t % 2.6 < .2 });
  assert.equal(run.school.times, 0);
  assert.ok(land.placeOf(run.him.x, run.him.z).s > 24, "and it gets him past");
});
test("a held thumb beside the school breaks it, hides what is below, and the quiet mends it", () => {
  const churned = swim({ seconds: 9, pull: t => t < 9, way: [.3, -.3] }), still = swim({ seconds: 9, pull: () => false });
  assert.ok(churned.school.times === 1 && churned.away > 4);
  assert.ok(churned.seen < still.seen * .7, `${churned.seen} ${still.seen}`);
  const rest = swim({ seconds: 20, pull: t => t < 3, way: [.3, -.3] });
  assert.equal(rest.school.times, 1);
  assert.equal(rest.school.broken, false);
  assert.ok(rest.back > 5 && rest.back < 15, `together again after ${rest.back}`);
});
test("the wrasses go to and fro, now open and now hidden, and every one can be seen by who waits", () => {
  const water = newWater(), school = count.newSchool(), list = count.newWrasses(), seen = list.map(() => [0, 0]);
  for (let t = 0; t < 90; t += DT) {
    count.stepSchool(school, DT, water);
    count.stepWrasses(list, DT, water, false);
    if (Math.round(t / DT) % 15 === 0) list.forEach((w, i) => seen[i][count.open(w) && count.free(w, school.fish) > .55 ? 0 : 1]++);
  }
  for (const [i, [open, hidden]] of seen.entries()) assert.ok(open > 60, `${i} is open ${open} of ${open + hidden}`);
  assert.ok(seen.filter(([, hidden]) => hidden > 20).length >= 4, "and most are hidden for a time");
});
test("each wrasse can be known again", () => {
  const kinds = count.WRASSES;
  assert.equal(kinds.length, COUNT.fisher);
  for (const a of kinds) for (const b of kinds) if (a !== b) assert.ok(Math.abs(a.size - b.size) > .3 || Math.abs(a.hump - b.hump) > .3 || a.lips !== b.lips, `${a.id} ${b.id}`);
});
test("a wrasse is counted once, only from near, and never by a touch beside it", () => {
  const c = count.newCount(), w = { ...count.newWrasses()[0] }, him = { x: w.x, z: w.z };
  assert.equal(count.mark(c, null, him), "none");
  assert.equal(count.mark(c, w, { x: w.x + 12, z: w.z }), "far");
  assert.equal(count.mark(c, w, him), "new");
  assert.equal(count.mark(c, w, him), "again");
  assert.equal(c.marked.size, 1);
  assert.equal(count.compare(7), "same");
  assert.equal(count.compare(5), "other");
});

test("the fish of the day go in before the fish of the night come out, and a great ring sends those in again", () => {
  const n = night.newNight(), water = newWater();
  for (let t = 0; t < 4; t += DT) { night.stepNight(n, DT, water); assert.ok(n.fish.every(f => f.out === 0)); }
  assert.equal(night.dayOut(5.5, 1), 0);
  for (let t = 0; t < 10; t += DT) night.stepNight(n, DT, water);
  assert.ok(n.fish.every(f => f.out === 1));
  const f = n.fish[0];
  strike(water, f.x + 1, f.z + 1);
  for (let t = 0; t < 1.5; t += DT) { stepWater(water, DT, false); night.stepNight(n, DT, water); }
  assert.ok(n.fish.every(f => f.out === 1), "a small ring does not");
  water.level = 1;
  strike(water, f.x + 1, f.z + 1);
  for (let t = 0; t < 1; t += DT) { stepWater(water, DT, true); night.stepNight(n, DT, water); }
  assert.ok(f.out < .1);
  for (let t = 0; t < 9; t += DT) { stepWater(water, DT, false); night.stepNight(n, DT, water); }
  assert.equal(f.out, 1);
});
test("a place of the night is matched with its own picture of the day", () => {
  const m = night.newMatch(), n = night.newNight();
  assert.equal(night.PLACES.length, 3);
  assert.equal(new Set(night.PLACES.map(p => p.day)).size, 3);
  assert.equal(night.show(m, n.fish[0]), "new");
  assert.equal(night.choose(m, "violet"), false);
  assert.equal(night.choose(m, "tiers"), true);
  assert.equal(night.show(m, n.fish[1]), "again");
  for (const id of ["row", "violet"]) { night.show(m, n.fish.find(f => f.place === id)); night.choose(m, id); }
  assert.ok(night.complete(m));
});
test("the mandarinfish come where a low light only just reaches them and lies still", () => {
  const run = (light, seconds = 8) => { const p = night.newPair(); for (let t = 0; t < seconds; t += DT) night.stepPair(p, DT, light(p, t)); return p; };
  assert.equal(run(p => ({ x: p.x - 1.1, z: p.z, speed: 0, low: 1 })).met, true);
  assert.equal(run(p => ({ x: p.x, z: p.z, speed: 0, low: 1 })).met, false, "not under the lamp itself");
  assert.equal(run(p => ({ x: p.x - 1.1, z: p.z, speed: 0, low: 0 })).met, false, "not in the bright light");
  assert.equal(run(p => ({ x: p.x - 1.1, z: p.z, speed: 2, low: 1 })).met, false, "not in a hasty light");
  assert.equal(run(p => ({ x: p.x - 4, z: p.z, speed: 0, low: 1 })).met, false, "not in the dark");
});
test("at dawn the school gathers, rises and goes, and the light only grows", () => {
  const d = dawn.newDawn(), { DAWN, MIDDLE } = dawn, far = () => d.fish.reduce((sum, f) => sum + Math.hypot(f.x - MIDDLE.x, f.z - MIDDLE.z), 0) / d.fish.length, high = () => d.fish.reduce((sum, f) => sum + f.y, 0) / d.fish.length;
  const to = t => { while (d.time < t) dawn.stepDawn(d, DT); };
  dawn.stepDawn(d, 0);
  const first = far();
  to(DAWN.rise); const gathered = far(), low = high();
  to(DAWN.high + .5); const top = high();
  to(DAWN.end); const last = far();
  assert.ok(first > 8 && gathered < 3 && last > 8, `${first} ${gathered} ${last}`);
  assert.ok(top - low > 1.8);
  let before = dawn.lightAt(0);
  for (let t = 1; t <= DAWN.end; t++) { const now = dawn.lightAt(t); assert.ok(now.dark <= before.dark && now.dawn >= before.dawn); before = now; }
  assert.ok(before.dark === 0 && before.dawn === 1);
  assert.ok(dawn.canShoot(DAWN.high) && !dawn.canShoot(DAWN.rise - 1) && !dawn.canShoot(DAWN.end));
});
test("the school comes from three sides, and pointing to them changes nothing but what is seen", () => {
  const { DAWN, MIDDLE, newDawn, stepDawn, pointTo, allSeen } = dawn, to = (d, t) => { while (d.time < t) stepDawn(d, DT); }, near = d => d.fish.every(f => Math.hypot(f.x - MIDDLE.x, f.z - MIDDLE.z) < 5);
  const at = (d, k) => { const own = d.fish.filter(f => f.group === k); return [own.reduce((sum, f) => sum + f.x, 0) / own.length, own.reduce((sum, f) => sum + f.z, 0) / own.length]; };
  // Nobody points: all of them are there in time.
  const alone = newDawn();
  to(alone, DAWN.gather + 1);
  assert.ok(near(alone) && !allSeen(alone));
  // Whoever points to each group as it comes has seen all three.
  const d = newDawn();
  for (const [k, t] of [[0, 5], [1, 9], [2, 13]]) { to(d, t); assert.equal(pointTo(d, ...at(d, k)), "new", "group " + k); }
  assert.ok(allSeen(d));
  to(d, DAWN.gather + 1);
  assert.ok(near(d));
  assert.equal(pointTo(d, MIDDLE.x + 4, MIDDLE.z), "none", "it is over once they have gathered");
  // Before any can be seen the first come from wherever he points on the open water, never out of the reef.
  const early = newDawn();
  to(early, .5);
  assert.equal(pointTo(early, MIDDLE.x - 5, MIDDLE.z - 4), "none");
  assert.equal(pointTo(early, MIDDLE.x + 3, MIDDLE.z - 2), "new");
  to(early, 4.5);
  assert.ok(at(early, 0)[0] > MIDDLE.x && at(early, 0)[1] < MIDDLE.z, "they come from up there");
});

test("the murmur of the water ends with its scene", async () => {
  const { lakeSound } = await import(at + "palau-sound.mjs"), sources = [], knob = () => ({ value: 0, setTargetAtTime() {} }), node = more => ({ connect() {}, disconnect() {}, ...more });
  const ctx = { sampleRate: 100, currentTime: 0, createBuffer: (n, length) => ({ getChannelData: () => new Float32Array(length) }), createBiquadFilter: () => node({ frequency: knob(), Q: {} }), createGain: () => node({ gain: knob() }),
    createBufferSource() { const s = node({ on: false, start() { s.on = true; }, stop() { s.on = false; } }); sources.push(s); return s; } };
  const audio = { ctx, enabled: true, master: {}, tone() {}, noise() {} };
  for (let i = 0; i < 3; i++) { const sound = lakeSound(audio); sound.stop(); sound.step(.5, 0, 0, DT, false); sound.step(.4, 0, 0, DT, false); sound.stop(); sound.stop(); }
  assert.equal(sources.length, 3);
  assert.ok(sources.every(s => !s.on));
});

test("the words keep to what the game may say", () => {
  const all = JSON.stringify(reefWords, (_, v) => typeof v === "function" ? v(1) : v);
  assert.doesNotMatch(all, /친구|식구|가족|잡|쉬움|어려움|멈춰/);
});
