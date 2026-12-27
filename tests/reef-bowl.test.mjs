import { test } from "node:test";
import assert from "node:assert/strict";
import { HOME, DEEP_BUOY, BUOYS, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid51";
import { BOWL, bowlPlace, bowlRadius, bowlSlot, BOWL_SWELL } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid51";
import { makeBowl } from "../site/studies/captain-dive/reef-bowl.mjs?v=kid51";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { BOAT, boatPlace, rocks, reef, duelEntries } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid51");
const { makeBoat } = await import("../site/studies/captain-dive/reef-boat.mjs?v=kid51");
const { T, makeBuoy, shoreStones } = await import("../site/studies/captain-dive/reef-world.mjs?v=kid51");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;

function setup() {
  const scene = new T.Scene();
  const draw = makeBoat(scene, BUOYS.map(h => makeBuoy(scene, h, reef.bottom)));
  const show = makeBowl(scene, new T.SphereGeometry(1), new T.MeshBasicMaterial(), duelEntries.length);
  return { scene, draw, show, route: new BoatRoute(boatPlace) };
}

test("the half-submerged bowl clears each berth, the mooring and rocks", () => {
  const { scene, draw, show, route } = setup();
  const tank = scene.getObjectByName("Floating bowl"), r = bowlRadius(7, .26);
  assert.equal(tank.scale.x, bowlRadius(0));
  assert.ok(2 * r >= 0.8 * BOAT.beam && 2 * r <= 1.35 * BOAT.beam);
  const line = scene.getObjectByName("Mooring");
  const mat = new T.Matrix4(), point = new T.Vector3(), seg = new T.Line3();
  // Test triangles: boxes at the pointed corners extend well past the stones.
  const shore = shoreStones(reef.bottom).flatMap(([x,y,z,w,h,d,a]) => {
    const mesh = new T.DodecahedronGeometry(1).scale(w,h,d).rotateY(a).translate(x,y,z);
    const vertices = mesh.attributes.position, triangles = [];
    for (let i = 0; i < vertices.count; i += 3) {
      triangles.push(new T.Triangle().setFromAttributeAndIndices(vertices,i,i+1,i+2));
    }
    return triangles;
  });
  for (const home of BUOYS) {
    route.follow(home, 10);
    const gaps = {};
    function check(name, gap) {
      gaps[name] = Math.min(gaps[name] ?? Infinity, gap);
      assert.ok(gap > 0, name + " gap " + gap);
    }
    for (let i = 0; i < 360; i++) {
      const t = i / 30;
      draw({x:route.x, y:0, z:route.z}, t, null, route);
      show(Array.from({length:7}, (_,bowlSlot) => ({bowlSlot,bowlAt:t-.26,
        node:new T.Object3D(),baseScale:new T.Vector3(1,1,1)})), route, t, 0);
      assert.ok(Math.abs(tank.scale.x-r)<1e-8);
      const c = tank.position;
      assert.ok(tank.visible && line.visible && Math.abs(c.y - 0.012) < 0.07);
      for (const name of ["Dinghy", "Stern motor", "Pilot seat", "Bow lantern"]) {
        const part = scene.getObjectByName(name);
        part.updateWorldMatrix(true, false);
        if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
        check(name, part.geometry.boundingBox.distanceToPoint(part.worldToLocal(point.copy(c))) * BOAT.scale - r);
      }
      const pilot = scene.getObjectByName("Buoy pilot");
      const clearance = new T.Box3().setFromObject(pilot);
      check("Buoy pilot", clearance.distanceToPoint(c) - r);
      for (const b of BUOYS) check("buoy and drop line", Math.hypot(b.x-c.x,b.z-c.z) - 0.55 - r);
      for (let j = 0; j < line.count; j++) {
        line.getMatrixAt(j, mat);
        seg.start.set(0,-0.5,0).applyMatrix4(mat);
        seg.end.set(0,0.5,0).applyMatrix4(mat);
        check("mooring", seg.closestPointToPoint(c, true, point).distanceTo(c) - 0.028 - r);
      }
      for (const tri of shore) check("basalt", tri.closestPointToPoint(c,point).distanceTo(c)-r);
      for (const [x,z,w,d,h] of rocks) {
        const dx = Math.max(0, Math.abs(c.x - x) - 1.3*w);
        const dz = Math.max(0, Math.abs(c.z - z) - 1.3*d);
        check("reef", Math.hypot(dx,dz,Math.max(0,c.y-reef.bottom(x,z)-h)) - r);
      }
    }
    console.log(home===HOME?"home":home===DEEP_BUOY?"deep":"middle",gaps);
  }
});

test("the tow trails a turn, clears the hull and docks without a jump", () => {
  const radius = bowlRadius(7);
  let step = 0, hull = Infinity, buoy = Infinity;
  for (const reverse of [0.25, 0.7, 1.5, 3, 4.6, 6, 10]) {
    const route = new BoatRoute(boatPlace);
    let before = bowlPlace(route,0,radius);
    for (let i = 1; i <= (reverse + 12.5) * 60; i++) {
      const t = i / 60;
      route.follow(t <= reverse ? DEEP_BUOY : HOME, 1/60);
      const c = bowlPlace(route,t,radius), dx = c.x-route.x, dz = c.z-route.z;
      const x = dx * Math.cos(route.yaw) - dz * Math.sin(route.yaw);
      const z = dx * Math.sin(route.yaw) + dz * Math.cos(route.yaw);
      hull = Math.min(hull, Math.hypot(Math.max(0,-x-3.75), Math.max(0,Math.abs(z)-BOAT.beam/2))-radius);
      for (const b of BUOYS) buoy = Math.min(buoy, Math.hypot(c.x-b.x,c.z-b.z)-0.55-radius);
      step = Math.max(step, Math.hypot(c.x-before.x,c.z-before.z));
      // At full speed on the straight reach the line is stretched.
      if (t===5 && reverse===6) assert.ok(-x > BOWL.aft + 0.35);
      before = c;
    }
    assert.ok(!route.moving && route.target === HOME);
  }
  console.log({step,hull,buoy});
  assert.ok(hull > 0 && buoy > 0 && step < 1.5);
});

test("each arrival adds one shadow and one swimmer, up to fourteen species", () => {
  const { scene, draw, show, route } = setup();
  const fish = [...new Set(duelEntries.map(e=>e.s))].map(s => ({
    s, caught:true, bowlSlot:null, node:new T.Object3D(), baseScale:new T.Vector3(1,1,1),
  }));
  const cast = scene.getObjectByName("Bowl fish shadows");
  const tank = scene.getObjectByName("Floating bowl");
  assert.equal(new Set(fish.map(f=>f.s)).size,14);
  for (let i=0; i<fish.length; i++) {
    draw({x:0,y:-4,z:6}, i, null, route);
    show(fish, route, i-0.001, 0);
    assert.equal(cast.count,i);
    fish[i].bowlSlot=i;
    show(fish, route, i, 0);
    assert.equal(cast.count,i+1);
    draw({x:0,y:0,z:6}, i, null, route);
    show(fish, route, i, 0);
    assert.ok(tank.visible && !cast.parent.visible);
    for (const {node} of fish.slice(0,i+1)) {
      assert.ok(node.position.distanceTo(tank.position)+node.scale.x*0.725 < tank.scale.x);
    }
  }
});

test("each contact swells once and changes settled fish length by a constant step", () => {
  const size = n => bowlRadius(n) * bowlSlot(0,n,0).scale;
  for (let n=1; n<=10; n++) {
    assert.equal(bowlRadius(n,0), bowlRadius(n-1));
    assert.ok(bowlRadius(n,.26) > bowlRadius(n));
    assert.equal(bowlRadius(n,BOWL_SWELL),bowlRadius(n));
    assert.ok(Math.abs(bowlRadius(n)/BOWL.radius - Math.min(1.5,1+(n-1)/12)) < 1e-8);
    if (n>1) assert.ok(Math.abs(size(n-1)-size(n)-.052*BOWL.radius)<1e-8);
  }
});
