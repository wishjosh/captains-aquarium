import { urchinGeometry } from "../faceted-habitat/jeju-life-geometry.mjs?v=kid75";
import { restorationKelp } from "./reef-robot.mjs?v=kid75";
import { growth, patches } from "./urchin-rules.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";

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
  const big = make(paint.urchinWork.big, 100), small = make(paint.urchinWork.small, 30);
  const round = new T.SphereGeometry(1, 9, 6);
  const rim = flat(T, paint.urchinWork.shellRim), shell = flat(T, paint.urchinWork.shell), pearl = flat(T, paint.urchinWork.pearl);
  const abalones = Array.from({ length: 12 }, () => {
    const one = new T.Group();
    part(T, one, round, rim, [0, .07, 0], [.44, .09, .33]);
    part(T, one, round, shell, [-.01, .13, 0], [.39, .16, .29]);
    for (let i = 0; i < 4; i++) part(T, one, round, pearl, [-.23 + .14 * i, .235 + .03 * Math.sin(i * 1.1), .11], [.04, .035, .04]);
    root.add(one);
    return one;
  });
  // Keyboard focus gets a soft light. Each touch order gets a small floating ring.
  const light = new T.Mesh(new T.CircleGeometry(.62, 24).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.urchinWork.glow, transparent: true, opacity: 0, depthWrite: false }));
  root.add(light);
  const marks = new T.InstancedMesh(new T.RingGeometry(.115, .177, 16).rotateX(-Math.PI / 3),
    new T.MeshBasicMaterial({ color: paint.urchinWork.glow, side: T.DoubleSide }), 100);
  marks.count = 0;
  marks.frustumCulled = false;
  root.add(marks);
  const flights = [];
  const shaking = new Map();
  return {
    root,
    fly(thing, kind = "mine") { flights.push({ thing, kind, age: 0 }); },
    refuse(thing) { shaking.set(thing, .4); },
    draw(round, dt, time, mine, theirs) {
      for (const [thing, left] of shaking) {
        if (left <= dt) shaking.delete(thing);
        else shaking.set(thing, left - dt);
      }
      const counts = { big: 0, small: 0, abalone: 0 };
      for (const t of round.things) {
        const flight = flights.find(f => f.thing === t);
        if (t.gone && !flight) continue;
        const aimed = t === round.target, lift = aimed ? .06 + .035 * Math.sin(time * 9) : 0;
        const shake = shaking.get(t) ?? 0;
        const wobble = Math.sin(shake * 45) * .24 * shake * 2;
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
          const byCaptain = flight.kind === "mine", to = byCaptain ? mine : theirs;
          const u = Math.max(0, Math.min(1, byCaptain ? (flight.age - .13) / .36 : flight.age / .36));
          pose.position.lerp(to, u * u * (3 - 2 * u));
          pose.position.y += Math.sin(u * Math.PI) * .5;
          pose.rotation.y += u * 5;
          pose.scale.multiplyScalar(1 - .62 * u);
        }
        pose.updateMatrix();
        mesh.setMatrixAt(counts[t.kind]++, pose.matrix);
      }
      for (let i = flights.length - 1; i >= 0; i--) if ((flights[i].age += dt) >= (flights[i].kind === "mine" ? .49 : .36)) flights.splice(i, 1);
      big.count = counts.big;
      small.count = counts.small;
      big.instanceMatrix.needsUpdate = small.instanceMatrix.needsUpdate = true;
      for (let i = counts.abalone; i < abalones.length; i++) abalones[i].visible = false;
      const aim = round.target;
      light.material.opacity += ((aim ? .78 : 0) - light.material.opacity) * (1 - Math.exp(-14 * dt));
      if (aim) light.position.set(aim.x, aim.y + .05, aim.z);
      const queue = round.queue ?? [];
      queue.forEach((t, i) => {
        pose.position.set(t.x, t.y + .55, t.z);
        pose.rotation.set(0, 0, 0);
        pose.scale.setScalar(i ? .82 : 1);
        pose.updateMatrix();
        marks.setMatrixAt(i, pose.matrix);
      });
      marks.count = queue.length;
      marks.instanceMatrix.needsUpdate = true;
    },
  };
}

// The net basket of the picture, filling as urchins come in. `tied` gives it two short cords to hang by.
export function netBasket({ scene, T }, tied = false) {
  const root = new T.Group();
  scene.add(root);
  const wood = flat(T, paint.urchinWork.crate), net = new T.MeshBasicMaterial({ color: paint.urchinWork.net, wireframe: true });
  part(T, root, new T.TorusGeometry(.3, .035, 5, 12), wood, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  part(T, root, new T.CylinderGeometry(.29, .2, .42, 9, 3, true), net, [0, -.21, 0]);
  const heap = part(T, root, new T.IcosahedronGeometry(.23, 1), flat(T, paint.urchinWork.big), [0, -.3, 0]);
  const at = new T.Vector3(), rim = new T.Vector3(), pose = new T.Object3D(), up = new T.Vector3(0, 1, 0);
  const cords = tied && new T.InstancedMesh(new T.CylinderGeometry(.02, .02, 1, 5, 1, true).translate(0, .5, 0), wood, 2);
  if (cords) {
    cords.frustumCulled = false;
    scene.add(cords);
  }
  return {
    root, at,
    // From one knot at `from` to the rim, a little ahead of the side `near` faces and a little behind it.
    tie(from, near) {
      root.updateMatrixWorld(true);
      const angle = Math.atan2(near.z, near.x);
      for (const i of [0, 1]) {
        const turned = angle + (i ? .75 : -.75);
        root.localToWorld(rim.set(.3 * Math.cos(turned), .02, .3 * Math.sin(turned))).sub(from);
        const length = rim.length();
        pose.position.copy(from);
        pose.quaternion.setFromUnitVectors(up, rim.divideScalar(length));
        pose.scale.set(1, length, 1);
        pose.updateMatrix();
        cords.setMatrixAt(i, pose.matrix);
      }
      cords.instanceMatrix.needsUpdate = true;
    },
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
