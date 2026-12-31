// Those that go along with the whale shark: the sucker fish on its flanks and the young golden trevallies before its head.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { seaEyeGeometry, seaEyeMaterial } from "../faceted-habitat/sea-eye.mjs?v=kid67";
import { createFish } from "./yaeyama4-fish.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";
import { SHARK } from "./ningaloo-shark.mjs?v=kid67";
import { remoraAt } from "./ningaloo-meeting.mjs?v=kid67";
import { placeOn, skin } from "./ningaloo-shark-view.mjs?v=kid67";

const { sin, cos, PI, max, min, hypot } = Math, LOOK = paint.ningaloo;
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- The sucker fish ----
// One long, nose +Z, up +Y, with the flat sucking disc on top of its head.
const RINGS = [[.5, .02, .008, -.03], [.46, .052, .03, -.045], [.36, .068, .045, -.055], [.22, .072, .056, -.06], [.05, .066, .055, -.058], [-.14, .05, .045, -.047], [-.3, .028, .028, -.03], [-.4, .012, .018, -.018]];
function remoraShape() {
  const position = [], colours = [], back = new T.Color(LOOK.remora.back), belly = new T.Color(LOOK.remora.belly), stripe = new T.Color(LOOK.remora.stripe), c = new T.Color(), N = 10;
  const tri = (p, tint) => { for (const v of p) { position.push(...v); c.copy(tint(v)); colours.push(c.r, c.g, c.b); } };
  const rings = RINGS.map(([z, w, up, low]) => Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI + PI / N; return [w * cos(a), sin(a) > 0 ? up * sin(a) : -low * sin(a), z]; }));
  // A dark band runs along each side from the snout to the tail, white under it.
  const paintOf = i => { const a = (i + 1) / N * 2 * PI, s = sin(a); return () => s > .55 ? back : s > -.35 ? stripe : belly; };
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, [a, b, d, e] = [rings[j - 1][i], rings[j - 1][k], rings[j][k], rings[j][i]]; tri([a, d, b], paintOf(i)); tri([a, e, d], paintOf(i)); }
  for (let i = 0; i < N; i++) tri([[0, -.01, .52], rings[0][i], rings[0][(i + 1) % N]], () => back);
  // The disc, its pale slats, and the fins; thin things are drawn on both sides.
  const both = (p, tint) => { tri(p, tint); tri([p[0], p[2], p[1]], tint); };
  // The disc lies on the head and falls toward the snout with it: `crown` is how high the head's middle line is, and the disc's rim sinks into the skin all round.
  const crown = z => { const j = RINGS.findIndex(r => r[0] <= z), [p, , high] = RINGS[j - 1], [q, , low] = RINGS[j]; return mix(low, high, (z - q) / (p - q)); }, wide = z => { const j = RINGS.findIndex(r => r[0] <= z), [p, a] = RINGS[j - 1], [q, b] = RINGS[j]; return mix(b, a, (z - q) / (p - q)); };
  const oval = (k, lift) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI, x = .051 * k * cos(a), z = .34 + .13 * k * sin(a); return [x, lift(x, z), z]; });
  const disc = oval(.8, (x, z) => crown(z) + .003), rim = oval(1, (x, z) => crown(z) * (1 - .62 * (x / wide(z)) ** 2) - .008);
  for (let i = 0; i < 12; i++) { const k = (i + 1) % 12; tri([[0, crown(.34) + .003, .34], disc[k], disc[i]], () => stripe); tri([disc[i], disc[k], rim[k]], () => stripe); tri([disc[i], rim[k], rim[i]], () => stripe); }
  for (let i = 0; i < 6; i++) { const z = .25 + i * .036, y = crown(z) + .0055, far = crown(z + .014) + .0055, w = .038 * Math.sqrt(1 - ((z - .333) / .108) ** 2); tri([[-w, y, z], [w, far, z + .014], [w, y, z]], () => belly); tri([[-w, y, z], [-w, far, z + .014], [w, far, z + .014]], () => belly); }
  both([[0, .0, -.38], [0, .11, -.53], [0, 0, -.49]], () => stripe); both([[0, .0, -.38], [0, 0, -.49], [0, -.11, -.53]], () => stripe);
  both([[0, .05, -.02], [0, .1, -.16], [0, .03, -.34]], () => back); both([[0, -.05, -.02], [0, -.1, -.16], [0, -.03, -.34]], () => belly);
  for (const s of [-1, 1]) both([[.06 * s, -.01, .2], [.16 * s, -.03, .09], [.06 * s, -.02, .1]], () => back);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return g;
}
function swimming(material, beat, name) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = s => {
    before?.call(material, s);
    s.uniforms.beat = beat;
    s.vertexShader = "uniform vec2 beat;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n{float back=max(0.,.3-position.z);transformed.x+=beat.y*back*back*.42*sin(beat.x+position.z*7.+float(gl_InstanceID)*2.);}");
  };
  const key = material.customProgramCacheKey?.() ?? "";
  material.customProgramCacheKey = () => name + key;
  return material;
}
export function createRemoras(count = 2, long = 2) {
  const beat = { value: new T.Vector2(0, .4) }, node = new T.Group();
  const body = new T.InstancedMesh(remoraShape(), swimming(new T.MeshLambertMaterial({ vertexColors: true }), beat, "ningaloo-remora"), count);
  const eyes = new T.InstancedMesh(seaEyeGeometry(T, [-1, 1].map(side => ({ at: [side * .054, .004, .4], out: [side, .25, .15], radius: .026, rim: LOOK.remora.stripe })), { segments: 14, rings: 4 }), swimming(seaEyeMaterial(T), beat, "ningaloo-remora-eye"), count);
  for (const mesh of [body, eyes]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); node.add(mesh); }
  body.name = "remoras";
  const at = Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 })), o = new T.Object3D(), up = new T.Vector3(), nose = new T.Vector3(), side = new T.Vector3(), basis = new T.Matrix4(), p = new T.Vector3(), q = new T.Vector3();
  let loose = 0;
  return Object.assign(node, {
    at,
    // `whale`: the drawn shark; `list`: outing.remoras. They lie along its flank, the disc to its skin.
    draw(whale, shark, list, time, dt) {
      const { wave } = whale.userData;
      let most = 0;
      list.forEach((r, i) => {
        const now = remoraAt(r), v = mix(.36, 1, now.under), [x, y, nx, ny] = skin(now.u, v), off = .008 + now.loose * .055;
        most = max(most, now.loose);
        p.fromArray(placeOn(wave, now.side * (x + nx * off), y + ny * off, now.u));
        q.fromArray(placeOn(wave, now.side * (x + nx * (off + .03)), y + ny * (off + .03), now.u));
        side.copy(q).sub(p).normalize(); // out of the skin: it lies on its side, and one eye looks out
        q.fromArray(placeOn(wave, now.side * (x + nx * off), y + ny * off, now.u - .03));
        nose.copy(q).sub(p).normalize();
        whale.localToWorld(p);
        side.transformDirection(whale.matrixWorld);
        nose.transformDirection(whale.matrixWorld);
        // Loose, it turns its back up as it swims to its new place.
        up.crossVectors(nose, side).normalize();
        if (up.y < 0) { up.negate(); side.negate(); }
        up.lerp(q.set(0, 1, 0), .8 * now.loose * (1 - now.under)).normalize();
        side.crossVectors(up, nose).normalize();
        up.crossVectors(nose, side).normalize();
        basis.makeBasis(side, up, nose);
        o.quaternion.setFromRotationMatrix(basis);
        o.position.copy(p);
        o.scale.setScalar(long * shark.small);
        o.updateMatrix();
        body.setMatrixAt(i, o.matrix);
        eyes.setMatrixAt(i, o.matrix);
        Object.assign(at[i], { x: p.x, y: p.y, z: p.z, side: now.side, under: now.under });
      });
      loose += (most - loose) * (1 - Math.exp(-5 * dt));
      beat.value.x += dt * mix(4, 13, loose);
      beat.value.y = mix(.25, 1.5, loose);
      body.instanceMatrix.needsUpdate = eyes.instanceMatrix.needsUpdate = true;
      node.visible = shark.sunk < .75;
    },
    dispose() { for (const mesh of [body, eyes]) { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); } },
  });
}

// ---- The young golden trevallies ----
// The game's own barred fish, in yellow. They ride before the snout; when he is near some of them come and look at him.
export function createFry(asset, count = 6, long = .74) {
  const node = createFish(asset, "sergeant", { count, length: long }), mesh = node.children[0], m = mesh.material, before = m.onBeforeCompile;
  const tones = { back: LOOK.fry.body, side: LOOK.fry.body, belly: LOOK.fry.belly, dark: LOOK.fry.bar, fin: LOOK.fry.fin, edge: LOOK.fry.body };
  m.onBeforeCompile = s => { before(s); for (const role in tones) s.uniforms[role] = { value: new T.Color(tones[role]) }; };
  m.customProgramCacheKey = () => "ningaloo-fry";
  node.name = "노란 어린 물고기";
  const fish = Array.from({ length: count }, (_, i) => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, heading: PI, n: i })), o = new T.Object3D();
  let placed = false;
  const seat = (i, time) => { const row = i % 2, a = (i - (count - 1) / 2) / count; return { x: 2.6 * a + .16 * sin(time * .8 + i * 2), y: .35 + .18 * sin(time * .7 + i), u: -.028 - .034 * row - .018 * cos(a * 3) + .006 * sin(time * 1.1 + i * 1.7) }; };
  return Object.assign(node, {
    fish,
    // `near`: 0 to 1, how much he is looked at; `peek`: 0 to 1, one of them comes back along the head to fetch his eye.
    draw(shark, him, near, peek, time, dt) {
      node.visible = shark.sunk < .8;
      node.userData.update(dt, "hold");
      fish.forEach((f, i) => {
        const s = seat(i, time), goal = { x: shark.x + s.x * shark.small, y: shark.y + s.y, z: shark.z + s.u * SHARK.long - .5 * SHARK.long * shark.small };
        const comes = i % 2 ? near : i === 0 ? max(near * .0, peek) : 0;
        if (comes > 0) {
          const a = time * .9 + i * 2.1, wide = i === 0 ? 1.7 : 1.25;
          goal.x = mix(goal.x, him.x + wide * cos(a), comes); goal.y = mix(goal.y, him.y + .15 * sin(a * 1.3), comes); goal.z = mix(goal.z, him.z + wide * .8 * sin(a), comes);
        }
        const k = placed ? 1 - Math.exp(-2.6 * dt) : 1, x = f.x, z = f.z;
        // They are carried along with the shark, and make up the rest themselves.
        f.x += (goal.x - f.x) * k; f.y += (goal.y - f.y) * k; f.z += (placed ? -shark.pace * dt : 0) + (goal.z - (f.z - (placed ? shark.pace * dt : 0))) * k;
        if (dt > 0 && placed) {
          const dx = (f.x - x) / dt, dz = (f.z - z) / dt;
          f.vx += (dx - f.vx) * .12; f.vz += (dz - f.vz) * .12;
          if (hypot(f.vx, f.vz) > .3) { const to = Math.atan2(f.vx, f.vz), d = Math.atan2(sin(to - f.heading), cos(to - f.heading)); f.heading += d * (1 - Math.exp(-5 * dt)); }
        }
        o.position.set(f.x, f.y, f.z);
        o.rotation.set(0, f.heading, .5 * sin(time * 1.3 + i), "YXZ");
        o.scale.setScalar(long * (.9 + .06 * (i % 3)) * mix(.4, 1, shark.small));
        o.updateMatrix();
        node.userData.setMatrixAt(i, o.matrix);
      });
      node.userData.commit();
      placed = true;
    },
    jump() { placed = false; },
  });
}
