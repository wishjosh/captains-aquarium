import test from "node:test";
import assert from "node:assert/strict";

// The production kid stroke, as the dive itself runs it.
globalThis.location = { search: "?who=kid" };
const site = "../site/studies/captain-dive/";
const m = await import(site + "reef-motion.mjs?v=kid47");
const { steerFine, swimGain } = await import(site + "reef-aim.mjs?v=kid47");
const G = await import(site + "reef-grouper.mjs?v=kid47");
const B = await import(site + "kid-brace.mjs?v=kid47");
const K = await import(site + "kid-guard.mjs?v=kid47");
const { reefSizes } = await import(site + "reef-size.mjs?v=kid47");
const sea = await import(site + "reef-sea.mjs?v=kid47");
delete globalThis.location;

const { DEN_RUN } = G, body = reefSizes[8], entry = m.duelEntries.find(e => e.s === 8);
const mouth = { x: m.HIDE.x, z: m.HIDE.z }, gate = { x: mouth.x, z: mouth.z + 1.3 }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// The line it runs: for the middle of the door, or after a block the side of it that it backed off towards.
const ahead = (g, reach, aside = 0) => {
  const to = g.door ?? gate, d = far(g, to), x = (to.x - g.x) / d, z = (to.z - g.z) / d;
  return Object.assign(swimmer(g.x + x * reach + z * aside, g.z + z * reach - x * aside), { y: g.y });
};
// In front of the den on that line, a short step out from the door.
const inFront = (g, aside = 0) => ahead(g, far(g, g.door ?? gate) - .4, aside);
const swimmer = (x, z) => ({ ...m.newSwimmer(), x, z, y: -m.routeDepth(z, x), air: 1 });
// Braced against the fish, arms and legs wide: only so is it stopped (kid-guard.mjs).
const braced = (p, g) => (K.beginGuard(p, g), p);
function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
// Step the fish alone against a swimmer who is placed by the test.
function watch(g, p, seconds, hz = 60, each = () => {}) {
  const events = [];
  for (let i = 0; i < seconds * hz; i++) {
    const event = G.stepGrouper(g, entry, p, 1 / hz);
    if (event) events.push(typeof event === "string" ? event : event.type);
    assert.ok(G.atDoor(g) || ["hidden", "enter", "peek"].includes(g.mode) || G.grouperOpen(g, g.heading), g.mode + " in rock");
    each(event, (i + 1) / hz);
  }
  return events;
}

test("left alone the grouper keeps to its round, out in the open in front of its den", () => {
  const g = G.newGrouper(entry);
  for (const p of [null, swimmer(11.5, -88)]) {
    assert.deepEqual(watch(g, p, 30), []);
    assert.equal(g.mode, "roam");
  }
  const out = far(g, mouth);
  assert.ok(out >= 2 * body.length && out <= 3 * body.length);
  assert.deepEqual(G.denView(g), { elapsed: 0, ready: false, turning: false, hidden: false, emerging: false, blocked: false, waiting: false });
});

test("it notices, turns its head to the den and crouches, bolts, hides, and comes out again", () => {
  const g = G.newGrouper(entry), p = swimmer(11.4, -93.3);
  const times = {};
  let crouch = 0, moved = 0, from = null, gap = null, room = 0;
  const events = watch(g, p, 16, 60, (event, time) => {
    if (typeof event === "string") times[event] ??= time;
    if (event === "notice") {
      from = { x: g.x, z: g.z };
      gap = Math.abs(m.deltaAngle(g.heading, Math.atan2(mouth.x - g.x, mouth.z - g.z)));
    }
    if (g.mode === "tell") {
      crouch = Math.max(crouch, g.squash);
      moved = Math.max(moved, far(g, from));
      room = far(g, mouth) - far(from, mouth);
      assert.ok(G.denView(g).turning);
    }
    if (g.mode === "hidden") assert.ok(G.denView(g).hidden);
  });
  assert.deepEqual(events.slice(0, 6), ["notice", "dash", "enter", "missed", "peek", "out"]);
  // The tell is long enough to act on, and shows: it crouches and backs off, tail first, for room to run.
  assert.ok(Math.abs(times.dash - times.notice - DEN_RUN.tell) < .03);
  assert.ok(crouch > .3);
  assert.ok(moved > 1 && moved <= DEN_RUN.windup + .01 && room > .8 * moved, moved + " " + room);
  assert.ok(gap > .5, "it was looking elsewhere");
  // A still captain loses it: home within two and a half seconds of the bolt, from seven lengths of water away.
  assert.ok(times.missed - times.dash < 2.5, "" + (times.missed - times.dash));
  assert.ok(Math.abs(times.peek - times.missed - DEN_RUN.hide) < .03);
  // Out it comes, warily: slower than it went in, and it bolts again from the same captain.
  assert.ok(events.filter(e => e === "missed").length >= 2);
  assert.equal(g.energy, 1);
});

test("a braced captain in the way stops it: twice head-on and it is spent, and the hold opens", () => {
  const g = G.newGrouper(entry);
  let p = swimmer(11.4, -93.3);
  watch(g, p, .1);
  assert.equal(g.mode, "tell");
  // Each time it sets off, the captain is there in front of the den, on the line it has just taken.
  const stand = () => braced(Object.assign(p, inFront(g)), g);
  const kinds = [], runs = [];
  let dazed = false, thrown = 0, tiredAt = null, time = 0, at = null, set = null, shoved = 0;
  for (let i = 0; i < 60 * 12 && !G.denView(g).ready; i++) {
    const before = { x: g.x, z: g.z };
    const event = G.stepGrouper(g, entry, p, 1 / 60);
    time += 1 / 60;
    if (event === "dash") {
      stand();
      set = { x: g.x, z: g.z };
    }
    if (event?.hit) {
      at = { x: g.x, z: g.z, p: { x: p.x, z: p.z } };
      kinds.push(event.type);
      runs.push(far(g, set));
      B.brace(p, event.hit, g.heading);
      assert.ok(g.squash > (event.type === "front" ? .5 : .25), "squashed on the blow");
      assert.ok(G.denView(g).blocked === (g.mode === "stun"));
    }
    B.stepBrace(p, 1 / 60);
    if (g.mode === "stun") {
      thrown = Math.max(thrown, far(g, at));
      shoved = Math.max(shoved, far(p, at.p));
      dazed ||= g.daze > .5;
    }
    if (event === "tired") tiredAt = time;
    assert.ok(B.touch(g, g.heading, body, p).share <= .05, g.mode);
    assert.ok(far(g, before) < .2, "no jump");
  }
  assert.deepEqual(kinds, ["front", "front"]);
  // It came three lengths and more at the captain, and is thrown its own length back: the captain far less.
  assert.ok(runs.every(run => run >= 3), runs.join());
  assert.ok(dazed && thrown >= .9 * body.length && thrown <= 1.3 * body.length, "thrown back and dizzy: " + thrown);
  assert.ok(shoved > .1 && shoved < .3 * thrown, "the captain gives a little: " + shoved);
  assert.ok(tiredAt != null && G.denView(g).ready && g.mode === "tired");
  assert.ok(G.weariness(g) >= .8);
  // Spent, it backs away from the den and pants there.
  watch(g, p, 3);
  assert.ok(g.pant > .8 && far(g, mouth) >= 2 * body.length);
  // The warning run of the hold fits where it is, and stays in the bubble's reach.
  const pull = G.denPull(g);
  assert.ok(pull.travel > 0 && pull.travel <= .92 + 1e-9 && pull.z < 0);
  assert.ok(G.grouperOpen({ x: g.x + pull.x * pull.travel, y: g.y, z: g.z + pull.z * pull.travel }, pull.heading));
  // Towards a captain on the den side it has the whole run; away from one behind it, only what the fan allows.
  assert.equal(G.pullRoom(g, pull, { x: g.x + pull.x * 3.3, y: g.y, z: g.z + pull.z * 3.3 }), pull.travel);
  const room = G.pullRoom(g, pull, { x: g.x - pull.x * 3.3, y: g.y, z: g.z - pull.z * 3.3 });
  assert.ok(room > 0 && room < pull.travel && room <= .56);
  // Left alone it gets its wind back and tries again.
  const events = watch(g, null, DEN_RUN.rest);
  assert.deepEqual(events.slice(0, 2), ["wind", "dash"]);
});

test("an unbraced captain is only brushed past, beside its line or right on it: it gets through as fresh as it set off", () => {
  for (const aside of [1.02, 0]) {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3);
    watch(g, p, DEN_RUN.tell + .05);
    assert.equal(g.mode, "dash");
    // Step in from the side as it passes, or float right in its way.
    const hx = Math.sin(g.heading), hz = Math.cos(g.heading);
    const side = swimmer(g.x + hx * 1.9 + hz * aside, g.z + hz * 1.9 - hx * aside);
    side.y = g.y;
    let at = null, back = 0, shoved = 0;
    const events = watch(g, side, 3, 60, event => {
      if (event?.type === "brush") {
        at ??= far(g, mouth);
        B.brace(side, event.hit, g.heading);
      }
      const before = { x: side.x, z: side.z };
      B.stepBrace(side, 1 / 60);
      shoved += far(side, before);
      if (at != null && !["enter", "hidden"].includes(g.mode)) back = Math.max(back, far(g, mouth) - at);
    });
    assert.ok(events.includes("brush") && !events.includes("front") && !events.includes("graze") && !events.includes("tired"), aside + ": " + events.join());
    assert.ok(events.includes("missed"));
    assert.equal(g.energy, 1);
    // A brush does not throw it back as a full stop does: it keeps coming, and the captain is only nudged.
    assert.ok(at != null && back < .1 * body.length, "" + back);
    assert.ok(shoved > 0 && shoved < .6, "nudged " + shoved);
  }
});

test("after a block it backs off to one side and runs straight for that side of the door: only who stands on that line stops it", () => {
  const meet = (aside, still = false) => {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3), kinds = [];
    let shown = null, set = null, run = 0;
    for (let i = 0; i < 60 * 14 && kinds.filter(kind => kind === "front").length < 2 && !(kinds.length && ["enter", "hidden"].includes(g.mode)); i++) {
      const event = G.stepGrouper(g, entry, p, 1 / 60);
      if (event === "dash") {
        set = { x: g.x, z: g.z };
        if (!kinds.length) braced(Object.assign(p, inFront(g)), g);
        else {
          // It has shown its side: the door it makes for is on the side it backed off to.
          shown = Math.sign(g.door.x - gate.x);
          assert.equal(shown, Math.sign(g.x - at.x) || shown);
          if (!still) braced(Object.assign(p, inFront(g, aside)), g);
        }
      }
      if (event?.hit) {
        if (kinds.length) run = far(g, set);
        kinds.push(event.type);
        // The blow taken, the arms come down: the stance has to be taken again for the next run.
        K.endGuard(p);
      }
      if (event?.type === "front" && kinds.length === 1) at = { x: g.x, z: g.z };
      assert.ok(G.atDoor(g) || ["hidden", "enter", "peek"].includes(g.mode) || G.grouperOpen(g, g.heading));
    }
    return { kinds, run, mode: g.mode, shown };
  };
  let at = null;
  const met = meet(0);
  assert.deepEqual(met.kinds, ["front", "front"]);
  assert.ok(met.run >= 3, "it comes three lengths again: " + met.run);
  // Anywhere the open arms reach is still in its way; beyond the hands it is past.
  for (const aside of [-1, -.45, .45, 1]) assert.deepEqual(meet(aside).kinds, ["front", "front"], "" + aside);
  for (const aside of [-1.6, 1.6]) {
    const past = meet(aside);
    assert.deepEqual(past.kinds.filter(kind => kind === "front"), ["front"], aside + " " + past.kinds);
    assert.ok(["enter", "hidden"].includes(past.mode));
  }
  // Nor does one who stays where the first blow left them.
  const left = meet(0, true);
  assert.ok(!left.kinds.slice(1).includes("front") && ["enter", "hidden"].includes(left.mode), left.kinds.join());
});

test("its yard is open sand from the door out to where it runs from, and no coral stands on it", () => {
  // The bed the eye meets behind a fish: the camera looks down at it from the south.
  const angle = sea.cliffPitch(0), behind = (x, z) => {
    const y = -m.routeDepth(z, x) + .52;
    let north = 0;
    while (y - north * Math.tan(angle) > sea.bottom(x, z - north)) north += .02;
    return G.yardSand(x, z - north);
  };
  // The door, its round, and the places it backs off to.
  assert.ok(G.yardSand(gate.x, gate.z) > .97);
  for (let i = 0; i <= 600; i++) {
    const fish = m.fishPlace(entry, i / 10);
    assert.ok(behind(fish.x, fish.z) > .9, "its round");
    assert.ok(behind(fish.x, fish.z + DEN_RUN.windup) > .5, "where the first run starts");
  }
  // Coral keeps to the rim: none of a patch, nor the sand the gurnards lie on, is in the yard.
  for (const [x, d, w, r] of sea.corals) {
    for (let a = 0; a < 6.3; a += .2) assert.ok(G.yardSand(x + w * Math.sin(a), sea.zAt(d) + r * Math.cos(a)) < .12, "coral at " + x + "," + d);
    assert.equal(G.yardSand(x, sea.zAt(d)), 0);
  }
  // It has faded before the lip of the slope, past which the eye sees no bed: no hard line across it.
  for (let x = 5; x <= 16; x += .25) assert.ok(G.yardSand(x, -95.9) < .25, "sand at the lip " + x);
  // It stays a yard: a few lengths across, not the whole floor.
  let area = 0;
  for (let x = 0; x <= 24; x += .25) for (let z = -110; z <= -88; z += .25) area += G.yardSand(x, z) * .0625;
  assert.ok(area > 20 && area < 60, "" + area);
});

test("held up by rock as it backs off, it catches up at a swim and never jumps", () => {
  // Beside the big rock to the right of the den, thrown and gathering from many places.
  for (let i = 0; i < 240; i++) {
    const g = G.newGrouper(entry), p = swimmer(11.8, -100.6), place = { x: 11 + 3.2 * (i % 16) / 15, z: -100.2 + 4 * Math.floor(i / 16) / 14 };
    G.releaseGrouper(g, { ...place, y: -m.routeDepth(place.z, place.x) + .52 }, i * .7, p, false);
    if (!G.grouperOpen(g, g.heading)) continue;
    let before = null;
    for (let k = 0; k < 60 && g.mode === "gather"; k++) {
      G.stepGrouper(g, entry, null, 1 / 60);
      if (before && k > 1) assert.ok(far(g, before) < .16, "jump of " + far(g, before) + " from " + place.x + "," + place.z);
      before = { x: g.x, z: g.z };
    }
  }
});

test("after two escapes the tell is longer and the run slower", () => {
  const run = misses => {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3);
    g.misses = misses;
    const times = {};
    let top = 0;
    watch(g, p, 6, 60, (event, time) => {
      if (typeof event === "string") times[event] ??= time;
      if (g.mode === "dash") top = Math.max(top, g.speed);
    });
    return { tell: times.dash - times.notice, top };
  };
  const fresh = run(0), wary = run(2);
  assert.ok(Math.abs(wary.tell - fresh.tell - DEN_RUN.patient) < .03);
  assert.ok(wary.top < fresh.top * (DEN_RUN.slowed + .02) && fresh.top > 3.5);
});

test("the same meeting plays out alike at 60 and 30 frames a second", () => {
  const run = hz => {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3), times = [];
    watch(g, p, 12, hz, (event, time) => { if (typeof event === "string") times.push([event, time]); });
    return times;
  };
  const a = run(60), b = run(30);
  assert.deepEqual(a.map(e => e[0]), b.map(e => e[0]));
  for (const [i, [, time]] of a.entries()) assert.ok(Math.abs(time - b[i][1]) < .12, a[i][0] + " " + time + " " + b[i][1]);
});

test("after a hold that came undone it shakes free where it is and makes for the den", () => {
  const g = G.newGrouper(entry), p = swimmer(12, -100.6);
  G.releaseGrouper(g, { x: 11.2, y: g.y, z: -97.2 }, 2.6, p, false);
  assert.equal(g.mode, "gather");
  assert.equal(g.energy, DEN_RUN.wind);
  // It has seen where the captain is and takes the side of the door: standing still loses it again.
  const lost = watch(g, p, 4);
  assert.ok(lost[0] === "dash" && lost.includes("enter") && !lost.includes("front") && g.mode === "hidden", lost.join());
  // Still weary, one full stop is enough to spend it.
  G.releaseGrouper(g, { x: 11.2, y: g.y, z: -97.2 }, 2.6, p, false);
  const events = [];
  for (let i = 0; i < 300 && g.mode !== "tired"; i++) {
    const event = G.stepGrouper(g, entry, p, 1 / 60);
    if (event === "dash") braced(Object.assign(p, ahead(g, 1.9)), g);
    if (event) events.push(event.type ?? event);
  }
  assert.deepEqual(events, ["dash", "front", "tired"]);
  G.releaseGrouper(g, g, g.heading, p, true);
  assert.equal(g.energy, 1);
});

// The dive in small: the swimmer's own rules, the fish, and a hand that sees
// the fish some tenths of a second late. Counts what must never happen.
function play(kind, seed, hz, limit = 70) {
  const random = lcg(seed * 7919 + 13), lag = .4, dt = 1 / hz, steps = Math.ceil(dt / .025), h = dt / steps;
  const g = G.newGrouper(entry, random() * 18);
  const p = swimmer(9.5 + 4.5 * random(), -88 - 2 * random());
  const seen = [];
  const out = { tired: null, attempts: 0, overlap: 0, rock: 0, fishRock: 0, stuck: 0, hits: 0, brushes: 0 };
  let time = 0, noticed = false, still = 0, last = { x: g.x, z: g.z }, press = false;
  while (time < limit && out.tired == null) {
    time += dt;
    seen.push({ t: time, mode: g.mode, x: g.x, z: g.z, side: g.side });
    while (seen.length > 1 && seen[1].t <= time - lag) seen.shift();
    const s = seen[0];
    let sx = 0, sz = 0;
    const steerTo = (x, z, stop) => {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d > stop) [sx, sz] = [dx / d * 48, dz / d * 48];
    };
    if (kind === "chaser") {
      if (s.mode !== "hidden") steerTo(s.x, s.z, .2);
    } else if (s.mode === "roam" && !noticed) steerTo(s.x, s.z, 1.5);
    else if (["hidden", "peek", "enter"].includes(s.mode) || (s.mode === "out" && far(s, mouth) < 3)) steerTo(11.7, mouth.z + 2.6, .4);
    else {
      const ux = s.x - mouth.x, uz = s.z - mouth.z, d = Math.hypot(ux, uz) || 1;
      const guard = Math.max(1.3, Math.min(1.8, d - 1.7)), lean = ["gather", "stun"].includes(s.mode) ? .6 * s.side : 0;
      const x = mouth.x + ux / d * guard - lean * uz / d, z = mouth.z + uz / d * guard + lean * ux / d, off = Math.hypot(x - p.x, z - p.z);
      // In place the keeper presses once and holds: the stick is left alone until the place is well off, and while it comes.
      if (off > (K.guarding(p) ? .6 : .3) && !(K.guarding(p) && s.mode === "dash")) steerTo(x, z, .3);
      press = kind === "keeper" && off <= .45 && !K.guarding(p);
    }
    for (let k = 0; k < steps; k++) {
      let ax = sx / 48, az = sz / 48;
      if (steerFine(p, ax, az, h, false)) ax = az = 0;
      else if (p.driving && Math.hypot(sx, sz) < 48) {
        const gain = swimGain(Math.hypot(sx, sz) / 48);
        ax *= gain;
        az *= gain;
      }
      const hold = B.grip(p);
      ax *= hold;
      az *= hold;
      // As the dive does it: the button, the stance, and the feet set down while it is held.
      if (press && G.minded(g) && G.denLane(g, entry, p) && !K.guarding(p)) K.beginGuard(p, g, ax, az);
      const stance = K.stepGuard(p, G.minded(g) ? g : null, ax, az, h);
      if (stance !== undefined) ax = az = 0;
      const depth = far(p, g) < m.RANGE + .5 && g.mode !== "hidden" ? -m.routeDepth(p.z, p.x) - g.y : 0;
      p.offset += ((stance !== undefined ? 2 : depth) - p.offset) * m.blend(stance !== undefined ? 10 : 4, h);
      m.swimFromBoat(p, ax, az, h, stance);
      B.stepBrace(p, h);
      const event = G.stepGrouper(g, entry, sea.sameLayer(p, g) ? p : null, h, true);
      if (event === "notice") {
        noticed = true;
        out.attempts++;
      }
      if (event?.hit) {
        B.brace(p, event.hit, g.heading);
        if (event.type === "brush") out.brushes++;
        else out.hits++;
      }
      if (event === "tired") out.tired = out.attempts;
      if (!["hidden", "enter", "peek"].includes(g.mode) && !G.atDoor(g)) {
        if (B.touch(g, g.heading, body, p).share > .05) out.overlap++;
        if (!G.grouperOpen(g, g.heading)) out.fishRock++;
      }
      for (const [x, z, rx, rz, height] of m.rocks) {
        if (p.y - .3125 <= sea.bottom(x, z) + height && ((p.x - x) / rx) ** 2 + ((p.z - z) / rz) ** 2 < .92) out.rock++;
      }
      still = ["dash", "out"].includes(g.mode) && far(g, last) < .002 ? still + h : 0;
      if (still > 2.5) out.stuck++;
      last = { x: g.x, z: g.z };
    }
  }
  return out;
}

test("bracing at the den front tires it within two tries; floating there or chasing it never does; nothing overlaps or sticks", () => {
  const sum = runs => runs.reduce((a, r) => ({ overlap: a.overlap + r.overlap, rock: a.rock + r.rock, fishRock: a.fishRock + r.fishRock, stuck: a.stuck + r.stuck }),
    { overlap: 0, rock: 0, fishRock: 0, stuck: 0 });
  const clean = { overlap: 0, rock: 0, fishRock: 0, stuck: 0 };
  for (const hz of [60, 30]) {
    const keepers = Array.from({ length: 15 }, (_, i) => play("keeper", i + 1, hz));
    assert.ok(keepers.filter(r => r.tired != null && r.tired <= 2).length >= 12, hz + " Hz: " + keepers.map(r => r.tired).join());
    assert.deepEqual(sum(keepers), clean);
  }
  // The same keeper who never presses is in its way again and again, and only ever brushed past.
  const floaters = [1, 2, 3].map(seed => play("floater", seed, 60, 45));
  assert.ok(floaters.every(r => r.tired == null && r.hits === 0) && floaters.some(r => r.brushes > 0), floaters.map(r => r.brushes).join());
  assert.deepEqual(sum(floaters), clean);
  const chasers = [1, 2, 3].map(seed => play("chaser", seed, 60, 45));
  assert.ok(chasers.every(r => r.tired == null && r.hits === 0) && chasers.some(r => r.brushes > 0));
  assert.deepEqual(sum(chasers), clean);
});

test("before the chase of chapter 3 it waits at the chase's own start, and goes home from there after", async () => {
  globalThis.location = { search: "?who=kid" };
  const { refuges } = await import(site + "reef-chase.mjs?v=kid47");
  delete globalThis.location;
  const place = refuges[0];
  // Unwatched it is simply there, facing out, and minds no one.
  const g = G.newGrouper(entry);
  G.berthGrouper(g, place, 1 / 60, false);
  assert.deepEqual([g.x, g.y, g.z, g.heading, g.mode], [place.x, place.y, place.z, 0, "berth"]);
  const view = G.denView(g);
  assert.ok(view.waiting && view.elapsed && !view.ready && !view.hidden);
  // Watched, it swims over rather than appearing there, at 60 Hz and at 30.
  for (const hz of [60, 30]) {
    const seen = G.newGrouper(entry);
    let step = 0, arrived = 0;
    for (let i = 0; i < 12 * hz && !arrived; i++) {
      const before = { x: seen.x, z: seen.z };
      G.berthGrouper(seen, place, 1 / hz, true);
      step = Math.max(step, far(seen, before));
      if (far(seen, place) < 1e-9) arrived = (i + 1) / hz;
    }
    assert.ok(arrived > 1 && arrived < 8, hz + " Hz arrives in " + arrived);
    assert.ok(step < .25, "no leap: " + step);
    for (let i = 0; i < 2 * hz; i++) G.berthGrouper(seen, place, 1 / hz, true);
    assert.ok(Math.abs(m.deltaAngle(seen.heading, 0)) < .02, "faces out: " + seen.heading);
    assert.ok(Math.abs(seen.y - place.y) < .02, "at its depth: " + (seen.y - place.y));
    // Released after the chase it is its own fish again.
    G.releaseGrouper(seen, { x: 6, y: place.y, z: -97.2 }, 1, null, true);
    const events = [];
    for (let i = 0; i < 6 * hz; i++) {
      const event = G.stepGrouper(seen, entry, null, 1 / hz);
      if (event) events.push(event);
    }
    assert.deepEqual(events.slice(0, 3), ["dash", "enter", "missed"]);
    assert.equal(G.denView(seen).waiting, false);
  }
});

test("a swimmer who keeps pushing at the door is eased aside as it noses out, never moved in a jump", () => {
  for (const hz of [60, 30]) for (const from of [-.5, 0, .5]) {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3), dt = 1 / hz, pace = 3.4;
    let farthest = 0, inside = 0, frames = 0, out = false, apart = false;
    for (let i = 0; i < 14 * hz && !(out && apart); i++) {
      const before = { x: p.x, z: p.z };
      if (g.misses) {
        // The thumb stays up: on and on towards the back of the den.
        const dx = mouth.x + from - p.x, dz = mouth.z - .4 - p.z, d = Math.hypot(dx, dz);
        const step = Math.min(d, pace * dt);
        if (d > 1e-6) { p.x += dx / d * step; p.z += dz / d * step; }
        m.slideRocks(p, m.CAPTAIN.padding);
      }
      G.stepGrouper(g, entry, p, dt);
      p.y = -m.routeDepth(p.z, p.x);
      if (["peek", "out"].includes(g.mode)) {
        farthest = Math.max(farthest, far(p, before));
        frames++;
        if (g.mode === "peek" && g.t > .7 || g.mode === "out") inside = Math.max(inside, B.touch(g, g.heading, body, p).share);
        out ||= g.mode === "out";
        apart = far(g, mouth) > 3;
      }
    }
    assert.ok(out && frames > hz, "it came out");
    assert.ok(farthest <= (pace + DEN_RUN.nudge) * dt + .02, hz + "Hz from " + from + ": moved " + farthest);
    assert.ok(inside < .35, hz + "Hz from " + from + ": " + inside + " into each other");
  }
});
