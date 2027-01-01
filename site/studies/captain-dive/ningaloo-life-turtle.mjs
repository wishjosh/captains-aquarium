// A grown green turtle, the mother that comes up the beach at night and that he meets in the shallow water. The body is the turtle of the Okinawa sea
// (far-turtle.mjs), turned to look along +Z and joined into one mesh with round eyes, so it is one draw. In the sea her front flippers beat like wings;
// on the sand both of them reach out and pull together, which is what leaves the green turtle's even track.
import { createTurtle as seaTurtle } from "./far-turtle.mjs?v=kid76";
import { T, sculpt, skinMaterial, costOf, disposer, clamp, mix, ease, between } from "./ningaloo-life-shape.mjs?v=kid76";
import { paint } from "./palette.mjs?v=kid76";

const LOOK = paint.ningalooLife.turtle;
// The colours of the first model and the roles they take here.
const ROLE = { "5d4a30": "under", "ecdcab": "belly", "8a653f": "rim", "8a6236": "plate", "bd9152": "plateTop", "7a5830": "side", ab8248: "sideTop", f3e6bb: "belly", e6d5a0: "bellyLow", "879352": "skin", "909c58": "skinLight", ddd29c: "limbUnder", eee2b0: "chin", "4c5034": "mouth", b3bd78: "limbLine" };
const { PI, sin, cos, max } = Math, LIFT = .27;
// Where each part hangs, in the turned body: [half way across, up, along].
const HANG = { front: [.239, -.04 + LIFT, .236], rear: [.202, -.061 + LIFT, -.448], head: [0, -.017 + LIFT, .455] };

let made;
function shape() {
  if (made) return made;
  const s = sculpt(), { root } = seaTurtle(T), tint = new T.Color(), [shell, head, frontL, frontR, rearL, rearR] = root.children.filter(o => o.isMesh);
  root.rotation.set(0, 0, 0);
  const lay = (mesh, part, side) => {
    mesh.rotation.set(0, 0, 0);
    mesh.updateMatrix();
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, p = g.attributes.position, c = g.attributes.color, v = new T.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      const far = [], list = [0, 1, 2].map(j => { v.fromBufferAttribute(p, i + j); far.push(clamp(Math.abs(v.z) / (part === 1 ? .58 : .24), 0, 1)); v.applyMatrix4(mesh.matrix); return [-v.z, v.y + LIFT, v.x]; });
      const role = ROLE[tint.fromBufferAttribute(c, i).getHexString()];
      if (!role) throw Error("Colour without a role: " + tint.getHexString());
      let n = 0;
      s.face(list, LOOK[role], () => [part, part === 1 || part === 2 ? far[n++] : 0, side, 0]);
    }
  };
  lay(shell, 0, 0); lay(head, 3, 0);
  // Its own left is +X here, where the first model's left is -Z.
  lay(frontL, 1, 1); lay(frontR, 1, -1); lay(rearL, 2, 1); lay(rearR, 2, -1);
  s.eyes([.121, .072 + LIFT, .706], [.058, .080, .067], { segments: 18, skin: [6, 3, 0, 0], rim: between(LOOK.skin, LOOK.mouth, .5), rimSkin: [3, 0, 0, 0], out: [1, .3, .2] });
  return made = s.geometry();
}
// wing: how high the flippers beat, how far they are swept back, how far they reach ahead on the sand, how far their tips are pressed down.
// hind: the same for the hind ones. pose: the head up and turned, the lift of the chest, the breath.
const MOVE = `
  if(abs(part-1.)<.4){vec3 at=vec3(side*${HANG.front[0]},${HANG.front[1]},${HANG.front[2]});vec3 q=p-at;
    q.y-=wing.w*reach*reach*.17;
    q.xy=spun(q.xy,side*wing.x*(.55+.45*reach));q.xz=spun(q.xz,side*(wing.z-wing.y));p=at+q;}
  if(abs(part-2.)<.4){vec3 at=vec3(side*${HANG.rear[0]},${HANG.rear[1]},${HANG.rear[2]});vec3 q=p-at;
    q.xy=spun(q.xy,side*hind.x);q.xz=spun(q.xz,side*hind.y);p=at+q;}
  if(abs(part-3.)<.4||abs(part-6.)<.4){vec3 at=vec3(0.,${HANG.head[1]},${HANG.head[2]});vec3 q=p-at;
    q.yz=spun(q.yz,pose.x);way.yz=spun(way.yz,pose.x);q.xz=spun(q.xz,-pose.y);way.xz=spun(way.xz,-pose.y);p=at+q;}
  {vec3 q=p-vec3(0.,.02,-.6);q.yz=spun(q.yz,pose.z);way.yz=spun(way.yz,pose.z);p=q+vec3(0.,.02,-.6);}
  // On the sand a flipper lies flat where it would go under.
  if(part>.6&&part<2.4)p.y=mix(max(p.y,ground+.012*(1.-reach)),p.y,pose.w);`;

// { size }: 1.8 makes her shell a little under the captain's height, as a grown turtle beside a child. y 0 is under her belly.
// update(dt, { swim, crawl, look, pace }): both 0..1; with neither she lies still and breathes. While she crawls, userData.push says how much of her way she
// makes at this moment (it is 1 on the average): the caller moves her by pace * push * dt. userData.pulled counts her pulls, for the track.
export function createTurtle({ size = 1.8 } = {}) {
  const uniforms = { wing: { value: new T.Vector4() }, hind: { value: new T.Vector2() }, pose: { value: new T.Vector4() }, ground: { value: 0 } };
  const node = new T.Group(), mesh = new T.Mesh(shape(), skinMaterial({ name: "turtle", uniforms, move: MOVE, aim: [1.35, .52, .92], roughness: .7 }));
  mesh.name = "turtle";
  mesh.scale.setScalar(size);
  node.name = "푸른바다거북";
  node.add(mesh);
  let time = 0, pull = 0, pulls = 0, look = 0;
  function update(dt, { swim = 0, crawl = 0, look: to = 0, pace = 1 } = {}) {
    const step = Math.min(dt, .1), still = clamp(1 - swim - crawl, 0, 1);
    time += step;
    look += (to - look) * (1 - Math.exp(-4 * step));
    // In the water: the beat of the first model, a strong stroke and a glide.
    const phase = time % 2.8, beat = phase < 1.65 ? sin(2 * PI * phase / 1.65) * sin(PI * phase / 1.65) ** .6 : 0;
    // On the sand: reach (0 to .35), pull (to .72), lie and breathe.
    const before = pull;
    pull = (pull + step * crawl / 2.3) % 1;
    if (pull < before) pulls++;
    const out = ease(0, .32, pull) - ease(.36, .74, pull), carried = ease(.34, .46, pull) * (1 - ease(.62, .78, pull)), press = ease(.26, .36, pull) * (1 - ease(.74, .86, pull)), raised = sin(PI * clamp(pull / .32, 0, 1)), breath = .5 + .5 * sin(time * 1.3);
    node.userData.push = crawl > 0 ? carried / .30 : 0;
    node.userData.pulled = pulls;
    uniforms.wing.value.set(swim * (.12 + 1.04 * beat) + crawl * (.20 * raised - .06 - .14 * press) - still * .12, swim * (-.14 + .16 * beat) + crawl * (.42 - .3 * out) + still * .55, crawl * .62 * out, crawl * (.5 + .5 * press) + still * .55);
    uniforms.hind.value.set(swim * (.14 + .13 * beat) - (crawl + still) * .16, swim * (.04 - .10 * beat) + crawl * (.10 + .34 * (ease(.05, .34, pull) - ease(.36, .72, pull))) + still * .12);
    uniforms.pose.value.set(swim * (-.05 - .06 * beat) + crawl * (-.10 - .22 * carried) - still * (.02 + .03 * breath), look * .5, crawl * -.10 * carried, swim);
    mesh.position.y = size * (crawl * (.045 * carried) + swim * .03 * beat + still * .006 * breath);
    uniforms.ground.value = -mesh.position.y / size + .006;
    mesh.rotation.x = swim * -.04 * sin(2 * PI * phase / 2.8);
  }
  Object.assign(node.userData, { size, update, push: 0, pulled: 0, dispose: () => mesh.material.dispose(), inspect: () => costOf(node) });
  update(0, { swim: 1 });
  return node;
}
