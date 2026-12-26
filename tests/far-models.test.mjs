import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { createTurtle } from "../site/studies/captain-dive/far-turtle.mjs?v=kid49";
import { createDolphin } from "../site/studies/captain-dive/far-dolphin.mjs?v=kid49";
import { createShip } from "../site/studies/captain-dive/far-ship.mjs?v=kid49";
import { brighten } from "../site/studies/captain-dive/far-mesh.mjs?v=kid49";
import { readFileSync } from "node:fs";

function meshes(root) {
  const result = [];
  root.traverse(o => { if (o.isMesh) result.push(o); });
  return result;
}

function triangles(root) {
  return meshes(root).reduce((sum, { geometry }) =>
    sum + (geometry.index?.count ?? geometry.attributes.position.count)/3, 0);
}

function dimensions(root) {
  return new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
}

function pointsIn(root, points) {
  for (const point of points.flat()) {
    assert.ok(point.isObject3D);
    assert.ok(root.getObjectById(point.id));
    assert.ok(point.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite));
  }
}

function finiteModel(root) {
  root.updateMatrixWorld(true);
  root.traverse(o => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name);
    if (!o.isMesh) return;
    for (const attribute of Object.values(o.geometry.attributes).concat(o.geometry.morphAttributes.position ?? [])) {
      assert.ok(attribute.array.every(Number.isFinite), o.name);
    }
    assert.ok(o.morphTargetInfluences?.every(Number.isFinite) ?? true);
  });
}

test("animals and ship expose local-space targets and meet the length and mesh budgets", () => {
  const turtle = createTurtle(T), dolphin = createDolphin(T), ship = createShip(T);
  const turtleLength = dimensions(turtle.root).x;
  const dolphinLength = dimensions(dolphin.root).x;
  const { x: shipLength, z: shipBeam } = dimensions(ship.root.getObjectByName("Hull and fittings"));
  assert.ok(Math.abs(turtleLength-1.6) < .08, turtleLength);
  assert.ok(Math.abs(dolphinLength-2.6) < .08, dolphinLength);
  assert.ok(Math.abs(shipLength-17) < .18, shipLength);
  assert.ok(Math.abs(shipBeam-4.6) < .1, shipBeam);
  assert.deepEqual(Object.keys(turtle.points), ["head","flipper","shell"]);
  assert.deepEqual(Object.keys(dolphin.points), ["head","fin","tail"]);
  assert.deepEqual(Object.keys(ship.points), ["net","barnacles","anchor"]);
  for (const [model,cap] of [[turtle,2500],[dolphin,1800],[ship,9000]]) {
    assert.ok(model.root.isGroup);
    assert.ok(triangles(model.root) > 0 && triangles(model.root) <= cap, `${model.root.name}: ${triangles(model.root)}`);
    model.root.position.set(12,-9,5);
    model.root.rotation.y = Math.PI/2;
    pointsIn(model.root,Object.values(model.points));
    finiteModel(model.root);
  }
});

test("every fin profile is different in side silhouette and eight dolphins share resources", () => {
  const school = Array.from({length:8},(_,i) => createDolphin(T,{fin:i%6,tone:.75,scale:i===7 ? .85 : 1}));
  const bodies = school.map(dolphin => dolphin.root.children[0]);
  assert.equal(new Set(bodies.map(body => body.geometry)).size,1);
  assert.equal(new Set(bodies.map(body => body.material)).size,1);
  const fins = school.map(dolphin => dolphin.root.getObjectByName("Dorsal fin").geometry);
  const silhouettes = fins.slice(0,6).map(geometry => {
    const positions = geometry.attributes.position;
    const outline = new Set();
    for (let i = 0; i < positions.count; i++) {
      if (positions.getZ(i) === 0) outline.add([positions.getX(i),positions.getY(i)].join(","));
    }
    return [...outline].sort().join(":");
  });
  assert.equal(new Set(silhouettes).size,6);
  assert.equal(fins[0],fins[6]);
  assert.equal(fins[1],fins[7]);
  assert.equal(school[7].root.scale.x,.85);
  assert.notEqual(createDolphin(T,{tone:0}).root.children[0].material.color.r,bodies[0].material.color.r);
  assert.ok(school.every(dolphin => triangles(dolphin.root) <= 1800));
  school[0].update(.27,.016,{leap:.8});
  assert.notDeepEqual(bodies[0].morphTargetInfluences,bodies[6].morphTargetInfluences);
});

test("turtle strokes followed by a glide, dolphin bends vertically, and numerical edge inputs stay finite", () => {
  const turtle = createTurtle(T), dolphin = createDolphin(T);
  const tip = new T.Vector3();
  const flapHeight = t => {
    turtle.update(t,.016,{speed:1});
    return turtle.points.flipper.getWorldPosition(tip).y;
  };
  assert.ok(Math.abs(flapHeight(.51)-flapHeight(1.16)) > .35);
  assert.ok(Math.abs(flapHeight(1.8)-flapHeight(2.6)) < .035);
  dolphin.update(.34,.016,{speed:1});
  const before = dolphin.points.tail.position.clone();
  dolphin.update(.78,.016,{speed:1});
  assert.ok(Math.abs(before.y-dolphin.points.tail.position.y) > .21);
  assert.equal(before.x,dolphin.points.tail.position.x);
  assert.equal(before.z,dolphin.points.tail.position.z);
  dolphin.update(0,.016,{leap:1});
  assert.equal(dolphin.root.children[0].morphTargetInfluences[1],.364);
  for (const model of [turtle,dolphin]) {
    for (const value of [-1e100,-2.8,0,2.8,Infinity,NaN]) {
      model.update(value,value,{speed:value,turn:value,pitch:value,leap:value});
      pointsIn(model.root,Object.values(model.points));
      finiteModel(model.root);
    }
  }
});

test("ship fouling meshes toggle independently and the repaired version uses new paint", () => {
  const ship = createShip(T), repaired = createShip(T,{repaired:true});
  assert.equal(ship.points.net.length,3);
  for (const [i,knot] of ship.points.net.entries()) {
    for (const other of ship.points.net.slice(i+1)) assert.ok(knot.position.distanceTo(other.position) >= 1);
  }
  assert.ok(new T.Box3().setFromObject(ship.net,true).min.x < -9);
  assert.equal(ship.points.barnacles.length,5);
  assert.deepEqual(["net","barnacles","anchor"].map(name => ship[name].visible),[true,true,true]);
  ship.net.visible = false;
  assert.equal(ship.barnacles.visible,true);
  assert.equal(ship.anchor.visible,true);
  assert.deepEqual(["net","barnacles","anchor"].map(name => repaired[name].visible),[false,false,false]);
  const colors = model => model.root.children[0].geometry.getAttribute("color").array;
  assert.ok(colors(ship).some((v,i) => v !== colors(repaired)[i]));
  assert.ok(triangles(repaired.root) <= 9000);
  finiteModel(repaired.root);
});

test("the turtle and the dolphin share the fishes' round white eyes, clear of the head and level on both sides", () => {
  for (const [model, bodyLength] of [[createTurtle(T),1.6],[createDolphin(T),2.6]]) {
    model.root.updateMatrixWorld(true);
    const mesh = model.root.getObjectByName("eyes"), { position } = mesh.geometry.attributes, v = new T.Vector3();
    assert.equal(mesh.material.name, "Sea eye");
    const eyes = mesh.geometry.userData.eyeRanges.map(([start, end]) => {
      const box = new T.Box3();
      for (let i = start; i < end; i++) box.expandByPoint(mesh.localToWorld(v.fromBufferAttribute(position,i)));
      return box;
    }).sort((a,b) => a.min.z-b.min.z);
    assert.equal(eyes.length, 2);
    const [left, right] = eyes.map(box => box.getSize(new T.Vector3()));
    for (const eye of [left, right]) assert.ok(eye.y/bodyLength > .05 && eye.y/bodyLength < .11, `${model.root.name}: ${eye.y/bodyLength}`);
    assert.ok(Math.abs(left.y-right.y) < 1e-6);
    assert.ok(Math.abs(eyes[0].min.z+eyes[1].max.z) < 1e-6);
  }
});

test("an animal brightened for the sea keeps the eye material that draws its pupils", () => {
  for (const model of [createTurtle(T), createDolphin(T)]) {
    const body = model.root.children[0].material, eyes = model.root.getObjectByName("eyes"), before = eyes.material;
    brighten(model.root, color => color.multiplyScalar(1.3));
    assert.equal(eyes.material, before, model.root.name);
    assert.equal(eyes.material.name, "Sea eye");
    assert.notEqual(model.root.children[0].material, body);
  }
});

test("no far scene paints every part of an animal with one material", () => {
  for (const name of ["far-turtle-sea", "far-deck-sea", "far-deck-lens", "far-exhibit", "far-world"]) {
    const source = readFileSync(new URL(`../site/studies/captain-dive/${name}.mjs`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /isMesh\)\s*node\.material\s*=/, name);
  }
});
