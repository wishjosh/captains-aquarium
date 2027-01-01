// How everything in the trench is painted. One rule for all of it: in the dark a body has the colour of the water behind
// it and cannot be told from it; in the round light of the lamp it comes out in its own colours. The light an animal makes
// itself is the other way round. The numbers written into the shaders are screen colours, so a picture for a card is
// painted by the same rule as the sea.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint, glslRaw } from "./palette.mjs?v=kid76";
export { T, glslRaw };
export const LOOK = paint.mariana;

// The eye of the picture: `cam` where its middle is, `half` how far it goes from there, `size` in pixels.
export const shared = {
  time: { value: 0 }, lamp: { value: new T.Vector3(0, 0, 1) }, lit: { value: 0 }, glow: { value: 1 },
  cam: { value: new T.Vector2() }, half: { value: new T.Vector2(4, 8) }, size: { value: new T.Vector2(400, 800) },
  waterTop: { value: new T.Vector3() }, waterLow: { value: new T.Vector3() },
};
export const raw = (hex, into = new T.Vector3()) => into.set(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));

export const head = `
  uniform float time, lit, glow;
  uniform vec3 lamp, waterTop, waterLow;
  uniform vec2 cam, half_, size;
  // Where this pixel is in the plane of the submersible, and how much of the lamp's light is there.
  vec2 here() { return cam + (gl_FragCoord.xy / size * 2. - 1.) * half_; }
  float lampAt(vec2 p) { return lit * (1. - smoothstep(lamp.z * .74, lamp.z, distance(p, lamp.xy))); }
  vec3 waterAt(vec2 p) {
    vec3 w = mix(waterLow, waterTop, smoothstep(-.1, 1.05, gl_FragCoord.y / size.y));
    float r = distance(p, lamp.xy) / max(.01, lamp.z);
    // A round of warm light that ends in a soft lip. It only ever makes the water lighter: by day it is hardly seen.
    float round_ = .28 * (1. - smoothstep(.06, 1., r)) + .085 * (1. - smoothstep(.86, 1., r));
    return max(w, mix(w, ${glslRaw(LOOK.lampWater)}, lit * round_));
  }
`;
export const uniforms = (extra = {}) => ({ ...Object.fromEntries(Object.entries(shared).map(([k, v]) => [k === "half" ? "half_" : k, v])), ...extra });

/**
 * A body. `move`: GLSL that changes `p`, a point of the shape. `skin`: GLSL that sets `vec3 ink` (its colour)
 * and may lower `float solid` (clear flesh) and raise `float own` (light it keeps in the shade).
 */
export function bodyMaterial({ attributes = "", move = "", skin, extra, side = T.FrontSide, smoothFaces = false }) {
  return new T.ShaderMaterial({
    uniforms: uniforms(extra), side,
    vertexShader: `
      ${attributes}
      uniform float time;
      varying vec3 vView, vRest, vNormal2;
      varying vec4 vPart;
      #include <common>
      #include <skinning_pars_vertex>
      void main() {
        vec3 p = position;
        vPart = part;
        vRest = position;
        vec3 n = normal;
        ${move}
        vec3 transformed = p, objectNormal = n;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vec4 view = modelViewMatrix * vec4(transformed, 1.);
        vView = view.xyz;
        vNormal2 = normalMatrix * objectNormal;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      ${head}
      varying vec3 vView, vRest, vNormal2;
      varying vec4 vPart;
      void main() {
        vec2 at = here();
        vec3 N = ${smoothFaces ? "normalize(vNormal2)" : "normalize(cross(dFdx(vView), dFdy(vView)))"};
        if (N.z < 0.) N = -N;
        float light = lampAt(at), edge = 1. - clamp(N.z, 0., 1.);
        vec3 ink = vec3(1.);
        float solid = 1., own = 0.;
        ${skin}
        // The lamp stands between the eye and the animals: its near side is bright, and nothing falls into black.
        vec3 L = normalize(vec3((lamp.xy - at) * .8, 2.));
        float day = .66 + .38 * max(0., dot(N, L)) + .10 * N.y;
        vec3 shown = ink * mix(vec3(day), vec3(1.), own) * mix(vec3(.93, .95, 1.06), vec3(1.05, 1.01, .95), light);
        gl_FragColor = vec4(mix(waterAt(at), shown, light * solid), 1.);
      }`,
  });
}
