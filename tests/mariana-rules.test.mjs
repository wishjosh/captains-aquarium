// The dive into the Mariana Trench: the rules that need no picture. Off, the lights are seen; on, the bodies are.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as R from "../site/studies/captain-dive/mariana-rules.mjs?v=kid74";
import { MEET, SLOPE } from "../site/studies/captain-dive/mariana-rules-slope.mjs?v=kid74";
import { FLOOR, PULL } from "../site/studies/captain-dive/mariana-rules-floor.mjs?v=kid74";
import { MOMENTS, lateAt, listen, onMoment } from "../site/studies/captain-dive/mariana-moments.mjs?v=kid74";
import { PRESS, createHand } from "../site/studies/captain-dive/mariana-hand.mjs?v=kid74";
import { words } from "../site/studies/captain-dive/mariana-words.mjs?v=kid74";
import { hands } from "./mariana-minds.mjs";

const dt = 1 / 30, still = { x: 0, d: 0, lamp: false }, lamp = { x: 0, d: 0, lamp: true };
function go(s, hand, seconds = 900, each = () => {}) {
  const events = [];
  for (let t = 0; t < seconds && s.phase !== "over"; t += dt) { for (const event of R.stepDive(s, typeof hand === "function" ? hand(s, R) : hand, dt)) events.push({ ...event, time: s.time, zone: s.zone }); if (each(s) === false) break; }
  return events;
}
const until = (s, hand, when) => { const events = go(s, hand, 900, () => !when(s)); assert.ok(when(s), "it never came"); return events; };
// Beside one animal, at a distance from the middle of its body.
function beside(s, id, off) {
  const it = s.animals.findLast(one => one.id === id), [p] = R.partsOf(it, s.time);
  Object.assign(s, { x: p.x - it.side * off, d: p.d, vx: 0, vd: 0 });
  return it;
}
const dusk = () => until0(R.newDive("dusk")), until0 = s => { until(s, still, () => s.animals.length > 0 && s.animals[0].d - s.d < 1); return s; };

test("the depth goes on without a break, zone after zone, and the hung drop only grows smaller", () => {
  for (let i = 1; i < R.ZONES.length; i++) assert.equal(R.ZONES[i].from, R.ZONES[i - 1].to);
  let drop = 2;
  for (let m = 0; m <= 10900; m += 50) { assert.ok(R.dropAt(m) < drop, String(m)); drop = R.dropAt(m); }
  for (const hand of ["careful", "never"]) {
    const s = R.newDive("top"); let metres = 0;
    go(s, hands[hand](), 900, () => { if (s.phase === "dive") { assert.ok(s.metres >= metres - 1e-6 && s.metres <= 10900); metres = s.metres; } });
    assert.equal(metres, 10900);
    assert.equal(s.metres, 0);
  }
});

test("it never goes back up: a finger that slides up only makes it hang", () => {
  const s = R.newDive("blue");
  go(s, still, 8);
  let last = s.d;
  for (let i = 0; i < 300; i++) { R.stepDive(s, { x: 0, d: -1, lamp: false }, dt); assert.ok(s.d >= last - 1e-9); last = s.d; }
  const hung = s.d;
  go(s, { x: 0, d: -1, lamp: false }, 3);
  assert.ok(s.d - hung < .05);
  const slow = go(s, still, 3) && s.d, fast = (go(s, { x: 0, d: 1, lamp: false }, 3), s.d);
  assert.ok(slow - hung > 1 && fast - slow > (slow - hung) * 1.2);
});

test("the lamp stops it, comes up slowly, and goes down again", () => {
  const s = R.newDive("dusk");
  go(s, still, 4);
  R.stepDive(s, lamp, dt);
  assert.ok(s.lamp < .05);
  go(s, lamp, R.LAMP.on + .1);
  assert.equal(s.lamp, 1);
  const at = s.d;
  go(s, { x: 1, d: 1, lamp: true }, 2);
  assert.ok(s.d - at < .05 && Math.abs(s.x) < .3);
  go(s, still, R.LAMP.off + .1);
  assert.equal(s.lamp, 0);
});

test("the drop is hung by hand, slowly or fast, or finds its way by itself", () => {
  const s = R.newDive("top"), to = [s.x + R.TOP.hook[0], -s.d + R.TOP.hook[1]];
  go(s, { ...still, grab: { id: 1, x: to[0] - 2, y: to[1] - 1 } }, 1);
  assert.ok(!s.hung && s.bead.held);
  // Let go on the way it goes back and waits.
  go(s, still, 3);
  assert.ok(!s.hung && Math.hypot(s.bead.x - R.TOP.rest[0], s.bead.y - R.TOP.rest[1]) < .1);
  assert.ok(go(s, { ...still, grab: { id: 2, x: to[0], y: to[1] } }, .1).some(it => it.type === "hung"));
  until(s, still, () => s.zone === "blue");
  const alone = R.newDive("top");
  assert.ok(until(alone, still, () => alone.hung).at(-1).time > R.TOP.alone);
});

test("on, the body is seen and its light is not; off, the other way round; from afar nothing", () => {
  const s = dusk();
  s.cards.comb.dark = 0;
  beside(s, "comb", 2.6);
  const seen = go(s, lamp, 2).filter(it => it.type === "face");
  assert.deepEqual(seen.map(it => [it.id, it.face]), [["comb", "body"]]);
  assert.ok(s.cards.comb.dark < .1);
  assert.deepEqual(go(s, still, 3).filter(it => it.type === "face" && it.id === "comb").map(it => it.face), ["dark"]);
  const far = dusk();
  beside(far, "comb", 5.4);
  assert.equal(go(far, lamp, 2).filter(it => it.type === "face").length, 0);
});

test("the great body behind the small light shows as much of itself as stands in the lamp", () => {
  const near = () => { const s = R.newDive("night"); until(s, still, () => s.animals.length > 0 && s.animals[0].d - s.d < 1.6); return s; };
  // From afar only a part of it; the card holds as much.
  const s = near(), it = s.animals[0];
  s.x = it.x - it.side * 2.2;
  assert.ok(go(s, lamp, 1.6).some(event => event.type === "part" && event.share < 1) && s.cards.angler.body === 0);
  // Under its light, at the right distance, all of it.
  const all = near(), one = all.animals[0];
  Object.assign(all, { x: one.x + one.side * .8, d: one.d - .6 });
  assert.ok(go(all, lamp, 2).some(event => event.type === "face" && event.id === "angler" && event.face === "body"));
});

test("a light that lasts sends it off, and the dark brings it home", () => {
  const s = dusk(), it = beside(s, "comb", 2.6);
  const shy = go(s, lamp, R.SHY.after + 2.5);
  assert.ok(shy.some(event => event.type === "shy" && event.id === "comb") && it.away > 2);
  const back = go(s, { x: 0, d: -1, lamp: false }, 7);
  assert.ok(back.some(event => event.type === "back" && event.id === "comb"));
  assert.equal(it.away, 0);
});

test("the sea answers most to the first look of each zone, and nobody answers in the trench", () => {
  const ask = s => go(s, lamp, 1.5).concat(go(s, still, 1)).find(it => it.type === "answer"), s = R.newDive("dusk");
  go(s, still, 4);
  assert.equal(ask(s).share, 1);
  assert.ok(ask(s).share < 1);
  assert.ok(!go(s, lamp, .2).concat(go(s, still, 1)).some(it => it.type === "answer"));
  assert.equal(ask(R.newDive("night")).share, 1);
  for (const zone of ["slope", "below", "floor"]) assert.equal(ask(R.newDive(zone)), undefined, zone);
});

// Every hand, once for each side of the trench. What is measured here holds for all of them.
const runs = Object.entries(hands).flatMap(([name, make]) => [0, 1].map(seed => {
  const s = R.newDive("top", { seed }); let gap = 0, longest = 0;
  const events = go(s, make(), 900, () => { gap = R.todo(s) ? 0 : gap + dt; longest = Math.max(longest, gap); });
  return { name: name + seed, s, events, longest };
}));
test("no hand is stuck: each comes to the floor and up again, and meets the four that must be met", () => {
  for (const { name, s, events } of runs) {
    assert.equal(s.phase, "over", name);
    assert.ok(s.whole && s.bag.packed !== false, name);
    for (const id of R.ids.filter(id => R.KINDS[id].must)) assert.equal(s.cards[id].body, 1, name + " " + id);
    const zones = events.filter(it => it.type === "zone").map(it => it.id);
    assert.deepEqual(zones, R.ZONES.slice(1).map(zone => zone.id), name);
  }
});
test("nobody waits long for something new", () => { for (const { name, longest } of runs) assert.ok(longest < 30, `${name} ${longest.toFixed(1)}`); });
test("who looks and waits in turn fills every card, and nobody has to be told how", () => {
  for (const { name, s, events } of runs.filter(it => /^(careful|slow|quick)/.test(it.name))) {
    assert.ok(Object.values(s.cards).every(R.full), name);
    assert.ok(!events.some(it => it.type === "help"), name);
  }
  const help = name => runs.find(it => it.name === name).events.filter(it => it.type === "help").map(it => it.kind);
  assert.ok(help("always0").includes("always") && !help("always0").includes("never"));
  assert.ok(help("never0").includes("never") && !help("never0").includes("always"));
});
test("every moment comes once and has its name", () => {
  for (const { name, events } of runs) {
    const ids = events.filter(it => it.type === "moment").map(it => it.id);
    assert.equal(new Set(ids).size, ids.length, name);
    assert.ok(ids.every(id => MOMENTS[id]), name);
    if (/^careful/.test(name)) assert.deepEqual(Object.keys(MOMENTS).filter(id => !ids.includes(id)), ["start", "back"]);
  }
  assert.ok(lateAt(0) === 0 && lateAt(10900) > lateAt(4000));
  // Once it has been said why, the wait is short; near the top it was short before.
  assert.ok(lateAt(10900, true) === 2 && lateAt(1000, true) === lateAt(1000));
  let heard = null;
  listen((id, about) => { heard = [id, about.metres]; return "said"; });
  assert.equal(onMoment("star", { metres: 3 }), "said");
  assert.deepEqual(heard, ["star", 3]);
  listen(null);
  assert.equal(onMoment("star", {}), undefined);
});

test("while somebody speaks it hovers, and nothing is asked", () => {
  const s = R.newDive("dusk");
  go(s, still, 5);
  s.waiting = true;
  go(s, still, 2);
  const at = [s.d, s.x], events = go(s, { x: 1, d: 1, lamp: true }, 30);
  assert.ok(Math.abs(s.d - at[0]) < .02 && Math.abs(s.x - at[1]) < .02 && !events.some(it => it.type === "help"));
  s.waiting = false;
  go(s, still, 3);
  assert.ok(s.d > at[0] + 1);
});

test("one that was passed by is met again below, nearer each time", () => {
  const s = R.newDive("dusk"), met = [];
  go(s, still, 200, () => { for (const it of s.animals) if (!met.includes(it)) met.push(it); return s.zone === "dusk"; });
  const list = met.filter(it => it.id === "comb");
  assert.ok(list.length >= 3);
  for (let i = 1; i < list.length; i++) assert.ok(list[i].homeD > list[i - 1].homeD);
});

// ---- The slope ----
test("there are never more of one kind to be seen than there are bodies to draw them: one anglerfish, two of the others", () => {
  for (const name of ["careful", "always", "never", "trembling"]) for (const seed of [0, 1]) {
    const s = R.newDive("dusk", { seed }), mind = hands[name]();
    while (["dusk", "night"].includes(s.zone)) {
      R.stepDive(s, mind(s, R), 1 / 30);
      for (const id of Object.keys(R.KINDS)) {
        const all = s.animals.filter(it => it.id === id), spare = all.slice(0, id === "angler" ? -1 : -2);
        for (const it of spare) assert.ok(it.gone && (Math.abs(it.d - s.d) > 4 || Math.abs(it.x - s.x) > 5.5 || it.dim < .05), `${name}/${seed} ${id} at ${s.time.toFixed(1)}`);
      }
    }
  }
});
test("on the slope the way is always to be read: they look and stream to where they gather, lamp or no lamp", () => {
  for (const seed of [0, 1]) {
    const s = R.newDive("slope", { seed }); let read = 0;
    go(s, hands.careful(), 300, () => {
      if (s.done || s.meet || s.trail.leg < 0 || s.trail.gather > 0) return !s.done;
      if (Math.abs(s.trail.to - s.x) > .3) { read++; assert.equal(s.swarm.rush, 1); assert.equal(s.swarm.face, Math.sign(s.trail.to - s.x)); }
      return true;
    });
    assert.ok(read > 60);
  }
});
test("the first look shows a way, the second another, and the third the snailfish", () => {
  const s = R.newDive("slope"), events = go(s, hands.careful(), 300, () => !s.done).filter(it => ["rush", "spot", "meet"].includes(it.type)).map(it => it.type + (it.leg ?? it.stage ?? ""));
  assert.deepEqual(events, ["rush", "spot0", "rush", "spot1", "meetpink", "meetcome", "meetface", "meetdark", "meetafter"]);
});
test("two looks are enough for the one who watches the flakes", () => {
  for (const { s, name } of runs) assert.equal(!!s.feats.two, /^two/.test(name), name);
});
test("the meeting is the quietest place: the lamp goes out, the tail is felt, and nothing is asked", () => {
  const s = R.newDive("meet"), before = until(s, hands.careful(), () => s.meet?.stage === "dark");
  assert.ok(before.some(it => it.type === "face" && it.id === "snailfish" && it.face === "body"));
  const quiet = until(s, lamp, () => s.meet?.stage === "after");
  assert.ok(MEET.dark >= 5);
  assert.equal(quiet.filter(it => it.type === "tail").length, 3);
  assert.ok(!quiet.some(it => ["help", "lamp-on", "answer", "comes"].includes(it.type)));
  assert.ok(s.lamp < .05);
});
test("who never lights the lamp meets the snailfish too", () => {
  const s = R.newDive("meet");
  until(s, still, () => s.meet?.stage === "dark");
  assert.equal(s.cards.snailfish.body, 1);
});

test("somebody speaks of the dark as soon as the fish has gone, and not before", () => {
  const s = R.newDive("meet"), events = until(s, hands.careful(), () => s.zone === "below"), at = id => events.find(it => it.type === "moment" && it.id === id)?.time, stage = id => events.find(it => it.type === "meet" && it.stage === id).time;
  assert.equal(events.filter(it => it.id === "afterMeet").length, 1);
  assert.ok(Math.abs(at("afterMeet") - stage("after") - MEET.after) < .1 && MEET.after <= 6.5);
  // While it is there nobody speaks, but for the three signs that only the notes know.
  for (const { id } of events.filter(it => it.type === "moment" && it.time > stage("pink") && it.time < at("afterMeet") - .01)) assert.ok(["pink", "snailfish", "there"].includes(id), id);
  assert.equal(s.fish, null);
  // The first stir of the drop comes soon after the lamp has gone.
  assert.ok(events.find(it => it.type === "tail").time - stage("dark") < 1.3);
});
test("whoever finds nothing new on the slope for twenty seconds is told once where to look", () => {
  const s = R.newDive("slope");
  until(s, lamp, () => s.trail.leg === 0);
  const from = s.time, away = () => ({ x: -s.trail.dir, d: 0, lamp: false }), hints = go(s, away, 60, () => !s.meet).filter(it => it.type === "help" && it.kind === "slopeHint");
  assert.equal(hints.length, 1);
  assert.ok(Math.abs(hints[0].time - from - SLOPE.hint) < 1.5 && SLOPE.hint < SLOPE.help);
});
test("the way counts as found with two looks only when neither Jin nor the water has helped", () => {
  const press = (from, to) => s => ({ ...still, lamp: s.time > from && s.time < to });
  for (const hand of [press(9, 11.5), s => ({ x: s.trail?.leg >= 0 ? -s.trail.dir : 0, d: 0, lamp: s.time > 9 && s.time < 11.5 })]) {
    const s = R.newDive("slope");
    until(s, hand, () => s.zone === "below");
    assert.ok(!s.feats.two);
  }
});
test("a finger that only taps comes to the end as well: short presses do not stop the clocks of the help", () => {
  for (const from of ["top", "slope", "floor"]) for (const [on, off] of [[.15, .9], [.3, .6], [.5, .4], [.5, 3]]) {
    const s = R.newDive(from === "top" ? from : { zone: from, seed: 1 }), name = `${from} ${on}/${off}`, events = go(s, () => ({ ...still, lamp: s.time % (on + off) < on }), 900);
    assert.equal(s.phase, "over", name);
    if (from === "slope") assert.ok(events.find(it => it.type === "help" && it.kind === "never")?.time < R.HELP.never + 1, name);
    // Nothing that only taps is taken for a look of his own.
    if (from === "slope") assert.ok(!s.feats.two, name);
  }
});

// ---- The floor ----
test("the basket comes down where nobody lives", () => {
  for (const seed of [0, 1]) {
    const s = R.newDive({ zone: "floor", seed }), x0 = s.x;
    until(s, still, () => s.bag.clear && s.bag.arm >= 1);
    const basket = s.x + s.seaside * FLOOR.basket[0];
    for (const it of s.things) assert.ok(Math.abs(it.x - basket) > .75 + .8, `${it.id} ${(it.x - basket).toFixed(2)}`);
    // And no two of them stand on one another, however long he stays.
    go(s, still, 120, () => s.phase === "dive");
    const at = s.things.map(it => it.x * s.seaside).sort((a, b) => a - b);
    assert.ok(at.every((x, i) => !i || x - at[i - 1] > 1.6), at.join(" ") + " from " + x0);
  }
});
const atBag = () => { const s = R.newDive("bag"); until(s, hands.careful(), () => s.bag.clear && s.bag.arm >= 1); return s; };
const draw = (s, speed, seconds = 40) => { const m = { x: s.bag.gx, d: s.bag.gd }, home = [s.x + s.seaside * FLOOR.basket[0], s.d + FLOOR.basket[1]]; return go(s, () => { const dx = home[0] - m.x, dd = home[1] - m.d, far = Math.hypot(dx, dd), by = Math.min(far, speed * dt); if (far > .01) { m.x += dx / far * by; m.d += dd / far * by; } return { ...still, grab: { id: 7, x: m.x, y: -m.d } }; }, seconds, () => !s.bag.packed); };
test("the bag is looked through before it is taken", () => {
  const s = R.newDive("bag");
  until(s, { x: s.seaside, d: 0, lamp: false }, () => Math.abs(s.bag.x - s.x) < FLOOR.near - .3);
  go(s, { ...still, grab: { id: 1, x: s.x, y: -s.d - 1 } }, 1);
  assert.ok(!s.bag.clear && s.bag.lift === 0);
  assert.ok(go(s, lamp, FLOOR.look + 2).some(it => it.type === "clear"));
});
test("drawn slowly it follows; drawn suddenly the mud rises, settles, and it can be drawn again", () => {
  const slow = atBag();
  assert.ok(!draw(slow, 1).some(it => it.type === "puff") && slow.bag.packed);
  const s = atBag(), puff = draw(s, 9, .6);
  assert.equal(puff.filter(it => it.type === "puff").length, 1);
  assert.ok(s.bag.cloud > .5 && s.bag.lift < .5 && !s.bag.packed);
  go(s, still, PULL.settle);
  assert.equal(s.bag.cloud, 0);
  draw(s, 1);
  assert.ok(s.bag.packed);
});
test("while it is drawn Jin keeps the lamp lit; and if nobody draws it, the robot does", () => {
  const s = atBag(), events = until(s, still, () => s.bag.packed);
  assert.ok(events.some(it => it.type === "help" && it.kind === "pull") && s.lamp === 1);
});

// ---- Who goes behind whom ----
test("the bells of the long chain are never behind the submersible", () => {
  for (const name of ["careful", "slow", "never"]) for (const seed of [0, 1]) {
    const s = R.newDive("dusk", { seed }), mind = hands[name](), [share, wide, high] = R.KINDS.chain.front; let near = 0, hidden = 0;
    while (s.zone === "dusk") {
      R.stepDive(s, mind(s, R), dt);
      for (const it of s.animals.filter(one => one.id === "chain")) {
        const p = R.chainAt(share, s.time), dx = Math.abs(it.x + p.x * it.side - s.x), dy = it.d + p.d - s.d;
        if (Math.abs(dy) < 1) { near++; if (dx < R.SUB.x + wide * .5) hidden++; }
      }
    }
    assert.ok(near > 20 && hidden < near * .04, `${name}/${seed} ${hidden} of ${near}`);
    assert.ok(high > 0);
  }
});

test("the flakes are snow from 4,000 to 6,000 metres and nowhere else", () => {
  const s = R.newDive("top"), snowed = { dive: [9e9, 0], rise: [9e9, 0] };
  go(s, hands.careful(), 900, () => { if (s.phase !== "over" && R.snowAt(s) > .02) { const m = snowed[s.phase]; m[0] = Math.min(m[0], s.metres); m[1] = Math.max(m[1], s.metres); if (s.phase === "dive") assert.equal(s.zone, "quiet"); } });
  for (const [low, high] of Object.values(snowed)) assert.ok(low >= 4000 && low < 4600 && high <= 6000 && high > 5400, `${low} ${high}`);
});

// ---- Up on the way, and on from there ----
test("a talk at the door of a depth that was not heard to its end is there again when he goes on, and only then", () => {
  for (const zone of ["dusk", "night", "quiet", "slope", "floor"]) {
    const first = from => R.stepDive(R.newDive(from), still, dt).filter(it => it.type === "moment").map(it => it.id);
    assert.ok(first({ zone, moments: {} }).includes(zone), zone);
    assert.ok(!first({ zone, moments: { [zone]: true } }).includes(zone), zone + " was heard");
  }
  for (const from of ["top", "meet", "bag"]) assert.deepEqual(R.stepDive(R.newDive(from), still, dt).filter(it => it.type === "moment"), [], from);
  // Whoever is on the way up already hears nothing of the floor.
  const s = R.newDive({ zone: "floor", moments: {} }), events = [];
  R.rise(s, events, true);
  assert.ok(!R.stepDive(s, still, dt).some(it => it.type === "moment"));
});
test("he can go up from every depth and goes on from there, with what he has seen", () => {
  for (const { id } of R.ZONES.slice(1)) {
    const s = R.newDive("top", { seed: 1 });
    until(s, hands.careful(), () => s.zone === id);
    go(s, hands.careful(), 6);
    const at = s.zone, seen = R.ids.filter(one => s.cards[one].body >= 1);
    assert.ok(R.goUp(s).some(it => it.type === "rise"));
    assert.equal(R.goUp(s).length, 0);
    const kept = JSON.parse(JSON.stringify(R.keepDive(s))), events = go(s, still, 200);
    assert.ok(s.phase === "over" && !s.whole && events.some(it => it.type === "top"));
    assert.deepEqual(kept, JSON.parse(JSON.stringify(R.keepDive(s))));
    const next = R.newDive(kept, { seed: 0 });
    assert.deepEqual([next.zone, next.metres, next.seed], [at, R.zoneOf(at).from, 1]);
    assert.deepEqual(R.ids.filter(one => next.cards[one].body >= 1), seen);
    go(next, hands.careful());
    assert.ok(next.phase === "over" && next.whole, id);
  }
  // On the face of the sea there is no way up, and a strange record begins at the top.
  assert.equal(R.goUp(R.newDive("top")).length, 0);
  assert.equal(R.newDive({ zone: "moon", cards: { moon: 1 } }).zone, "top");
});

// ---- The finger ----
const sub = { x: 200, y: 280, r: 80 };
test("a rest on the submersible is the lamp; a slide from the same place steers", () => {
  const h = createHand();
  h.down(1, 205, 285, sub, 0);
  assert.equal(h.read(.1).lamp, false);
  h.move(1, 209, 289, .12);
  assert.equal(h.read(PRESS.after + .01).lamp, true);
  // A trembling thumb keeps it lit.
  for (let t = .2; t < 6; t += .1) h.move(1, 205 + 22 * Math.sin(t * 9), 285 + 15 * Math.cos(t * 7), t);
  assert.deepEqual([h.read(6).lamp, h.read(6).x], [true, 0]);
  h.up(1);
  assert.equal(h.read(6.1).lamp, false);
  h.down(1, 205, 285, sub, 7);
  h.move(1, 235, 285, 7.08);
  const slide = h.read(7.5);
  assert.ok(!slide.lamp && slide.x > .5);
});
test("a slide that starts slowly is still steering, and a long one takes the lamp's finger away", () => {
  const h = createHand();
  h.down(1, 200, 280, sub, 0);
  h.read(.2);
  h.move(1, 230, 280, .4);
  assert.deepEqual([h.read(.4).lamp, h.read(.4).x > 0], [false, true]);
  h.up(1);
  h.down(1, 200, 280, sub, 1);
  h.read(1.2);
  h.move(1, 240, 280, 3);
  assert.equal(h.read(3).lamp, true);
  h.move(1, 290, 280, 3.2);
  assert.equal(h.read(3.2).lamp, false);
});
test("a press too short to light the lamp is told apart, and a real one, a slide or a rest elsewhere is not one", () => {
  const press = (x, y, seconds, slide = 0) => { const h = createHand(); h.down(1, x, y, sub, 0); for (let t = .016; t < seconds; t += .016) h.read(t); if (slide) h.move(1, x + slide, y, seconds); const said = h.up(1, seconds); assert.equal(h.up(1, seconds), null, "told once"); return said; };
  assert.deepEqual([.06, .12, .25, .39, .5, .7, .8, 2].map(seconds => press(205, 285, seconds)), ["tap", "tap", "tap", "tap", "short", "short", null, null]);
  assert.deepEqual([press(205, 285, .1, 40), press(200, 640, .1)], [null, null]);
  // By then the lamp has come up as far as a look needs, so nothing is both a tap and a look.
  assert.ok(PRESS.short <= PRESS.after + R.LAMP.lit * R.LAMP.on + .01);
  // To the rules such a press is nothing: no look, no answer, no light.
  const s = R.newDive("blue");
  until(s, still, () => s.step.asked !== undefined);
  for (let i = 0; i < 6; i++) { const seen = go(s, lamp, PRESS.short - PRESS.after - dt).concat(go(s, still, .9)); assert.ok(!seen.some(it => ["answer", "looked", "glance", "face"].includes(it.type)), String(i)); }
  assert.deepEqual([s.looks, s.answers.blue ?? 0, s.step.lit], [0, 0, undefined]);
});
test("a rest on empty water is told once and lights nothing; two fingers do two things", () => {
  const h = createHand();
  h.down(1, 200, 640, sub, 0);
  const first = h.read(.3);
  assert.ok(first.knock && !first.lamp && !h.read(.4).knock);
  h.move(1, 150, 640, .5);
  h.down(2, 200, 280, sub, .6);
  const both = h.read(.9);
  assert.ok(both.lamp && both.x < 0);
  h.up(1);
  assert.ok(h.read(1).lamp && h.read(1).x === 0);
  h.clear();
  assert.deepEqual(h.read(1.1), { x: 0, d: 0, lamp: false, stick: null, knock: null, grab: null });
});
test("a finger that begins on the thing holds it, however fast or far it goes, while another steers or lights", () => {
  const h = createHand(), drop = { x: 60, y: 300, r: 40 };
  h.down(1, 90, 310, sub, 0, drop);
  h.move(1, 260, 200, .1);
  const held = h.read(.2);
  assert.deepEqual(held.grab, { id: 1, x: 260, y: 200 });
  assert.ok(!held.lamp && !held.stick && !held.knock && held.x === 0);
  h.down(2, 205, 285, sub, .3, drop);
  assert.ok(h.read(.6).lamp && h.read(.6).grab);
  h.up(1);
  assert.equal(h.read(.7).grab, null);
  // Without a thing there the same place steers.
  h.down(3, 60, 300, sub, 1);
  h.move(3, 120, 300, 1.1);
  assert.ok(h.read(1.2).x > .5);
});

test("how the lamp is lit is told only to whoever has met nobody in it yet", () => {
  const told = from => { const s = R.newDive(from), kinds = []; for (let i = 0; i < 60 * 30; i++) for (const event of R.stepDive(s, { x: 0, d: 0, lamp: false }, 1 / 30)) if (event.type === "help") kinds.push(event.kind); return kinds.includes("never"); };
  for (const zone of ["dusk", "night", "quiet"]) {
    assert.equal(told({ zone, cards: { comb: { dark: 1, body: 1 } } }), false, zone);
    // Its light alone is seen without the lamp.
    for (const cards of [{}, { comb: { dark: 1, body: 0 } }]) assert.equal(told({ zone, cards }), true, zone + JSON.stringify(cards));
  }
});
test("what is written keeps to what may be written", () => {
  const code = fs.readdirSync(new URL("../site/studies/captain-dive/", import.meta.url)).filter(name => /^mariana.*\.(mjs|html)$/.test(name))
    .map(name => fs.readFileSync(new URL("../site/studies/captain-dive/" + name, import.meta.url), "utf8")).join("\n");
  assert.doesNotMatch(code, /10,?994|1만 ?994|보호구역|광물|채굴|잡기|잡아|잡았|식구|가족|쉬움|어려움/);
  const lines = Object.entries(words).flatMap(([key, said]) => typeof said === "string" ? [[key, said]] : Object.entries(said).map(([zone, line]) => [key + " " + zone, line]));
  for (const [key, line] of lines.filter(([key]) => !["wait", "unseen"].includes(key))) assert.match(line, /요[.?]$/, key);
});
