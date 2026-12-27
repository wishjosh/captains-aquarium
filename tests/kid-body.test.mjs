import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { KidCaptain } = await import("../site/studies/captain-dive/kid-captain.mjs");
const { KidBody, LIMITS, BODY, rootFan } = await import("../site/studies/captain-dive/kid-body.mjs?v=kid52");
const { makeSector } = await import("../site/studies/captain-dive/reef-world.mjs?v=kid52");
const m = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid52");
const aim = await import("../site/studies/captain-dive/reef-aim.mjs?v=kid52");
const sea = await import("../site/studies/captain-dive/reef-sea.mjs?v=kid52");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;

const glb = await readFile(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb", import.meta.url));
async function captain(layer = true) {
  const asset = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), "");
  const kid = new KidCaptain(asset, new T.Scene());
  kid.root.scale.setScalar(m.CAPTAIN.scale);
  if (!layer) kid.body = { restore() {}, draw() {}, debug: {} };
  return kid;
}
const swimmer = (x, z, heading = 0) => ({ ...m.newSwimmer(), x, z, y: -m.routeDepth(z, x), heading, air: 1 });
const fish = (x, y, z, s = 0) => ({ s, caught: false, node: { visible: true, position: new T.Vector3(x, y, z) } });
// One frame as reef.mjs runs it: fine steering, the swim rules, then the drawing.
function frame(kid, p, stick, t, dt, animals) {
  let [ax, az] = stick;
  ax /= 48; az /= 48;
  const l = Math.hypot(ax, az);
  if (l > 1) { ax /= l; az /= l; }
  if (aim.steerFine(p, ax, az, dt, p.runner?.node.position ?? false)) ax = az = 0;
  else if (p.driving && Math.hypot(ax, az) < 1) { const g = aim.swimGain(Math.hypot(ax, az)); ax *= g; az *= g; }
  m.swimFromBoat(p, ax, az, dt);
  kid.body.animals = animals ?? [];
  kid.body.size = 1.32;
  kid.draw(p, t, dt, 1, sea.plungeAt(p.x, p.z));
}
const N = [0, -52], S = [0, 52], E = [52, 0], W = [-52, 0], REST = [0, 0];
// Each row: stick in pixels, seconds, and optionally the fish in the water.
const scenes = {
  open: { at: [-4, -40, 0], steps: [[N, 1.6], [E, 1.4], [[37, 37], 1.2], [W, 1.6], [[-20, -48], 1.2], [[20, -48], 1.2],
    [S, 1.5], [REST, 1.6], [[9, -9], 1.2], [[-12, 2], 1.2], [REST, .6], [N, .3], [REST, .5], [E, .2], [N, .9]] },
  rock: { at: [5, -57.2, 0], steps: [[N, 2.8], [REST, 1.3], [[45, -26], 2.4], [N, 1.6], [REST, .8], [S, 2.2], [W, 1.6], [REST, 2]] },
  low: { at: [-10, 12.1, -1.57], steps: [[W, 3.4], [REST, .8], [E, 3.4]] },
  slope: { at: [11, -66, 0], steps: [[N, 5.5], [REST, 1], [S, 5.5]] },
  cliff: { at: [0, -68, 0], steps: [[N, 4.5], [REST, 1], [S, 4.5], [REST, .8]] },
  fish: { at: [-4, -40, 0], fish: (t, [a, b]) => {
    a.node.position.set(-3 + 1.4 * t + Math.sin(t * 2), -7.5 + .8 * Math.sin(t), -47 - 1.1 * t);
    b.node.position.set(-4 + 2.5 * Math.cos(t * 1.3), -8.6, -43 - 2 * t + 2 * Math.sin(t * 1.1));
  }, steps: [[N, 1.5], [[30, -40], 1.5], [REST, 1.5], [W, 1.5], [[-9, -9], 1], [S, 1.5]], follow: [2, 4.4] },
};
const BONES = ["pelvis", "spine_03", "Head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r",
  "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"];
function play(kid, scene, hz) {
  const dt = 1 / hz, p = swimmer(...scene.at), rows = [];
  const animals = scene.fish && [fish(0, 0, 0, 0), fish(0, 0, 0, 3)];
  let t = 0;
  kid.draw(p, 0, 0, 1, 0);
  for (const [stick, seconds] of scene.steps) {
    for (let i = 0, n = Math.round(seconds * hz); i < n; i++) {
      t += dt;
      scene.fish?.(t, animals);
      p.runner = animals && scene.follow && t > scene.follow[0] && t < scene.follow[1] ? animals[0] : null;
      frame(kid, p, stick, t, dt, animals);
      rows.push({
        t, x: p.x, y: p.y, z: p.z, heading: p.heading, stroke: p.stroke?.time,
        q: Object.fromEntries(BONES.map(name => [name, kid.bones[name].getWorldQuaternion(new T.Quaternion())])),
        root: kid.root.position.clone(), debug: { ...kid.body.debug },
        helmet: kid.equipment.center.getWorldPosition(new T.Vector3()),
      });
    }
  }
  return rows;
}
// Largest angular speed and acceleration of each bone, in degrees.
function motion(rows, hz) {
  const out = {};
  for (const name of BONES) {
    let speed = 0, accel = 0, before = 0;
    for (let i = 1; i < rows.length; i++) {
      const w = rows[i - 1].q[name].angleTo(rows[i].q[name]) * hz * 180 / Math.PI;
      speed = Math.max(speed, w);
      if (i > 1) accel = Math.max(accel, Math.abs(w - before) * hz);
      before = w;
    }
    out[name] = { speed, accel };
  }
  return out;
}
const runs = {};
async function run(name, hz, layer = true) {
  return runs[name + hz + layer] ??= play(await captain(layer), scenes[name], hz);
}

test("every channel keeps to its slew rate and spring at 60 and 30 frames a second", () => {
  for (const hz of [60, 30]) {
    const body = new KidBody({ bones: {}, clips: {} });
    for (const [name, [rate, stiffness]] of Object.entries(LIMITS)) {
      const channel = body.c[name], dt = 1 / hz;
      let speed = 0, accel = 0, last = 0;
      // The hardest input: a full swing every 0.4 s.
      for (let i = 0; i < 4 * hz; i++) {
        const before = channel.x;
        channel.step(Math.floor(i / (0.4 * hz)) % 2 ? 1 : -1, dt);
        const v = (channel.x - before) / dt;
        speed = Math.max(speed, Math.abs(v));
        if (i) accel = Math.max(accel, Math.abs(v - last) / dt);
        last = v;
      }
      assert.ok(speed <= rate + 1e-6, `${name} ${hz}: ${speed} over ${rate}`);
      // A reversing ramp of slope `rate` changes the spring's speed at most 2·rate·w.
      assert.ok(accel <= 2 * rate * stiffness + 1e-6, `${name} ${hz}: ${accel}`);
    }
  }
});

test("the layer never moves the swimmer: place, depth, heading and stroke clock match the bare rig", async () => {
  for (const name of Object.keys(scenes)) {
    const on = await run(name, 60), off = await run(name, 60, false);
    assert.equal(on.length, off.length);
    for (let i = 0; i < on.length; i++) {
      for (const key of ["x", "y", "z", "heading", "stroke"]) assert.equal(on[i][key], off[i][key], `${name} ${i} ${key}`);
    }
  }
});

test("no joint or body angle jumps between frames, at 60 and 30 frames a second", async () => {
  // Degrees a second. The bare rig turns the pelvis at 1400 when the backward
  // push cuts in; the limbs follow the clip, so they may do what it does.
  const limit = { pelvis: 560, spine_03: 560, Head: 480 };
  const speeds = (rows, bone, hz) => rows.map((r, i) => i ? rows[i - 1].q[bone].angleTo(r.q[bone]) * hz * 180 / Math.PI : 0);
  for (const hz of [60, 30]) {
    for (const name of Object.keys(scenes)) {
      const on = await run(name, hz), off = await run(name, hz, false);
      const peak = motion(on, hz), bare = motion(off, hz);
      for (const bone of BONES) {
        const a = speeds(on, bone, hz), b = speeds(off, bone, hz), own = limit[bone] ?? 1300;
        for (let i = 1; i < a.length; i++) {
          // Where the swim rules themselves snap the heading, the bare rig sets the mark.
          const there = Math.max(b[i - 1], b[i], b[i + 1] ?? 0);
          assert.ok(a[i] <= Math.max(own, 1.05 * there + 200),
            `${name} ${hz} Hz ${bone} at ${on[i].t.toFixed(2)} s: ${a[i].toFixed(0)} deg/s, bare ${there.toFixed(0)}`);
        }
        const accel = Math.max(limit[bone] ? 16000 : 45000, 1.2 * bare[bone].accel);
        assert.ok(peak[bone].accel <= accel, `${name} ${hz} Hz ${bone}: ${peak[bone].accel.toFixed(0)} deg/s2 over ${accel.toFixed(0)}`);
      }
    }
  }
});

test("60 and 30 frames a second draw the same body", async () => {
  // The same wish gives the same curve whatever the frame time.
  for (const name of Object.keys(LIMITS)) {
    const [fast, slow] = [60, 30].map(() => new KidBody({ bones: {}, clips: {} }).c[name]);
    for (let i = 0; i < 60; i++) {
      const wish = t => Math.sin(t * 5) > 0 ? 0.8 : -0.3;
      fast.step(wish(i / 30), 1 / 60); fast.step(wish(i / 30), 1 / 60); slow.step(wish(i / 30), 1 / 30);
      assert.ok(Math.abs(fast.x - slow.x) < 0.035, `${name} at ${i}: ${fast.x} ${slow.x}`);
    }
  }
  for (const name of Object.keys(scenes)) {
    const fast = await run(name, 60), slow = await run(name, 30);
    let worst = 0, which = "";
    assert.equal(fast.length, 2 * slow.length);
    for (let i = 0; i < slow.length; i++) {
      const a = fast[2 * i + 1], b = slow[i];
      // The swim rules themselves differ a little between the two rates.
      if (Math.hypot(a.x - b.x, a.z - b.z) > 0.12 || Math.abs(a.y - b.y) > 0.05) continue;
      for (const key of ["bank", "gaze", "legs", "slope", "lift", "front", "side"]) {
        // The swim rules may act one 60 Hz frame apart.
        const gap = Math.min(...[-2, -1, 0, 1, 2].map(k => Math.abs((fast[2 * i + 1 + k] ?? a).debug[key] - b.debug[key])));
        if (gap > worst) { worst = gap; which = `${name} ${key} at ${b.t.toFixed(2)} s`; }
      }
    }
    assert.ok(worst < 0.2, `${which}: ${worst.toFixed(3)}`);
  }
});

test("turning rolls the body inward, turns the head first and lets the legs trail", async () => {
  const rows = await run("open", 60);
  // 1.6 s north, then hard right.
  const early = rows.find(r => r.t > 1.75), mid = rows.find(r => r.t > 2.0), level = rows.find(r => r.t > 1.5);
  assert.ok(Math.abs(level.debug.bank) < 0.03);
  assert.ok(early.debug.gaze > 0.12 && early.debug.gaze > early.debug.bank, "the head leads the roll");
  assert.ok(mid.debug.bank > 0.25 && mid.debug.bank <= BODY.bankMax + 1e-9, "rolls into a right turn: " + mid.debug.bank);
  assert.ok(mid.debug.legs < -0.08, "legs trail outside the turn: " + mid.debug.legs);
  const gentle = rows.filter(r => r.t > 12.9 && r.t < 14.1); // aiming on the spot
  assert.ok(Math.max(...gentle.map(r => Math.abs(r.debug.bank))) < 0.12, "a slow turn leans a little");
  assert.ok(Math.max(...rows.map(r => Math.abs(r.debug.gaze))) <= BODY.gazeMax + 1e-9);
});

test("the body rises over a low rock and settles again, and points along the slope", async () => {
  const low = await run("low", 60);
  const peak = Math.max(...low.map(r => r.debug.lift));
  assert.ok(peak > 0.35 && peak <= BODY.liftMax, "lift over the 1.5 m rock: " + peak);
  const rising = low.find(r => r.debug.lift > 0.15);
  assert.ok(rising.x > -14.2, "starts before the rock's edge at x = -14.4: " + rising.x);
  assert.ok(rising.debug.slope < -0.05, "nose up while rising");
  assert.ok(Math.abs(low.at(-1).debug.lift) < 0.06, "back down afterwards");
  const slope = await run("slope", 60);
  const down = slope.find(r => r.t > 3), up = slope.find(r => r.t > 9.5);
  assert.ok(down.debug.slope > 0.3, "head down going down: " + down.debug.slope);
  assert.ok(up.debug.slope < -0.3, "head up coming back: " + up.debug.slope);
  // The drawn pitch agrees with the path really taken.
  const i = slope.indexOf(down), a = slope[i - 30], b = slope[i + 30];
  const path = Math.atan2(-(b.root.y - a.root.y), Math.hypot(b.x - a.x, b.z - a.z));
  assert.ok(Math.abs(path - down.debug.slope) < 0.17, `path ${path.toFixed(2)} drawn ${down.debug.slope.toFixed(2)}`);
});

// Points of the bubble helmet that are inside a rock, taken as its whole ellipse.
const SHELL = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(c => [a, b, c].map(n => n / Math.sqrt(3)))))];
const inRock = (x, y, z) => sea.rocks.some(([cx, cz, rx, rz, h]) =>
  Math.hypot((x - cx) / rx, (z - cz) / rz) < 1 && y < m.bottom(cx, cz) + h * 0.9);
function buried(rows) {
  const R = m.CAPTAIN.radius * 1.32 * BODY.bubble;
  let centre = 0, deep = 0;
  for (const { helmet: h } of rows) {
    if (inRock(h.x, h.y, h.z)) centre++;
    if (SHELL.filter(d => inRock(h.x + d[0] * R, h.y + d[1] * R, h.z + d[2] * R)).length >= 3) deep++;
  }
  return { centre, deep };
}

test("against a rock both hands brace and the helmet stays out of it", async () => {
  const rows = await run("rock", 60), bare = buried(await run("rock", 60, false));
  assert.ok(bare.centre > 100 && bare.deep > 300, "the bare rig buries the helmet: " + JSON.stringify(bare));
  for (const name of Object.keys(scenes)) for (const hz of [60, 30]) {
    assert.deepEqual(buried(await run(name, hz)), { centre: 0, deep: 0 }, `${name} ${hz} Hz`);
  }
  const braced = rows.find(r => r.t > 2.4);
  assert.ok(braced.debug.front > 0.9 && braced.debug.handL > 0.8 && braced.debug.handR > 0.8, "both hands on the rock");
  assert.ok(braced.root.z - braced.z > 0.1, "the body backs off, the swimmer does not: " + (braced.root.z - braced.z));
  assert.ok(Math.max(...rows.map(r => Math.hypot(r.root.x - r.x, r.root.z - r.z))) <= BODY.shiftMax + BODY.sway);
  const fending = rows.find(r => r.debug.side < -0.9);
  assert.ok(fending && fending.debug.handL > 0.5 && fending.debug.handR < 0.2, "the rock-side hand fends off while sliding past");
  const end = rows.at(-1).debug;
  assert.ok(Math.abs(end.front) < 0.08 && Math.abs(end.side) < 0.08, `lets go at rest: ${end.front} ${end.side}`);
});

test("the head follows the fish being followed and does not dart between fish", async () => {
  const rows = await run("fish", 60);
  let changes = 0, since = 0, shortest = Infinity;
  for (let i = 1; i < rows.length; i++) {
    since += 1 / 60;
    if (rows[i].debug.target !== rows[i - 1].debug.target) {
      // Taking up or dropping the followed fish is immediate by design.
      const followed = rows[i].t > 2 && rows[i].t < 4.45;
      if (changes && !followed && rows[i].debug.target != null && rows[i - 1].debug.target != null) shortest = Math.min(shortest, since);
      changes++; since = 0;
    }
  }
  assert.ok(changes >= 1 && changes < 12, "target changes: " + changes);
  assert.ok(shortest >= BODY.dwell - 0.02, "shortest look: " + shortest);
  const following = rows.filter(r => r.t > 2.05 && r.t < 4.4);
  assert.ok(following.every(r => r.debug.target === 0), "looks at the followed fish");
});

test("rope, deck, jump and surface leave the clip untouched", async () => {
  const kid = await captain();
  const bare = await captain(false);
  kid.body.animals = [];
  for (const p of [m.onDeck(m.HOME, 3, 1), m.jumpPlace(.9, 3), m.jumpPlace(1.4, 3), m.upRope({ x: -2, y: -5, z: 5 }, m.HOME, .5)]) {
    for (const rig of [kid, bare]) { rig.draw(p, 3, 0, 1, 0); rig.draw(p, 3 + 1 / 60, 1 / 60, 1, 0); }
    assert.equal(kid.body.debug.free, 0);
    assert.equal(kid.body.count, 0, "no bone is touched");
    for (const name of BONES) assert.ok(kid.bones[name].quaternion.angleTo(bare.bones[name].quaternion) < 0.01, name);
    assert.ok(kid.root.position.distanceTo(bare.root.position) < 1e-12);
    assert.ok(Math.abs(kid.tilt.rotation.x - bare.tilt.rotation.x) < 1e-12);
  }
});

test("a world that does not hand over its fish, as in chapter 5, gets the clip's own pose", async () => {
  const kid = await captain(), bare = await captain(false);
  const p = swimmer(-4, -40), q = swimmer(-4, -40);
  for (const [rig, s] of [[kid, p], [bare, q]]) {
    rig.draw(s, 0, 0, 1, 0);
    for (let i = 1; i <= 90; i++) {
      m.swimFromBoat(s, i < 45 ? 0 : 1, i < 45 ? -1 : 0, 1 / 60);
      rig.draw(s, i / 60, 1 / 60, 1, 0);
    }
  }
  assert.equal(kid.body.debug.free, 0);
  assert.equal(kid.body.count, 0);
  assert.ok(kid.root.position.distanceTo(bare.root.position) < 1e-12);
  assert.equal(kid.tilt.rotation.x, bare.tilt.rotation.x);
  assert.equal(kid.tilt.rotation.z, bare.tilt.rotation.z);
});

// The fan as drawn: its outline in its own frame, and its filled area.
function fanShape(sector) {
  const [face, rim] = sector.fan.children, at = rim.geometry.attributes.position;
  const outline = Array.from(rim.geometry.index.array, i => [at.getX(i), at.getZ(i)]);
  const tri = face.geometry.index.array, fill = face.geometry.attributes.position;
  let area = 0;
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [fill.getX(tri[i + k]), fill.getZ(tri[i + k])]);
    area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  }
  const inside = (x, z) => {
    let on = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [xi, zi] = outline[i], [xj, zj] = outline[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) on = !on;
    }
    return on;
  };
  return { outline, area, inside };
}

test("the fan starts at the drawn body, keeps its rim and never leaves out what is judged", () => {
  const reach = m.DUEL_REACH;
  for (const half of [Math.min(...m.DUEL_HALF_ANGLES.filter(Boolean)), m.DUEL_SEARCH_ANGLE, m.SECTOR_HALF_ANGLE]) {
    const sector = makeSector(new T.Group(), reach, half), plain = makeSector(new T.Group(), reach, half);
    const fan = rootFan(sector), rim = sector.fan.children[1].geometry.attributes.position;
    const judged = half * reach * reach, edge = [reach * Math.sin(half), -reach * Math.cos(half)];
    // With the body on the swimmer the fan is the sector it always was.
    fan.root(0, 0, 0.7);
    let shape = fanShape(sector);
    assert.ok(Math.abs(shape.area - 48 * 0.5 * reach * reach * Math.sin(half / 24)) < 1e-5, "unmoved area");
    for (let i = 0; i < plain.fan.children[0].geometry.attributes.position.count; i++) {
      for (const k of [0, 1, 2]) assert.equal(rim.array[i * 3 + k], plain.fan.children[0].geometry.attributes.position.array[i * 3 + k]);
    }
    // Body offsets in the fan's own frame: behind (a head-on push), to each side
    // (sliding past), askew, and ahead. Heading 0 makes the frame the world's.
    for (const [x, z] of [[0, BODY.shiftMax], [0.6, 0], [-0.6, 0], [0.5, 0.9], [-0.9, 0.4], [0, -0.5], [0.1, -0.3]]) {
      fan.root(x, z, 0);
      shape = fanShape(sector);
      // The rim has not moved.
      for (let i = 1; i <= 49; i++) assert.ok(Math.abs(Math.hypot(rim.getX(i), rim.getZ(i)) - reach) < 1e-5);
      // Everything judged is drawn.
      // (The rim is drawn as 48 chords, so stop a hair short of it.)
      for (let r = 0.1; r < reach - 0.02; r += 0.3) for (let a = -0.98; a <= 0.99; a += 0.14) {
        assert.ok(shape.inside(r * Math.sin(a * half), -r * Math.cos(a * half)), `judged point undrawn at ${r} ${a} for ${x}, ${z}`);
      }
      // What is drawn beyond that is one thin triangle along each edge the body is outside of.
      const out = [1, -1].map(sign => Math.max(0, (x * sign * -edge[1] + z * edge[0]) / reach));
      const extra = 0.5 * reach * (out[0] + out[1]);
      assert.ok(Math.abs(shape.area - 48 * 0.5 * reach * reach * Math.sin(half / 24) - extra) < 1e-4, `extra area for ${x}, ${z}`);
      assert.ok(extra <= reach * Math.hypot(x, z) * Math.sin(Math.max(half, Math.PI / 4)) + 1e-9);
      const behind = out[0] > 0 || out[1] > 0;
      // The body is a corner of the outline exactly when it stands outside the sector.
      assert.equal(shape.outline.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1e-6), behind, `body on the outline for ${x}, ${z}`);
      // Off an edge the drawn fan narrows towards the rim: three quarters of the way out,
      // it is within two fifths of the body's own distance from the judged edge.
      for (const sign of [1, -1]) if (out[sign > 0 ? 0 : 1] > 0) {
        const far = 0.75 * reach, width = out[sign > 0 ? 0 : 1] * 0.4;
        const nx = sign * -edge[1] / reach, nz = edge[0] / reach, ex = sign * edge[0] / reach, ez = edge[1] / reach;
        assert.ok(!shape.inside(ex * far + nx * (width + 0.02), ez * far + nz * (width + 0.02)), "tapers towards the rim");
      }
    }
    // The stick turns the fan: the same offset in the world lands elsewhere in its frame.
    fan.root(0, 1, Math.PI / 2);
    shape = fanShape(sector);
    assert.ok(shape.outline.some(([px, pz]) => Math.abs(px - 1) < 1e-6 && Math.abs(pz) < 1e-6), "offset turned into the fan's frame");
    // A fan reshaped for another fish keeps its join.
    sector.reshape(reach * 0.8, half * 0.9);
    fan.root(0, 1, 0);
    shape = fanShape(sector);
    assert.ok(shape.area > 0.9 * half * 0.64 * reach * reach && shape.outline.some(([px, pz]) => Math.abs(px) < 1e-6 && Math.abs(pz - 1) < 1e-6));
    assert.ok(judged > 0);
  }
});

test("the drawn body tells the fan how far a rock has pushed it, and nothing in open water", async () => {
  const kid = await captain(), p = swimmer(5, -57.2);
  let t = 0, worst = 0, open = 0;
  kid.draw(p, 0, 0, 1, 0);
  for (const [stick, seconds] of [[N, 2.8], [REST, 1.3], [[45, -26], 2.4], [N, 2]]) {
    for (let i = 0; i < seconds * 60; i++) {
      t += 1 / 60;
      frame(kid, p, stick, t, 1 / 60, []);
      const { x, z } = kid.body.offset;
      // The drawn root, but for the sway of a resting body, which the fan does not follow.
      assert.ok(Math.abs(kid.root.position.x - p.x - x) <= BODY.sway + 1e-9 && Math.abs(kid.root.position.z - p.z - z) < 1e-9, "offset is the drawn root");
      assert.ok(Math.abs(x - kid.body.debug.shiftX) < 1e-12 && Math.abs(z - kid.body.debug.shiftZ) < 1e-12);
      worst = Math.max(worst, Math.hypot(x, z));
      if (t < 0.6) open = Math.max(open, Math.hypot(x, z));
    }
  }
  assert.ok(worst > 0.9 && worst <= BODY.shiftMax + BODY.sway, "pushed off the rock: " + worst);
  assert.equal(open, 0, "on the swimmer in open water");
  // Out of the layer's hands the fan goes back to the judged apex at once.
  kid.draw(m.onDeck(m.HOME, 3, 1), t + 1, 1 / 60, 1, 0);
  assert.deepEqual(kid.body.offset, { x: 0, z: 0 });
});

// Yaw of the line through both shoulders against the hips, in degrees, positive to the swimmer's right.
function shoulders(kid, p) {
  const l = kid.bones.upperarm_l.getWorldPosition(new T.Vector3()), r = kid.bones.upperarm_r.getWorldPosition(new T.Vector3());
  const fx = Math.sin(p.heading), fz = -Math.cos(p.heading), dx = r.x - l.x, dz = r.z - l.z;
  // Square shoulders run across the heading: the right one at (-fz, fx).
  return Math.atan2(-(dx * fx + dz * fz), dx * -fz + dz * fx) * 180 / Math.PI;
}
const facing = (kid, p) => {
  const face = new T.Vector3(0, 0, 1).applyQuaternion(kid.bones.Head.getWorldQuaternion(new T.Quaternion()));
  return m.deltaAngle(p.heading, Math.atan2(face.x, -face.z)) * 180 / Math.PI;
};
// Swim north past `animals` for `seconds`, then report the body.
async function watch(animals, { at = [-4, -40], seconds = 2, stick = N, each } = {}) {
  const kid = await captain(), bare = await captain(false), p = swimmer(...at), q = swimmer(...at);
  let t = 0;
  kid.draw(p, 0, 0, 1, 0); bare.draw(q, 0, 0, 1, 0);
  for (let i = 0; i < seconds * 60; i++) {
    t += 1 / 60;
    animals.forEach((f, k) => f.place?.(f, p, t, k));
    frame(kid, p, stick, t, 1 / 60, animals);
    frame(bare, q, stick, t, 1 / 60, animals);
    each?.(kid, p, t, bare);
  }
  return { kid, bare, p, t };
}
const beside = (angle, far = 3) => Object.assign(fish(0, 0, 0), { place: (f, p) =>
  f.node.position.set(p.x + far * Math.sin(p.heading + angle), p.y, p.z - far * Math.cos(p.heading + angle)) });

test("a look at a fish shows in the back and shoulders, not only under the hat", async () => {
  for (const side of [1, -1]) {
    const { kid, bare, p } = await watch([beside(side * 60 * Math.PI / 180)], { stick: REST });
    const gaze = kid.body.debug.gaze * 180 / Math.PI;
    assert.ok(Math.abs(gaze - side * 60) < 3, "looks at the fish: " + gaze);
    const turned = shoulders(kid, p) - shoulders(bare, p), head = facing(kid, p) - facing(bare, p);
    // More than half of the look is in the shoulders, and the neck is asked for less than before.
    assert.ok(side * turned > 30 && side * turned < 42, "shoulders: " + turned);
    assert.ok(side * head > 52 && side * head < 66, "face: " + head);
    assert.ok(side * (head - turned) < 28, "neck and head beyond the shoulders: " + (head - turned));
    const { waist, back, chest, neck, head: top } = BODY.share;
    assert.ok(Math.abs(waist + back + chest + neck + top - 1) < 1e-9 && waist + back + chest >= 0.55 && neck + top <= 0.45);
  }
});

test("on the way somewhere the chest keeps to the course and only the head looks aside", async () => {
  for (const side of [1, -1]) {
    const { kid, bare, p } = await watch([beside(side * 60 * Math.PI / 180)]);
    const turned = shoulders(kid, p) - shoulders(bare, p), head = facing(kid, p) - facing(bare, p);
    assert.ok(side * turned > 4 && side * turned < 14, "shoulders: " + turned);
    assert.ok(side * head > 24 && side * head < 40, "face: " + head);
  }
  // A fish falling behind is let go, and so is one past the edge of the screen.
  assert.equal((await watch([beside(100 * Math.PI / 180)])).kid.body.target, null);
  const hidden = beside(40 * Math.PI / 180);
  const { kid } = await watch([hidden], { each: k => { k.body.inView = () => false; } });
  assert.equal(kid.body.target, null);
  assert.ok(Math.abs(kid.body.debug.gaze) < 0.05);
});

test("a switch of the rules never turns the body in one frame", async () => {
  const { Carry } = await import("../site/studies/captain-dive/kid-captain.mjs?v=kid52");
  for (const hz of [60, 30]) {
    const carry = new Carry(0.4); let last = carry.step(0, 1 / hz, false), most = 0;
    for (let i = 0; i < hz; i++) { const x = carry.step(0.8, 1 / hz, i === 0); most = Math.max(most, Math.abs(x - last) * hz); last = x; }
    assert.ok(most < 3.2, "rad/s: " + most);
    assert.equal(last, 0.8);
  }
  // Without a switch nothing is smoothed.
  const plain = new Carry(0.4); plain.step(0, 1 / 60, false);
  assert.equal(plain.step(0.5, 1 / 60, false), 0.5);
});

test("the head comes back unhurried when the fish is gone, and never past the way ahead", async () => {
  const f = beside(-60 * Math.PI / 180);
  const seen = [];
  await watch([f], { seconds: 4.5, stick: REST, each: (kid, p, t) => { if (t > 2) f.caught = true; seen.push([t, kid.body.debug.gaze, kid.body.c.gaze.goal]); } });
  const at = time => seen.find(([t]) => t >= time);
  assert.ok(at(2)[1] < -1, "looking left when the fish goes");
  let fastest = 0, over = 0;
  for (let i = 1; i < seen.length; i++) if (seen[i][0] > 2.05) {
    fastest = Math.max(fastest, Math.abs(seen[i][2] - seen[i - 1][2]) * 60);
    over = Math.max(over, seen[i][1]);
  }
  assert.ok(fastest <= BODY.gazeBack + 1e-6 && BODY.gazeBack < 0.5 * LIMITS.gaze[0], "return rate: " + fastest);
  assert.ok(at(2.3)[1] < -0.6, "still turned a moment later: " + at(2.3)[1]);
  assert.ok(Math.abs(seen.at(-1)[1]) < 0.03 && over < 0.03, `settles ahead: ${seen.at(-1)[1]}, past it by ${over}`);
});

test("beside a rock and under a blow the shoulders stay square", async () => {
  // Resting against the east face of the rock at (5, -64), a fish to the left.
  const rested = await watch([beside(-60 * Math.PI / 180)], { at: [8.1, -64], seconds: 2, stick: REST });
  assert.ok(rested.kid.body.debug.room < 0.05, "no room: " + rested.kid.body.debug.room);
  assert.ok(Math.abs(rested.kid.body.debug.gaze) > 0.9, "the head still turns");
  assert.ok(Math.abs(shoulders(rested.kid, rested.p) - shoulders(rested.bare, rested.p)) < 4, "shoulders square by the rock");
  // The same look in open water, then a blow: the look eases off and comes back without a jump.
  let peak = 0, low = Infinity, jump = 0, last = null;
  await watch([beside(60 * Math.PI / 180)], { seconds: 4, stick: REST, each: (kid, p, t) => {
    if (t > 2 && t < 2.02) p.brace = { age: 0, kind: "front", power: 1, vx: 0, vz: 0, ux: 0, uz: 1, back: 1, aside: 0 };
    if (p.brace) { p.brace.age += 1 / 60; if (p.brace.age > 0.72) p.brace = null; }
    const gaze = kid.body.debug.gaze;
    if (t < 2) peak = Math.max(peak, gaze);
    else if (t < 2.75) low = Math.min(low, gaze);
    if (last != null) jump = Math.max(jump, Math.abs(gaze - last) * 60);
    last = gaze;
  } });
  assert.ok(peak > 1 && low < BODY.braced * BODY.gazeMax + 0.06 && low > 0.3, `look under a blow: ${peak} then ${low}`);
  assert.ok(jump <= LIMITS.gaze[0] + 1e-6, "no jump: " + jump);
  assert.ok(last > 1, "back on the fish afterwards: " + last);
});
