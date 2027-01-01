import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };
const { headingTo, heeded, turnRound, TURN } = await import("../site/studies/captain-dive/yaeyama-heed.mjs?v=kid74");
const { BOWL, holdFrom, stepUp } = await import("../site/studies/captain-dive/yaeyama-bowl.mjs?v=kid74");
const { loadLife } = await import("../site/studies/captain-dive/yaeyama-life.mjs?v=kid74");
const S = await import("../site/studies/captain-dive/yaeyama-sea.mjs?v=kid74");
const Two = await import("../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid74");
const Five = await import("../site/studies/captain-dive/yaeyama5-land.mjs?v=kid74");
const { talks } = await import("../site/studies/captain-dive/yaeyama-words.mjs?v=kid74");
const make = await loadLife(["nagi"]);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

test("he turns round to who speaks without a jump, at a child's pace, and comes to rest on them", () => {
  for (const rate of [60, 30]) for (const from of [-3, -1.2, .4, 2.9]) for (const most of [TURN.land, TURN.water]) {
    const who = { x: 0, z: 0, heading: from, fromHeading: from - .01 }, to = headingTo(who, { x: 2, z: -2 });
    let last = 0, t = 0;
    for (; t < 3; t += 1 / rate) {
      const before = who.heading;
      turnRound(who, to, 1 / rate, most);
      const speed = (who.heading - before) * rate;
      assert.ok(Math.abs(speed) <= most + 1e-6, "no faster than small steps carry");
      assert.ok(Math.abs(speed - last) <= TURN.gather * most * 2 / rate + 1e-6, "gathers speed, never jumps");
      last = speed;
    }
    assert.ok(Math.abs(wrap(to - who.heading)) < .02, "faces them: " + wrap(to - who.heading));
    assert.ok(Math.abs(who.heading - who.fromHeading - .01) < 1e-6, "the drawing between two steps turns along");
    assert.ok(Math.abs(who.heading - from) <= Math.PI + .1, "the short way round");
  }
  assert.ok(Math.abs(headingTo({ x: 0, z: 0 }, { x: 0, z: -5 })) < 1e-9, "north is 0");
  assert.ok(Math.abs(headingTo({ x: 0, z: 0 }, { x: 5, z: 0 }) - Math.PI / 2) < 1e-9, "east a quarter on");
});
test("he looks at who speaks, on his own line at the one he answers, and never at a voice on the radio", () => {
  const nagi = { x: 1 }, grandpa = { x: 2 }, lines = [["doctor", ""], ["kid", ""], ["nagi", ""], ["kid", ""], ["grandpa", ""], ["kid", ""]];
  assert.deepEqual(lines.map((_, i) => heeded(lines, i, { nagi, grandpa })), [null, nagi, nagi, nagi, grandpa, grandpa]);
  assert.deepEqual(lines.map((_, i) => heeded(lines, i, { nagi: false, grandpa: false })), Array(6).fill(null));
  assert.equal(heeded([["grandpa", ""], ["kid", ""]], 1, { nagi, grandpa: false }), null);
  // The red soil is shown with Nagi's first word there.
  assert.equal(talks.getto[0][0], "nagi");
  assert.equal(talks.arrive[0][0], "nagi");
});
test("he steps up to the bowl from any side and stands before it, and the shoal does not take it for walking", () => {
  const bowl = { x: 1, z: 2 };
  for (let a = 0; a < 6.28; a += .5) for (const far of [.05, .6, 1.12, 2.1]) {
    const who = { x: bowl.x + Math.cos(a) * far, z: bowl.z + Math.sin(a) * far, fromX: 0, fromZ: 0, heading: 0, phase: .2, moving: 0, speed: 0 };
    let t = 0;
    for (; t < 2; t += 1 / 60) { const x = who.x, z = who.z; stepUp(who, holdFrom(who, bowl), 1 / 60); assert.ok(Math.hypot(who.x - x, who.z - z) * 60 <= BOWL.pace + 1e-6); assert.ok(who.phase >= 0 && who.phase < 1); }
    assert.ok(Math.abs(Math.hypot(who.x - bowl.x, who.z - bowl.z) - BOWL.far) < .01);
    assert.equal(who.speed, 0);
  }
  assert.ok(BOWL.rim < BOWL.far && BOWL.far - BOWL.rim * Math.cos(BOWL.round) > .3, "the bowl lies before him, not in him");
});

const foot = (node, side) => node.userData.bones["foot_" + side].getWorldPosition(new T.Vector3());
const hand = (node, side) => node.localToWorld ? node.worldToLocal(node.userData.bones["hand_" + side].getWorldPosition(new T.Vector3())).divideScalar(node.userData.height) : null;
const hold = (node, state, seconds = 1.5) => { for (let t = 0; t < seconds; t += 1 / 60) node.userData.update(1 / 60, state); node.updateMatrixWorld(true); return node; };
test("Nagi turns and moves along in small steps: a foot on the ground stays where it is", () => {
  const moves = {
    turn: [2.6, (n, t) => { n.rotation.y += Math.min(2.6 - n.rotation.y, 3.2 / 60 * Math.min(1, t * 6, (2.6 - n.rotation.y) * 1.25)); }],
    aside: [3, (n, t) => { if (t < 2.4) n.position.x += 1.15 / 60; }],
  };
  for (const [name, [seconds, move]] of Object.entries(moves)) {
    const n = hold(make("nagi"), { steps: true }), H = n.userData.height, ground = foot(n, "l").y, last = {}, lifts = { l: 0, r: 0 }, up = {};
    let worst = 0;
    for (let t = 0; t < seconds; t += 1 / 60) {
      move(n, t);
      n.updateMatrixWorld(true);
      n.userData.update(1 / 60, { steps: true });
      n.updateMatrixWorld(true);
      let down = 0;
      for (const side of ["l", "r"]) {
        const at = foot(n, side), air = at.y - ground > .004 * H;
        assert.ok(at.y > ground - .004 * H, name + ": no foot goes into the ground");
        if (!air) { down++; if (last[side] && !up[side]) worst = Math.max(worst, Math.hypot(at.x - last[side].x, at.z - last[side].z) * 60 / H); }
        if (air && !up[side]) lifts[side]++;
        up[side] = air;
        last[side] = at;
      }
      assert.ok(down, name + ": one foot is always down");
    }
    assert.ok(lifts.l >= 2 && lifts.r >= 2, name + ": both feet step " + JSON.stringify(lifts));
    assert.ok(worst < .25, name + ": a foot on the ground slides by " + worst);
    // At rest again under the body, as Nagi stands.
    const still = hold(make("nagi"), { steps: true });
    for (const side of ["l", "r"]) { const at = n.worldToLocal(foot(n, side)), as = still.worldToLocal(foot(still, side)); assert.ok(Math.hypot(at.x - as.x, at.z - as.z) < .03 * H, name + ": " + side + " is " + Math.hypot(at.x - as.x, at.z - as.z) / H + " from its place"); }
  }
});
test("Nagi waves beside the hat, shows the ground with a low hand, and treads water without standing", () => {
  const stand = hand(hold(make("nagi"), {}), "r"), n = make("nagi");
  hold(n, { pose: "wave" });
  for (let i = 0; i < 40; i++) {
    n.userData.update(1 / 30, { pose: "wave" });
    n.updateMatrixWorld(true);
    const at = hand(n, "r");
    assert.ok(Math.hypot(at.x, at.z) > .235 && at.y > .66, "the wrist up outside the brim, .212 of the height: " + at.toArray());
  }
  const down = hand(hold(make("nagi"), { pose: "down" }), "r");
  assert.ok(down.z > stand.z + .14 && down.y < .56 && down.y > .3, "low and ahead: " + down.toArray());
  const f = hold(make("nagi"), { afloat: true }), lows = [];
  for (let i = 0; i < 120; i++) { f.userData.update(1 / 30, { afloat: true }); f.updateMatrixWorld(true); lows.push(foot(f, "l").y - foot(f, "r").y); }
  assert.ok(Math.max(...lows) > .02 * f.userData.height && Math.min(...lows) < -.02 * f.userData.height, "one leg after the other");
  assert.ok(hand(f, "l").x > .2 && hand(f, "r").x < -.2, "arms out on the water: " + [hand(f, "l").x, hand(f, "r").x, hand(make("nagi"), "l").x]);
});
test("where Nagi speaks first is in the picture from where he starts", () => {
  // At 412 and 320 wide the picture shows about 4.8 to each side of him; Nagi's hat is .57 wide on each side.
  for (const [name, start] of Object.entries(Two.STARTS2)) { const post = Two.POSTS2[name]; if (post) assert.ok(Math.abs(post.x - start.x) < 4.2, name + " " + (post.x - start.x)); }
  assert.ok(Math.abs(Five.NAGI.x - Five.CLEFT.x) < 4.2);
  assert.ok(S.POSTS && S.STARTS);
});
