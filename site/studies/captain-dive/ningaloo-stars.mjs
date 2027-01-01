// The dots of a whale shark when nothing else of it is left: each a point of light that keeps its place on the body, bends with it and never grows smaller than a star.
// The nine or so that make its figure are a little warmer and stay longest. createStars(whale) hangs them on a drawn shark (ningaloo-shark-view.mjs).
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid77";
import { spotsOf, dice, girth } from "./ningaloo-spots.mjs?v=kid77";
import { flankScars, scarField } from "./ningaloo-scars.mjs?v=kid77";
import { BEND, put, skin } from "./ningaloo-shark-view.mjs?v=kid77";

const mix = (a, b, t) => a + (b - a) * t, { sin, PI, pow } = Math;
export function createStars(whale, { side = -1 } = {}) {
  const { pattern, uniforms: worn } = whale.userData, position = [], face = [], part = [], roll = dice(pattern + 77), line = [], lineFace = [], linePart = [];
  // part: size in body lengths, a number of its own 0 to 1, the slice it moves with, 1 for the figure.
  const add = (east, up, u, n, r, hold = u, star = 0) => { position.push(...put(east, up, u)); face.push(...put(n[0], n[1], .5)); part.push(r, roll(), hold, star); };
  for (const s of [-1, 1]) {
    const { dots, stars } = spotsOf(pattern, s), scars = flankScars(pattern, s).map(scar => scarField(scar, girth));
    // Under a scar there is no light, only a dark line among the others; but the figure is always whole.
    dots.forEach((d, i) => { if (!stars.includes(i) && scars.some(inside => inside(d.u, d.v * girth(d.u)) > 0)) return; const [x, y, nx, ny] = skin(d.u, d.v); add(s * x, y, d.u, [s * nx, ny], d.r, d.u, stars.includes(i) && s === side ? 1 : 0); });
    // Some on the breast fin, enough to tell its shape.
    for (let i = 0; i < 16; i++) { const a = .1 + .85 * roll(), c = .15 + .7 * roll(), u = mix(.225 + .112 * pow(a, 1.35), mix(.302, .352, a) - .02 * sin(PI * a), c); add(s * (.082 + .13 * a), -.026 - .034 * a, u, [0, 1], mix(.0026, .0044, roll()), .262); }
    if (s === side) for (let i = 1; i < stars.length; i++) for (const k of [i - 1, i]) { const d = dots[stars[k]], [x, y, nx, ny] = skin(d.u, d.v); line.push(...put(s * x, y, d.u)); lineFace.push(...put(s * nx, ny, .5)); linePart.push((k) / (stars.length - 1), 0, d.u, 1); }
  }
  for (let i = 0; i < 18; i++) { const a = .06 + .9 * roll(), c = .15 + .7 * roll(), u = mix(.868 + .128 * a, mix(.95, 1.004, a) - .013 * sin(PI * a), c); add(0, -.004 + .165 * a, u, [0, 1], mix(.0024, .004, roll())); }
  const uniforms = { wave: worn.wave, shine: { value: 0 }, thin: { value: 0 }, joined: { value: 0 }, px: { value: 1 }, least: { value: 2 }, time: { value: 0 }, white: { value: new T.Color(paint.ningaloo.ray) }, warm: { value: new T.Color(paint.ningaloo.gold) } };
  const shape = (p, f, q) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("face", new T.Float32BufferAttribute(f, 3)); g.setAttribute("part", new T.Float32BufferAttribute(q, 4)); return g; };
  const head = `attribute vec3 face;attribute vec4 part;uniform float shine,thin,joined,px,least,time;varying float a,star,core;${BEND}
    vec4 placed(out float seen){vec3 p=position,n=face;swimBend(p,n,part.z,0.,0.);seen=smoothstep(-.2,.3,normalize(mat3(modelViewMatrix)*n).z);vec4 c=projectionMatrix*modelViewMatrix*vec4(p,1.);c.z-=.012*c.w;return c;}`;
  const look = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms };
  const dots = new T.Points(shape(position, face, part), new T.ShaderMaterial({ ...look,
    vertexShader: `${head}
      void main(){float seen;gl_Position=placed(seen);star=part.w;
        float beat=.72+.28*sin(time*(1.1+1.7*part.y)+part.y*40.),here=mix(1.-smoothstep(part.y-.12,part.y+.12,thin*1.12),1.,star);
        core=max(part.x*px*mix(1.,.6,thin),least*(.62+.5*part.y+.5*star));a=shine*seen*beat*here;gl_PointSize=core*2.*4.2;}`,
    fragmentShader: `uniform vec3 white,warm;varying float a,star,core;void main(){float d=length(gl_PointCoord-.5)*2.;
      float body=smoothstep(.3,.17,d),halo=.30*exp(-d*d*7.)*smoothstep(1.,.6,d);gl_FragColor=vec4(mix(white,warm,star*.9),a*(body+halo*(1.+.8*star)));
      #include <colorspace_fragment>
    }` }));
  const joins = new T.LineSegments(shape(line, lineFace, linePart), new T.ShaderMaterial({ ...look,
    vertexShader: `${head} void main(){float seen;gl_Position=placed(seen);star=part.x;core=0.;a=seen;}`,
    fragmentShader: `uniform vec3 warm;uniform float joined;varying float a,star,core;void main(){gl_FragColor=vec4(warm,.85*a*min(joined,1.)*smoothstep(star-.02,star+.1,joined*1.15)*smoothstep(3.,2.,joined));
      #include <colorspace_fragment>
    }` }));
  for (const [node, order] of [[dots, 6], [joins, 5]]) { node.frustumCulled = false; node.renderOrder = order; node.visible = false; whale.add(node); }
  dots.name = "stars";
  return {
    dots, joins, uniforms,
    // `shine` 0 to 1; `thin` 0 to 1, how many of the small ones have gone out; `joined`: 0 to 1 the figure's line is drawn; `px`: a body length in pixels of the drawing.
    draw({ shine = 0, thin = 0, joined = 0, px, ratio, time }) {
      uniforms.shine.value = shine;
      uniforms.thin.value = thin;
      uniforms.joined.value = joined;
      uniforms.px.value = px;
      uniforms.least.value = .95 * ratio;
      uniforms.time.value = time;
      dots.visible = shine > .003;
      joins.visible = joined > .003 && shine > .003;
    },
  };
}
