// The animals of the weir, met by simulated hands: one that reads the animal, one that sees everything 0.9 seconds
// late, one that only taps, one that chases, one that flails and one that does nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid73";
import * as H from "../site/studies/captain-dive/yaeyama-habits.mjs?v=kid73";
import { walk, newWalker, WALK } from "../site/studies/captain-dive/harbor-rules.mjs?v=kid73";

const FULL = 1, SOFT = .42;
const weir = { depthAt: S.depthAt, shelves: S.wallShut }, floats = (was, p, level) => S.afloat(was, S.wadingOut(weir, p, level), level);
// Goes about as the page does, at any height of the water.
function goer(at, level = 0) {
  let walker = newWalker(at.x, at.z, at.heading ?? 0), floater = null;
  if (floats(false, walker, level)) floater = S.newFloater(at.x, at.z, 0, 0, 0, level);
  return {
    level,
    get at() { const p = floater ?? walker; return { x: p.x, z: p.z, speed: floater ? Math.hypot(p.driveX, p.driveZ) : Math.hypot(p.vx, p.vz) }; },
    get swimming() { return !!floater; },
    step(push, dt) {
      const d = push && Math.hypot(push.x, push.z), intent = d ? { mode: "walk", x: push.x / d, z: push.z / d, speed: push.speed ?? FULL } : { mode: "idle", x: 0, z: 0, speed: 0 };
      if (floater) {
        S.swim(floater, intent, dt, this.level);
        if (!floats(true, floater, this.level)) { walker = Object.assign(newWalker(floater.x, floater.z, floater.heading), { vx: floater.vx, vz: floater.vz }); floater = null; }
      } else {
        walk(walker, intent, dt, { clear: p => S.keepClear(p, this.level), run: WALK.run * (1 - .45 * Math.min(1, S.depthAt(walker.x, walker.z, this.level) / .9)) });
        if (floats(false, walker, this.level)) floater = S.newFloater(walker.x, walker.z, walker.heading, 0, 0, this.level);
      }
    },
  };
}
const DT = 1 / 60, LIMIT = 90;
// `scene()` gives { captain, step(dt) -> true when met, see() -> what a hand looks at }. `hand(seen, captain, t)` gives a push.
function play(scene, hand, delay = 0) {
  const s = scene(), seen = [];
  for (let i = 0; i < LIMIT / DT; i++) {
    seen.push(s.see());
    s.captain.step(hand(seen[Math.max(0, i - Math.round(delay / DT))], s.captain.at, i * DT), DT);
    if (s.step(DT)) return i * DT;
  }
  return LIMIT;
}
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const worst = list => Math.max(...list);
const toward = (at, p, speed = FULL) => ({ x: at.x - p.x, z: at.z - p.z, speed });
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const taps = (t, push) => t % .6 < .22 ? push : null;
const flail = seed => (seen, p, t) => { const a = S.seed(Math.floor(t / .5) * 7 + seed * 31) * Math.PI * 2; return { x: Math.sin(a), z: -Math.cos(a), speed: FULL }; };
const none = () => null;
function table(name, scenes, hands) {
  const times = {};
  for (const [hand, [make, delay = 0]] of Object.entries(hands)) times[hand] = scenes.map((scene, i) => play(scene, make(i), delay));
  console.log(name.padEnd(12), Object.entries(times).map(([hand, list]) => `${hand} ${middle(list).toFixed(1)}s (longest ${worst(list).toFixed(1)}s)`).join(" · "));
  return times;
}
// The order every scene must keep: reading is quickest, no way of not looking comes near it.
function fair(times, { read = 14, slow = 24 } = {}) {
  assert.ok(middle(times.read) < read, "a hand that reads: " + middle(times.read));
  for (const hand of ["read", "late", "tap"]) assert.ok(worst(times[hand]) < LIMIT, hand + " always gets there");
  for (const hand of ["late", "tap"]) assert.ok(middle(times[hand]) < slow, hand + " in fair time: " + middle(times[hand]));
  for (const hand of ["chase", "flail", "still"]) assert.ok(middle(times[hand]) > middle(times.read) * 1.5, `${hand} (${middle(times[hand])}) is no easier than reading (${middle(times.read)})`);
}
const starts = (list, make) => list.flatMap(at => [0, .9, 1.8, 2.7, 3.6].map(phase => () => make(at, phase)));

test("the goatfish: come near while it digs, stop while it looks", () => {
  const scenes = starts([{ x: -.8, z: 9.4 }, { x: 2.5, z: 10.9 }, { x: 5.6, z: 9.8 }], (at, phase) => {
    const captain = goer(at), goat = H.newGoat(S.POOL), ring = H.newRing();
    for (let t = 0; t < phase; t += DT) H.stepGoat(goat, { x: 20, z: 20, speed: 0 }, DT);
    return { captain, see: () => ({ ...goat }), step: dt => { H.stepGoat(goat, captain.at, dt); return H.stepRing(ring, H.goatNear(goat, captain.at), dt); } };
  });
  const read = () => (goat, p) => goat.mode === "dig" && gap(goat, p) > H.GOAT.near * .75 ? toward(goat, p) : null;
  fair(table("수염촉수", scenes, {
    read: [read], late: [read, .9],
    tap: [() => (goat, p, t) => gap(goat, p) > H.GOAT.near * .75 ? taps(t, toward(goat, p)) : null],
    chase: [() => (goat, p) => gap(goat, p) > .2 ? toward(goat, p) : { x: Math.sin(goat.heading), z: -Math.cos(goat.heading), speed: FULL }],
    flail: [flail], still: [() => none],
  }));
});
test("the porcupinefish: slowly, or wait until it is small again", () => {
  const scenes = starts([{ x: -2.4, z: 10.4 }, { x: -3.2, z: 12.6 }, { x: -6, z: 13.8 }], (at, phase) => {
    const captain = goer(at), puffer = H.newPuffer(S.PLACES.puffer), ring = H.newRing();
    for (let t = 0; t < phase; t += DT) H.stepPuffer(puffer, { x: 20, z: 20, speed: 0 }, DT);
    return { captain, see: () => ({ ...puffer }), step: dt => { H.stepPuffer(puffer, captain.at, dt); return H.stepRing(ring, H.pufferNear(puffer, captain.at), dt); } };
  });
  const read = () => (puffer, p) => gap(puffer, p) < H.PUFF.near * .8 || puffer.puffed ? null : toward(puffer, p, gap(puffer, p) > H.PUFF.see + .4 ? FULL : SOFT);
  const times = table("가시복", scenes, {
    read: [read], late: [read, .9],
    tap: [() => (puffer, p, t) => gap(puffer, p) > H.PUFF.near * .8 ? taps(t, toward(puffer, p)) : null],
    // Runs up to it and only then stands: that works too, after a wait.
    rush: [() => (puffer, p) => gap(puffer, p) > H.PUFF.near * .8 ? toward(puffer, p) : null],
    chase: [() => (puffer, p) => gap(puffer, p) > .2 ? toward(puffer, p) : { x: 1, z: .2, speed: FULL }],
    flail: [flail], still: [() => none],
  });
  fair(times);
  assert.ok(middle(times.rush) > middle(times.read), "running up to it costs a wait");
});
test("the blue star: stand by it", () => {
  const scenes = starts([{ x: 0, z: 7 }, { x: 2, z: 8 }], at => {
    const captain = goer(at), ring = H.newRing();
    return { captain, see: () => S.PLACES.star, step: dt => H.stepRing(ring, H.starNear(S.PLACES.star, captain.at), dt, H.STAR.seconds) };
  });
  const read = () => (star, p) => gap(star, p) > H.STAR.near * .8 ? toward(star, p) : null;
  const times = table("불가사리", scenes, { read: [read], late: [read, .9], tap: [() => (star, p, t) => gap(star, p) > H.STAR.near * .8 ? taps(t, toward(star, p)) : null], still: [() => none] });
  assert.ok(worst(times.read) < 8 && worst(times.late) < 10 && worst(times.tap) < 20 && worst(times.still) === LIMIT);
});
const nearest = (list, p) => list.reduce((a, b) => gap(b.home, p) < gap(a.home, p) ? b : a);
test("the all-blue damselfish: stop beside its rubble and let it come out", () => {
  const scenes = starts([S.STARTS.blue, { x: 1.3, z: -3.2 }], (at, phase) => {
    const captain = goer(at), fish = S.NOOKS.map(H.newNook), ring = H.newRing();
    for (let t = 0; t < phase; t += DT) for (const f of fish) H.stepNook(f, { x: 20, z: 20, speed: 0 }, DT);
    return { captain, see: () => ({ ...nearest(fish, captain.at) }), step: dt => { for (const f of fish) H.stepNook(f, captain.at, dt); return H.stepRing(ring, fish.some(f => H.nookNear(f, captain.at)), dt); } };
  });
  const read = () => (f, p) => gap(f.home, p) > 1.55 ? toward(f.home, p) : null;
  fair(table("파랑점자돔", scenes, {
    read: [read], late: [read, .9], tap: [() => (f, p, t) => gap(f.home, p) > 1.55 ? taps(t, toward(f.home, p)) : null],
    chase: [() => (f, p) => gap(f, p) > .2 ? toward(f, p) : { x: 1, z: 0, speed: FULL }], flail: [flail], still: [() => none],
  }));
});
test("the green turtle: chased it goes away, waited for it passes by", () => {
  const scenes = starts([S.STARTS.turtle, { x: 3.4, z: -.2 }], (at, phase) => {
    const captain = goer(at), turtle = H.newTurtleLane(-8.5);
    let held = 0;
    for (let t = 0; t < phase * 2; t += DT) H.stepTurtleLane(turtle, { x: 0, z: 30, speed: 0 }, DT);
    return { captain, see: () => ({ x: turtle.x, z: turtle.z }), step: dt => { H.stepTurtleLane(turtle, captain.at, dt); held = H.turtleNear(turtle, captain.at) ? held + dt : 0; return held > .75; } };
  });
  const spot = S.PLACES.turtle, read = () => (t, p) => gap(t, p) > H.TURTLE.push + .3 && gap(spot, p) > .5 ? toward(spot, p) : null;
  const times = table("거북", scenes, {
    read: [read], late: [read, .9], tap: [() => (t, p, time) => gap(spot, p) > .9 ? taps(time, toward(spot, p)) : null],
    chase: [() => (t, p) => toward(t, p)], flail: [flail], still: [() => none],
  });
  assert.ok(middle(times.read) < 14 && worst(times.late) < 40 && worst(times.tap) < 40);
  assert.ok(middle(times.chase) > middle(times.read) * 2, "chasing never brings it near");
  assert.ok(middle(times.flail) > middle(times.read) && middle(times.still) > middle(times.read) * 1.5, "from where the scene opens it has to be gone to");
  // It never swims into him.
  const captain = goer({ x: .4, z: -4.9 }), turtle = H.newTurtleLane(-6);
  let least = 9;
  for (let t = 0; t < 60; t += DT) { captain.step(null, DT); H.stepTurtleLane(turtle, captain.at, DT); least = Math.min(least, gap(turtle, captain.at)); }
  assert.ok(least > 1.9, "it passes at " + least.toFixed(2));
});
test("the evening shoal: stand still, then lift the bowl when it is over it", () => {
  // A hand here has two things to do: whether to move, and when to lift.
  function evening(hand, delay = 0, phase = 0) {
    const captain = goer(S.PLACES.tide, S.TIDE.evening), shoal = H.newShoal({ x: 4.7, z: 3.5 }), bowl = { x: S.PLACES.tide.x + .95, z: S.PLACES.tide.z - .25 }, seen = [];
    const haul = H.newHaul();
    for (let i = 0; i < LIMIT / DT; i++) {
      const t = i * DT;
      seen.push(H.shoalOver(shoal));
      const { push, pull, tap } = hand(seen[Math.max(0, i - Math.round(delay / DT))], captain.at, t + phase, haul);
      captain.step(push, DT);
      H.stepShoal(shoal, captain.at, bowl, true, DT);
      if (pull && H.drag(haul, pull) || tap && H.tapHaul(haul)) { if (H.liftBowl(shoal)) return t; haul.pulled = 0; }
      H.restHaul(haul, DT);
    }
    return LIMIT;
  }
  const phases = [0, .7, 1.4, 2.1, 2.8];
  const run = (hand, delay) => phases.map(phase => { let since = 0; return evening((over, p, t, haul) => hand(over, p, t, haul, { add: dt => since += dt, clear: () => since = 0, get since() { return since; } }), delay, phase); });
  // Drawing the bowl up takes a little less than half a second.
  const read = (over, p, t, haul, s) => { if (over) s.add(DT); else s.clear(); return { pull: s.since * 170 }; };
  const times = {
    read: run(read), late: run(read, .9),
    tap: run((over, p, t) => ({ tap: over && t % .45 < DT })),
    flail: run((over, p, t, haul, s) => { s.add(DT); if (s.since > .9) s.clear(); return { push: flail(3)(null, p, t), pull: s.since * 170 }; }),
    snatch: run((over, p, t, haul, s) => { s.add(DT); if (s.since > 1.3) s.clear(); return { pull: s.since * 170 }; }),
    still: run(() => ({})),
  };
  console.log("저녁 떼".padEnd(12), Object.entries(times).map(([hand, list]) => `${hand} ${middle(list).toFixed(1)}s (longest ${worst(list).toFixed(1)}s)`).join(" · "));
  assert.ok(worst(times.read) < 14 && worst(times.late) < 20 && worst(times.tap) < 25);
  for (const hand of ["flail", "snatch", "still"]) assert.ok(middle(times[hand]) > middle(times.read) * 1.5, hand + " " + middle(times[hand]));
});
test("a fish let go after measuring lies a span clear of his feet and stays so while he stands there, in its own water", () => {
  const seen = { goat: 0, puffer: 0 }, least = { goat: 9, puffer: 9 };
  for (let phase = 0; phase < 9; phase += .7) for (let a = 0; a < 6.28; a += .4) for (const far of [.7, .95, 1.25]) {
    const goat = H.newGoat(S.POOL), puffer = H.newPuffer(S.PLACES.puffer), nobody = { x: 20, z: 20, speed: 0 };
    for (let t = 0; t < phase; t += DT) { H.stepGoat(goat, nobody, DT); H.stepPuffer(puffer, nobody, DT); }
    for (const [id, fish, let_, step] of [["goat", goat, H.letGoat, H.stepGoat], ["puffer", puffer, (f, c) => H.letPuffer(f, c, S.depthAt), H.stepPuffer]]) {
      const him = { x: fish.x + Math.cos(a) * far, z: fish.z + Math.sin(a) * far, speed: 0 };
      let_(fish, him);
      const first = gap(fish, him);
      least[id] = Math.min(least[id], first);
      for (let t = 0; t < 25; t += DT) {
        const { x, z } = fish;
        step(fish, him, DT);
        assert.ok(gap(fish, him) > first - .06, `${id} comes back to ${gap(fish, him).toFixed(2)} after ${t.toFixed(1)} s`);
        assert.ok(Math.hypot(fish.x - x, fish.z - z) < H.GOAT.flee * DT + 1e-6, "no jump");
      }
      assert.ok(S.depthAt(fish.x, fish.z) > (id === "goat" ? 1.1 : .45), `${id} in ${S.depthAt(fish.x, fish.z).toFixed(2)} of water`);
      seen[id]++;
    }
    // Once he walks on it lives as before.
    H.stepGoat(goat, { x: goat.x + 3, z: goat.z, speed: 3 }, DT);
    assert.equal(goat.loose, false);
  }
  assert.ok(seen.goat > 500 && seen.puffer > 500);
  assert.ok(least.goat > H.LOOSE - .01 && least.puffer > 1.05, `let go ${least.goat.toFixed(2)} and ${least.puffer.toFixed(2)} from him`);
});
test("no animal leaves its own water, and none stays out of reach for ever", () => {
  const goat = H.newGoat(S.POOL), puffer = H.newPuffer(S.PLACES.puffer), fish = S.NOOKS.map(H.newNook);
  for (let i = 0; i < 60 * 240; i++) {
    const a = S.seed(Math.floor(i / 25)) * 6.28, c = { x: goat.x + Math.cos(a) * 1.5, z: goat.z + Math.sin(a) * 1.5, speed: 3 };
    H.stepGoat(goat, c, DT);
    H.stepPuffer(puffer, { x: puffer.x + 1, z: puffer.z, speed: i % 700 < 300 ? 4 : 0 }, DT);
    for (const f of fish) H.stepNook(f, { x: f.home.x + 1.6, z: f.home.z, speed: i % 500 < 200 ? 3 : 0 }, DT);
    assert.ok(S.depthAt(goat.x, goat.z) > 1.1, "the goatfish keeps to the deep of the pool");
    assert.ok(S.depthAt(puffer.x, puffer.z) > .45, "the porcupinefish keeps to its hollow");
  }
  for (const f of fish) {
    // Somewhere beside its rubble there is room for him.
    let room = 0;
    for (let a = 0; a < 6.28; a += .2) for (const r of [1.4, 1.7, 2]) { const p = { x: f.home.x + Math.cos(a) * r, z: f.home.z + Math.sin(a) * r }; if (!S.keepClear(p)) room++; }
    assert.ok(room > 4, `a place to stand by the rubble at ${f.home.x},${f.home.z}: ${room}`);
  }
});
