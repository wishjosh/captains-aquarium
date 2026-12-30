// The picture of the left flank and the farewell on their rules alone: what a photograph is worth, the way round behind the tail, the hour that changes on the way,
// the hand that lets go, and several kinds of hands played to the end.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/ningaloo-shark.mjs";
import * as M from "../site/studies/captain-dive/ningaloo-meeting.mjs";
import * as P from "../site/studies/captain-dive/ningaloo2-left-rules.mjs";
import * as F from "../site/studies/captain-dive/ningaloo4-farewell-rules.mjs";
import { VISITOR, PHOTO, LEFT, RIGHT } from "../site/studies/captain-dive/ningaloo-cast.mjs";
import { existsSync, readFileSync } from "node:fs";
import { spotsOf, paintHide, girth, HIDE } from "../site/studies/captain-dive/ningaloo-spots.mjs";
import { SCARS, wears, flankScars } from "../site/studies/captain-dive/ningaloo-scars.mjs";
import { otherGround } from "../site/studies/captain-dive/yaeyama-ground.mjs";
import { walkIntent } from "../site/studies/captain-dive/harbor-rules.mjs";

const L = S.SHARK.long, dt = 1 / 60;
const beside = (shark, u, side, gap = S.needAt(u) + .8) => ({ x: shark.x + side * (S.reach(u) + gap), z: shark.z + (u - .5) * L, idle: 0 });

// Someone in the water beside it: `hand` gives the thumb's way from what he sees, `steps` is the scene's own rule.
function swimmer(shark, at) {
  const p0 = beside(shark, at.u, at.side), him = { ...p0, dive: 0 }, now = { shark, him };
  const ground = otherGround({ bottom: () => -40, keepClear: p => S.keepOff(now.shark, p) }), p = ground.newFloater(p0.x, p0.z, 0, 0, 0, 0);
  return Object.assign(now, {
    put(q) { Object.assign(p, q); },
    go([dx, dy], steer) {
      him.idle = Math.hypot(dx, dy) > 6 ? 0 : him.idle + dt;
      ground.swim(p, steer(walkIntent(dx, dy, p.cruise > .05)), dt, 0);
      p.x += now.shark.push * dt;
      Object.assign(him, { x: p.x, z: p.z });
    },
  });
}
const clear = at => at.gap < at.need + .2 ? at.side * 14 : at.gap > at.need + 2 ? -at.side * 14 : 0;

// ---- The picture ----
test("a photograph is clear only straight from the side with the whole pattern in it, and a slanting one is kept for what it is", () => {
  const shark = S.cruisingShark(0, 0), shot = (u, side = LEFT, gap) => P.photograph(shark, beside(shark, u, side, gap), VISITOR);
  const best = shot(P.LENS.u);
  assert.equal(best.from, "side");
  assert.ok(best.straight >= P.CLEAR && best.whole === 1);
  assert.deepEqual([best.side, best.pattern], [LEFT, VISITOR]);
  assert.equal(shot(.02).from, "head");
  assert.equal(shot(.75).from, "tail");
  assert.ok(shot(.02).straight < P.CLEAR && shot(.75).straight < .4);
  assert.ok(shot(.05).whole < 1, "beside the head part of the pattern is outside the picture");
  assert.equal(shot(P.LENS.u, RIGHT).side, RIGHT);
  assert.equal(shot(P.LENS.u, LEFT, 7.5).from, "far");
  for (let u = 0; u <= 1; u += .05) { const { straight, whole } = shot(u); assert.ok(straight >= 0 && straight <= 1 && whole >= 0 && whole <= 1); }
  // Good places lie together, wide enough for a hand that chooses its time, and not everywhere.
  const good = Array.from({ length: 101 }, (_, i) => i / 100).filter(u => shot(u).straight >= P.CLEAR);
  assert.ok(good.length > 12 && good.length < 45, `${good.length} of 101 places are good`);
  assert.ok(good.at(-1) - good[0] < good.length / 100 + .02);
});

function picture(hand, max = 300) {
  const left = P.newLeft(), now = swimmer(S.cruisingShark(0, 0), { u: .2, side: RIGHT }), told = [];
  let time = 0;
  left.company = 1;
  while (time < max && !P.goodFor(left)) {
    const at = left.at ?? S.beside(now.shark, now.him), way = hand({ at, shark: now.shark, left, time });
    now.go(way, raw => M.steer(left, now.shark, raw));
    for (const event of P.stepLeft(left, now.shark, now.him, dt)) {
      told.push([event, +time.toFixed(1)]);
      if (event === "gone") now.shark = M.drop(left, now.him);
      if (event === "boat") now.put(M.putAhead(left, now.shark, P.boatSide(left)));
    }
    if (P.canLift(left, now.shark) && left.at.side === LEFT && left.at.u > .28 && left.at.u < .46) left.photos.push(P.photograph(now.shark, now.him, VISITOR));
    time += dt;
  }
  return { time, told, left };
}
test("round behind the tail he comes to the left side; before the head he is in its way; whoever does nothing is brought there", () => {
  const round = picture(({ at, shark }) => at.side === RIGHT ? at.u < 1.16 ? [clear(at), -7] : [-44, -18] : [clear(at), at.u > .42 ? -46 : at.u < .3 ? -10 : -26]);
  assert.ok(P.goodFor(round.left), "the way round leads to the picture");
  assert.ok(round.time > 8 && round.time < 90, `it takes ${round.time}`);
  assert.equal(round.left.left, 0);
  assert.ok(round.told.some(([e]) => e === "arrived"));
  assert.ok(!round.told.some(([e]) => e === "clue"), "no clue for someone who finds it");
  const across = picture(({ at }) => at.side === RIGHT ? [at.u < .02 ? -46 : 0, -46] : [clear(at), -26], 60);
  assert.ok(across.told.some(([e]) => e === "blocked"), "before its head he is in its way");
  const idle = picture(() => [0, 0]);
  assert.ok(idle.left.losses >= P.HELP.boats && idle.left.at.side === LEFT, "the boat lets him down on the left in the end");
  const stays = picture(({ at }) => [at.side === RIGHT ? clear(at) : 0, -26], 90);
  assert.deepEqual(stays.told.filter(([e]) => ["clue", "way"].includes(e)).map(([e]) => e), ["clue", "way"]);
  // Whoever stays there for long is told the way again and again, and from the third help on that the boat takes him there when he rests; and so it does, at once.
  const long = picture(({ at }) => [at.side === RIGHT ? clear(at) : 0, -26], 230), help = long.told.filter(([e]) => ["clue", "way", "rest"].includes(e));
  assert.deepEqual(help.map(([e]) => e), ["clue", "way", "way", "rest", "way", "rest", "way", "rest", "way", "rest"]);
  const ways = help.filter(([e]) => e !== "rest").map(([, t]) => t);
  for (let i = 1; i < ways.length; i++) assert.ok(ways[i] - ways[i - 1] >= 30 && ways[i] - ways[i - 1] <= 40, `${ways[i] - ways[i - 1]} s between two`);
  const heard = help.find(([e]) => e === "rest")[1], lets = picture(({ at, time }) => time > heard + 6 ? [0, 0] : [at.side === RIGHT ? clear(at) : 0, -26], 200);
  assert.equal(lets.told.filter(([e]) => e === "boat").length, lets.left.losses);
  assert.ok(lets.told.some(([e]) => e === "arrived"), "resting brings him to the left");
  const boats = lets.told.filter(([e]) => e === "boat").map(([, t]) => t), there = lets.told.find(([e]) => e === "arrived")[1];
  assert.equal(boats.filter(t => t <= there).length, 1, "with the first boat");
  assert.ok(stays.told.find(([e]) => e === "clue")[1] > 30, "the first clue comes only after a long while");
});

// ---- The farewell ----
function farewell(hand, { quiet = false, max = 420, photo = 0 } = {}) {
  const trip = F.newFarewell({ quiet }), now = swimmer(S.cruisingShark(0, 0), { u: .42, side: LEFT }), told = [], at = {};
  let time = 0, deepest = 0, last = 0, jump = 0;
  trip.company = .01;
  if (quiet) F.recognise(trip, "eye");
  while (time < max && !trip.done) {
    const place = trip.at ?? S.beside(now.shark, now.him), way = trip.let ? [0, 0] : hand({ at: place, shark: now.shark, trip, time });
    now.go(way, raw => F.steerFarewell(trip, now.shark, now.him, raw));
    if (photo && time > photo && !trip.known) F.recognise(trip, "hand");
    for (const event of F.stepFarewell(trip, now.shark, now.him, dt)) {
      told.push(event); at[event] ??= time;
      if (event === "gone") now.shark = M.drop(trip, now.him);
      if (event === "boat") now.put(M.putAhead(trip, now.shark));
    }
    deepest = Math.max(deepest, now.him.dive); jump = Math.max(jump, Math.abs(now.him.dive - last)); last = now.him.dive;
    time += dt;
  }
  return { time, told, at, trip, deepest, jump, him: now.him, shark: now.shark };
}
const goes = { with: ({ at, shark }) => shark.mode === "bow" ? [0, 0] : [clear(at), -26], holds: ({ at }) => [clear(at), -26], rests: () => [0, 0], clings: ({ at }) => [-at.side * 34, -24] };

test("the way out has its things to meet, one after the other, and the one in the photo is known before the end", () => {
  const run = farewell(goes.with), order = ["clue", "krill", "known", "near", "whale", "bow", "let", "stars", "over"];
  for (const event of order) assert.ok(run.told.includes(event), event);
  assert.deepEqual([...order].sort((a, b) => run.at[a] - run.at[b]).slice(-6), ["near", "whale", "bow", "let", "stars", "over"]);
  assert.ok(run.at.clue > 30, "there is time to see it for oneself before anyone speaks of it");
  assert.ok(run.at.known - run.at.clue > 15, "and to try it");
  assert.equal(run.trip.known, "eye");
  assert.ok(run.time > 120 && run.time < 220, `it takes ${run.time}`);
  const byHand = farewell(goes.with, { photo: 8 });
  assert.ok(!byHand.told.includes("clue") && !byHand.told.includes("known") && byHand.trip.known === "hand");
});

test("the humpback comes in a quiet time, when the one beside him is known, and has gone by before the farewell", () => {
  for (const [name, more] of [["with"], ["with", { photo: 8 }], ["rests", { max: 600 }], ["clings", { max: 600 }]]) {
    const { at, told, trip } = farewell(goes[name], more);
    assert.equal(told.filter(e => e === "whale").length, 1, name);
    if (name === "with") assert.ok(trip.known && at.whale > (at.known ?? 8) + 5 && at.whale > at.krill + 15, "nothing else asks for his eyes");
    assert.ok(at.bow >= at.whale + F.WAY.far - .1, `${name}: ${(at.bow - at.whale).toFixed(1)} s before it goes down`);
  }
  assert.ok(!farewell(goes.with, { quiet: true }).told.includes("whale"));
});
test("the whole of the humpback is seen in the upper half of the picture, clear of him, the pad and the photo, on either side", () => {
  // Half the width and half the height of the picture in the sea's measure on 412 x 785, 320 x 568 and 844 x 390, and where he is in it beside the whale shark's shoulder.
  for (const [halfX, halfZ, x, z] of [[4.83, 12.72, 3.08, -2.76], [4.83, 11.85, 3.08, -2.76], [10.71, 6.85, 3.79, -2.56]]) for (const side of [LEFT, RIGHT]) {
    let whole = 0, apart = 0, last = null;
    for (let s = 0; s <= F.WAY.far; s += .1) {
      const p = F.passage(s / F.WAY.far, side, halfX, halfZ, z), sin = Math.sin(p.turn), cos = Math.cos(p.turn);
      const outline = [[0, .5], [0, -.5], [.37, .1], [-.37, .1], [.17, -.2], [-.17, -.2]].map(([a, b]) => [p.x + (b * sin + a * cos) * F.FAR.long, p.z + (b * cos - a * sin) * F.FAR.long]);
      if (last) assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < .16 && cos * -1 > -.9, "slowly, and never toward him");
      last = p;
      if (!outline.every(q => Math.abs(q[0]) < halfX && q[1] > -halfZ && q[1] < halfZ * .04)) continue;
      whole += .1;
      if (outline.every(q => Math.hypot(q[0] - side * x, q[1] - z) > 1)) apart += .1;
    }
    assert.ok(whole > 7.5 && apart > 7, `whole for ${whole.toFixed(1)} s, clear of him for ${apart.toFixed(1)} s`);
    for (const way of [0, 1]) { const p = F.passage(way, side, halfX, halfZ, z); assert.ok(Math.abs(p.x) > halfX + 2 || p.z < -halfZ - 2, "it begins and ends outside"); }
  }
});
test("whoever only lets the boat bring him in the evening has not swum himself; a thumb that pushes once has", () => {
  assert.equal(farewell(goes.rests, { quiet: true, max: 600 }).trip.swum, false);
  assert.equal(farewell(({ time }) => time > 3 && time < 3.3 ? [0, -20] : [0, 0], { quiet: true, max: 600 }).trip.swum, true);
});

test("his hand decides when it goes; to hold on is no fault, and the water lifts him softly", () => {
  const soon = farewell(goes.with), holds = farewell(goes.holds);
  assert.equal(soon.trip.let.by, "hand");
  assert.equal(holds.trip.let.by, "itself");
  assert.ok(holds.deepest > soon.deepest + .5, "who holds on goes down with it");
  assert.ok(holds.deepest < 4.5);
  for (const run of [soon, holds]) {
    assert.ok(run.trip.done && run.trip.left === 0);
    assert.ok(run.him.dive < .05, "he is up again");
    assert.ok(run.jump < .04, "never in a jerk: " + run.jump);
    assert.ok(run.at.over - run.at.stars >= F.WAY.calm - .1, "seconds in which nothing is asked");
  }
});

test("whoever rests or comes too near is not shut out: the farewell comes all the same", () => {
  for (const name of ["rests", "clings"]) {
    const run = farewell(goes[name], { max: 600 });
    assert.ok(run.trip.done, name + " comes to the end");
    assert.ok(run.time < 420, `${name} takes ${run.time}`);
    // A metre down is drawn as far as .956 m to the south: the stars stand at the most 7.7 m under the middle of a picture that is 25.6 m tall, so that he is in it with them up to here.
    const apart = Math.abs(run.him.z - (run.shark.z - run.shark.y * .956));
    assert.ok(apart < 20.5, `${name} is there to look after it, ${apart.toFixed(1)} away`);
  }
});

test("in the evening the band stays dark for a hand that gives way when the shark comes nearer", () => {
  const gives = farewell(({ at, shark }) => shark.mode === "bow" ? [0, 0] : [at.gap < at.need + .9 ? at.side * 26 : at.gap > at.need + 2.6 ? -at.side * 12 : 0, -26], { quiet: true }), stays = farewell(({ shark }) => shark.mode === "bow" ? [0, 0] : [0, -26], { quiet: true });
  assert.equal(gives.trip.brightened, 0);
  assert.ok(gives.trip.nears >= 4, "it came " + gives.trip.nears + " times");
  assert.ok(stays.trip.brightened >= 1, "it does come near enough to matter");
  assert.ok(gives.trip.done && stays.trip.done);
  assert.ok(!gives.told.some(e => ["whale", "krill", "clue", "known"].includes(e)));
});

test("the hour changes slowly and without a step, from the reef's edge to late light over the deep", () => {
  for (const dusk of [false, true]) for (let way = 0; way < 1; way += .01) {
    const a = F.hourAt(way, dusk), b = F.hourAt(way + .01, dusk);
    for (const key in a) assert.ok(Math.abs(a[key] - b[key]) < .06, `${key} at ${way.toFixed(2)}`);
  }
  const first = F.hourAt(0), last = F.hourAt(1);
  assert.ok(last.warm > .8 && first.warm === 0 && last.sun > first.sun + .5 && last.fall > .9 && last.slope === 0);
});

test("the photo fits the left flank of the one it shows, and lies on it after half a second", () => {
  const { u, v } = F.figureOf(PHOTO), { stars } = spotsOf(PHOTO, LEFT);
  assert.ok(stars.length >= 5 && u > .3 && u < .45 && v > .15 && v < .5);
  assert.notDeepEqual(F.figureOf(PHOTO), F.figureOf(VISITOR));
  let match = 0, t = 0;
  while (match < 1 && t < 3) { match = F.stepMatch(match, 20, dt); t += dt; }
  assert.ok(t > .4 && t < .8);
  assert.equal(F.stepMatch(0, 200, dt), 0);
  assert.ok(F.stepMatch(.5, 200, dt) < .5);
});

test("the visitor wears three scars and the one in the photo one, all on the left; nobody else has any", () => {
  for (const name of ["fin", "slash", "nicks"]) assert.ok(wears(VISITOR, name));
  assert.deepEqual(["fin", "slash", "nicks"].filter(name => wears(PHOTO, name)), ["slash"]);
  assert.equal(flankScars(VISITOR).length, 4);
  assert.equal(flankScars(PHOTO).length, 1);
  for (const number of [VISITOR, PHOTO]) assert.equal(flankScars(number, RIGHT).length, 0);
  // The wall calendar paints its photographs on a whale shark of pattern 1.
  for (const number of [1, 3, 16, 44]) { assert.equal(flankScars(number).length, 0); assert.ok(!wears(number, "fin")); }
});

test("the scars lie on the hide where they are said to be, and leave the spots as they are", () => {
  const at = (hide, side, u, v) => hide.data[((side === LEFT ? 0 : HIDE.side) + Math.floor(v * HIDE.side)) * HIDE.wide * 4 + Math.floor(u * HIDE.wide) * 4 + 3];
  const visitor = paintHide(VISITOR), photo = paintHide(PHOTO), other = paintHide(16), [, , [u, v]] = SCARS.slash.lines[0];
  for (const hide of [visitor, photo]) { assert.ok(at(hide, LEFT, u, v) > 200); assert.equal(at(hide, RIGHT, u, v), 0); assert.equal(at(hide, LEFT, .36, .3), 0); }
  for (const [[a, b], [c, d]] of SCARS.nicks.lines) { assert.ok(at(visitor, LEFT, (a + c) / 2, (b + d) / 2) > 150); assert.equal(at(photo, LEFT, (a + c) / 2, (b + d) / 2), 0); }
  for (let i = 3; i < other.data.length; i += 4) if (other.data[i]) assert.fail("a scar on pattern 16");
});

test("the scars are the ones of the photographs on Joey's wall", { skip: !existsSync(new URL("../site/studies/captain-dive/ningaloo3-calendar-photo.mjs", import.meta.url)) }, () => {
  const text = readFileSync(new URL("../site/studies/captain-dive/ningaloo3-calendar-photo.mjs", import.meta.url), "utf8"), MARK = new Function(`return ${text.match(/const MARK = (\{[\s\S]*?\n\});/)[1]}`)();
  assert.deepEqual(SCARS.slash.lines, [MARK.slash.line]);
  assert.deepEqual(SCARS.slash.wide, MARK.slash.wide);
  assert.deepEqual(SCARS.nicks.lines, MARK.nicks.lines);
  assert.deepEqual(SCARS.fin.cut, MARK.fin.cut);
});

test("the photo shows the whole of the great scar beside the figure", () => {
  const { u, v } = F.figureOf(PHOTO), { dots, stars } = spotsOf(PHOTO, LEFT);
  for (const [a, b] of [...stars.map(i => [dots[i].u, dots[i].v]), ...flankScars(PHOTO)[0].line]) assert.ok(Math.abs(a - u) < .13 && Math.abs(b - v) * girth(a) < .06, `${a}, ${b}`);
});
