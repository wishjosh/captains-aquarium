// The animals of chapter two, met by simulated hands at high water: one that reads the animal, one that sees everything
// 0.9 seconds late, one that only taps, one that chases, one that flails and one that does nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid59";
import * as Sea from "../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid59";
import * as H from "../site/studies/captain-dive/yaeyama2-habits.mjs?v=kid59";
import { newRing, stepRing } from "../site/studies/captain-dive/yaeyama-habits.mjs?v=kid59";

const LEVEL = S.TIDE.full, DT = 1 / 60, LIMIT = 90, FULL = 1, SOFT = .4;
function goer(at) {
  const p = S.newFloater(at.x, at.z, at.heading ?? 0, 0, 0, LEVEL);
  return {
    get at() { return { x: p.x, z: p.z, speed: Math.hypot(p.driveX, p.driveZ), heading: p.heading }; },
    step(push, dt) { const d = push && Math.hypot(push.x, push.z); S.swim(p, d ? { mode: "walk", x: push.x / d, z: push.z / d, speed: push.speed ?? FULL } : { mode: "idle", x: 0, z: 0, speed: 0 }, dt, LEVEL); },
  };
}
function play(scene, hand, delay = 0) {
  const s = scene(), seen = [], late = Math.round(delay / DT);
  for (let i = 0; i < LIMIT / DT; i++) {
    seen.push(s.see());
    const does = hand(seen[Math.max(0, i - late)], s.captain.at, i * DT);
    s.captain.step(does, DT);
    if (s.step(DT, does)) return i * DT;
  }
  return LIMIT;
}
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], worst = list => Math.max(...list);
const toward = (at, p, speed = FULL) => ({ x: at.x - p.x, z: at.z - p.z, speed }), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Round a coral that is in the way the thumb is bent a little to one side, as a child does who sees he is stuck.
function goes(speed = FULL) {
  let last = null, still = 0, bend = 0, side = 1;
  return (to, p, pace = speed) => {
    still = last && gap(last, p) < .012 ? still + DT : 0;
    last = { ...p };
    if (still > .3) { bend = .8; still = 0; side = -side; }
    bend = Math.max(0, bend - DT);
    const v = toward(to, p, pace), a = bend > 0 ? 1.15 * side : 0, c = Math.cos(a), s = Math.sin(a);
    return { x: v.x * c - v.z * s, z: v.x * s + v.z * c, speed: pace };
  };
}
const taps = (t, push) => t % .6 < .24 ? push : null;
const flail = salt => (seen, p, t) => { const a = S.seed(Math.floor(t / .5) * 7 + salt * 31) * Math.PI * 2; return { x: Math.sin(a), z: -Math.cos(a), speed: FULL }; };
const none = () => null;
function table(name, scenes, hands) {
  const times = {};
  for (const [hand, [make, delay = 0]] of Object.entries(hands)) times[hand] = scenes.map((scene, i) => play(scene, make(i), delay));
  console.log(name.padEnd(10), Object.entries(times).map(([hand, list]) => `${hand} ${middle(list).toFixed(1)}s (longest ${worst(list).toFixed(1)}s)`).join(" · "));
  return times;
}
function fair(times, { read = 14, slow = 25 } = {}) {
  assert.ok(middle(times.read) < read, "a hand that reads: " + middle(times.read));
  for (const hand of ["read", "late", "tap"].filter(hand => times[hand])) { assert.ok(worst(times[hand]) < LIMIT, hand + " always gets there"); assert.ok(middle(times[hand]) < slow, hand + " in fair time: " + middle(times[hand])); }
  for (const hand of ["chase", "flail", "still"]) assert.ok(middle(times[hand]) > middle(times.read) * 1.5, `${hand} (${middle(times[hand])}) is no easier than reading (${middle(times.read)})`);
}
const starts = (list, make) => list.flatMap(at => [0, 1.1, 2.3, 3.7, 5.2].map(phase => () => make(at, phase)));
const nobody = { x: 0, z: 40, speed: 0, heading: 0 };

test("the two moorish idols: swim beside them, the way they go", () => {
  const scenes = starts([Sea.POSTS2.thicket, { x: -3.6, z: 1.4 }, { x: .6, z: -2.4 }], (at, phase) => {
    const captain = goer(at), idols = H.newIdols(phase * 1.3), ring = newRing();
    H.stepIdols(idols, nobody, DT);
    return { captain, see: () => ({ ...idols }), step: dt => { H.stepIdols(idols, captain.at, dt); return stepRing(ring, H.idolsNear(idols, captain.at), dt, H.IDOL.seconds); } };
  });
  // To a place at their side, on the open sand, a little ahead of them; there the way they go.
  const read = () => { const go = goes(); return (i, p) => {
    const sin = Math.sin(i.heading), cos = -Math.cos(i.heading), side = [1, -1].map(k => ({ x: i.x - cos * k * 1.35 + sin * .35, z: i.z + sin * k * 1.35 + cos * .35 })).sort((a, b) => b.z - a.z)[0];
    return gap(side, p) > .8 ? go(side, p) : { x: sin * 2 + (side.x - p.x), z: cos * 2 + (side.z - p.z), speed: .75 };
  }; };
  fair(table("깃대돔", scenes, {
    read: [read], late: [read, .9], tap: [() => { const hand = read(); return (i, p, t) => { const v = hand(i, p, t); return t % .6 < .42 ? v : null; }; }],
    chase: [() => { const go = goes(); return (i, p) => go(i, p); }], flail: [flail], still: [() => none],
  }));
});
test("the butterflyfish: be at the next place before it", () => {
  const scenes = starts([Sea.POSTS2.thicket, { x: -3.6, z: 1.4 }, { x: 2.6, z: -1.2 }], (at, phase) => {
    const captain = goer(at), fish = H.newButterfly(0), ring = newRing();
    for (let t = 0; t < phase * 2; t += DT) H.stepButterfly(fish, nobody, DT);
    return { captain, see: () => ({ ...fish, next: Sea.PECKS[H.nextPeck(fish)] }), step: dt => { H.stepButterfly(fish, captain.at, dt); return stepRing(ring, H.butterflyNear(fish, captain.at), dt, H.PECK.seconds); } };
  });
  // Goes to the place that glitters, and stays there until the fish has come.
  const read = (near = .5) => { let goal = null; const go = goes(); return (f, p) => { if (!goal || gap(goal, p) > near + .4 && f.mode === "peck") goal = f.next; return gap(goal, p) > near ? go(goal, p) : null; }; };
  fair(table("나비고기", scenes, {
    read: [() => read()], late: [() => read(), .9], tap: [() => { const hand = read(.8); return (f, p, t) => taps(t, hand(f, p)); }],
    chase: [() => { const go = goes(); return (f, p) => go(f, p); }], flail: [flail], still: [() => none],
  }), { slow: 30 });
});
test("the cleaner wrasse: stand where the guest was", () => {
  const scenes = starts([{ x: .2, z: -4.2 }, { x: -2.4, z: -6.4 }, Sea.POSTS2.thicket], (at, phase) => {
    const captain = goer(at), fish = H.newCleaner(), ring = newRing();
    for (let t = 0; t < phase * 2; t += DT) H.stepCleaner(fish, nobody, DT);
    return { captain, see: () => ({ x: fish.x, z: fish.z, guest: H.guestThere(fish), hidden: fish.hidden }), step: dt => { H.stepCleaner(fish, captain.at, dt); return stepRing(ring, H.cleanerNear(fish, captain.at), dt, H.CLEAN.seconds); } };
  });
  const read = () => { const go = goes(); return (f, p) => { const d = gap(Sea.STATION, p); return f.guest && d < H.CLEAN.see + .5 || d < .8 ? null : go(Sea.STATION, p, d > H.CLEAN.see + .3 ? FULL : SOFT); }; };
  fair(table("청소놀래기", scenes, {
    read: [read], late: [read, .9], tap: [() => { const go = goes(); return (f, p, t) => gap(Sea.STATION, p) > .8 ? taps(t, go(Sea.STATION, p)) : null; }],
    // Straight there and then still: that works too, after a wait.
    rush: [() => { const go = goes(); return (f, p) => gap(Sea.STATION, p) > .8 ? go(Sea.STATION, p) : null; }],
    chase: [() => { const go = goes(); return (f, p) => gap(f, p) > .25 ? go(f, p) : { x: 1, z: 0, speed: FULL }; }], flail: [flail], still: [() => none],
  }));
});
for (const id of ["clarkii", "ocellaris"]) test("the anemonefish " + id + ": keep out of the circle, wait, and take the picture", () => {
  const home = Sea.ANEMONES[id], around = id === "clarkii" ? [Sea.STARTS2.anemone, { x: .4, z: -4.4 }, { x: -2.6, z: -9.6 }] : [{ x: 3.8, z: 4.6 }, { x: .4, z: 9.6 }, { x: 5.2, z: 12.6 }];
  const FOCUS = .56;
  const scenes = starts(around, (at, phase) => {
    const captain = goer(at), fish = H.newHostFish(id);
    let held = 0;
    for (let t = 0; t < phase; t += DT) H.stepHostFish(fish, nobody, DT);
    return { captain, see: () => ({ ready: H.hostReady(fish, captain.at), focused: held > FOCUS, x: fish.x, z: fish.z }), step: (dt, does) => {
      const ready = H.hostReady(fish, captain.at);
      // The camera is there while the fish looks out. It is held, it glitters, and then the hand lets go.
      if (does?.press && (held || ready)) held += dt;
      else { if (held > FOCUS && ready && does?.release) return true; held = 0; }
      if (!ready && held) held = 0;
      H.stepHostFish(fish, captain.at, dt, held > 0);
      return false;
    } };
  });
  const shot = (go, off) => { let let_ = 0; return (f, p, t) => { const d = gap(home, p); if (d > off) return go(home, p); if (d < H.HOST.ring + .08) return go({ x: 2 * p.x - home.x, z: 2 * p.z - home.z }, p, SOFT); if (let_ > 0) { let_ -= DT; return { x: 0, z: 0, release: true }; } if (f.focused) { let_ = .2; return { x: 0, z: 0, release: true }; } return { x: 0, z: 0, press: f.ready }; }; };
  const times = table(id, scenes, {
    read: [() => shot(goes(), 3.1)], late: [() => shot(goes(), 3.6), .9], tap: [() => { const hand = shot(goes(), 3.1); return (f, p, t) => { const v = hand(f, p, t); return v.x || v.z ? taps(t, v) : v; }; }],
    chase: [() => { const go = goes(); return (f, p, t) => gap(f, p) > .3 ? { ...go(f, p), press: t % 1.4 < 1, release: true } : { x: 0, z: 0, press: t % 1.4 < 1, release: true }; }],
    flail: [i => { const hand = flail(i); return (f, p, t) => ({ ...hand(f, p, t), press: t % 1.4 < 1, release: true }); }], still: [() => none],
  });
  fair(times);
});
test("chased, each fish keeps out of reach; left alone, each keeps to its own water and its own anemone", () => {
  const idols = H.newIdols(), fly = H.newButterfly(), clean = H.newCleaner(), hosts = ["clarkii", "ocellaris"].map(H.newHostFish);
  for (let i = 0; i < 60 * 180; i++) {
    const a = S.seed(Math.floor(i / 40)) * 6.28, by = p => ({ x: p.x + 1.4 * Math.cos(a), z: p.z + 1.4 * Math.sin(a), speed: 3, heading: a });
    H.stepIdols(idols, by(idols), DT);
    H.stepButterfly(fly, by(fly), DT);
    H.stepCleaner(clean, by(clean), DT);
    for (const h of hosts) { H.stepHostFish(h, by(h), DT); assert.ok(gap(h, h.home) < 1.7, h.id + " stays by its anemone"); }
    for (const p of [idols, fly, clean]) assert.ok(S.depthAt(p.x, p.z, LEVEL) > 1.2 && Number.isFinite(p.heading), "in the water");
    assert.ok(gap(clean, Sea.STATION) < 2.2, "the cleaner keeps its place");
  }
  const [bars, hides] = hosts, inside = h => ({ x: h.home.x + 1.3, z: h.home.z, speed: 0, heading: 0 });
  for (let i = 0; i < 90; i++) for (const h of hosts) H.stepHostFish(h, inside(h), DT);
  assert.ok(gap(bars, inside(bars)) < gap(bars.home, inside(bars)), "the one with the yellow tail comes forward");
  assert.ok(gap(hides, hides.home) < .5 && hides.out < .1, "the orange one goes down among the tentacles");
});
test("there is room to stand by each place, and beyond the circle of each anemone", () => {
  const room = (p, near, far) => { let n = 0; for (let a = 0; a < 6.28; a += .2) for (let r = near; r <= far; r += .3) { const at = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; if (!S.keepClear(at, LEVEL)) n++; } return n; };
  for (const p of [...Sea.PECKS, Sea.STATION]) { assert.equal(S.blocked(p.x, p.z, S.BODY - .05, LEVEL), null, JSON.stringify(p)); assert.ok(room(p, 0, 1) > 40, JSON.stringify(p) + room(p, 0, 1)); }
  for (const id in Sea.ANEMONES) { const p = Sea.ANEMONES[id]; assert.equal(S.blocked(p.x, p.z, .3, LEVEL), null, id); assert.ok(room(p, 2.1, 3.6) > 50, id + room(p, 2.1, 3.6)); }
});

test("while the butterflyfish is beside him its place is where it is, and else where it goes next", () => {
  const fish = H.newButterfly(0), here = Sea.PECKS[0], next = Sea.PECKS[1];
  assert.deepEqual(H.butterflySpot(fish, { x: here.x, z: here.z, speed: 0 }), here);
  // Also while he is still slowing down.
  assert.deepEqual(H.butterflySpot(fish, { x: here.x, z: here.z, speed: 2 }), here);
  assert.deepEqual(H.butterflySpot(fish, { x: next.x, z: next.z, speed: 0 }), next);
});
