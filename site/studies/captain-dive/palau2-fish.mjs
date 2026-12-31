// The red snappers and the humphead wrasses of the outer reef as they are seen: the models of palau-life-fish.mjs, moved by the rules of
// palau2-rules.mjs. Every wrasse is made to be known again: its length, the height of its brow, the lines about its mouth, its tint.
import { loadPalauLife } from "./palau-life.mjs?v=kid68";
import { T } from "./yaeyama-hands-stage.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";
import { clear } from "./palau2-rules.mjs?v=kid68";

const tone = hex => ({ value: new T.Color(hex) });
export async function reefFish(reef, scene, ids = ["wrasse", "snapper"]) {
  const make = await loadPalauLife(ids), o = new T.Object3D(), all = [];
  // What swims below is not so soon lost in the blue as the wall is.
  const enter = node => { reef.wet(node, { near: .62 }); scene.add(node); all.push(node); return node; };
  o.rotation.order = "YXZ";
  return {
    make, enter,
    school(school) {
      const node = enter(make("snapper", { count: school.fish.length, length: 1 }));
      return dt => {
        node.userData.update(dt, { hold: true, speed: 1.1 + 1.6 * school.share });
        school.fish.forEach((f, i) => {
          o.position.set(f.x, f.y, f.z);
          o.rotation.set(f.pitch, f.heading, 0);
          o.scale.setScalar(f.size);
          o.updateMatrix();
          node.userData.setMatrixAt(i, o.matrix);
        });
        node.userData.commit();
      };
    },
    wrasses(list) {
      const nodes = list.map(w => enter(wrasse(make, w))), marks = tags(scene, list.length);
      return (dt, him) => {
        list.forEach((w, i) => {
          const node = nodes[i], near = clear(w, him);
          node.position.set(w.x, w.y, w.z);
          node.rotation.set(w.pitch, w.heading, 0, "YXZ");
          node.userData.update(dt, { speed: .8 + 1.4 * Math.min(1, Math.hypot(w.vx, w.vz) / 2) });
          node.userData.veil.value = .78 * (1 - near);
          marks.lay(i, w, near, dt);
        });
        marks.done();
      };
    },
    // Moves a single fish: `at` { x, y, z, heading, pitch }.
    put(node, at, dt, state) { node.position.set(at.x, at.y, at.z); node.rotation.set(at.pitch ?? 0, at.heading, 0, "YXZ"); node.userData.update(dt, state); },
    close() { for (const node of all) node.userData.dispose?.(); },
  };
}

// One wrasse with its own brow, mouth and tint.
export function wrasse(make, { size, hump, lips, skin }) {
  const own = paint.palauWrasse, node = make("wrasse", { length: size }), mesh = node.children[0], g = mesh.geometry, p = g.attributes.position, part = g.attributes.skin;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i), brow = Math.max(0, 1 - ((z - .27) / .17) ** 2);
    if (part.getX(i) < .5 && y > .1) p.setY(i, y + brow * (-.62 * (1 - hump) * (y - .1) + .055 * hump * Math.min(1, (y - .1) / .1)));
  }
  g.computeVertexNormals();
  const m = mesh.material, before = m.onBeforeCompile, veil = { value: 0 }, look = own.lips[lips];
  const more = { lipTone: tone(look.lip), lineTone: tone(look.line), lines: { value: look.lines }, skinTone: tone(own.skins[skin]) };
  m.onBeforeCompile = function (s, renderer) {
    before.call(this, s, renderer);
    Object.assign(s.uniforms, more);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 lipTone,lineTone,skinTone;uniform float lines;").replace("if(abs(part-6.0)<.4)", `
      if(part<4.5)col*=skinTone;
      if(part<.5){
        // Lines run back from the mouth over the cheek and the brow.
        float back=length(r.zy-vec2(.5,-.02)),fan=atan(r.y+.02,.52-r.z)+.12*sin(back*30.);
        float line=smoothstep(.08,.3,sin(fan*lines))*smoothstep(.27,.2,back)*smoothstep(.035,.06,back);
        col=mix(col,lineTone,line*.9);
        col=mix(col,lipTone,smoothstep(.085,.06,back));
      }
      if(part>6.5)col=lipTone;
      if(abs(part-6.0)<.4)`);
  };
  m.customProgramCacheKey = () => "palau-wrasse-own";
  m.userData.veil = veil;
  node.userData.veil = veil;
  return node;
}

// The faint mark on what has been counted: a small pale disc with a tick, over its back.
function tags(scene, count) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), t = paint.palauMark;
  c.width = c.height = 64;
  x.fillStyle = t.face;
  x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill();
  x.lineWidth = 7; x.lineCap = x.lineJoin = "round"; x.strokeStyle = t.tick;
  x.beginPath(); x.moveTo(19, 33); x.lineTo(28, 42); x.lineTo(45, 23); x.stroke();
  const map = new T.CanvasTexture(c), o = new T.Object3D(), pops = Array(count).fill(9);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-.808), new T.MeshBasicMaterial({ map, transparent: true, opacity: .78, depthWrite: false }), count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  return {
    lay(i, w, near, dt) {
      pops[i] = w.counted ? Math.min(9, pops[i] + dt) : 0;
      const pop = w.counted ? 1 + .9 * Math.exp(-pops[i] * 6) * Math.cos(pops[i] * 14) : 0;
      // Over the middle of the back, a little nearer to the eye.
      o.position.set(w.x - Math.sin(w.heading) * .06 * w.size, w.y + .3 * w.size + .25, w.z - Math.cos(w.heading) * .06 * w.size + .25);
      o.scale.setScalar(w.counted ? .56 * pop * (.6 + .4 * near) : 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    },
    done() { mesh.instanceMatrix.needsUpdate = true; },
  };
}
