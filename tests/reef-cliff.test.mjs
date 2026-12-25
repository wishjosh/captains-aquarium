import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wall, bedDepth, routeDepth, zAt, plungeAt, cliffPitch, sameLayer, reef } from "../site/studies/captain-dive/reef-sea.mjs?v=kid44";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";

const previous = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { KidCaptain } = await import("../site/studies/captain-dive/kid-captain.mjs");
const { newSwimmer, swimFromBoat, CAPTAIN } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid44");
const { Outing, followGroup } = await import("../site/studies/captain-dive/reef-companions.mjs?v=kid44");
if (previous === undefined) delete globalThis.location;
else globalThis.location = previous;

test("left and centre drop, right bypass and the two water layers share the same contours", () => {
  assert.deepEqual([-33,-31,-29,-22,-8,0,4,6,8,27].map(wall), [0,.5,1,1,1,1,1,.5,0,0]);
  for (const x of [-29,-22,0,4,8,22]) {
    const steep = x < 8;
    const fall = bedDepth(x,100) - bedDepth(x,94);
    assert.ok(steep ? fall > 8.9 : fall < 3.4);
    const p = d => ({ x, z: zAt(d) });
    assert.ok(sameLayer(p(94),p(83)) && sameLayer(p(102),p(122)));
    assert.ok(!sameLayer(p(83),p(122)) && !sameLayer(p(98),p(98)));
    assert.equal(sameLayer(p(101),p(122)), !steep);
    const pitch = d => cliffPitch(plungeAt(x,zAt(d))) * 180/Math.PI;
    assert.ok(Math.abs(pitch(99) - (steep ? 60 : 46.29)) < .02);
    assert.equal(pitch(89),pitch(108));
  }
});

// Shortest distance to a sampled surface, including a shallower adjacent lane.
function clearance(x,d,y) {
  let min = Infinity;
  for (let a=-40; a<=40; a++) for (let b=-40; b<=40; b++) {
    const h = y + bedDepth(x+a/10,d+b/10);
    min = Math.min(min, (a*a+b*b)/100 + h*h);
  }
  return Math.sqrt(min);
}
test("the whole steep swim clears the face by about three metres in either direction", () => {
  for (const x of [-29,-22,-8,0,3,4]) for (let d=96; d<=102; d+=.25) {
    const gap = clearance(x,d,-routeDepth(zAt(d),x));
    assert.ok(gap >= (x===-29 || x===4 ? 2.55 : 3) && gap < 3.51, [x,d,gap].join(","));
  }
});

test("traversing the new east shoulder has no vertical step and seven followers stay clear", () => {
  for (const sign of [1,-1]) {
    const x = sign===1 ? 0 : 11, z = zAt(100);
    const p = {...newSwimmer(), x, z, y:-routeDepth(z,x), heading:sign*Math.PI/2};
    const group = new Outing();
    for(let s=0; s<7; s++) group.join({s, node:{position:p}, heading:p.heading},-2);
    for(let i=0; i<360; i++) {
      const y = p.y;
      swimFromBoat(p,sign,0,1/60);
      followGroup(group,p,i/60,1/60,reef);
      assert.ok(Math.abs(p.y-y)<.16 && p.y-reef.bottom(p.x,p.z)>1.37);
      for (const {orb} of group.fish) {
        assert.ok(orb.y - reef.bottom(orb.x,orb.z) >= .569);
      }
    }
    assert.ok(sign*(p.x-x)>10);
  }
});

test("both swim clips lift the torso and the face on ascent, then return to level", async () => {
  assert.equal(CAPTAIN.model, "kid");
  const bytes = readFileSync(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb",import.meta.url));
  const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"");
  const c = new KidCaptain(asset,new T.Scene());
  const eye = () => c.bones.Head.getWorldQuaternion(new T.Quaternion());
  const forward = new T.Vector3(0,0,1).applyQuaternion(eye().invert());
  const point = name => c.bones[name].getWorldPosition(new T.Vector3());
  const degrees = v => Math.atan2(v.y,v.z)*180/Math.PI;
  const p = {x:0,y:-12,z:zAt(99),heading:Math.PI,cruise:1};
  for (const period of [40/30,52/30]) {
    for(let i=0; i<period*30; i++) {
      p.stroke = {time:i/30, period};
      c.draw(p,i/30,i ? 1/30 : 0,1,1);
      const torso = degrees(point("neck_01").sub(point("pelvis")));
      const face = degrees(forward.clone().applyQuaternion(eye()));
      assert.ok(torso>56 && torso<67 && face>52 && face<61, [period,i,torso,face].join(","));
    }
    c.draw(p,period,1/30,1,0);
    assert.equal(Math.abs(c.tilt.rotation.x),0);
    assert.ok(degrees(forward.clone().applyQuaternion(eye())) < -22);
    c.draw({...p,heading:0},period,1/30,1,1);
    assert.equal(c.tilt.rotation.x,1.08);
  }
});
