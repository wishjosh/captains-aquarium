import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { moonlight } from "../site/studies/captain-dive/yaeyama3-night.mjs?v=kid64";

// What the renderer does (three.js r180, getProgram): one program for each key, made once, and one set of values for the
// material, that of the program which was made last.
function renderer() {
  const kept = new Map();
  const gl = { properties: { get: m => kept.get(m) ?? kept.set(m, {}).get(m) } };
  gl.draw = material => {
    const own = gl.properties.get(material), key = material.customProgramCacheKey();
    own.programs ??= new Set();
    if (own.programs.has(key)) return own.uniforms;
    const s = { uniforms: {}, vertexShader: "#include <project_vertex>", fragmentShader: "#include <opaque_fragment>" };
    material.onBeforeCompile(s, gl);
    own.programs.add(key);
    return own.uniforms = s.uniforms;
  };
  return gl;
}

for (const way of [["night", "first", "moon"], ["first", "night", "first", "moon"], ["moon"], ["moon", "late", "moon", "winter", "moon"]]) {
  test(`The full moon and the lamp stand where they are after ${way.join(", ")}`, () => {
    const scene = new T.Scene(), lights = moonlight(scene, { value: 0 }), gl = renderer();
    const stone = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
    stone.material.customProgramCacheKey = () => "stone";
    scene.add(stone);
    let values;
    for (const [i, season] of way.entries()) {
      lights.season(season);
      lights.lamp = lights.active ? { x: i, y: 1, z: 10 - i, reach: 4, warm: 1 } : 0;
      if (lights.active) lights.prepare();
      values = gl.draw(stone.material);
    }
    const i = way.length - 1;
    assert.equal(values.highMoon?.value, 1);
    assert.equal(values.warmth?.value, 1);
    assert.deepEqual(values.handLight.value.toArray(), [i, 1, 10 - i, .25]);
  });
}
