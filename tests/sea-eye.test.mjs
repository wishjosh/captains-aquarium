import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import fs from "node:fs";
import { SEA_EYE, seaEyeGeometry, seaEyeMaterial, seaEyeSocket, seaEyes } from "../site/studies/faceted-habitat/sea-eye.mjs?v=kid72";

const pair = [-1, 1].map(side => ({ at: [side * .1, .05, .4], out: [side, .1, .2], radius: [.04, .052, .03], rim: "#886644" }));

test("one eye with its rim is as many triangles as the breams' eye, and every eye has its own range", () => {
  const g = seaEyeGeometry(T, pair);
  assert.equal(g.index.count / 3, 480);
  assert.equal(g.userData.eyeRanges.length, 2);
  for (const name of ["position", "normal", "seaEye", "color"]) assert.equal(g.attributes[name].count, g.attributes.position.count);
});

test("the ball is smooth: its normals point out of an ellipsoid, shared between neighbouring triangles", () => {
  const g = seaEyeGeometry(T, [pair[1]]), [start, end] = g.userData.eyeRanges[0], p = new T.Vector3(), n = new T.Vector3();
  const centre = new T.Vector3(...pair[1].at);
  for (let i = start; i < end; i++) {
    p.fromBufferAttribute(g.attributes.position, i).sub(centre); n.fromBufferAttribute(g.attributes.normal, i);
    assert.ok(Math.abs(n.length() - 1) < 1e-5);
    assert.ok(n.dot(p.normalize()) > .7, `normal ${i} leans away from the ball`);
    assert.equal(g.attributes.seaEye.getW(i), 0);
  }
  // Indexed, so no vertex is doubled along an edge: nothing can shade as a facet.
  assert.ok(g.index.count > g.attributes.position.count * 3);
});

test("left and right eyes mirror each other and both face outward", () => {
  const g = seaEyeGeometry(T, pair), half = g.attributes.position.count / 2, a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < half; i++) {
    a.fromBufferAttribute(g.attributes.position, i); b.fromBufferAttribute(g.attributes.position, i + half);
    assert.ok(Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6 && Math.abs(a.z - b.z) < 1e-6);
    // The painted direction is the same on both sides: the pupils look the same way.
    for (const k of ["getX", "getY", "getZ"]) assert.ok(Math.abs(g.attributes.seaEye[k](i) - g.attributes.seaEye[k](i + half)) < 1e-6);
  }
  const face = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3();
  for (const [eye, [start, end]] of g.userData.eyeRanges.entries()) for (let t = 0; t < g.index.count; t += 3) {
    const [i, j, k] = [0, 1, 2].map(o => g.index.getX(t + o));
    if (i < start || i >= end || j >= end || k >= end) continue;
    a.fromBufferAttribute(g.attributes.position, i); b.fromBufferAttribute(g.attributes.position, j); c.fromBufferAttribute(g.attributes.position, k);
    face.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    assert.ok(face.dot(a.add(b).add(c).divideScalar(3).sub(new T.Vector3(...pair[eye].at))) > 0, "a ball triangle faces inward");
  }
});

test("the material is the breams': smooth, the same roughness, pupil and glint drawn by the shader", () => {
  const m = seaEyeMaterial(T), shader = { vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>" };
  assert.equal(m.roughness, SEA_EYE.roughness);
  assert.equal(m.flatShading, false);
  m.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /seaPupil/);
  assert.match(shader.fragmentShader, /seaGlint/);
  assert.notEqual(seaEyeMaterial(T, { gaze: [.8, 1.5, 1.2] }).customProgramCacheKey(), m.customProgramCacheKey());
  const mesh = seaEyes(T, pair);
  assert.equal(mesh.name, "sea-eyes");
  mesh.geometry.dispose(); mesh.material.dispose(); m.dispose();
});

test("an eye cut into a body's own mesh has the same rim: a low ring on the skin, looking out on both sides of the head", () => {
  const head = new T.SphereGeometry(1, 40, 30).toNonIndexed().attributes.position, faces = Array.from({ length: head.count }, (_, i) => [head.getX(i), head.getY(i), head.getZ(i)]);
  for (const side of [-1, 1]) {
    const out = [side * .8, .36, .48], at = out.map(n => n * .97), R = .2, z = new T.Vector3(...out), middle = new T.Vector3(...at), away = p => new T.Vector3(...p).sub(middle);
    const { inner, outer, back } = seaEyeSocket({ at, radii: R, out }, faces);
    const flat = v => Math.sqrt(v.lengthSq() - v.dot(z) ** 2) / R;
    outer.forEach((p, i) => {
      assert.ok(flat(away(p)) >= 1.1 && flat(away(p)) <= 1.3, "as wide beside the white as the breams' rim, or a little less where the head falls away");
      assert.ok(Math.abs(new T.Vector3(...p).length() - 1) < .03, "its edge lies on the skin");
      assert.ok(Math.abs(away(inner[i]).length() / R - 1) < .02, "its other edge lies on the ball");
      const k = (i + 1) % outer.length, a = new T.Vector3(...inner[i]), b = new T.Vector3(...p).sub(a), c = new T.Vector3(...outer[k]).sub(a);
      assert.ok(b.cross(c).dot(z) > 0, "inner, outer, next outer: the face looks out");
    });
    assert.ok(away(back).dot(z) < -R, "closed inside the head");
  }
});

test("no shader asks whether a number passed between corners is exactly another: on a phone that comes out as speckles", () => {
  const found = [];
  for (const dir of ["captain-dive", "faceted-habitat"]) for (const name of fs.readdirSync(new URL(`../site/studies/${dir}/`, import.meta.url)).filter(n => n.endsWith(".mjs"))) {
    const text = fs.readFileSync(new URL(`../site/studies/${dir}/${name}`, import.meta.url), "utf8");
    // GLSL writes its numbers with a point: `part==1.`, `vDetail.x == 3.0`.
    for (const m of text.matchAll(/(?<![=!])[=!]=(?!=)\s*-?(\d+\.\d*|\.\d+)/g)) found.push(name + ": " + text.slice(Math.max(0, m.index - 12), m.index) + m[0]);
  }
  assert.deepEqual(found, []);
});
