// The first meeting with the whale shark: its body and band, its spots, how it goes beside someone, and three kinds of hands played to the end.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as S from "../site/studies/captain-dive/ningaloo-shark.mjs";
import * as O from "../site/studies/captain-dive/ningaloo-outing.mjs";
import { newMeeting, stepMeeting, tellsBoat, letDown } from "../site/studies/captain-dive/ningaloo-meeting.mjs";
import { spotsOf, paintHide, girth, HIDE } from "../site/studies/captain-dive/ningaloo-spots.mjs";
import { words } from "../site/studies/captain-dive/ningaloo-words.mjs";
import { otherGround } from "../site/studies/captain-dive/yaeyama-ground.mjs";
import { walkIntent } from "../site/studies/captain-dive/harbor-rules.mjs";
import { SWIM } from "../site/studies/captain-dive/yaeyama-sea.mjs";

const L = S.SHARK.long;
const cruising = (more = {}) => Object.assign(S.newShark(0, 0), { mode: "cruise", y: S.SHARK.deep, pace: S.SHARK.pace, small: 1, sunk: 0 }, more);
const place = (shark, u, side, gap) => ({ x: shark.x + side * (S.reach(u) + gap), z: shark.z + (u - .5) * L, idle: 0 });
const push = (dx, dy) => walkIntent(dx, dy, true);

// Plays `hand` on the rules alone, as the page does, and tells what came of it.
function play(hand, max = 420) {
  const outing = O.newOuting(), him = { x: 0, z: 0, idle: 0 }, dt = 1 / 60, seenAt = {}, state = {}, told = [];
  let boats = 0;
  let shark = O.drop(outing, him), time = 0, inside = 0;
  const ground = otherGround({ bottom: () => -40, keepClear: p => S.keepOff(shark, p) }), p = ground.newFloater(0, 0, 0, 0, 0, 0);
  while (time < max && !outing.done) {
    const at = outing.at ?? S.beside(shark, p), [dx, dy] = hand({ at, shark, outing, time, state });
    him.idle = Math.hypot(dx, dy) > 6 ? 0 : him.idle + dt;
    ground.swim(p, O.steer(outing, shark, walkIntent(dx, dy, p.cruise > .05)), dt, 0);
    p.x += shark.push * dt;
    Object.assign(him, { x: p.x, z: p.z });
    if (shark.y > -4 && outing.at?.u > 0 && outing.at?.u < 1) inside = Math.max(inside, S.SKIN - S.beside(shark, p).gap);
    for (const event of O.stepOuting(outing, shark, him, dt)) {
      // In the water: without the time in the boat.
      told.push([event, time - boats, { seen: [...outing.seen], u: outing.at?.u }]);
      if (event.startsWith("seen:")) seenAt[event.slice(5)] = time;
      if (event === "gone") { shark = O.drop(outing, him); time += 4; }
      if (event === "boat") { Object.assign(p, O.putAhead(outing, shark, O.boatSide(outing))); time += 3; boats += 3; }
    }
    time += dt;
  }
  return { time, seen: outing.seen, seenAt, left: outing.left, losses: outing.losses, done: outing.done, inside, told };
}
const clear = at => at.gap < at.need + .2 ? at.side * 14 : at.gap > at.need + 2 ? -at.side * 14 : 0;
const resting = shark => shark.mode === "onward";
const hands = {
  follow: ({ at, shark }) => resting(shark) ? [0, 0] : shark.mode === "come" ? [at.gap < 3 ? at.side * 30 : 0, -14] : [clear(at), -26],
  cling: ({ at, shark }) => resting(shark) ? [0, 0] : shark.mode === "come" ? [0, 0] : [-at.side * 34, -24],
  roam({ at, shark, state }) {
    if (resting(shark)) return [0, 0];
    if (shark.mode === "come") return [at.gap < 3 ? at.side * 40 : 0, -14];
    state.goal ??= "head";
    if (state.goal === "head" && at.u < -.06) state.goal = "tail";
    if (state.goal === "tail" && at.u > 1.22) { state.goal = "round"; state.side = -at.side; }
    if (state.goal === "round" && at.side === state.side && at.gap > at.need) state.goal = "head";
    return state.goal === "round" ? [state.side * 44, -16] : [clear(at), state.goal === "head" ? -46 : -9];
  },
  rest: () => [0, 0],
  ahead: ({ at }) => [-at.side * 20, -44],
};

test("the band is widest at the tail and before the head, in the proportion of three metres to four", () => {
  assert.ok(Math.abs(S.BAND.tail / S.BAND.body - 4 / 3) < .01);
  assert.ok(S.BAND.ahead > S.BAND.tail);
  assert.equal(S.needAt(.3), S.BAND.body);
  assert.equal(S.needAt(.95), S.BAND.tail);
  for (const [x, u] of S.bandLine()) {
    const at = S.beside({ x: 0, z: 0 }, { x, z: (u - .5) * L });
    assert.ok(Math.abs(at.gap - at.need) < .75, `the drawn line at ${u.toFixed(2)} stands where the rule has it: ${at.gap.toFixed(2)} and ${at.need.toFixed(2)}`);
  }
});

test("its body is some eight and a half captains long, broadest at the head and thin at the tail", () => {
  assert.ok(L / 1.95 > 8 && L / 1.95 < 10);
  const widest = Array.from({ length: 101 }, (_, i) => i / 100).reduce((a, u) => S.halfWidth(u) > S.halfWidth(a) ? u : a);
  assert.ok(widest > .08 && widest < .22);
  assert.ok(S.halfWidth(.9) < S.halfWidth(.13) / 6);
  assert.ok(S.halfWidth(.13) * 2 / L > .17 && S.halfWidth(.13) * 2 / L < .23);
});

test("one slow wave runs from the head to the tail and grows on its way", () => {
  assert.ok(S.swing(1) > 12 * S.swing(0));
  const crest = u => { let best = 0; for (let t = 0; t < 6.28; t += .01) if (S.bend(u, t).x > S.bend(u, best).x) best = t; return best; };
  assert.ok(crest(.5) > crest(.2) && crest(.9) > crest(.5));
  for (const u of [.2, .5, .8]) for (const t of [0, 1.3, 4]) assert.ok(Math.abs((S.bend(u + 1e-4, t).x - S.bend(u - 1e-4, t).x) / 2e-4 - S.bend(u, t).turn) < 1e-3, "the turn is the slope of the bend");
});

test("every pattern is another, on each side, and always the same for its number", () => {
  const seen = new Set();
  for (let number = 1; number <= 12; number++) for (const side of [-1, 1]) {
    const { dots, bars, stars } = spotsOf(number, side);
    assert.deepEqual(spotsOf(number, side), { dots, bars, stars });
    seen.add(JSON.stringify(stars.map(i => [dots[i].u, dots[i].v])));
    assert.ok(dots.length > 120 && dots.length < 220, `${number}: ${dots.length} dots`);
    assert.ok(bars.length > 15);
    assert.ok(stars.length >= 5 && stars.length <= 9 && new Set(stars).size === stars.length, `${number} ${side}: ${stars.length} stars`);
    for (const i of stars) assert.ok(dots[i].u > .25 && dots[i].u < .48 && dots[i].v < .5, "the figure lies behind the gills, on the upper flank");
    const mean = (from, to) => { const list = dots.filter(d => d.u > from && d.u < to && !stars.includes(dots.indexOf(d))); return list.reduce((sum, d) => sum + d.r, 0) / list.length; };
    assert.ok(mean(0, .1) < .7 * mean(.25, .6), "the dots of the head are the smallest");
  }
  assert.equal(seen.size, 24);
  assert.ok(girth(.3) > girth(.8));
});

test("the hide has its dots, its lines and its figure, and ends before the belly", () => {
  const { data, wide, tall } = paintHide(3), full = channel => data.filter((v, i) => i % 4 === channel && v > 128).length;
  assert.equal(wide * tall * 4, data.length);
  assert.equal(tall, HIDE.side * 2 + HIDE.fins);
  for (const channel of [0, 1, 2]) assert.ok(full(channel) > 2000, "channel " + channel);
  for (let x = 0; x < wide; x += 7) assert.equal(data[((HIDE.side - 12) * wide + x) * 4], 0, "white belly, no dots");
});

test("any middling push keeps him level with it, a full one takes him slowly ahead, a light one lets him fall back", () => {
  const drift = (dx, dy, seconds = 5) => {
    const shark = cruising(), him = place(shark, .5, 1, S.needAt(.5) + .6), ground = otherGround({ bottom: () => -40, keepClear: q => S.keepOff(shark, q) }), p = ground.newFloater(him.x, him.z, 0, 0, 0, 0);
    let at = S.beside(shark, p);
    for (let i = 0; i < seconds * 60; i++) { ground.swim(p, S.pushBeside(push(dx, dy), at, shark), 1 / 60, 0); at = S.stepShark(shark, { x: p.x, z: p.z, idle: 0 }, 1 / 60); }
    return at;
  };
  for (const [dx, dy] of [[0, -20], [0, -27], [0, -36], [5, -24], [-5, -24]]) assert.ok(Math.abs(drift(dx, dy).u - .5) < .07, `${dx},${dy}: ${drift(dx, dy).u}`);
  assert.ok(drift(0, -48).u < .2);
  assert.ok(drift(0, -10).u > .6);
  assert.ok(drift(0, 0).u > .8);
  // A thumb that leans a little does not carry him into the band or far away.
  assert.ok(drift(-6, -26).close < .15);
  assert.ok(drift(8, -26).gap < S.BAND.body + 5);
});

test("nobody outruns it, swims into it or loses it to the side", () => {
  for (const [dx, dy, u] of [[0, -48, .1], [20, -44, .1], [48, -4, .4], [48, 0, .5]]) {
    const shark = cruising(), him = place(shark, u, 1, 2.6), ground = otherGround({ bottom: () => -40, keepClear: q => S.keepOff(shark, q) }), p = ground.newFloater(him.x, him.z, 0, 0, 0, 0);
    let at = S.beside(shark, p), least = 9, most = 0;
    for (let i = 0; i < 12 * 60; i++) { ground.swim(p, S.pushBeside(push(dx, dy), at, shark), 1 / 60, 0); at = S.stepShark(shark, { x: p.x, z: p.z, idle: 0 }, 1 / 60); least = Math.min(least, at.u); if (at.u < 1.3) most = Math.max(most, at.gap); }
    assert.ok(least > -.32, `${dx},${dy} comes to ${least}`);
    assert.ok(most < 11, `${dx},${dy} is ${most} away`);
  }
  const shark = cruising(), p = { x: .3, z: shark.z };
  assert.ok(S.keepOff(shark, p));
  assert.ok(p.x >= S.reach(.5) + S.SKIN - 1e-9);
});

test("too close: it rolls its eye, leans, and goes; with room again it calms down", () => {
  const shark = cruising(), order = [];
  for (let t = 0; t < 30 && shark.mode === "cruise"; t += 1 / 60) {
    S.stepShark(shark, place(shark, .3, 1, .6), 1 / 60);
    if (shark.roll > .3 && !order.includes("eye")) order.push("eye");
    if (Math.abs(shark.bank) > .3 && !order.includes("lean")) order.push("lean");
    if (shark.mode === "leave") order.push("leave", t);
  }
  assert.deepEqual(order.slice(0, 3), ["eye", "lean", "leave"]);
  assert.ok(order[3] > 3 && order[3] < 9, `it bears it for ${order[3]} seconds`);
  const calm = cruising({ trouble: .8 });
  for (let i = 0; i < 6 * 60; i++) S.stepShark(calm, place(calm, .3, 1, 3), 1 / 60);
  assert.equal(calm.trouble, 0);
  // Outside the band it never minds, however long.
  const free = cruising();
  for (let i = 0; i < 60 * 60; i++) S.stepShark(free, place(free, .4, -1, S.BAND.body + .1), 1 / 60);
  assert.equal(free.trouble, 0);
});

test("in its way it slows down and its water moves him aside", () => {
  const shark = cruising(), p = { x: .4, z: shark.z - L / 2 - 6, idle: 9 };
  let slowest = 9;
  for (let i = 0; i < 12 * 60; i++) { S.stepShark(shark, p, 1 / 60); p.x += shark.push / 60; slowest = Math.min(slowest, shark.pace); }
  assert.ok(slowest < S.SHARK.pace * .75);
  assert.ok(p.x > S.reach(.1));
  assert.notEqual(shark.mode, "leave");
});

test("its head goes down and it waits for the hand to let go; in the end it goes even so", () => {
  // `until`: how long the hand stays on the glass.
  const goes = until => { const shark = cruising(); S.startBow(shark); let t = 0, idle = until ? 0 : 9; while (shark.mode === "bow" && t < 40) { idle = t < until ? 0 : idle + 1 / 60; S.stepShark(shark, { ...place(shark, .4, 1, 3), idle }, 1 / 60); t += 1 / 60; } return t; };
  assert.ok(goes(1) < 3.2, "let go at once it goes soon");
  assert.ok(goes(6) > 6 && goes(6) < 6.8, "the hand says when");
  assert.ok(goes(99) > 11 && goes(99) < 15);
  // Nobody's hand was there: it leaves some time to lay one down.
  assert.ok(goes(0) > 5.5 && goes(0) < 8);
});

test("each thing is seen from its own place only", () => {
  for (const [id, { u, reach }] of Object.entries(S.PLACES)) {
    const shark = cruising();
    assert.ok(S.sees(S.beside(shark, place(shark, u, 1, S.needAt(u) + .8)), u, reach), id);
    assert.ok(!S.sees(S.beside(shark, place(shark, u + reach + .05, 1, S.needAt(u) + .8)), u, reach), id + " from another place");
    assert.ok(!S.sees(S.beside(shark, place(shark, u, 1, S.needAt(u) + 6)), u, reach), id + " from far away");
  }
});

test("a hand that roams sees everything; one that keeps its place sees less; one that clings loses it; none is held up", () => {
  const all = Object.fromEntries(Object.entries(hands).map(([name, hand]) => [name, play(hand)]));
  for (const [name, run] of Object.entries(all)) {
    assert.ok(run.done, name + " comes to the end");
    assert.ok(run.time < 330, `${name} takes ${run.time}`);
    assert.ok(run.seen.length >= 1, name + " has seen something");
    assert.ok(run.inside < .05, `${name} was ${run.inside} inside its body`);
    assert.equal(new Set(run.seen).size, run.seen.length);
  }
  assert.deepEqual([...all.roam.seen].sort(), [...O.SIGHTS].sort());
  assert.equal(all.roam.left, 0);
  assert.ok(all.roam.time > 80 && all.roam.time < 200, `the roaming hand takes ${all.roam.time}`);
  assert.ok(all.follow.seen.length < all.roam.seen.length);
  assert.equal(all.follow.left, 0);
  assert.ok(all.cling.left >= 2);
  assert.ok(all.rest.losses >= 1 && all.rest.seen.length >= 3);
});

test("what has been seen stays when it goes away, and is not told twice", () => {
  const outing = O.newOuting(), him = { x: 0, z: 0, idle: 0 };
  outing.seen.push("eye", "gill");
  outing.company = 40;
  const shark = Object.assign(O.drop(outing, him), { mode: "leave", age: 6 });
  const events = O.stepOuting(outing, shark, him, 1 / 60);
  assert.deepEqual(events, ["gone"]);
  assert.deepEqual(outing.seen, ["eye", "gill"]);
  assert.equal(outing.left, 1);
});

// A child's thumb: one place beside it after the other, nearer and farther, and a rest now and then.
function child(seed) {
  let s = seed, goal = .42, change = 0, rest = 0;
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647, places = [.42, .1, .3, .75, .95, .5, -.05];
  return ({ at, shark, time }) => {
    if (time > change) { goal = places[Math.floor(dice() * places.length)]; change = time + 7 + dice() * 9; if (dice() < .25) rest = time + 2.5; }
    if (time < rest || resting(shark)) return [0, 0];
    return [-at.side * Math.max(-26, Math.min(26, (at.gap - at.need - .4 - 1.2 * Math.sin(time / 5)) * 12)), at.u - goal > .06 ? -58 : at.u - goal < -.06 ? -14 : -40];
  };
}
test("never a minute with nothing new: he is asked about a side he has not seen, and in the end it goes on its way", () => {
  const all = [...Array(16)].map((_, i) => play(child(5 + i * 7919))).concat([play(({ at, shark }) => resting(shark) ? [0, 0] : [clear(at), at.u > .42 ? -46 : -20]), play(hands.rest)]);
  for (const { told, done, seen, time } of all) {
    assert.ok(done && time > 70 && time < 190, "it takes " + time);
    const news = told.filter(([event]) => /^(seen|ask|onward)/u.test(event)), at = news.filter(([event]) => event.startsWith("seen")).map(([, t]) => t), end = news.find(([event]) => event === "onward")[1];
    for (const [i, t] of at.entries()) assert.ok((at[i + 1] ?? end) - t < 60, `nothing new for ${((at[i + 1] ?? end) - t).toFixed(0)} s after ${seen.length} things`);
    const asks = news.filter(([event]) => event.startsWith("ask"));
    assert.equal(new Set(asks.map(([event]) => event)).size, asks.length, "no question twice");
    for (const [event, , then] of asks) {
      const open = { "ask:tail": ["scar", "remora"], "ask:other": ["other"], "ask:head": ["eye", "gill", "fish"] }[event];
      assert.ok(open.some(id => !then.seen.includes(id)), event + " is still to be seen");
      if (event === "ask:tail") assert.ok(then.u < .7, "he is not at the tail");
      if (event === "ask:head") assert.ok(then.u > .24, "he is not at the head");
    }
  }
  assert.ok(all.some(({ told }) => told.some(([event]) => event.startsWith("ask"))));
});
test("the boat is told once to one who only lets himself be brought, and then how to go along; whoever swims hears of it each time", () => {
  const idle = newMeeting(), says = [];
  for (let i = 0; i < 6; i++) { if (tellsBoat(idle)) says.push("boat"); if (letDown(idle)) says.push("slide"); }
  assert.deepEqual(says, ["boat", "slide", "slide", "slide"]);
  const shark = cruising(), swims = newMeeting(), him = place(shark, .4, 1, 3);
  stepMeeting(swims, shark, Object.assign(him, { idle: 1 }), 1 / 60);
  assert.equal(swims.swum, false, "resting is not swimming");
  stepMeeting(swims, shark, Object.assign(him, { idle: 0 }), 0);
  assert.equal(swims.swum, false, "before he may swim nothing counts");
  for (let i = 0; i < 3; i++) { stepMeeting(swims, shark, Object.assign(him, { idle: 0 }), 1 / 60); assert.ok(tellsBoat(swims)); assert.equal(letDown(swims), false); }
  assert.equal(swims.swum, true);
});

test("the lines are short, kind and hold no claim that is not to be made", () => {
  const flat = w => typeof w === "string" ? [w] : typeof w === "function" ? [w(1), w(12)] : Object.values(w).flatMap(flat), lines = flat(words), all = lines.join("\n");
  for (const line of lines) assert.ok(line.length <= 26, line);
  assert.doesNotMatch(all, /친구|식구|가족|잡기|잡아|쉬움|어려움|쉬운|어려운|알을 먹|배에 다|부딪|건강|지금 찍|지금 손/);
  assert.deepEqual(Object.keys(words.first.seen).sort(), [...O.SIGHTS].sort());
  assert.deepEqual(Object.keys(words.first.names).sort(), [...O.SIGHTS].sort());
});

test("the rules draw nothing, and the page fits as the other screens do", () => {
  const read = name => fs.readFileSync(new URL("../site/studies/captain-dive/" + name, import.meta.url), "utf8");
  for (const file of ["ningaloo-shark.mjs", "ningaloo-meeting.mjs", "ningaloo-outing.mjs", "ningaloo-spots.mjs", "ningaloo2-left-rules.mjs", "ningaloo4-farewell-rules.mjs"]) assert.doesNotMatch(read(file), /three\.module|document\.|window\./, file);
  assert.doesNotMatch(read("ningaloo.html"), /viewport-fit=cover/);
  assert.match(read("ningaloo.css"), /height: var\(--tall, 100dvh\)/);
  assert.ok(SWIM.speed > S.SHARK.pace * 1.8, "an unsure hand can always catch up with it");
});
