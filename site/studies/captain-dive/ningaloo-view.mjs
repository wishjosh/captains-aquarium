// The water outside the reef of Ningaloo, seen from above as all the captain's seas are: the same slant, width and light side. The floor is too
// deep to be seen; what is there are blue forms far below, the paler side toward the reef, sunlight, drifting specks, and the band of free water
// about the whale shark. The view follows the shark, which always swims up the screen, and keeps the captain well inside the picture.
// Along the shark the whole of it is seen, from the head to the tail, wherever he is beside it.
import { T, VIEW } from "./yaeyama-view.mjs?v=kid71";
import { dinghyHull } from "./reef-dinghy.mjs?v=kid71";
import { pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";
import { bandLine, SHARK } from "./ningaloo-shark.mjs?v=kid71";

export { T, VIEW };
const LOOK = paint.ningaloo;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tone = hex => ({ value: new T.Color(hex) });
// What stands under the surface is drawn lower on the screen: a metre down is as far as this many metres to the south.
const DROP = Math.tan(Math.PI / 2 - VIEW.pitch);

// A picture over the whole screen, behind or before everything, that knows which place of the sea it shows.
function sheet(scene, name, order, fragment, uniforms, more = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, ...more,
    vertexShader: "uniform vec2 span;varying vec2 at;varying vec2 screen;void main(){screen=position.xy;at=position.xy*span;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "uniform float time;uniform vec2 eye;varying vec2 at;varying vec2 screen;\n" + fragment.replace("#END", "\n#include <colorspace_fragment>\n") });
  const mesh = new T.Mesh(g, m);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  return mesh;
}

function band(scene, time) {
  const line = bandLine(96), n = line.length, position = [], out = [], index = [];
  for (let i = 0; i < n; i++) {
    const [x, u] = line[i], [ax, au] = line[(i + n - 1) % n], [bx, bu] = line[(i + 1) % n], dx = bx - ax, dz = (bu - au) * SHARK.long, l = Math.hypot(dx, dz) || 1;
    for (const across of [0, 1]) { position.push(x, 0, u * SHARK.long); out.push(-dz / l, dx / l, across); }
    const a = i * 2, b = (i + 1) % n * 2;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  // The line runs from the snout down one side: `out` must point away from the body.
  const right = n / 4 | 0;
  if (out[right * 6] * line[right][0] < 0) for (let i = 0; i < out.length; i += 3) { out[i] *= -1; out[i + 1] *= -1; }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("out3", new T.Float32BufferAttribute(out, 3));
  g.setIndex(index);
  const uniforms = { time, him: { value: new T.Vector2() }, close: { value: 0 }, show: { value: 0 }, calm: tone(LOOK.band), bright: tone(LOOK.near) };
  const m = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec3 out3;uniform float time;varying float across;varying vec2 at;
      void main(){across=out3.z;float wave=.07*sin(position.z*.9+time*.7)+.05*sin(position.z*1.9-time*.5+position.x);
        vec3 p=position+vec3(out3.x,0.,out3.y)*(mix(-1.15,.35,across)+wave);at=p.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float time,close,show;uniform vec2 him;uniform vec3 calm,bright;varying float across;varying vec2 at;
      void main(){
        float d=distance(at,him),near=exp(-d*d/7.),here=near*close;
        // Two fine ripples run outward and stop at the edge; the edge itself stands still.
        float run=fract(across*1.6-time*.16),ripple=smoothstep(.0,.1,run)*smoothstep(.34,.1,run)*smoothstep(0.,.25,across);
        float edge=smoothstep(.60,.76,across)*smoothstep(1.,.8,across);
        float broken=.72+.28*sin(at.y*2.1+3.*sin(at.y*.6)+time*.4);
        float a=(ripple*.13+edge*.25)*broken*(.75+.5*near);
        a+=here*(.75*edge+.42*ripple+.16*smoothstep(0.,.5,across));
        gl_FragColor=vec4(mix(calm,bright,clamp(here*1.4,0.,1.)),clamp(a,0.,.95)*show);
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(g, m);
  mesh.name = "band";
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, uniforms };
}

function motes(scene, time) {
  const many = 90, list = [], seed = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < many; i++) list.push(seed(i + 1) * 24, -3.4 * seed(i + 41), seed(i + 97) * 34);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(list, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, eye: { value: new T.Vector2() }, size: { value: 4 }, colour: tone(LOOK.mote), dark: { value: 0 } },
    vertexShader: `uniform vec2 eye;uniform float time,size;varying float a;
      void main(){vec3 p=position;p.x+=.3*sin(time*.3+position.z);p.xz=mod(p.xz-eye+vec2(12.,17.),vec2(24.,34.))-vec2(12.,17.)+eye;
        a=.35+.45*fract(position.x*7.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=size*(.6+.7*fract(position.z*3.1));}`,
    fragmentShader: `uniform vec3 colour;uniform float dark;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(colour,a*(1.-.7*dark)*smoothstep(1.,.2,d)*.62);
      #include <colorspace_fragment>
    }` });
  const mesh = new T.Points(g, m);
  mesh.name = "motes";
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  return m.uniforms;
}

// The boat that picks him up when he has been left behind: the game's own wooden dinghy.
function boat(scene) {
  const b = pieces(), hull = dinghyHull(() => ({
    quad(a, c, d, e, tint) {
      const face = new T.BufferGeometry();
      face.setAttribute("position", new T.Float32BufferAttribute([...a, ...c, ...d, ...d, ...e, ...a], 3));
      b.add(face, tint);
    },
    part(g, x, y, z, tint) { b.add(g, tint, put(x, y, z)); },
    finish() {
      b.add(new T.BoxGeometry(.45, .52, .62), paint.dinghy.motor, put(-1.95, .44, 0));
      b.add(new T.BoxGeometry(.46, .15, .64), paint.dinghy.motorCap, put(-1.95, .74, 0));
      b.add(new T.TorusGeometry(.3, .1, 8, 20), paint.buoy.float, put(.5, .58, 0, 1.57));
      return b.mesh({ side: T.DoubleSide });
    },
  }));
  hull.name = "boat";
  hull.scale.setScalar(1.25);
  hull.rotation.y = Math.PI / 2;
  hull.visible = false;
  scene.add(hull);
  return hull;
}

export function createSea(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 9, -9, -30, 90);
  const daylight = new T.HemisphereLight(LOOK.sky, LOOK.bounce, 1.75), sun = new T.DirectionalLight(LOOK.sun, 1.9);
  sun.position.set(-6, 13, 2.5);
  scene.add(daylight, sun);
  const noon = new T.Color(LOOK.sun), late = new T.Color(LOOK.gold);
  const time = { value: 0 }, eye = { value: new T.Vector2() }, span = { value: new T.Vector2(5, 12) }, dark = { value: 0 };
  // `mood`: what the hour and the depth make of the water. `sun`: where across the picture the light comes down (0 left, 1 right); `warm`: how late it is;
  // `fall`: how far the ground has fallen away below; `slope`: how much of the reef's pale side is seen at the right.
  const mood = { sun: { value: .07 }, warm: { value: 0 }, fall: { value: .25 }, slope: { value: .5 } };
  sheet(scene, "deep", -10, `uniform vec3 high,mid,low,reef,ray,night,gold,rose,dusk;uniform float dark,sun,warm,fall,slope;
    void main(){
      vec2 p=screen*.5+.5;
      // Beams stand like a fan under the place where the sun is; the farther down, the less is left of them.
      vec2 v=p+vec2(.009*sin(time*.14+p.y*4.),.009*sin(time*.12));
      float u=(v.x-sun)/(2.1-v.y)+.024*sin(time*.08),glow=pow(max(0.,1.-length((p-vec2(sun-.02,1.1))*vec2(.79,.78))),1.6);
      float shaft=.48+.23*sin(u*36.+time*.12)+.18*cos(u*91.-time*.09)+.11*sin(u*183.);
      // Forms far below pass more slowly than the water near him.
      vec2 q=at+eye*.45;
      float form=sin(q.x*.34+1.3*sin(q.y*.21))+sin(q.y*.29+1.7*sin(q.x*.23+.8))+.5*sin(q.x*.61-q.y*.47);
      float d=clamp(.8*p.y+.27*glow+.12*shaft-.26*fall+.035*form*(1.-fall),0.,1.);
      vec3 c=mix(low,mid,smoothstep(.02,.72,d));
      c=mix(c,high,smoothstep(.5,1.32,d+.38*glow));
      float edge=screen.x+.10*sin(q.y*.33)+.06*sin(q.y*.81+1.);
      c=mix(c,reef,slope*.5*smoothstep(.5,1.25,edge)*(.55+.45*p.y));
      c=mix(c,dusk,warm*.34*smoothstep(.9,.1,p.y));
      // Late in the day the light itself is golden, and lies on the water under the sun.
      vec3 light=mix(ray,gold,warm);
      float lies=warm*smoothstep(.06,1.,glow)*(.62+.38*shaft);
      c=mix(c,rose,.62*smoothstep(0.,.5,lies));
      c=mix(c,gold,.86*smoothstep(.24,.86,lies));
      c+=light*(.17*pow(shaft,2.)*(.10+.75*glow)+.13*glow*glow)*(1.-.35*fall);
      gl_FragColor=vec4(mix(c,night,dark*mix(1.,.62,smoothstep(.45,1.05,p.y))),1.);#END
    }`, { time, eye, span, dark, ...mood, high: tone(LOOK.high), mid: tone(LOOK.mid), low: tone(LOOK.low), reef: tone(LOOK.reef), ray: tone(LOOK.ray), night: tone(LOOK.night), gold: tone(LOOK.gold), rose: tone(LOOK.rose), dusk: tone(LOOK.dusk) });
  // The face of the water over everything: single glints on the crests, and very little haze.
  const glints = sheet(scene, "glints", 9, `uniform vec3 glint;uniform float dark;
    void main(){vec2 p=at+eye;
      float crest=sin(p.y*2.7+1.1*sin(p.x*.8+time*.35)+time*.8),calm=sin(p.x*1.25+p.y*.55+sin(p.y*.4))+sin(p.y*.83-time*.28+p.x*.2);
      float g=smoothstep(.975,.999,crest)*smoothstep(1.2,1.85,calm);
      gl_FragColor=vec4(glint,g*.36*(1.-dark));#END
    }`, { time, eye, span, dark, glint: tone(LOOK.glint) }, { transparent: true });
  const rim = band(scene, time), specks = motes(scene, time), dinghy = boat(scene);
  const centre = new T.Vector3(), point = new T.Vector3(), offset = new T.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  let width = 1, height = 1, halfX = 5, halfZ = 12, side = 1, held = 0;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    const aspect = width / height, tall = clamp(VIEW.width / aspect, 9.9, 21.6);
    halfX = tall * aspect / 2;
    halfZ = tall / 2 / Math.sin(VIEW.pitch);
    Object.assign(camera, { left: -halfX, right: halfX, top: tall / 2, bottom: -tall / 2 });
    camera.updateProjectionMatrix();
    span.value.set(halfX, -halfZ);
  }
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  resize();
  const aim = { x: 0, z: 0 };
  // Where the picture should stand: `beside` is 0 while he waits alone and 1 along the shark.
  function wanted(p, shark, beside) {
    const wide = halfX < 7, lone = { x: p.x, z: p.z + halfZ * .2 };
    // Along the shark: its whole length if it fits, more room on his side of it, and him always well inside, clear of the line at the head of the screen and of the thumb at its foot.
    const roomX = Math.max(1.2, halfX - (wide ? 1.75 : 4)), top = Math.min(halfZ * .72, halfZ * (1 - 244 / height)), low = halfZ * (wide ? .36 : .3);
    const x = clamp(shark.x + side * (wide ? 1.35 : 1.2), p.x - roomX, p.x + roomX), z = clamp(shark.z - shark.y * DROP * .8, p.z - low, p.z + top);
    aim.x = mix(lone.x, x, beside);
    aim.z = mix(lone.z, z, beside);
  }
  return {
    T, scene, camera, renderer, band: rim, boat: dinghy, centre, mood,
    get size() { return { width, height, halfX, halfZ }; },
    get dark() { return dark.value; },
    set dark(value) { dark.value = value; },
    // How bright the daylight on the animals is: 1 is noon.
    set light(value) { daylight.intensity = 1.75 * value; sun.intensity = 1.9 * value; sun.color.copy(noon).lerp(late, mood.warm.value * .7); },
    // It goes along with the shark's own even pace, so that the picture is still while the two swim side by side; it never turns, tilts or shakes.
    // `goal`: a place { x, z, much } the picture leans to instead.
    follow(p, shark, on, dt, snap = false, goal = null) {
      held = snap ? on : held + (on - held) * (1 - Math.exp(-1.1 * dt));
      side = snap ? (p.x < shark.x ? -1 : 1) : side + ((p.x < shark.x ? -1 : 1) - side) * (1 - Math.exp(-1.0 * dt));
      wanted(p, shark, held);
      if (goal) { aim.x = mix(aim.x, goal.x, goal.much); aim.z = mix(aim.z, goal.z, goal.much); }
      if (snap) centre.set(aim.x, 0, aim.z);
      else {
        centre.z -= shark.pace * dt * held;
        const k = 1 - Math.exp(-mix(5, 1.7, held) * dt);
        centre.x += (aim.x - centre.x) * k;
        centre.z += (aim.z - centre.z) * k;
      }
      camera.position.copy(centre).add(offset);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
      eye.value.set(centre.x, centre.z);
      specks.eye.value.set(centre.x, centre.z);
      specks.size.value = 4.2 * renderer.getPixelRatio();
      specks.dark.value = dark.value;
    },
    project(p) { point.set(p.x, p.y ?? 0, p.z).project(camera); return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height }; },
    draw(now) { time.value = now; renderer.info.reset(); renderer.render(scene, camera); },
    // What another eye sees of this sea, in a part of the screen { x, y, w, h }: only the animals and the water, without what is drawn for the swimmer.
    glimpse(box, eye, hide = []) {
      const away = [...hide, rim.mesh, dinghy, glints].filter(o => o.visible);
      for (const o of away) o.visible = false;
      renderer.setViewport(box.x, height - box.y - box.h, box.w, box.h);
      renderer.setScissor(box.x, height - box.y - box.h, box.w, box.h);
      renderer.setScissorTest(true);
      renderer.render(scene, eye);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      for (const o of away) o.visible = true;
    },
    // The same as a picture of its own, copied to `canvas`.
    still(canvas, eye, hide = []) {
      const ratio = renderer.getPixelRatio(), k = Math.min(width * ratio / canvas.width, height * ratio / canvas.height, 2), w = Math.floor(canvas.width * k), h = Math.floor(canvas.height * k);
      this.glimpse({ x: 0, y: height - h / ratio, w: w / ratio, h: h / ratio }, eye, hide);
      canvas.getContext("2d").drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, canvas.width, canvas.height);
      renderer.render(scene, camera);
    },
    dispose() {
      watch.disconnect();
      scene.traverse(node => {
        node.geometry?.dispose();
        if (node.isInstancedMesh) node.dispose();
        for (const material of [node.material ?? []].flat()) { for (const value of Object.values(material)) if (value?.isTexture) value.dispose(); material.dispose(); }
      });
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
