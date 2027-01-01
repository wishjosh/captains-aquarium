// What shallow water shows of someone who walks in it: a round ripple and a few small drops at every footfall, and, when he stands, the water's face closed
// round his legs with a slow ring going out from him, as round Nagi in the sea of Okinawa. All of it is one picture of little squares on the graphics card,
// drawn in one call, made once and used again; while he is on dry ground nothing is drawn.
import { T } from "./yaeyama-view.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";
import { shoreSound } from "./ningaloo-shore-sound.mjs?v=kid75";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), MOST = 40;
// Seconds a ripple goes out and how wide it gets, at a walk and at a run; the ring of someone who stands is that of Nagi (yaeyama-cast.mjs).
export const RIPPLE = Object.freeze({ life: .85, from: .13, to: [.4, .56], strong: .8, stand: 2.2 });
const RING = 0, DROP = 1, FILM = 2;

/** `foam`, `water`: { value: colour }, so that they can follow the light of a scene. `order`: over the water of the scene. */
export function shallowSteps(scene, { foam = { value: new T.Color(paint.okinawa.foam) }, water = { value: new T.Color(paint.okinawa.sea) }, order = 4 } = {}) {
  const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), look = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  at.usage = look.usage = T.DynamicDrawUsage;
  g.setAttribute("at", at);
  g.setAttribute("look", look);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { foam, water }, transparent: true, depthWrite: false, side: T.DoubleSide,
    // A drop is turned to the eye; everything else lies on the water. `look`: how strong, what it is, how thick a ring is for its width.
    vertexShader: `attribute vec4 at; attribute vec3 look; varying vec2 on; varying vec3 how;
      void main() { on = position.xz; how = look; vec4 p = modelViewMatrix * vec4(at.xyz + (abs(look.y - 1.) < .5 ? vec3(0.) : position * at.w), 1.);
        if (abs(look.y - 1.) < .5) p.xy += position.xz * at.w; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 foam, water; varying vec2 on; varying vec3 how;
      void main() { float r = length(on), soft = fwidth(r) + .01, a; vec3 c = foam;
        if (how.y < .5) {
          float line = smoothstep(1. - how.z - soft, 1. - how.z, r) * smoothstep(1., 1. - soft, r), under = smoothstep(1. - 3.2 * how.z, 1. - how.z, r) * smoothstep(1. - .4 * how.z, 1. - how.z, r);
          c = mix(water, foam, line); a = max(line, .42 * under);
        } else if (how.y < 1.5) a = smoothstep(1., .6, r);
        else { c = mix(water, foam, .45); a = smoothstep(1., .35, r); }
        a *= how.x;
        if (a < .01) discard;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` }));
  mesh.name = "shallow-steps";
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  const rings = [], drops = [];
  let n = 0, quiet = 0, wet = 0, since = 0;
  const put = (x, y, z, size, strong, kind, thick = 0) => { if (n >= MOST || strong < .01) return; at.setXYZW(n, x, y, z, size); look.setXYZ(n++, strong, kind, thick); };
  return {
    mesh, get count() { return mesh.visible ? n : 0; },
    /** A foot comes down in the water at (x, z), whose face is at `y`. `fast`: 0 a walk, 1 a run. */
    step(x, y, z, fast = 0) {
      rings.push({ x, y, z, age: 0, fast });
      if (rings.length > 7) rings.shift();
      for (let i = 0; i < 3 + Math.round(2 * fast) && drops.length < 16; i++) {
        const a = Math.random() * 6.28, out = (.35 + .45 * Math.random()) * (1 + .5 * fast);
        drops.push({ x: x + .12 * Math.cos(a), y, z: z + .12 * Math.sin(a), vx: out * Math.cos(a), vz: out * Math.sin(a), vy: (1 + .7 * Math.random()) * (1 + .3 * fast), floor: y, size: .026 + .018 * Math.random() });
      }
    },
    /** Every frame. `y`: the water's face where he is, `into`: 0 dry to 1 in the water, `stands`: he does not walk, `legs`: [{ x, z, r, down }] where they come out of the water, `down`: 0 a foot in the air,
     *  `film`: how much of the ground's own thin water lies over his feet, `centre`: the middle of him. */
    frame(dt, { x = 0, z = 0, y = 0, into = 0, stands = false, legs = [], film = 0 } = {}) {
      n = 0;
      wet += (into - wet) * (1 - Math.exp(-9 * dt));
      quiet += ((stands ? 1 : 0) - quiet) * (1 - Math.exp(-(stands ? 4 : 9) * dt));
      since = quiet > .5 ? since + dt : 0;
      if (film) for (const leg of legs) put(leg.x, y - .004, leg.z, leg.r * 1.7, film * wet * (leg.down ?? 1), FILM);
      for (const leg of legs) put(leg.x, y, leg.z, leg.r * (1 + .05 * Math.sin(2.1 * since + leg.x)), .68 * wet * (.35 + .65 * quiet) * (leg.down ?? 1), RING, .17);
      if (quiet > .3) { const t = since / RIPPLE.stand % 1; put(x, y, z, .45 + .5 * t, .75 * (1 - t) * wet * quiet * Math.min(1, since * 2), RING, .1); }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i], t = (r.age += dt) / RIPPLE.life;
        if (t >= 1) { rings.splice(i, 1); continue; }
        const wide = RIPPLE.to[0] + (RIPPLE.to[1] - RIPPLE.to[0]) * r.fast, out = 1 - (1 - t) ** 2;
        put(r.x, r.y + .002, r.z, RIPPLE.from + (wide - RIPPLE.from) * out, RIPPLE.strong * (1 - t), RING, .13 - .04 * t);
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy -= 7.5 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        if (d.y < d.floor) { drops.splice(i, 1); continue; }
        put(d.x, d.y, d.z, d.size, .85, DROP);
      }
      g.instanceCount = n;
      mesh.visible = n > 0;
      if (n) at.needsUpdate = look.needsUpdate = true;
    },
  };
}

/** The same for the one who walks and swims (sea-captain.mjs): his footfalls, their sound and his legs, where the water stands `level` high over the ground of now. */
export function wading(scene, body, { audio, ground, level }) {
  const steps = shallowSteps(scene), sound = shoreSound(audio), { rig, captain } = body, legs = ["l", "r"].map(side => ({ calf: rig.bones["calf_" + side], foot: rig.bones["foot_" + side], x: 0, z: 0, r: .25 })), knee = new T.Vector3(), sole = new T.Vector3();
  let stepped = 0;
  return dt => {
    const { now, swims } = body, deep = level() - ground().bottom(captain.x, captain.z), y = level() + .055, into = !swims && deep > .06 ? 1 : 0;
    for (const leg of legs) {
      leg.calf.getWorldPosition(knee);
      leg.foot.getWorldPosition(sole);
      const t = clamp((y - sole.y) / (knee.y - sole.y || 1), 0, 1);
      leg.x = sole.x + (knee.x - sole.x) * t;
      leg.z = sole.z + (knee.z - sole.z) * t;
    }
    const phase = swims ? stepped : Math.floor(now.phase * 2);
    if (phase !== stepped) {
      stepped = phase;
      // The foot that comes down is the one farther along the way he goes.
      if (into && now.moving > .5) {
        const ahead = leg => (leg.x - captain.x) * Math.sin(captain.heading) - (leg.z - captain.z) * Math.cos(captain.heading), leg = ahead(legs[0]) > ahead(legs[1]) ? legs[0] : legs[1];
        steps.step(leg.x, y, leg.z, now.jog);
        sound.step("water", now.jog);
      }
    }
    steps.frame(dt, { x: captain.x, z: captain.z, y, into, stands: captain.speed < .25, legs: into || steps.count ? legs : [] });
  };
}
