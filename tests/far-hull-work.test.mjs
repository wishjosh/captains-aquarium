import test from "node:test";
import assert from "node:assert/strict";
import { normalizeFar, shipDone, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid47";
import { TUG, SCRUB, HAUL, SPIN, HINT, SOUNDS, newTug, tugStep, newScrub, scrubStep, scrubReach, newHaul, haulStep, haulOpen, lifting, swell,
  newSpin, spinStep, spinShare, hintAt } from "../site/studies/captain-dive/far-hull-work.mjs?v=kid47";

const fresh = () => normalizeFar(null, stage.ship).ship;
const rad = d => d * Math.PI / 180;
// A finger that goes `far` along `angle` (0 is right, 90 is down on the screen) in `seconds`, at `hz`.
function drag(step, rule, far, angle, seconds, hz = 60, extra) {
  const n = Math.max(1, Math.round(seconds * hz)), events = [];
  for (let i = 0; i < n; i++) events.push(...step(rule, { down: true, dx: far / n * Math.cos(angle), dy: far / n * Math.sin(angle) }, 1 / hz, extra));
  return events;
}
const rest = (step, rule, seconds, hz = 60, down = false) => {
  const events = [];
  for (let i = 0; i < Math.round(seconds * hz); i++) events.push(...step(rule, { down, dx: 0, dy: 0 }, 1 / hz));
  return events;
};
const wayAngle = way => Math.atan2(way[1], way[0]);

test("그물: 당기면 따라 늘어나고, 팽팽해지면 더 끌리지 않으며, 늦췄다 다시 당겨야 매듭이 풀린다", () => {
  for (const hz of [60, 30]) {
    const work = fresh(), tug = newTug(work.knots), a = wayAngle(TUG.ways[2]);
    assert.equal(tug.knot, 2, "기록의 마지막 매듭부터");
    // Half way out the net is half stretched, and stays where the finger stops.
    assert.deepEqual(drag(tugStep, tug, TUG.reach / 2, a, .2, hz), []);
    assert.ok(Math.abs(tug.pull - .5) < 1e-9);
    rest(tugStep, tug, 1, hz, true);
    assert.ok(Math.abs(tug.pull - .5) < 1e-9, "멈추면 멈춘다");
    // Taut: one notch, and however much further the finger goes nothing more gives.
    const first = drag(tugStep, tug, TUG.reach * 2, a, .4, hz);
    assert.deepEqual(first.map(e => e.type), ["notch"]);
    assert.equal(tug.taut, true);
    assert.equal(tug.pull, 1);
    assert.deepEqual(rest(tugStep, tug, 3, hz, true), [], "팽팽한 채로는 풀리지 않는다");
    assert.deepEqual(work.knots, [0, 0, .5]);
    // It slides at the end of its reach: a little way back is slack at once.
    drag(tugStep, tug, TUG.reach * .7, a + Math.PI, .2, hz);
    assert.ok(tug.pull < TUG.slack && !tug.taut);
    let second = [];
    while (!second.length) second = tugStep(tug, { down: true, dx: .05 * Math.cos(a), dy: .05 * Math.sin(a) }, 1 / hz);
    assert.deepEqual(second.map(e => [e.type, e.knot]), [["pop", 2]]);
    assert.deepEqual(work.knots, [0, 0, 1]);
    // The knot is off and the net falls slack by itself; the next knot is pulled another way.
    assert.equal(tug.pull, 0);
    assert.equal(tug.knot, 1);
    assert.notDeepEqual(TUG.ways[1], TUG.ways[2]);
  }
});

test("그물: 매듭 셋을 차례로 풀면 끝난다. 방향이 20도 틀려도 되고, 엉뚱한 쪽으로는 늘어나지 않는다", () => {
  const work = fresh(), tug = newTug(work.knots), seen = [];
  let pulls = 0;
  while (!tug.done && pulls < 20) {
    const a = wayAngle(TUG.ways[tug.knot]) + rad(pulls % 2 ? 20 : -20);
    seen.push(...drag(tugStep, tug, TUG.reach * 1.15, a, .5));
    rest(tugStep, tug, .4);
    pulls++;
  }
  assert.equal(pulls, 6, "매듭마다 두 번");
  assert.deepEqual(seen.map(e => e.type), ["notch", "pop", "notch", "pop", "notch", "free"]);
  assert.deepEqual(seen.filter(e => e.type !== "notch").map(e => e.knot), [2, 1, 0]);
  assert.deepEqual(work.knots, [1, 1, 1]);
  // Every step of the way the record is one the page can be left and come back with.
  const again = fresh(), other = newTug(again.knots);
  for (let i = 0; i < 3; i++) { drag(tugStep, other, TUG.reach * 1.1, wayAngle(TUG.ways[other.knot]), .4); rest(tugStep, other, .4); }
  assert.deepEqual(again.knots, [0, .5, 1]);
  assert.deepEqual(normalizeFar({ stage: stage.ship, ship: again }, stage.ship).ship.knots, [0, .5, 1], "도중의 진행이 기록에 남는다");
  const back = newTug(normalizeFar({ stage: stage.ship, ship: again }, stage.ship).ship.knots);
  assert.deepEqual([back.knot, back.notch], [1, 1], "하다 만 매듭에서 이어 한다");
  // An old record's knot at .4 is not yet half loose.
  assert.deepEqual([newTug([0, .4, 1]).knot, newTug([0, .4, 1]).notch], [1, 0]);
  // Across the way, or away from it, the net does not stretch.
  const wrong = newTug(fresh().knots), a = wayAngle(TUG.ways[2]);
  assert.deepEqual(drag(tugStep, wrong, TUG.reach * 3, a + Math.PI / 2, .5), []);
  assert.ok(wrong.pull < .01);
  assert.deepEqual(drag(tugStep, wrong, TUG.reach * 3, a + Math.PI, .5), []);
  assert.equal(wrong.pull, 0);
  // Let go, it springs back.
  drag(tugStep, wrong, TUG.reach * .8, a, .3);
  rest(tugStep, wrong, .5);
  assert.ok(wrong.pull < .01);
});

test("그물: 아무것도 안 하면 저절로 풀리지 않고, 한동안 못 하면 짧게 어느 쪽으로 당겨도 된다", () => {
  const work = fresh(), tug = newTug(work.knots);
  assert.deepEqual(rest(tugStep, tug, 120), []);
  assert.deepEqual(work.knots, [0, 0, 0]);
  assert.equal(tug.done, false);
  // After that long a short pull any way at all takes a notch.
  const easy = drag(tugStep, tug, TUG.reach * TUG.ease.at(-1).reach * 1.05, wayAngle(TUG.ways[2]) + Math.PI / 2, .3);
  assert.deepEqual(easy.map(e => e.type), ["notch"]);
  assert.ok(TUG.ease[0].after >= 6 && TUG.ease[0].after < TUG.ease[1].after && TUG.ease[1].any);
  // A hand that has just made a knot give gets no help it does not need.
  rest(tugStep, tug, .5);
  assert.deepEqual(drag(tugStep, tug, TUG.reach * .6, wayAngle(TUG.ways[2]), .3), []);
});

// A bed like the page's: shells a little apart in two rows.
const bed = n => Array.from({ length: n }, (_, i) => ({ x: (i % 5) * .7 - 1.4, y: Math.floor(i / 5) * .6 - .3 }));
function rub(scrub, shells, seconds, { hz = 60, wide = 1.6, tall = .5, period = .7, cx = 0, cy = 0 } = {}) {
  const events = [];
  let before = null;
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    const t = i / hz, at = { x: cx + wide * Math.sin(t / period * 2 * Math.PI), y: cy + tall * Math.sin(t / period * 2 * Math.PI * .37) };
    const moved = before ? Math.hypot(at.x - before.x, at.y - before.y) : 0;
    for (const event of scrubStep(scrub, { down: true, ...at, moved }, shells, 1 / hz)) events.push({ ...event, t });
    before = at;
  }
  return events;
}

test("따개비: 문지르면 손이 지나간 것부터 하나씩 떨어지고, 가만히 대고 있으면 떨어지지 않는다", () => {
  for (const hz of [60, 30]) {
    const work = fresh(), rows = [work.barnacles[0], work.barnacles[1], work.barnacles[2]], scrub = newScrub(rows), shells = bed(9);
    assert.equal(scrub.left, 9);
    // A hand that rests on a shell, or that is off the screen, takes nothing off.
    for (let i = 0; i < 600; i++) assert.deepEqual(scrubStep(scrub, { down: true, x: shells[0].x, y: shells[0].y, moved: 0 }, shells, 1 / hz), []);
    for (let i = 0; i < 600; i++) assert.deepEqual(scrubStep(scrub, { down: false, x: 0, y: 0, moved: 1 }, shells, 1 / hz), []);
    assert.equal(scrub.left, 9);
    const fresh2 = newScrub(rows), events = rub(fresh2, shells, 30, { hz });
    const off = events.filter(e => e.type === "off");
    assert.equal(off.length, 9);
    assert.equal(events.at(-1).type, "clean");
    // One after another: no more than two in the same instant, and spread over a second or more.
    const times = off.map(e => e.t);
    for (const t of times) assert.ok(times.filter(v => v === t).length <= 2, `${hz}Hz 한꺼번에 떨어지지 않는다`);
    assert.ok(times.at(-1) - times[0] > 1 && times.at(-1) < 12, `${hz}Hz ${times[0].toFixed(1)}~${times.at(-1).toFixed(1)}초`);
    assert.deepEqual(rows, [[1, 1, 1], [1, 1, 1], [1, 1, 1]]);
    assert.deepEqual(work.barnacles.slice(3), [[0, 0, 0], [0, 0, 0]], "다른 곳의 따개비는 그대로");
  }
});

test("따개비: 도중의 진행이 기록에 남고, 마지막 몇 개는 넉넉히 닿는다", () => {
  const work = fresh(), rows = [work.barnacles[3], work.barnacles[4]], scrub = newScrub(rows), shells = bed(6);
  // Rub over the left of the bed only, for a moment.
  rub(scrub, shells, 1.2, { wide: .5, cx: -1.2, tall: .3 });
  const cells = rows.flat();
  assert.ok(cells.some(v => v > 0) && cells.some(v => v < 1), "하다 만 채로");
  for (const v of cells) assert.ok(v >= 0 && v <= 1);
  // Left and come back: the same shells are off and the others as loose as they were.
  const kept = normalizeFar({ stage: stage.ship, ship: work }, stage.ship).ship, back = newScrub([kept.barnacles[3], kept.barnacles[4]]);
  assert.deepEqual(kept.barnacles, work.barnacles);
  assert.deepEqual(back.grip.map(v => +v.toFixed(2)), scrub.grip.map(v => +v.toFixed(2)));
  assert.equal(back.left, scrub.left);
  // A box the old way of working left part filled is a shell part loose.
  assert.deepEqual(newScrub([[1, .4, 0]]).grip.map(v => +v.toFixed(2)), [0, .6, 1]);
  // With three or fewer left the hand reaches half as far again, and further still after a quiet while.
  const few = newScrub([[1, 1, 1], [0, 0, 0]]), many = newScrub([[0, 0, 0], [0, 0, 0]]);
  assert.ok(Math.abs(scrubReach(few) - SCRUB.reach * SCRUB.wide) < 1e-9 && scrubReach(many) === SCRUB.reach);
  few.quiet = SCRUB.ease.after + 5;
  assert.ok(scrubReach(few) > SCRUB.reach * SCRUB.wide + .3);
  few.quiet = 1e4;
  assert.ok(scrubReach(few) <= SCRUB.reach * SCRUB.wide + SCRUB.ease.most + 1e-9);
  // Done once is done: a clean bed has nothing to rub.
  const clean = newScrub([[1, 1, 1]]);
  assert.equal(clean.done, true);
  assert.deepEqual(scrubStep(clean, { down: true, x: 0, y: 0, moved: 1 }, bed(3), 1 / 60), []);
});

// Wait for a moment of the swell (as a share of it), then pull the line taut in `seconds`.
function pullAt(haul, share, seconds = .25, hz = 60) {
  const events = [];
  let guard = 0;
  while (Math.abs(((haul.clock / HAUL.period) % 1) - share) > .5 / hz / HAUL.period + 1e-9 && guard++ < 2000) events.push(...haulStep(haul, { down: false, dx: 0, dy: 0 }, 1 / hz));
  events.push(...drag(haulStep, haul, HAUL.reach * 1.1, wayAngle(haul.way), seconds, hz));
  events.push(...rest(haulStep, haul, .5, hz, true));
  events.push(...rest(haulStep, haul, .4, hz));
  return events;
}

test("닻: 배가 들릴 때 당기면 덜컥 움직이고 세 번이면 빠진다. 때가 틀리면 팽팽하기만 하다", () => {
  for (const hz of [60, 30]) {
    const work = fresh(), haul = newHaul(work, [.94, .34]);
    // The swell is slow, and rises through the first half of it.
    assert.ok(HAUL.period >= 2.5 && HAUL.period <= 4.5);
    assert.ok(swell(0) === -1 && Math.abs(swell(HAUL.period / 2) - 1) < 1e-12 && swell(HAUL.period * .25) > swell(HAUL.period * .2));
    // Pulled as the boat comes down: taut, and nothing moves.
    const wrong = pullAt(haul, .7, .25, hz);
    assert.deepEqual(wrong.map(e => e.type), ["miss"]);
    assert.equal(work.anchor, 0);
    assert.equal(haul.hits, 0);
    // Held taut all the way through the next rise: still nothing. It has to be let go and pulled again.
    const held = newHaul(fresh(), [.94, .34]);
    pullAt(held, .7, .25, hz);
    drag(haulStep, held, HAUL.reach * 1.1, wayAngle(held.way), .2, hz);
    const waiting = rest(haulStep, held, HAUL.period * 2, hz, true);
    assert.ok(waiting.filter(e => e.type === "hit").length <= 1, "당긴 채 버티기만 해서는 한 번뿐");
    // Pulled as it rises: a third of the way each time, and out on the third.
    const pulls = [];
    for (let i = 0; i < 3; i++) pulls.push(...pullAt(haul, HAUL.mid - .05, .25, hz).map(e => e.type), work.anchor);
    assert.deepEqual(pulls, ["hit", 1 / 3, "hit", 2 / 3, "out", 1], `${hz}Hz`);
    assert.equal(haul.done, true);
    assert.deepEqual(pullAt(haul, HAUL.mid, .25, hz), [], "빠진 닻은 다시 빠지지 않는다");
  }
});

test("닻: 두 번 놓칠 때마다 맞는 때가 넉넉해지고, 끝내는 언제 당겨도 된다. 가만히 있으면 그대로다", () => {
  assert.ok(haulOpen(0) < haulOpen(2) && haulOpen(2) < haulOpen(4) && haulOpen(6) === .5 && haulOpen(99) === .5);
  assert.equal(haulOpen(1), haulOpen(0));
  // The right time is at first about a third of the swell.
  assert.ok(haulOpen(0) * 2 * HAUL.period > 1 && haulOpen(0) * 2 < .4);
  const work = fresh(), haul = newHaul(work, [1, 0]);
  assert.deepEqual(rest(haulStep, haul, 120), []);
  assert.equal(work.anchor, 0);
  // A hand that always pulls at the worst moment still gets it out, well inside two minutes.
  let pulls = 0;
  const from = haul.clock;
  while (!haul.done && pulls < 20) { pullAt(haul, HAUL.mid + .5); pulls++; }
  assert.equal(haul.done, true);
  assert.ok(pulls >= 5 && pulls <= 9, `${pulls}번`);
  assert.ok(haul.clock - from < 60, `${(haul.clock - from).toFixed(0)}초`);
  // After six pulls at the wrong time any time is the right time.
  for (let i = 0; i < 20; i++) {
    const any = newHaul(fresh(), [1, 0]);
    any.misses = 6;
    assert.deepEqual(pullAt(any, i / 20).map(e => e.type), ["hit"]);
  }
  // A pull a moment before the boat begins to rise is held and counts when it does.
  const soon = newHaul(fresh(), [1, 0]);
  const early = pullAt(soon, HAUL.mid - haulOpen(0) - .06);
  assert.deepEqual(early.map(e => e.type), ["hit"]);
  // An old record's anchor at .4 has one pull behind it.
  const old = normalizeFar({ stage: stage.ship, ship: { ...fresh(), anchor: .4 } }, stage.ship).ship, kept = newHaul(old, [1, 0]);
  assert.equal(kept.hits, 1);
  pullAt(kept, HAUL.mid);
  assert.ok(Math.abs(old.anchor - 2 / 3) < 1e-12);
  // The picture is told when: `lifting` is the time a pull counts.
  const tell = newHaul(fresh(), [1, 0]);
  tell.clock = HAUL.period * HAUL.mid;
  assert.equal(lifting(tell), true);
  tell.clock = HAUL.period * (HAUL.mid + .5);
  assert.equal(lifting(tell), false);
});

// A finger going round a circle of radius `r`, `turns` times, `seconds` a turn.
function circle(spin, turns, { r = 1, seconds = .8, hz = 60, sense = 1, squash = 1 } = {}) {
  const events = [], n = Math.round(turns * seconds * hz);
  let before = { x: 0, y: -r };
  for (let i = 1; i <= n; i++) {
    const a = sense * i / (seconds * hz) * 2 * Math.PI, at = { x: r * Math.sin(a), y: -r * squash * Math.cos(a) };
    events.push(...spinStep(spin, { down: true, dx: at.x - before.x, dy: at.y - before.y }, 1 / hz));
    before = at;
  }
  return events;
}

test("추진기: 손가락이 도는 만큼 돌고, 돌릴수록 같은 손가락에 더 빨리 돌며, 다섯 바퀴쯤이면 힘차게 돈다", () => {
  for (const hz of [60, 30]) for (const sense of [1, -1]) for (const r of [.6, 1.4]) {
    const spin = newSpin();
    assert.deepEqual(circle(spin, 1, { hz, sense, r }), []);
    // One turn of the finger is about one turn of the propeller at first, the way the finger went.
    assert.ok(Math.abs(spinShare(spin) - 1 / SPIN.turns) < .05, `${hz}Hz r${r}: ${spinShare(spin).toFixed(3)}`);
    assert.ok(Math.sign(spin.angle) === sense && Math.abs(spin.angle) > 5 && Math.abs(spin.angle) < 9);
    const first = Math.abs(spin.angle);
    circle(spin, SPIN.turns - 2, { hz, sense, r });
    const before = Math.abs(spin.angle);
    circle(spin, .5, { hz, sense, r });
    assert.ok((Math.abs(spin.angle) - before) * 2 > first * 1.6, "뒤로 갈수록 더 빨리");
    assert.equal(spin.done, false);
    const end = circle(spin, 1, { hz, sense, r });
    assert.deepEqual(end.map(e => e.type), ["run"]);
    assert.equal(spin.done, true);
  }
  // It stops when the finger stops.
  const spin = newSpin();
  circle(spin, 1.3);
  const at = spin.angle;
  rest(spinStep, spin, 2, 60, true);
  assert.equal(spin.angle, at);
  assert.ok(spin.rate < .2);
  rest(spinStep, spin, 120);
  assert.equal(spin.done, false, "저절로 끝나지 않는다");
  // A squashed, clumsy circle still goes round.
  const clumsy = newSpin();
  circle(clumsy, SPIN.turns + .6, { squash: .45, seconds: 1.6 });
  assert.equal(clumsy.done, true);
});

test("추진기: 곧게 문지르기만 해서는 돌지 않지만, 한동안 못 하면 그렇게 해도 돈다", () => {
  const spin = newSpin();
  // To and fro along a line for eight seconds.
  for (let i = 0; i < 8 * 60; i++) spinStep(spin, { down: true, dx: (Math.floor(i / 20) % 2 ? -1 : 1) * .12, dy: 0 }, 1 / 60);
  assert.ok(spinShare(spin) < .02, `곧은 줄: ${spinShare(spin).toFixed(3)}`);
  assert.ok(SPIN.ease.after >= 8);
  for (let i = 0; i < 30 * 60 && !spin.done; i++) spinStep(spin, { down: true, dx: (Math.floor(i / 20) % 2 ? -1 : 1) * .12, dy: 0 }, 1 / 60);
  assert.equal(spin.done, true);
  // Turned back the other way nothing is lost.
  const turn = newSpin();
  circle(turn, 2);
  const share = spinShare(turn);
  circle(turn, 1, { sense: -1 });
  assert.ok(spinShare(turn) >= share);
});

test("시늉 손가락은 일마다 다르게 움직이고 일하는 자리 가까이에 머문다. 소리는 두 가지 목소리뿐이다", () => {
  const far = (kind, more) => Math.max(...Array.from({ length: 200 }, (_, i) => { const at = hintAt(kind, i * .05, more); return Math.hypot(at.x, at.y); }));
  for (const way of TUG.ways) assert.ok(Math.abs(far("tug", { way }) - TUG.reach) < .05);
  assert.ok(far("scrub") < 1.5 && far("scrub") > 1);
  assert.ok(Math.abs(far("spin") - 1.15) < 1e-9);
  // The finger for the anchor is down only round the time a pull counts.
  for (const misses of [0, 2, 4]) {
    let before = hintAt("haul", 0, { way: [1, 0], clock: 0, misses }).x, pulled = 0;
    for (let i = 1; i <= 400; i++) {
      const clock = i / 200 * HAUL.period, at = hintAt("haul", 0, { way: [1, 0], clock, misses });
      // The moment it draws the line taut is a moment that counts.
      if (at.x >= HAUL.reach * .97 && before < HAUL.reach * .97) { pulled++; assert.ok(lifting({ clock, misses }), `놓친 횟수 ${misses}, ${(clock / HAUL.period % 1).toFixed(2)}`); }
      before = at.x;
      assert.ok(at.press >= 0 && at.press <= 1 && at.x >= -1e-9 && at.x <= HAUL.reach + 1e-9);
    }
    assert.equal(pulled, 2, "물결 한 번에 한 번 당긴다");
  }
  assert.ok(HINT.times >= 1 && HINT.times <= 2 && HINT.again >= 4);
  // Four different paths: a line out and back, a zigzag, a pull in time, a circle.
  const path = kind => JSON.stringify(Array.from({ length: 8 }, (_, i) => { const at = hintAt(kind, i * .2, { way: [0, 1], clock: i * .2 }); return [+at.x.toFixed(2), +at.y.toFixed(2)]; }));
  assert.equal(new Set(["tug", "scrub", "haul", "spin"].map(path)).size, 4);
  for (const [name, list] of Object.entries(SOUNDS)) for (const [voice, ...values] of list) {
    assert.ok(voice === "tone" || voice === "noise", name);
    assert.ok(values.every(Number.isFinite) && values.length >= 3 && values.length <= 5, name);
  }
});

test("네 가지 일을 어느 순서로 해도 기록이 다 차고, 그 사이의 어떤 기록도 다시 읽을 수 있다", () => {
  const orders = [["tug", "aft", "fore", "haul"], ["haul", "fore", "aft", "tug"], ["fore", "haul", "tug", "aft"]];
  for (const order of orders) {
    let work = fresh();
    for (const kind of order) {
      if (kind === "tug") { const tug = newTug(work.knots); for (let i = 0; i < 12 && !tug.done; i++) { drag(tugStep, tug, TUG.reach * 1.1, wayAngle(TUG.ways[tug.knot]), .3); rest(tugStep, tug, .3); } }
      else if (kind === "haul") { const haul = newHaul(work, [1, 0]); for (let i = 0; i < 12 && !haul.done; i++) pullAt(haul, HAUL.mid); }
      else { const rows = kind === "aft" ? [0, 1, 2] : [3, 4], scrub = newScrub(rows.map(r => work.barnacles[r])); rub(scrub, bed(rows.length * 3), 30); assert.equal(scrub.done, true); }
      // What is saved here is what comes back.
      const saved = JSON.parse(JSON.stringify({ stage: stage.ship, ship: work })), read = normalizeFar(saved, stage.ship);
      assert.deepEqual(read.ship, work);
      assert.equal(read.stage, stage.ship);
      work = read.ship;
    }
    assert.equal(shipDone(work), true, order.join(" → "));
  }
});
