// The harbour trial's rules: walking where the finger pushes, never into the boat or
// the water, feet that keep their ground, and work that can be done in any order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as R from "../site/studies/captain-dive/harbor-rules.mjs?v=kid47";
import { NEAR, LEAVE, nearStep } from "../site/studies/captain-dive/reef-compare.mjs?v=kid47";
import { AIM } from "../site/studies/captain-dive/reef-aim.mjs?v=kid47";
import { STICK_RANGE } from "../site/studies/captain-dive/reef-controls.mjs?v=kid47";
import { shipDone, normalizeFar } from "../site/studies/captain-dive/far-gate.mjs?v=kid47";

const near = (a, b, by, note) => assert.ok(Math.abs(a - b) <= by, `${note ?? ""} ${a} is not within ${by} of ${b}`);
const push = (x, z, speed = 1) => { const d = Math.hypot(x, z); return { mode: "walk", x: x / d, z: z / d, speed }; };
const still = { mode: "idle", x: 0, z: 0, speed: 0 };
// How deep a point is inside a shape (negative outside), for a shape given by its corners.
function outside(p, poly) {
  let inside = true, best = Infinity, area = 0;
  for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; area += ax * bz - bx * az; }
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], ux = bx - ax, uz = bz - az;
    if ((ux * (p.z - az) - uz * (p.x - ax)) * Math.sign(area) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * ux + (p.z - az) * uz) / (ux * ux + uz * uz)));
    best = Math.min(best, Math.hypot(p.x - ax - ux * t, p.z - az - uz * t));
  }
  return inside ? -best : best;
}
const clearOf = p => Math.min(...R.obstacles.map(o => o.poly ? outside(p, o.poly) : Math.hypot(p.x - o.x, p.z - o.z) - o.r));
const free = p => { const q = { x: p.x, z: p.z }; R.keepClear(q); return q; };

test("the pad on land reads like the pad in the sea", () => {
  assert.equal(R.walkIntent(0, 0).mode, "idle");
  assert.equal(R.walkIntent(3, -3).mode, "idle");
  const turn = R.walkIntent(AIM.deadPixels + 3, 0);
  assert.equal(turn.mode, "turn");
  assert.equal(turn.speed, 0);
  const first = R.walkIntent(0, -AIM.swim * STICK_RANGE);
  assert.equal(first.mode, "walk");
  near(first.speed, .4, .01, "the first step is 40% of the run");
  near(first.z, -1, 1e-9, "pushing up the screen goes north");
  near(R.walkIntent(STICK_RANGE, 0).speed, 1, 1e-9);
  near(R.walkIntent(STICK_RANGE * 3, 0).speed, 1, 1e-9, "past the rim is still the full run");
  const slant = R.walkIntent(-30, 30);
  near(slant.x, -Math.SQRT1_2, 1e-9);
  near(slant.z, Math.SQRT1_2, 1e-9, "the screen's own left and down, whichever way the captain faces");
  let last = 0;
  for (let px = AIM.swim * STICK_RANGE; px <= STICK_RANGE; px += 2) { const s = R.walkIntent(px, 0, true).speed; assert.ok(s >= last); last = s; }
});

test("the captain reaches the run and stops again within a step or two", () => {
  const p = R.newWalker(-11, 4, Math.PI / 2);
  for (let i = 0; i < 60; i++) R.walk(p, push(1, 0), 1 / 60);
  near(p.speed, R.WALK.run, .05);
  near(p.heading, Math.PI / 2, .01);
  const at = p.x;
  for (let i = 0; i < 30; i++) R.walk(p, still, 1 / 60);
  assert.equal(p.speed, 0);
  assert.ok(p.x - at < .5, "no long slide after the finger lifts");
  near(p.moving, 0, .1);
});

test("the walk is the same at 60, 30 and uneven frames", () => {
  // Time in 180ths of a second, so that every screen's frames fall on whole counts.
  const plan = t => t < 216 ? push(1, 0) : t < 360 ? push(.3, -1, .6) : t < 468 ? still : t < 720 ? push(-1, .4) : push(0, -1, .4);
  const run = frames => {
    const p = R.newWalker(-6, 5.5, 0);
    for (let t = 0, i = 0; t < 900; i++) { const ticks = Math.min(frames[i % frames.length], 900 - t); R.walk(p, plan(t), ticks / 180); t += ticks; }
    return p;
  };
  const a = run([3]), b = run([6]), c = run([3, 4, 6, 2]);
  for (const [other, by] of [[b, .002], [c, .2]]) {
    near(other.x, a.x, by); near(other.z, a.z, by); near(other.heading, a.heading, by);
    near((other.phase - a.phase + 1.5) % 1 - .5, 0, by, "the legs are at the same place in their step");
  }
  assert.ok(Math.hypot(a.x + 6, a.z - 5.5) > .5, "and it went somewhere");
});

test("between two steps of the yard the picture is drawn in between", () => {
  const p = R.newWalker(-6, 5.5, Math.PI / 2);
  for (let i = 0; i < 40; i++) R.walk(p, push(1, 0), 1 / 60);
  R.walk(p, push(1, 0), R.WALK.step * 1.5);
  const d = R.drawn(p);
  assert.ok(d.x > p.fromX && d.x < p.x);
  near(d.x, (p.fromX + p.x) / 2, .002);
});

test("nothing can be walked into, and the water is out of reach", () => {
  assert.ok(R.YARD.north > R.YARD.quay + R.WALK.radius, "the yard ends before the quay's edge");
  assert.ok(R.YARD.south < R.YARD.wall - R.WALK.radius);
  let worst = Infinity;
  for (let sx = -12; sx <= 12; sx += 4) for (let sz = -6; sz <= 7; sz += 3.25) {
    const start = free({ x: sx, z: sz });
    for (let k = 0; k < 8; k++) {
      const p = R.newWalker(start.x, start.z, 0), way = push(Math.sin(k * Math.PI / 4 + .2), -Math.cos(k * Math.PI / 4 + .2));
      for (let i = 0; i < 200; i++) {
        R.walk(p, way, 1 / 60);
        worst = Math.min(worst, clearOf(p) - R.WALK.radius);
        assert.ok(p.x >= R.YARD.west && p.x <= R.YARD.east && p.z >= R.YARD.north && p.z <= R.YARD.south, "left the yard");
      }
    }
  }
  assert.ok(worst > -.02, "sank " + -worst + " into something");
});

test("a push into the hull at a slant slides along it", () => {
  const p = R.newWalker(-2, 4.5, 0);
  for (let i = 0; i < 120; i++) R.walk(p, push(.6, -1), 1 / 60);
  assert.ok(p.x > 1.5, "moved along the planking, to " + p.x);
  assert.ok(p.speed > 1.5, "still moving at " + p.speed);
  assert.ok(outside(p, R.footprint) >= R.WALK.radius - .02);
});

test("the ladder leans inside the room the hull keeps", () => {
  const top = R.hullPoint(R.ladder.along, .86, 1);
  assert.ok(outside({ x: R.ladder.x, z: top.z + R.ladder.out }, R.footprint) < R.WALK.radius - .15);
  // Walking east along the hull's near side meets nothing on the way.
  const p = R.newWalker(-5, 3.4, Math.PI / 2);
  for (let i = 0; i < 150; i++) R.walk(p, push(1, -.25), 1 / 60);
  assert.ok(p.x > 4, "got past the ladder to " + p.x);
});

test("the strip's arrow alone leads to every place from every corner", () => {
  const starts = [[-13, -6.8], [13, -6.8], [13, 7.9], [-13, 7.9], [0, 5], [0, -5.5], [-11.9, -4.4], [11, -3.6], [9.6, 7.9], [-9.1, 7.9], [-12.9, 1]];
  for (const spot of R.spots) for (const [x, z] of starts) {
    const start = free({ x, z }), p = R.newWalker(start.x, start.z, 0);
    let steps = 0;
    // Arrived is where the button shows: near the place and on its side of the boat.
    const shows = () => R.inSight(p, spot) && nearStep(null, [spot], p).near && Math.hypot(spot.x - p.x, spot.z - p.z) < NEAR - .6;
    while (!shows() && steps < 60 * 14) {
      const way = R.wayTo(p, spot.stand);
      R.walk(p, push(way.x - p.x, way.z - p.z), 1 / 60);
      steps++;
    }
    assert.ok(steps < 60 * 14, `no way to ${spot.id} from ${x}, ${z}: stopped at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});

test("the way round the boat is the shorter one and never through it", () => {
  const south = { x: 0, z: 5 }, north = { x: 0.5, z: -5 };
  assert.ok(R.wayTo(south, { x: 4, z: 6 }).direct);
  const round = R.wayTo(south, north);
  assert.equal(round.direct, false);
  assert.ok(round.distance > 10 && round.distance < 40);
  assert.ok(R.wayTo(round, north).distance < round.distance, "the first leg brings the place nearer");
  // From nearer the stern the way goes round the stern, from nearer the bow round the bow.
  assert.ok(R.wayTo({ x: -6, z: 5 }, { x: -6, z: -5 }).x < -6);
  assert.ok(R.wayTo({ x: 6, z: 5 }, { x: 6, z: -5 }).x > 6);
});

test("the legs keep a foot's ground at any mix of walk and jog", () => {
  assert.equal(R.jogShare(0), 0);
  assert.equal(R.jogShare(.9), 0);
  assert.equal(R.jogShare(9), 1);
  let last = -1;
  for (let v = 0; v <= 7; v += .25) { const s = R.jogShare(v); assert.ok(s >= last && s >= 0 && s <= 1); last = s; }
  assert.ok(R.jogShare(R.WALK.run) > .8, "the full push is a run");
  assert.ok(R.jogShare(R.WALK.run * .4) < .6, "the first step is nearer a walk");
  for (const share of [0, .3, .7, 1]) {
    const { duty, reach, period } = R.gaitAt(share);
    // Over the time one foot is down the body passes exactly the reach of that foot.
    near(duty / R.cyclesFor(share), reach, 1e-9);
    // Each clip is at its own landing when the mixed cycle lands, and at its own lift when it lifts.
    for (const clip of ["walk", "jog"]) {
      near(R.clipPhase(0, share, clip), R.GAIT.lead, 1e-9);
      near(R.clipPhase(duty, share, clip), R.GAIT.lead + R.GAIT[clip].duty, 1e-9);
      near(R.clipPhase(.5, share, clip), R.GAIT.lead + .5, 1e-9, "the other foot half a cycle on");
      near(R.clipPhase(.5 + duty, share, clip), (R.GAIT.lead + .5 + R.GAIT[clip].duty) % 1, 1e-9);
      let before = R.clipPhase(0, share, clip);
      for (let g = .01; g < .5; g += .01) { const now = R.clipPhase(g, share, clip); assert.ok(now > before, "the clip never runs back"); before = now; }
    }
    // The beat stays near the clips' own: neither a shuffle nor slow motion.
    const speed = [1, 2.08, 3.5, 5.2][[0, .3, .7, 1].indexOf(share)], mixed = R.jogShare(speed), beat = 1 / (speed * R.cyclesFor(mixed));
    assert.ok(beat > .85 && beat < 1.45, `a cycle of ${beat} s at ${speed}`);
    assert.ok(period >= R.GAIT.jog.period && period <= R.GAIT.walk.period);
  }
  // The walker turns its legs by the ground covered, not by the clock.
  const p = R.newWalker(-12, 6, Math.PI / 2);
  for (let i = 0; i < 90; i++) R.walk(p, push(1, 0), 1 / 60);
  const from = { x: p.x, phase: p.phase };
  R.walk(p, push(1, 0), 1 / 60);
  near((p.phase - from.phase + 1) % 1, (p.x - from.x) * R.cyclesFor(p.jog), 1e-6);
  const stopped = p.phase;
  p.vx = p.vz = 0;
  for (let i = 0; i < 30; i++) R.walk(p, still, 1 / 60);
  assert.equal(p.phase, stopped, "standing still, the legs do not turn");
});

test("both sides and both ends of the boat have work, each within reach of its button", () => {
  const sides = new Set(R.spots.filter(s => s.side).map(s => s.side));
  assert.deepEqual([...sides].sort(), [-1, 1]);
  assert.ok(R.spots.find(s => s.kind === "net").x < -6, "the net is at the stern");
  assert.ok(R.spots.some(s => s.kind === "barnacles" && s.x > 4), "shells near the bow");
  assert.deepEqual(R.spots.map(s => s.kind).sort(), ["barnacles", "barnacles", "barnacles", "hole", "hole", "net", "pile"]);
  for (const spot of R.spots) {
    const stand = free(spot.stand);
    near(stand.x, spot.stand.x, 1e-6, spot.id); near(stand.z, spot.stand.z, 1e-6, spot.id + " can be stood on");
    assert.ok(Math.hypot(spot.x - spot.stand.x, spot.z - spot.stand.z) < NEAR - .5, spot.id + " shows its button from where one stands");
    assert.ok(R.inSight(spot.stand, spot));
    if (spot.side) assert.ok(spot.y > .9 && spot.y < 3.2, spot.id + " is at a height the captain reaches: " + spot.y);
  }
});

test("a place behind the boat shows nothing until the captain walks round", () => {
  const south = { x: 1, z: 4.5 }, north = { x: 1, z: -4.5 };
  for (const spot of R.spots.filter(s => s.side)) {
    assert.equal(R.inSight(spot.side > 0 ? south : north, spot), true, spot.id);
    assert.equal(R.inSight(spot.side > 0 ? north : south, spot), false, spot.id);
  }
  const shown = R.openSpots(R.newWork()).filter(spot => R.inSight(south, spot));
  assert.ok(nearStep(null, shown, south).spot.side !== -1);
});

test("standing at a place that can be done, its button is the one that shows", () => {
  const states = [R.newWork(), { ...R.newWork(), carrying: true }, { ...R.newWork(), net: true, barnacles: [true, false, false] }];
  for (const work of states) for (const spot of R.openSpots(work).filter(s => R.offer(work, s).ready)) {
    assert.equal(R.meet(null, work, spot.stand).spot, spot);
    // Whatever place the captain was near on the way, the nearer one takes over.
    for (const other of R.openSpots(work)) {
      const got = R.meet({ spot: other, near: true, away: 1 }, work, spot.stand);
      assert.ok(got.near && R.offer(work, got.spot).ready, `${spot.id} after ${other.id}`);
      assert.equal(got.spot, spot, `${spot.id} after ${other.id}`);
    }
  }
  // No place is so near another that its work could be started from the other's ground.
  for (const a of R.spots) for (const b of R.spots) if (a !== b && R.inSight(a.stand, b))
    assert.ok(Math.hypot(b.x - a.stand.x, b.z - a.stand.z) > NEAR || R.offer(R.newWork(), a).ready !== R.offer(R.newWork(), b).ready, a.id + " and " + b.id);
  // A hole with no plank in the arms still says why, when nothing else is at hand.
  const hole = R.spots[1], by = { x: hole.stand.x + .6, z: hole.stand.z + .3 }, why = R.meet(null, R.newWork(), by);
  assert.equal(why.spot, hole);
  assert.equal(R.offer(R.newWork(), why.spot).tag, R.words.hole.need);
  // Walking off, the place is let go by chapter three's own distance.
  const held = R.meet(null, R.newWork(), R.spots[0].stand);
  assert.equal(R.meet(held, R.newWork(), { x: R.spots[0].x + LEAVE - .2, z: R.spots[0].z + .1 }).near, true);
  assert.equal(R.meet(held, R.newWork(), { x: R.spots[0].x + LEAVE + .3, z: R.spots[0].z + 3 }).spot === R.spots[0] &&
    R.meet(held, R.newWork(), { x: R.spots[0].x + LEAVE + .3, z: R.spots[0].z + 3 }).near, false);
});

test("the work can be done in any order, and a hole waits for its plank", () => {
  const [pile, hole0, hole1, b0, b1, b2, net] = R.spots, work = R.newWork();
  assert.deepEqual(R.offer(work, hole0), { ready: false, act: null, tag: R.words.hole.need });
  assert.equal(R.act(work, hole0), null, "no plank, no mending");
  assert.equal(R.act(work, net), "net");
  assert.equal(R.act(work, net), null, "once is enough");
  assert.equal(R.act(work, pile), "pile");
  assert.ok(work.carrying);
  assert.ok(!R.openSpots(work).includes(pile), "with a plank in the arms the pile is not offered");
  assert.deepEqual(R.offer(work, b1), { ready: false, act: null, tag: R.words.busy }, "the reason is said, not hidden");
  assert.equal(R.act(work, b1), null);
  assert.equal(R.act(work, hole1), "hole", "either hole takes the plank");
  assert.ok(!work.carrying);
  assert.equal(R.act(work, b2), "barnacles");
  assert.equal(R.act(work, b0), "barnacles");
  assert.equal(R.act(work, pile), "pile");
  assert.equal(R.act(work, hole0), "hole");
  assert.ok(!R.finished(work));
  assert.ok(!R.openSpots(work).includes(pile), "no hole left, no more planks");
  assert.equal(R.act(work, b1), "barnacles");
  assert.ok(R.finished(work));
  assert.deepEqual(R.openSpots(work), []);
  assert.equal(R.guideFor(work, { x: 0, z: 5 }), null);
});

test("the strip names the nearest thing that can be done now, and holds on to it", () => {
  const work = R.newWork(), at = { x: -9, z: 4.6 };
  const first = R.guideFor(work, at);
  assert.equal(first.icon, "spot");
  assert.ok(["pile", "net"].includes(first.spot.kind));
  // A step toward another place does not flip the strip; walking well away does.
  const other = R.spots.find(s => s.kind !== first.spot.kind && ["pile", "net"].includes(s.kind));
  const lean = { x: at.x + (other.stand.x - at.x) * .2, z: at.z + (other.stand.z - at.z) * .2 };
  assert.equal(R.guideFor(work, lean, first).spot, first.spot);
  assert.equal(R.guideFor(work, other.stand, first).spot, other);
  R.act(work, R.spots[0]);
  const carrying = R.guideFor(work, at);
  assert.equal(carrying.spot.kind, "hole");
  assert.equal(carrying.line, R.words.hole.line);
  assert.deepEqual(carrying.count, [0, 2]);
  assert.equal(carrying.left.length, 3);
  assert.ok(carrying.left[0].now && !carrying.left[1].now);
  const shells = R.guideFor(R.newWork(), { x: -2.5, z: 3.5 });
  assert.equal(shells.spot.kind, "barnacles");
  assert.deepEqual(shells.count, [0, 3]);
  assert.equal(shells.way.direct, true);
});

test("the boat is drawn thin only where it would hide the captain", () => {
  const work = R.newWork();
  assert.equal(R.seeThrough({ x: 2, z: 4.5 }, work), 0, "in front of it");
  assert.equal(R.seeThrough({ x: 2, z: -3.4 }, work), 1, "behind it");
  assert.equal(R.seeThrough({ x: 2, z: -7.1 }, { ...work, net: true }) < .05, true, "far behind, at the quay, the captain shows above it");
  assert.equal(R.seeThrough({ x: 12.5, z: -3 }, work), 0, "past the bow");
  assert.equal(R.seeThrough({ x: -10.3, z: .8 }, work), 1, "at the propeller, while the net is on it");
  assert.equal(R.seeThrough({ x: -10.3, z: 3.5 }, { ...work, net: true }), 0);
  for (const spot of R.spots.filter(s => s.side > 0)) assert.equal(R.seeThrough(spot.stand, work), 0, spot.id + " is worked at with the boat whole");
  for (let z = -7; z <= 7; z += .1) { const v = R.seeThrough({ x: 1, z }, work); assert.ok(v >= 0 && v <= 1); }
});

test("the same work fills chapter five's record without changing its shape", () => {
  const empty = R.shipRecord(R.newWork()), kept = normalizeFar({ ship: empty }).ship;
  assert.deepEqual(kept, empty, "chapter five reads it back as it was written");
  assert.deepEqual([empty.knots.length, empty.barnacles.length, empty.barnacles[0].length, typeof empty.anchor], [3, 5, 3, "number"]);
  assert.equal(shipDone(empty), false);
  const work = R.newWork();
  work.net = true; work.barnacles[1] = true; work.holes[0] = true;
  const part = R.shipRecord(work);
  assert.deepEqual(part.knots, [1, 1, 1]);
  assert.deepEqual(part.barnacles, [[0, 0, 0], [0, 0, 0], [1, 1, 1], [1, 1, 1], [0, 0, 0]]);
  assert.equal(part.anchor, .5);
  assert.deepEqual(normalizeFar({ ship: part }).ship, part);
  assert.equal(shipDone(part), false);
  work.barnacles.fill(true); work.holes.fill(true);
  assert.equal(shipDone(R.shipRecord(work)), true);
});

test("the words stay a child's own: short, one line, and never the words set aside", () => {
  const all = [];
  const gather = value => typeof value === "string" ? all.push(value) : Object.values(value).forEach(gather);
  gather(R.words);
  for (const text of all) {
    assert.ok(!/잡|친구|식구/u.test(text), text);
    assert.ok(text.length <= 24, text);
    assert.ok(!text.includes("\n"));
  }
  for (const kind of ["pile", "hole", "barnacles", "net"]) {
    assert.match(R.words[kind].line, /요$/u);
    assert.ok(R.words[kind].act.length <= 3, "the button's word fits under it");
  }
});

test("the trial page keeps nothing and stays apart from chapter five", async () => {
  const read = name => readFile(new URL("../site/studies/captain-dive/" + name, import.meta.url), "utf8");
  const [page, main, scene, captain, rules] = await Promise.all(["harbor-try.html", "harbor-try.mjs", "harbor-scene.mjs", "harbor-captain.mjs", "harbor-rules.mjs"].map(read));
  for (const source of [main, scene, captain, rules]) {
    assert.ok(!/localStorage|sessionStorage|indexedDB/u.test(source), "nothing is saved");
    assert.ok(!/from "\.\/far(?:-world|-turtle|-film)?\.mjs/u.test(source), "chapter five's own pages are not drawn in");
    for (const [, from] of source.matchAll(/from "(\.\/[^"]+)"/gu)) assert.match(from, /\?v=kid47$/u, from);
  }
  assert.ok(!/dash/iu.test(main + scene), "no dashed rings");
  for (const [, link] of page.matchAll(/(?:href|src)="([^"]+)"/gu)) assert.match(link, /\?v=kid47$/u, link);
  assert.match(main, /reef-guide-view\.mjs/u);
  assert.match(rules, /nearStep/u);
  assert.match(main, /faceSubject/u);
});
