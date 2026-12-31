// The lamp of the camp behind the beach: a round enamel lamp on a wooden post, with a cloth shade that is drawn down over its glass, and a glass
// that can be put out. The light it throws on the sand belongs to the scene; `userData.shine` says how much of it gets out.
import { T, sculpt, skinMaterial, costOf, disposer, clamp } from "./ningaloo-life-shape.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const LOOK = paint.ningalooLife.lamp, GLASS = 1.03;
const turned = (profile, sides) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
let made;
function shape() {
  if (made) return made;
  const s = sculpt(), still = [0, 0, 0, 0], move = (x, y, z, rx = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)).setPosition(x, y, z);
  // A post of weathered wood, a little uneven, with a board on top.
  let side = 0;
  s.part(new T.CylinderGeometry(.115, .14, .68, 7, 2, true), () => side++ % 5 > 1 ? LOOK.post : LOOK.postLow, move(0, .31, 0, .02, -.02), still);
  s.part(new T.CylinderGeometry(.27, .29, .07, 10), LOOK.postTop, move(0, .665, 0), still);
  // The foot, the cap and the wires round the glass.
  s.part(turned([[0, .70], [.23, .70], [.25, .745], [.215, .81], [.16, .835], [0, .835]], 12), ([, y]) => y > .8 ? LOOK.rim : y < .72 ? LOOK.enamelLow : LOOK.enamel, null, still);
  s.part(turned([[.17, 1.215], [.235, 1.235], [.225, 1.28], [.13, 1.36], [.055, 1.385], [0, 1.39]], 12), ([, y]) => y < 1.25 ? LOOK.rim : y > 1.34 ? LOOK.rim : LOOK.enamel, null, still);
  for (let i = 0; i < 4; i++) s.part(new T.TorusGeometry(.215, .013, 4, 7, Math.PI * .92), LOOK.wire, new T.Matrix4().makeRotationY(i * Math.PI / 2 + .4).multiply(new T.Matrix4().makeTranslation(0, GLASS, 0)).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2 + .13)), still);
  s.part(new T.TorusGeometry(.115, .016, 5, 12, Math.PI), LOOK.wire, move(0, 1.375, 0), still);
  // The shade: skin.y says how far down the cloth this corner hangs.
  const cloth = turned([[.10, 0], [.25, .10], [.325, .32], [.345, .62], [.36, .70], [.345, .715]].map(([r, d]) => [r, -d]), 12);
  s.part(cloth, ([, y]) => y < -.60 ? LOOK.shadeTrim : y < -.07 ? LOOK.shade : LOOK.shadeLow, null, ([, y]) => [2, clamp(-y / .715, 0, 1), 0, 0]);
  return made = s.geometry();
}
// Up, the cloth lies in folds round the cap like the brim of a hat; down, it hangs over the glass to the foot.
const MOVE = `
  if(abs(part-2.)<.4){float d=reach,r=length(p.xz),a=atan(p.z,p.x);vec2 way2=p.xz/max(r,1e-4);
    float up=1.-cover,fold=.022*sin(a*6.)*d*up;
    float high=mix(1.415-.70*d,1.415-.155*pow(d,1.4)+.045*d*sin(d*9.),up),wide=mix(r,.10+.285*pow(d,.8)+fold,up);
    p=vec3(way2.x*wide,high,way2.y*wide);}`;

// state { lit: 0..1, cover: 0..1 }. About 1.4 tall, its foot at y 0.
export function createLamp({ size = 1 } = {}) {
  const node = new T.Group(), cover = { value: 0 };
  node.name = "야영지 등불";
  const body = new T.Mesh(shape(), skinMaterial({ name: "lamp", uniforms: { cover }, move: MOVE, roughness: .55 }));
  body.name = "lamp";
  // The glass keeps its own light in the dark. Out, it is cool grey glass.
  const glassShape = new T.SphereGeometry(1, 14, 9).scale(.195, .205, .195), colours = [], p = glassShape.attributes.position, on = new T.Color(LOOK.glass), core = new T.Color(LOOK.core), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.lerpColors(core, on, Math.min(1, Math.abs(p.getY(i) + .02) / .17)); colours.push(c.r, c.g, c.b); }
  glassShape.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  const glass = new T.Mesh(glassShape, new T.MeshBasicMaterial({ vertexColors: true })), warm = { value: 1 };
  glass.name = "lamp-glass";
  glass.position.y = GLASS;
  glass.material.userData.shines = true;
  glass.material.customProgramCacheKey = () => "ningaloo-lamp-glass";
  glass.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { warm, cold: { value: new T.Color(LOOK.out) }, coldLow: { value: new T.Color(LOOK.outLow) } });
    s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt=position;");
    s.fragmentShader = "uniform float warm;uniform vec3 cold,coldLow;varying vec3 vAt;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nfloat shine=smoothstep(.10,.15,vAt.y-.35*vAt.x);diffuseColor.rgb=mix(mix(coldLow,cold,smoothstep(-.18,.12,vAt.y))+.16*shine,diffuseColor.rgb,warm);");
  };
  const air = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tone: { value: new T.Color(LOOK.halo) }, strength: { value: 1 }, wide: { value: 1.15 } },
    vertexShader: "uniform float wide;varying vec2 at;void main(){at=position.xy;float s=length(modelMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*wide*s;p.z+=.3*s;gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform vec3 tone;uniform float strength;varying vec2 at;void main(){float r=length(at),a=max(0.,1.-r);gl_FragColor=vec4(tone,strength*(.34*a*a+.42*a*a*a*a));\n#include <colorspace_fragment>\n}" }));
  air.name = "lamp-air";
  air.position.y = GLASS;
  air.renderOrder = 4;
  air.frustumCulled = false;
  air.userData.loose = true;
  node.add(body, glass, air);
  node.scale.setScalar(size);
  const at = new T.Vector3(), now = { lit: 1, cover: 0 };
  function update(dt, state = {}) {
    Object.assign(now, { lit: clamp(state.lit ?? now.lit, 0, 1), cover: clamp(state.cover ?? now.cover, 0, 1) });
    cover.value = now.cover;
    warm.value = now.lit;
    air.material.uniforms.strength.value = now.lit * (1 - .92 * now.cover);
    air.visible = air.material.uniforms.strength.value > .01;
  }
  Object.assign(node.userData, { height: 1.42 * size, update, dispose: disposer(node), inspect: () => costOf(node), state: now,
    // Where the light comes from, in the world.
    light: () => node.localToWorld(at.set(0, GLASS, 0)) });
  Object.defineProperty(node.userData, "shine", { get: () => now.lit * (1 - now.cover) });
  update(0);
  return node;
}
