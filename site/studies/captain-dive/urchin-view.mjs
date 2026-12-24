import { urchinGeometry } from "../faceted-habitat/jeju-life-geometry.mjs";
import { restorationKelp } from "./reef-robot.mjs?v=kid42";
import { growth, patches } from "./urchin-rules.mjs?v=kid42";

const flat = (T, color, more) => new T.MeshStandardMaterial({ color, flatShading: true, roughness: .8, ...more });
function part(T, root, geometry, material, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.scale.set(sx, sy, sz);
  item.rotation.set(rx, ry, rz);
  root.add(item);
  return item;
}

// The kelp that came up where urchins were gathered. The reef and this game draw the same patches.
export function kelpGarden({ scene, T }) {
  const kelp = restorationKelp(T), root = new T.Group();
  scene.add(root);
  const beds = patches.map((p, i) => {
    const bed = kelp.shrub(root, i + 2);
    bed.position.set(p.x, p.y + .03, p.z);
    bed.visible = false;
    return bed;
  });
  let sizes = growth(0);
  const show = list => {
    sizes = list;
    beds.forEach((bed, i) => {
      bed.visible = list[i] > 0;
      bed.scale.setScalar(Math.max(.01, list[i] * 1.12));
    });
  };
  show(sizes);
  return {
    root, show,
    set(total) { show(growth(total)); },
    sway(time) { kelp.clock.value = time; },
  };
}

export function urchinField({ scene, T }) {
  const spikes = urchinGeometry(), pose = new T.Object3D(), root = new T.Group();
  scene.add(root);
  const make = (color, count) => {
    const mesh = new T.InstancedMesh(spikes, flat(T, color), count);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const big = make("#3a2b52", 100), small = make("#8a5f93", 30);
  const round = new T.SphereGeometry(1, 9, 6);
  const rim = flat(T, "#e9b98f"), shell = flat(T, "#6f7f55"), pearl = flat(T, "#f3ead0");
  const abalones = Array.from({ length: 12 }, () => {
    const one = new T.Group();
    part(T, one, round, rim, [0, .07, 0], [.44, .09, .33]);
    part(T, one, round, shell, [-.01, .13, 0], [.39, .16, .29]);
    for (let i = 0; i < 4; i++) part(T, one, round, pearl, [-.23 + .14 * i, .235 + .03 * Math.sin(i * 1.1), .11], [.04, .035, .04]);
    root.add(one);
    return one;
  });
  // One soft light under what the button would take. It says "this one", not "take it".
  const light = new T.Mesh(new T.CircleGeometry(.62, 24).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: "#fff2a0", transparent: true, opacity: 0, depthWrite: false }));
  root.add(light);
  const flights = [];
  let shake = 0;
  return {
    root,
    fly(thing, kind = "mine") { flights.push({ thing, kind, age: 0 }); },
    refuse() { shake = .5; },
    draw(round, dt, time, mine, theirs) {
      shake = Math.max(0, shake - dt);
      const counts = { big: 0, small: 0, abalone: 0 };
      for (const t of round.things) {
        const flight = flights.find(f => f.thing === t);
        if (t.gone && !flight) continue;
        const aimed = t === round.target, lift = aimed ? .06 + .035 * Math.sin(time * 9) : 0;
        const wobble = aimed && shake ? Math.sin(shake * 40) * .24 * shake * 2 : 0;
        if (t.kind === "abalone") {
          const one = abalones[counts.abalone++];
          one.visible = true;
          one.position.set(t.x + wobble, t.y + .02 + lift, t.z);
          one.rotation.y = t.turn;
          one.scale.setScalar(t.size * 1.12);
          continue;
        }
        const mesh = t.kind === "big" ? big : small;
        const size = t.size * (t.kind === "big" ? 1.72 : 1.04) * (aimed ? 1.13 : 1);
        pose.position.set(t.x + wobble, t.y - .02 + lift, t.z);
        pose.rotation.set(0, t.turn, 0);
        pose.scale.setScalar(size);
        if (flight) {
          const u = Math.min(1, flight.age / .36), to = flight.kind === "mine" ? mine : theirs;
          pose.position.lerp(to, u * u * (3 - 2 * u));
          pose.position.y += Math.sin(u * Math.PI) * .5;
          pose.rotation.y += u * 5;
          pose.scale.multiplyScalar(1 - .62 * u);
        }
        pose.updateMatrix();
        mesh.setMatrixAt(counts[t.kind]++, pose.matrix);
      }
      for (let i = flights.length - 1; i >= 0; i--) if ((flights[i].age += dt) >= .36) flights.splice(i, 1);
      big.count = counts.big;
      small.count = counts.small;
      big.instanceMatrix.needsUpdate = small.instanceMatrix.needsUpdate = true;
      for (let i = counts.abalone; i < abalones.length; i++) abalones[i].visible = false;
      const aim = round.target;
      light.material.opacity += ((aim ? .78 : 0) - light.material.opacity) * (1 - Math.exp(-14 * dt));
      if (aim) light.position.set(aim.x, aim.y + .05, aim.z);
    },
  };
}

// The net basket of the picture, filling as urchins come in.
export function netBasket({ scene, T }) {
  const root = new T.Group();
  scene.add(root);
  const wood = flat(T, "#d8b06a"), net = new T.MeshBasicMaterial({ color: "#2f8f93", wireframe: true });
  part(T, root, new T.TorusGeometry(.3, .035, 5, 12), wood, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  part(T, root, new T.CylinderGeometry(.29, .2, .42, 9, 3, true), net, [0, -.21, 0]);
  const heap = part(T, root, new T.IcosahedronGeometry(.23, 1), flat(T, "#3a2b52"), [0, -.3, 0]);
  const at = new T.Vector3();
  return {
    root, at,
    set(x, y, z, count, time) {
      root.position.set(x, y, z);
      root.rotation.z = .09 * Math.sin(time * 2.6);
      root.rotation.x = .07 * Math.sin(time * 2.1 + 1);
      const full = Math.min(1, count / 34);
      heap.visible = count > 0;
      heap.scale.set(.62 + .4 * full, .3 + .75 * full, .62 + .4 * full);
      heap.position.y = -.35 + .15 * full;
      at.set(x, y - .1, z);
    },
  };
}

// A haenyeo after the picture: black suit and hood, one round mask, grey gloves, long fins.
// She swims face down along -z, so from above the hood, the back and the fins read first.
export function haenyeo(world) {
  const { scene, T } = world, root = new T.Group(), body = new T.Group();
  scene.add(root);
  root.add(body);
  const suit = flat(T, "#2c323d"), seam = flat(T, "#454d5b"), skin = flat(T, "#f0b98c"), hair = flat(T, "#eceae4"),
    frame = flat(T, "#b8545c"), lens = flat(T, "#a9e2f2", { roughness: .25 }), glove = flat(T, "#c3c6cd"), fin = flat(T, "#4b5566"),
    ink = flat(T, "#20242c");
  const ball = new T.SphereGeometry(1, 10, 8), tube = new T.CylinderGeometry(1, .82, 1, 8);
  part(T, body, ball, suit, [0, 0, .1], [.33, .27, .56]);
  part(T, body, ball, suit, [0, -.01, .52], [.27, .24, .33]);
  part(T, body, ball, seam, [0, .21, .08], [.07, .07, .4]);
  const head = new T.Group();
  head.position.set(0, .13, -.62);
  head.rotation.x = .85;
  body.add(head);
  part(T, head, ball, suit, [0, .03, .06], [.35, .36, .35]);
  part(T, head, ball, skin, [0, -.02, -.1], [.27, .29, .26]);
  for (const s of [-1, 1]) part(T, head, ball, hair, [s * .21, .06, -.19], [.09, .13, .1]);
  part(T, head, new T.TorusGeometry(.2, .05, 6, 14), frame, [0, .05, -.32], [1.12, .74, 1]);
  part(T, head, ball, lens, [0, .05, -.31], [.21, .135, .05]);
  for (const s of [-1, 1]) part(T, head, ball, ink, [s * .08, .05, -.36], [.03, .055, .02]);
  part(T, head, ball, ink, [0, -.15, -.345], [.055, .014, .02]);
  const arms = [-1, 1].map(s => {
    const arm = new T.Group();
    arm.position.set(s * .3, .02, -.24);
    body.add(arm);
    part(T, arm, tube, suit, [0, 0, -.25], [.1, .5, .1], [-Math.PI / 2, 0, 0]);
    part(T, arm, ball, glove, [0, 0, -.55], [.115, .09, .14]);
    return arm;
  });
  const legs = [-1, 1].map(s => {
    const leg = new T.Group();
    leg.position.set(s * .15, -.02, .72);
    body.add(leg);
    part(T, leg, tube, suit, [0, 0, .3], [.12, .62, .12], [-Math.PI / 2, 0, 0]);
    const blade = part(T, leg, new T.CylinderGeometry(.11, .2, .52, 4, 1), fin, [0, -.01, .82], [1, 1, .26], [Math.PI / 2, 0, 0]);
    blade.rotation.z = 0;
    return leg;
  });
  body.scale.setScalar(1.18);
  const basket = netBasket(world), side = new T.Vector3();
  let reach = 0, bank = 0, last = 0;
  return {
    root, basket,
    draw(p, y, dt, time, count) {
      const turn = Math.atan2(Math.sin(p.heading - last), Math.cos(p.heading - last));
      last = p.heading;
      bank += ((dt ? Math.max(-.4, Math.min(.4, -turn / dt * .22)) : 0) - bank) * (1 - Math.exp(-5 * dt));
      reach += ((p.work > 0 ? 1 : 0) - reach) * (1 - Math.exp(-8 * dt));
      const stroke = Math.min(1, p.speed / 1.2);
      root.position.set(p.x, y + .06 * Math.sin(time * 1.9) - .42 * reach, p.z);
      root.rotation.y = -p.heading;
      body.rotation.set(-.12 - .42 * reach, 0, bank);
      legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(time * (3.2 + 4 * stroke) + i * Math.PI) * (.16 + .26 * stroke) + .3 * reach;
      });
      // The right hand gathers; the left one keeps the basket.
      arms[1].rotation.set(-.35 - .55 * reach + .16 * Math.sin(time * 2.4) * (1 - reach), -.12 + .3 * reach, 0);
      arms[0].rotation.set(-1.05, .32, 0);
      root.updateMatrixWorld(true);
      side.set(-.5, -.5, -.62).applyMatrix4(body.matrixWorld);
      basket.set(side.x, side.y, side.z, count, time);
    },
  };
}
