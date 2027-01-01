// Spring's school of anchovy driven into the stone weir: the rules alone, with hands that steer a simple captain.
// Reading the currents still pays off. A hand that follows the school can also finish, while idle
// input makes no progress and erratic passes usually take much longer.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { slideView, VIEW,
  MEL, WEIR, MOUTH, INSIDE, START, FIELD, CURRENTS, weirStones, flowAt, keepOutOfWeir, newDrive, calmPace, stepDrive,
  STAND, standFrom, wayFrom, melWords,
} from "../site/studies/captain-dive/reef-meldrive.mjs";
import { duelEntries, SPEED, SHORE, BRAKE } from "../site/studies/captain-dive/reef-motion.mjs";
import { BUOYS, HOME } from "../site/studies/captain-dive/reef-buoys.mjs";
import { rocks, zAt } from "../site/studies/captain-dive/reef-sea.mjs";
import { STICK_RANGE } from "../site/studies/captain-dive/reef-controls.mjs";
import { AIM } from "../site/studies/captain-dive/reef-aim.mjs";
import { seasonOf } from "../site/studies/captain-dive/reef-season.mjs";

const FULL = SPEED.water * SPEED.factor, RIM = STICK_RANGE, SWIM = AIM.swim * STICK_RANGE;
const source = name => fs.readFileSync(new URL("../site/studies/captain-dive/" + name, import.meta.url), "utf8");

// A captain who answers the stick roughly as the dive's does: no swim under 22 px, full speed at the rim,
// no nearer the beach than the dive lets him, and never through the weir.
const newCaptain = (x, z) => ({ x, z, vx: 0, vz: 0, pace: 0 });
function moveCaptain(c, sx, sz, dt) {
  const len = Math.hypot(sx, sz), pace = len < SWIM ? 0 : Math.min(1, len / RIM);
  const wx = len ? sx / len * FULL * pace : 0, wz = len ? sz / len * FULL * pace : 0, k = 1 - Math.exp(-10.8 * dt);
  c.vx += (wx - c.vx) * k;
  c.vz += (wz - c.vz) * k;
  c.pace = pace;
  c.x = Math.max(-33, Math.min(33, c.x + c.vx * dt));
  c.z = Math.min(SHORE.end, c.z + c.vz * dt);
  keepOutOfWeir(c);
}
let rnd = 1;
const random = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296; };

// Where a herder stands and how he pushes: behind the group, on the far side from where it should go.
// `naive`: reads no current and always pushes straight for the front of the mouth.
function herd(state, c, px, naive = false) {
  const out = state.fish.filter(f => !f.in);
  if (!out.length || state.gather) return [0, 0];
  const groups = [...new Set(out.map(f => f.group))].filter(Boolean).sort((a, b) => b.count - a.count), main = groups[0];
  if (!main) return [0, 0];
  const stray = groups.slice(1).find(g => g.count >= 4 && Math.hypot(g.x - main.x, g.z - main.z) > 4.5);
  const g = stray ?? main, gd = 21 - g.z, D = (x, d) => ({ x, z: zAt(d) });
  const front = (g.x - MOUTH.x) * MOUTH.nx + (g.z - MOUTH.z) * MOUTH.nz;
  const before = front > 1 && Math.abs(g.x - MOUTH.x) < 2.2 ? INSIDE : D(MOUTH.x, 21 - MOUTH.z + 2.5);
  // Low across the first current, up to the front of the mouth, then in. A group carried off is brought back down first.
  const dest = stray ? main : naive ? before
    : gd > 10.6 && g.x < -3.8 ? D(g.x + 1.6, 7) : g.x < -3.6 ? D(-1.9, 6.6) : g.x < 1.8 ? D(3.2, 8.8) : before;
  const dx = dest.x - g.x, dz = dest.z - g.z, d = Math.hypot(dx, dz) || 1, stand = 3.3;
  const P = { x: g.x - dx / d * stand, z: Math.min(15.9, g.z - dz / d * stand) };
  const ac = Math.atan2(c.z - g.z, c.x - g.x), ap = Math.atan2(P.z - g.z, P.x - g.x), diff = Math.atan2(Math.sin(ap - ac), Math.cos(ap - ac));
  const far = Math.hypot(c.x - g.x, c.z - g.z), nearest = Math.min(...out.map(f => Math.hypot(f.x - c.x, f.z - c.z)));
  let tx, tz;
  // Round the group at a distance, never across the beach side where the captain cannot swim; then in behind it.
  if (Math.abs(diff) > .8 && far < 7.5) {
    let turn = Math.sign(diff);
    if (g.z + 5.4 * Math.sin(ac + turn * .7) > 15.9) turn = -turn;
    const a = ac + turn * .7;
    tx = g.x + 5.4 * Math.cos(a);
    tz = g.z + 5.4 * Math.sin(a);
  } else if (far > 4.4 || Math.abs(diff) > .25) { tx = P.x; tz = P.z; } else { tx = g.x; tz = g.z; }
  // The home buoy's ring takes the captain up: he swims round it, as a child who sees the ring does.
  const bx = tx - HOME.x, bz = tz - HOME.z, b = Math.hypot(bx, bz);
  if (b < 2.4) { tx = HOME.x + bx / (b || 1) * 2.4; tz = HOME.z + bz / (b || 1) * 2.4; }
  const cx = c.x - HOME.x, cz = c.z - HOME.z, cb = Math.hypot(cx, cz);
  if (cb < 2.6 && (tx - c.x) * -cx + (tz - c.z) * -cz > 0) {
    const s = Math.sign(cx * (tz - c.z) - cz * (tx - c.x)) || 1;
    tx = c.x - cz / cb * s * 3 + cx / cb;
    tz = c.z + cx / cb * s * 3 + cz / cb;
  }
  const push = nearest < 4.2 ? px.near : px.far, ex = tx - c.x, ez = tz - c.z, e = Math.hypot(ex, ez) || 1;
  return e < .25 ? [0, 0] : [ex / e * push, ez / e * push];
}
const chase = (s, c, px) => {
  const dx = s.main.x - c.x, dz = s.main.z - c.z, d = Math.hypot(dx, dz);
  return d < .3 ? [0, 0] : [dx / d * px, dz / d * px];
};
const hands = {
  // Gentle beside the school, quick on the way round.
  good: () => ({ stick: (s, c) => herd(s, c, { far: RIM, near: 33 }) }),
  straight: () => ({ stick: (s, c) => herd(s, c, { far: RIM, near: 33 }, true) }),
  // Late by .4 s, an aim that wavers, and a thumb that now and then goes to the rim.
  clumsy: () => {
    const queue = [];
    let t = 0, last = [0, 0];
    return { stick(s, c, dt) {
      t += dt;
      const [x, z] = herd(s, c, { far: RIM, near: Math.floor(t / .9) % 4 === 3 ? RIM : 35 });
      const a = .45 * Math.sin(t * 2.3) + .3 * (random() - .5), co = Math.cos(a), si = Math.sin(a);
      queue.push([t + .4, x * co - z * si, x * si + z * co]);
      while (queue.length && queue[0][0] <= t) last = queue.shift().slice(1);
      return last;
    } };
  },
  // Always at the rim.
  full: () => ({ stick: (s, c) => herd(s, c, { far: RIM, near: RIM }) }),
  chaseFast: () => ({ stick: (s, c) => chase(s, c, RIM) }),
  chaseSoft: () => ({ stick: (s, c) => chase(s, c, 33) }),
  learns: () => {
    const late = hands.clumsy();
    let age = 0;
    return { stick(s, c, dt) {
      age += dt;
      return age < 12 ? chase(s, c, RIM) : late.stick(s, c, dt);
    } };
  },
  idle: () => ({ stick: () => [0, 0] }),
  // Pushes anywhere at all, a new way every .7 s.
  random: () => {
    let t = 0, a = 0, next = 0;
    return { stick(s, c, dt) { t += dt; if (t >= next) { next = t + .7; a = random() * Math.PI * 2; } return [RIM * Math.cos(a), RIM * Math.sin(a)]; } };
  },
  // The same, but he stays beside the school: he swims to it whenever it is more than 5 m off.
  wild: () => {
    let t = 0, a = 0, next = 0;
    return { stick(s, c, dt) {
      t += dt;
      const dx = s.main.x - c.x, dz = s.main.z - c.z, d = Math.hypot(dx, dz) || 1;
      if (d > 5) { next = t; return [RIM * dx / d, RIM * dz / d]; }
      if (t >= next) { next = t + .7; a = random() * Math.PI * 2; }
      return [RIM * Math.cos(a), RIM * Math.sin(a)];
    } };
  },
};
// From the home buoy, where the dive begins. `each(state, captain)` sees every step.
function play(name, { seconds = 150, hz = 60, seed = 7, start = HOME, each } = {}) {
  rnd = seed;
  const state = newDrive(), c = newCaptain(start.x, start.z), hand = hands[name](), dt = 1 / hz;
  let t = 0, done = null;
  while (t < seconds) {
    moveCaptain(c, ...hand.stick(state, c, dt), dt);
    stepDrive(state, c, dt);
    t += dt;
    each?.(state, c);
    if (state.phase === "in") { done = t; break; }
  }
  return { done, inside: state.inside, parts: state.parts, leaks: state.leaks, misses: state.misses, state };
}
const radius = f => Math.hypot(f.x - WEIR.x, WEIR.z - f.z);
const angle = f => Math.atan2(WEIR.z - f.z, f.x - WEIR.x);

test("the play is laid on the open sand, clear of the fish that live to either side, the boat and the buoy", () => {
  // The school waits, and is driven, more than a follow's reach from every fish's home.
  for (const e of duelEntries) {
    assert.ok(Math.hypot(e.x - START.x, e.z - START.z) > 5.4, `start is clear of the home at ${e.x}, ${e.z}`);
    assert.ok(Math.hypot(e.x - WEIR.x, e.z - WEIR.z) > WEIR.radius + 5, `weir is clear of the home at ${e.x}, ${e.z}`);
  }
  // The weir stands on the shore side of the map, whole, and no wider than a phone shows.
  for (const s of weirStones()) {
    assert.ok(Math.abs(s.x) < 33 && s.z <= 21 && s.z > zAt(8));
    assert.ok(Math.hypot(s.x - HOME.x, s.z - HOME.z) > 8);
  }
  assert.ok(2 * WEIR.radius < 9.65, "the weir is narrower than a 390 px screen");
  assert.ok(WEIR.height >= .8 && WEIR.height <= 1, "recorded: 80 cm to 1 m high");
  // From the start to the mouth: about a screen and a half across (a 390 px screen shows 9.65 m).
  const way = Math.hypot(MOUTH.x - START.x, MOUTH.z - START.z);
  assert.ok(way > 13 && way < 29, `${way.toFixed(1)} m from start to mouth`);
  // The fish keep where the captain can come beside them, and the currents end well short of the buoy's ring.
  assert.ok(FIELD.shore < SHORE.end, "the fish stay offshore of the captain's limit");
  for (const c of CURRENTS) for (const p of [c.from, c.to]) assert.ok(Math.hypot(p.x - HOME.x, p.z - HOME.z) > BRAKE.ring + 4);
  assert.equal(CURRENTS.length, 2);
  // No current reaches the school where it waits.
  for (const f of newDrive().fish) for (const c of CURRENTS) assert.equal(flowAt(c, f.x, f.z), 0);
  // The open middle of the mouth is wider than a fish needs by far.
  const gap = Math.asin((WEIR.half + WEIR.body) / WEIR.radius);
  assert.ok((WEIR.mouth[1] - WEIR.mouth[0] - 2 * gap) * WEIR.radius > 1.7);
});

test("left alone the school waits where it is", () => {
  for (const captain of [null, newCaptain(HOME.x, HOME.z)]) {
    const state = newDrive();
    for (let i = 0; i < 90 * 60; i++) stepDrive(state, captain, 1 / 60);
    assert.equal(state.phase, "herd");
    assert.equal(state.inside, 0);
    assert.equal(state.misses, 0);
    assert.ok(Math.hypot(state.main.x - START.x, state.main.z - START.z) < .5);
    for (const f of state.fish) assert.ok(Math.hypot(f.x - START.x, f.z - START.z) < MEL.blob[0] + .4);
  }
  for (const start of [HOME, { x: START.x - 2, z: START.z }, { x: START.x, z: zAt(6) }]) {
    const r = play("idle", { seconds: 60, start });
    assert.equal(r.done, null);
    assert.equal(r.inside, 0);
  }
});

test("reading the currents, chasing at either speed, and learning late all finish from the buoy", () => {
  const limit = { good: 30, straight: 60, clumsy: 60, full: 60, chaseFast: 60, chaseSoft: 35, learns: 60 };
  const times = {};
  for (const hz of [60, 30]) for (const [name, seconds] of Object.entries(limit)) {
    const seeds = name === "clumsy" || name === "learns" ? [1, 3, 7] : [7];
    const runs = seeds.map(seed => play(name, { seconds, hz, seed }));
    for (const r of runs) {
      assert.ok(r.done && r.done <= seconds, `${name} at ${hz} Hz finishes within ${seconds} s`);
      assert.equal(r.inside, MEL.count);
    }
    times[name + hz] = runs[0].done;
  }
  for (const name of ["good", "straight"]) assert.ok(Math.abs(times[name + 60] - times[name + 30]) < 2, name);
  assert.equal(play("good").misses, 0);
  assert.ok(play("straight").leaks >= 1);
  assert.ok(play("full").parts >= 2);
  assert.ok(times.good60 + 8 < times.chaseFast60);
});

test("a chase gets out of the lee of the boat and reaches the weir from either side of the school", () => {
  const starts = [HOME, { x: START.x - 5, z: START.z }, { x: START.x, z: zAt(5) },
    { x: START.x, z: zAt(13) }, { x: MOUTH.x, z: MOUTH.z - 3 }];
  for (const start of starts) for (const name of ["good", "chaseFast", "chaseSoft"]) {
    let closest = Infinity;
    const r = play(name, { start, seconds: 100, each(state, c) {
      for (const f of state.fish) if (!f.in) closest = Math.min(closest, Math.hypot(f.x - c.x, f.z - c.z));
    } });
    const scenario = `${name} from (${start.x}, ${start.z})`;
    assert.equal(r.inside, MEL.count, scenario);
    assert.ok(closest >= .5, `${scenario}: closest pass is ${closest.toFixed(2)} m`);
  }
});

test("the first chase sends fish around the captain, clear of his centre", () => {
  for (const name of ["chaseFast", "chaseSoft"]) {
    let closest = Infinity;
    play(name, { seconds: 60, each(state, c) {
      for (const f of state.fish) if (!f.in) closest = Math.min(closest, Math.hypot(f.x - c.x, f.z - c.z));
    } });
    assert.ok(closest >= MEL.clearance - 1e-6, `${name}: closest pass is ${closest.toFixed(2)} m`);
  }
});

test("erratic swimming takes substantially longer than reading the currents", () => {
  for (const hz of [60, 30]) {
    const good = play("good", { hz }).done;
    for (const name of ["random", "wild"]) {
      const durations = Array.from({ length: 12 }, (_, i) => play(name, { seconds: 100, hz, seed: i + 1 }).done ?? Infinity);
      const early = durations.filter(t => t < good + 15).length;
      assert.ok(early <= 4, `${name} at ${hz} Hz: ${early} of 12 close to the ${good.toFixed(1)} s reading hand`);
      assert.ok(Math.min(...durations) > good, `${name} never beats the hand that reads the currents`);
    }
  }
});

test("no fish crosses the stone, none leaves once in, and none jumps", () => {
  const reach = WEIR.half + WEIR.body, tick = 1 / 60;
  const ends = WEIR.mouth.map(a => ({ x: WEIR.x + WEIR.radius * Math.cos(a), z: WEIR.z - WEIR.radius * Math.sin(a) }));
  for (const name of ["clumsy", "full", "wild", "straight"]) {
    let before = null, entered = new Set();
    const r = play(name, { seconds: 90, seed: 3, each(state) {
      state.fish.forEach((f, i) => {
        assert.ok(Number.isFinite(f.x) && Number.isFinite(f.z) && Number.isFinite(f.heading));
        const dz = WEIR.z - f.z, r = radius(f), a = angle(f);
        if (f.in) {
          entered.add(i);
          assert.ok(dz < 0 ? Math.abs(f.x - WEIR.x) <= WEIR.radius - reach + 1e-6 : r <= WEIR.radius - reach + 1e-6, "kept inside the wall");
        } else {
          assert.ok(!entered.has(i), "a fish that came in stays in");
          // Outside the wall, or in the mouth between its two round end stones.
          const open = a > WEIR.mouth[0] && a < WEIR.mouth[1];
          if (dz >= 0 && !open) assert.ok(r >= WEIR.radius + reach - 1e-6 || r < WEIR.radius - reach, `outside the stone (${name})`);
          if (dz >= 0 && open) for (const end of ends) assert.ok(Math.hypot(f.x - end.x, f.z - end.z) >= reach - 1e-6, `clear of the end stones (${name})`);
          assert.ok(f.z <= FIELD.shore + 1e-6 || r < WEIR.radius, "offshore of the captain's limit");
        }
        if (before) {
          const moved = Math.hypot(f.x - before[i][0], f.z - before[i][1]);
          assert.ok(moved < MEL.top * tick * 2.5 + .12, `no jump: ${moved.toFixed(3)} m in a tick (${name})`);
        }
      });
      before = state.fish.map(f => [f.x, f.z]);
    } });
    assert.ok(r.state.fish.every(f => Math.hypot(f.vx, f.vz) <= MEL.top + 1e-6));
  }
});

test("a fast captain parts the school and a gentle one does not; the halves come together again", () => {
  const come = px => {
    // From the side away from the currents.
    const state = newDrive(), c = newCaptain(START.x + 6, START.z);
    for (let i = 0; i < 2.2 * 60; i++) { moveCaptain(c, -px, 0, 1 / 60); stepDrive(state, c, 1 / 60); }
    return { state, c };
  };
  const gentle = come(34);
  assert.equal(gentle.state.parts, 0);
  assert.equal(gentle.state.groups, 1);
  assert.ok(Math.hypot(gentle.state.main.x - START.x, gentle.state.main.z - START.z) > .5);
  assert.ok(Math.hypot(gentle.state.main.x - gentle.c.x, gentle.state.main.z - gentle.c.z) > 1.6,
    "the school moves off or slips around him as one");
  const fast = come(RIM);
  assert.equal(fast.state.parts, 1);
  assert.equal(fast.state.misses, fast.state.parts + fast.state.leaks);
  assert.equal(fast.state.cue, "fast");
  assert.ok(fast.state.events.includes("part"));
  // Each time it has parted it takes a little more.
  assert.ok(calmPace(fast.state) > calmPace(newDrive()));
  // The widest water between one fish and the next across his way: the school opens to either side of it.
  const open = state => { const zs = state.fish.map(f => f.z).sort((a, b) => a - b); return Math.max(...zs.slice(1).map((z, i) => z - zs[i])); };
  assert.ok(open(newDrive()) < .5);
  // He lets the stick go and stays where he is.
  Object.assign(fast.c, { vx: 0, vz: 0, pace: 0 });
  let widest = 0;
  for (let i = 0; i < 2 * 60; i++) { stepDrive(fast.state, fast.c, 1 / 60); widest = Math.max(widest, open(fast.state)); }
  assert.ok(widest > 1.5, `the school is in two: ${widest.toFixed(2)} m of open water between the halves`);
  // He swims off; within a few seconds they are one school again.
  const away = newCaptain(HOME.x, HOME.z);
  for (let i = 0; i < 8 * 60; i++) stepDrive(fast.state, away, 1 / 60);
  assert.equal(fast.state.parts, 1);
  assert.equal(fast.state.groups, 1);
  assert.ok(open(fast.state) < .6);
  assert.equal(fast.state.cue, fast.state.leaking ? "leak" : "push");
});

test("at the mouth nobody is held against a stone, and once most are in the rest follow by themselves", () => {
  // The whole school set down before the mouth and pushed from the side, along the wall.
  for (const side of [-1, 1]) {
    const state = newDrive(), tx = -MOUTH.nz, tz = MOUTH.nx;
    for (const f of state.fish) { f.x += MOUTH.x + MOUTH.nx * 2.2 - START.x; f.z += MOUTH.z + MOUTH.nz * 2.2 - START.z; }
    const c = newCaptain(MOUTH.x + MOUTH.nx * 2.2 + side * tx * 4, MOUTH.z + MOUTH.nz * 2.2 + side * tz * 4);
    let t = 0;
    for (; t < 25 && state.phase === "herd"; t += 1 / 60) stepDrive(state, c, 1 / 60);
    assert.equal(state.phase, "in", `all in from the ${side < 0 ? "one" : "other"} side`);
    assert.ok(state.events.includes("gather"));
  }
  // With most of them in, the captain can stop: the rest swim in.
  const r = play("good", { each(state, c) { if (state.gather) c.x = HOME.x, c.z = HOME.z; } });
  assert.ok(r.done);
});

test("the captain neither crosses the wall nor swims in at the mouth", () => {
  for (const s of weirStones()) {
    const p = { x: s.x, z: s.z };
    assert.equal(keepOutOfWeir(p), true);
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) > WEIR.half);
  }
  for (const p of [{ ...INSIDE }, { x: MOUTH.x, z: MOUTH.z }, { x: WEIR.x, z: WEIR.z + 1 }]) {
    assert.equal(keepOutOfWeir(p), true);
    assert.ok(WEIR.z - p.z < 0 ? Math.abs(p.x - WEIR.x) >= WEIR.radius + WEIR.half : Math.hypot(p.x - WEIR.x, p.z - WEIR.z) >= WEIR.radius + WEIR.half);
  }
  const free = { x: START.x, z: START.z };
  assert.equal(keepOutOfWeir(free), false);
  assert.deepEqual(free, { x: START.x, z: START.z });
  // And he is never left between the wall and the school: a full round with him pressed to the weir.
  const r = play("full", { each(state, c) { assert.ok(Math.hypot(c.x - WEIR.x, c.z - WEIR.z) >= WEIR.radius + WEIR.half || c.z > WEIR.z); } });
  assert.ok(r.done);
});

test("after a rest a new school comes in from the sea, and the round can be played again", () => {
  const r = play("good"), state = r.state, away = newCaptain(HOME.x, HOME.z);
  assert.equal(state.cue, "in");
  assert.ok(state.events.includes("in"));
  const seen = new Set();
  let before = state.fish.map(f => [f.x, f.z]);
  for (let i = 0; i < (MEL.rest + MEL.fade + MEL.arrive + 2) * 60; i++) {
    stepDrive(state, away, 1 / 60);
    seen.add(state.phase);
    // Shown: no fish jumps. The new school is set down while nothing is drawn.
    state.fish.forEach((f, k) => { if (state.show > .02) assert.ok(Math.hypot(f.x - before[k][0], f.z - before[k][1]) < .2, "no jump while shown"); });
    before = state.fish.map(f => [f.x, f.z]);
  }
  assert.deepEqual([...seen], ["in", "leave", "arrive", "herd"]);
  assert.equal(state.round, 1);
  assert.equal(state.show, 1);
  assert.equal(state.inside, 0);
  assert.equal(state.misses, 0);
  assert.ok(Math.hypot(state.main.x - START.x, state.main.z - START.z) < .6);
  // The second round finishes as the first did.
  const c = newCaptain(HOME.x, HOME.z), hand = hands.good();
  let t = 0;
  for (; t < 60 && state.phase === "herd"; t += 1 / 60) { moveCaptain(c, ...hand.stick(state, c, 1 / 60), 1 / 60); stepDrive(state, c, 1 / 60); }
  assert.equal(state.phase, "in");
});

test("the way is marked toward the mouth, and the words are short", () => {
  const far = wayFrom(START.x, START.z);
  assert.ok(far.x > .8, "from the start the way is along the shore to the weir");
  const before = wayFrom(MOUTH.x + MOUTH.nx * 2, MOUTH.z + MOUTH.nz * 2);
  assert.ok(before.x * -MOUTH.nx + before.z * -MOUTH.nz > .9, "before the mouth the way is in");
  for (const [key, line] of Object.entries(melWords)) {
    assert.ok(line.length <= (key.endsWith("Tip") ? 22 : 14), `${key}: ${line}`);
    assert.ok(!/잡/.test(line), "nothing is caught: " + line);
  }
  assert.equal(melWords.shout, "멜 들었저!");
});

test("the standing ring stays behind the school and clear of landmarks", () => {
  let count = 0;
  const pad = STAND.radius;
  for (let x = FIELD.west; x <= FIELD.east; x += .4) for (let z = FIELD.sea; z <= FIELD.shore; z += .4) {
    const way = wayFrom(x, z), at = standFrom(x, z, way);
    if (!at) continue;
    count++;
    assert.ok((at.x - x) * way.x + (at.z - z) * way.z < -1);
    assert.ok(at.z + pad <= SHORE.end);
    assert.ok(!keepOutOfWeir({ ...at }));
    for (const b of BUOYS) assert.ok(Math.hypot(at.x - b.x, at.z - b.z) >= BRAKE.ring + pad);
    assert.ok(Math.hypot((at.x + 1.4) / (4.3 + pad), (at.z - zAt(13.3)) / (2.7 + pad)) >= 1);
    for (const [rx, rz, a, b] of rocks) assert.ok(Math.hypot((at.x - rx) / (a + pad), (at.z - rz) / (b + pad)) >= 1);
  }
  assert.ok(count > 1000);
  assert.ok(standFrom(START.x, START.z));
});

test("nothing is saved, and only spring has the play", () => {
  for (const name of ["reef-meldrive.mjs", "reef-meldrive-view.mjs"]) {
    const text = source(name);
    assert.ok(!/localStorage|reef-species|reef-record|reef-notes|saveGame/i.test(text), name + " keeps no record");
    assert.ok(/from "\.\/[a-z-]+\.mjs\?v=kid75"/.test(text));
  }
  assert.ok(!/three|document|window/.test(source("reef-meldrive.mjs").replace(/\/\/.*$/gm, "")), "the rules are plain numbers");
  assert.equal(seasonOf("").id, "summer");
  assert.match(source("reef.mjs"), /SEASON\.id === "spring" && sea\.world\.passers\) sea\.drive = \(await import\("\.\/reef-meldrive-view\.mjs\?v=kid75"\)\)/);
  // Every use of the play in the dive is behind `sea.drive?.`: without the switch there is none.
  for (const name of ["reef.mjs", "reef-collect.mjs"]) for (const line of source(name).split("\n")) {
    if (!line.includes("sea.drive") || line.includes("sea.drive = ")) continue;
    assert.ok(/sea\.drive\?\.|sea\.drive\?\.near && .*sea\.drive\.far/.test(line), line.trim());
  }
});

test("the picture slides to the weir as the school goes in, slowly, and comes back to the captain", () => {
  const slide = { x: 0, z: 0 }, captain = { x: INSIDE.x - 4.6, z: INSIDE.z - 3 }, dt = 1 / 60;
  const run = (state, seconds, who = captain) => { let top = 0; for (let t = 0; t < seconds; t += dt) { const b = { ...slide }; slideView(slide, state, who, dt); top = Math.max(top, Math.hypot(slide.x - b.x, slide.z - b.z) / dt); } return top; };
  run({ phase: "herd", gather: false }, 2);
  assert.deepEqual(slide, { x: 0, z: 0 }, "while he herds, the camera is his alone");
  assert.ok(run({ phase: "herd", gather: true }, 3) <= VIEW.speed + 1e-6);
  assert.ok(Math.abs(INSIDE.x - captain.x - slide.x) < VIEW.keepX + .1 && slide.z > 1);
  assert.ok(Math.abs(slide.x) <= VIEW.mostX && Math.abs(slide.z) <= VIEW.mostZ, "the captain stays on the screen");
  run({ phase: "in", since: VIEW.hold + 1 }, 4);
  assert.ok(Math.hypot(slide.x, slide.z) < .02);
  run({ phase: "herd", gather: true }, 1);
  run({ phase: "herd", gather: true }, 4, null);
  assert.ok(Math.hypot(slide.x, slide.z) < .02, "and never holds on to a captain who has left");
});

test("a species that is away this season is not named on the screen", () => {
  const cues = source("reef-cues.mjs");
  assert.match(cues, /if \(f\.caught \|\| f\.away\) continue;/);
  assert.match(cues, /!f\.caught && !f\.away && !f\.den\?\.hidden/);
});
