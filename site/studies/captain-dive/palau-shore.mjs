// The shore of the lake: a low undercut wall of pale limestone with a wood standing on it, and a small pier at either end.
import { T } from "./yaeyama-view.mjs?v=kid69";
import { seed } from "./yaeyama-sea.mjs?v=kid69";
import { LAKE, middle, halfWidth, NOOK, PIERS, DAPPLED } from "./palau-lake.mjs?v=kid69";

const mix = (a, b, t) => a + (b - a) * t;
// Points round the lake, from the west end along the south shore to the east and back along the north.
function outline(step = 1.3) {
  const list = [];
  for (const side of [1, -1]) {
    const run = [];
    for (let z = LAKE.west - .02; z >= LAKE.east; z -= z > LAKE.west - 7 || z < LAKE.east + 7 ? step * .5 : step) run.push({ x: middle(z) + side * halfWidth(z), z });
    if (side < 0) run.reverse();
    list.push(...run);
  }
  return list;
}
export function shore(scene, sets) {
  const line = outline(), n = line.length, position = [], role = [], index = [];
  const away = line.map((p, i) => {
    const a = line[(i + n - 1) % n], b = line[(i + 1) % n], x = -(b.z - a.z), z = b.x - a.x, d = Math.hypot(x, z) || 1, out = (x * (p.x - middle(p.z)) + z * (p.z - Math.max(LAKE.east + 12, Math.min(LAKE.west - 12, p.z)))) < 0 ? -1 : 1;
    return { x: x / d * out, z: z / d * out };
  });
  // Rows from the water up: the hollow at the waterline, the lip over it, the top of the rock, the ground under the trees, and far out.
  const rows = [[.0, -.9, 3], [.18, .0, 3], [-.3, .42, 0], [-.12, .95, 0], [.5, 1.25, 1], [2.2, 1.7, 4], [26, 2.4, 4]];
  line.forEach((p, i) => {
    rows.forEach(([out, high, kind], r) => {
      const wild = r > 1 && r < 5 ? 1 : 0, k = i * 7 + r * 3;
      const o = out + wild * .38 * (seed(k) - .5), h = high + wild * .3 * (seed(k + 1.7) - .5);
      position.push(p.x + away[i].x * o, h, p.z + away[i].z * o);
      role.push(kind);
    });
    const a = i * rows.length, b = ((i + 1) % n) * rows.length;
    for (let r = 0; r + 1 < rows.length; r++) index.push(a + r, a + r + 1, b + r, b + r, a + r + 1, b + r + 1);
  });
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  const roles = index.map(i => role[i]);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  const tint = new T.Float32BufferAttribute(new Float32Array(roles.length * 3), 3);
  g.setAttribute("color", tint);
  const rock = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  rock.name = "shore";
  scene.add(rock);

  // The wood: round crowns in three heights, close together over the whole shore. Nearer the water they are lower.
  const crowns = [];
  let k = 0;
  line.forEach((p, i) => {
    const d = away[i];
    for (const [out, size, count] of [[1.28, .8, 1], [2.45, 1.25, 1], [4.5, 1.7, 1], [7.4, 2.2, .8], [11, 2.6, .55]]) {
      k++;
      if (seed(k * 3.3) > count * (i % 2 || out < 1 ? 1 : .55)) continue;
      const o = out + (seed(k * 5.1) - .5) * 1.1, x = p.x + d.x * o + (seed(k * 2.7) - .5) * .8, z = p.z + d.z * o + (seed(k * 4.9) - .5) * .8, s = size * mix(.75, 1.2, seed(k * 6.7));
      // The west end is seen from behind: a tall tree there would stand before the pier.
      if (z > LAKE.west - 4 && Math.abs(x - PIERS.west.x) < 5 && o < 6) continue;
      // And nothing hangs over the rock with the anemone.
      if (Math.hypot(x - NOOK.x, z - NOOK.z - 1) < s + 1.5) continue;
      crowns.push({ x, z, y: 1.1 + out * .1 + s * .35, s, tone: Math.floor(seed(k * 8.3) * 4) });
    }
  });
  // Fill the bank behind each landing. The trees on the near bank sit
  // further inland so even their tips stay clear of the deck and the water.
  for (const side of [-1, 1]) for (let i = -6; i <= 6; i++) {
    const pier = side < 0 ? PIERS.east : PIERS.west;
    const x = pier.x + i * 1.13, z = pier.z + side * (side < 0 ? 4.75 : 7.35);
    crowns.push({ x, z: z + .5 * seed(i), y: 1.97, s: 1.1 + .3 * seed(i + 1), tone: (i + 6) % 4 });
  }
  // Low crowns along the dappled reaches.
  for (const d of DAPPLED) for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = d.z + (i - 1.5) * 1.5, x = middle(z) + side * (halfWidth(z) + .62 + .5 * seed(i + d.z));
    crowns.push({ x, z, y: 1.67 + .32 * seed(i * 3 + d.z), s: .91, tone: i % 4 });
  }
  const ball = new T.IcosahedronGeometry(1, 1), at = ball.attributes.position, shade = [];
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), r = .86 + .28 * seed(Math.round(x * 20) * 3.1 + Math.round(y * 20) * 7.7 + Math.round(z * 20) * 5.3);
    at.setXYZ(i, x * r, y * r * .82, z * r);
    const s = mix(.62, 1.08, Math.max(0, Math.min(1, y * .6 + .5)));
    shade.push(s, s, s);
  }
  ball.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  ball.computeVertexNormals();
  // In stretches along the lake: only those in the picture are drawn.
  const LONG = 14, stretches = new Map(), leaf = new T.MeshLambertMaterial({ vertexColors: true }), o = new T.Object3D(), c = new T.Color();
  for (const t of crowns) {
    const k = Math.floor(t.z / LONG);
    if (!stretches.has(k)) stretches.set(k, []);
    stretches.get(k).push(t);
  }
  const woods = [...stretches].map(([k, list]) => Object.assign(new T.InstancedMesh(ball, leaf, list.length), { list, from: k * LONG - 3, to: (k + 1) * LONG + 3 }));
  for (const wood of woods) wood.list.forEach((t, i) => {
    o.position.set(t.x, t.y, t.z);
    o.rotation.set(0, seed(i * 9.1) * 6.28, 0);
    o.scale.set(t.s, t.s * mix(.8, 1.1, seed(i * 3.9)), t.s);
    o.updateMatrix();
    wood.setMatrixAt(i, o.matrix);
    wood.setColorAt(i, c.set(0xffffff));
    wood.name = "wood";
    wood.frustumCulled = false;
  });
  scene.add(...woods);

  // The piers: a short deck on posts, and a small flag on the one he is going to.
  const box = new T.BoxGeometry(1, 1, 1), boards = [], posts = [], caps = [];
  for (const [end, pier] of Object.entries(PIERS)) {
    const out = end === "east" ? -1 : 1;
    for (let i = 0; i < 9; i++) boards.push([pier.x, .3, pier.z + out * (i * .4 - .2), 1.76, .14, .38, i % 3]);
    for (const x of [-.75, .75]) for (const i of [0, 4, 8]) {
      const z = pier.z + out * (i * .4 - .2);
      posts.push([pier.x + x, .05, z, .18, 1.3, .18]);
      caps.push([pier.x + x, .68, z, .22, .13, .22]);
    }
  }
  const deck = new T.InstancedMesh(box, new T.MeshLambertMaterial(), boards.length + posts.length + caps.length);
  [...boards, ...posts, ...caps].forEach(([x, y, z, sx, sy, sz], i) => { o.position.set(x, y, z); o.rotation.set(0, i < boards.length ? .03 * Math.sin(i * 5) : 0, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); deck.setMatrixAt(i, o.matrix); });
  deck.name = "piers";
  deck.frustumCulled = false;
  scene.add(deck);
  // A sunlit white stripe on a red flag, high enough to see before the deck.
  const pole = new T.Mesh(new T.CylinderGeometry(.047, .065, 3, 7), new T.MeshLambertMaterial());
  const cloth = new T.InstancedMesh(box, new T.MeshBasicMaterial(), 3);
  for (let i = 0; i < 3; i++) {
    o.position.set(.21 + i * .33, -.31, 0);
    o.scale.set(i === 1 ? .24 : .42, .62, .045);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    cloth.setMatrixAt(i, o.matrix);
  }
  scene.add(pole, cloth);

  for (const m of [rock, ...woods, deck]) { m.matrixAutoUpdate = false; m.updateMatrix(); }
  return {
    dress(id, sun) {
      const now = sets[id], list = [now.rock[0], now.rock[1], now.rock[2], now.rockLow, now.woodLow].map(h => new T.Color(h));
      for (let i = 0; i < roles.length; i++) {
        const t = list[roles[i]], s = roles[i] < 3 ? .92 + .16 * seed(Math.floor(i / 3) * 1.7) : 1;
        tint.setXYZ(i, t.r * s, t.g * s, t.b * s);
      }
      tint.needsUpdate = true;
      for (const wood of woods) {
        wood.list.forEach((t, i) => wood.setColorAt(i, c.set(now.wood[t.tone]).multiplyScalar(.95 + .12 * seed(i * 5.5))));
        wood.instanceColor.needsUpdate = true;
      }
      boards.forEach((b, i) => deck.setColorAt(i, c.set(now.plank[b[6]])));
      posts.forEach((b, i) => deck.setColorAt(boards.length + i, c.set(now.post)));
      deck.instanceColor.needsUpdate = true;
      pole.material.color.set(now.post);
      for (let i = 0; i < 3; i++) cloth.setColorAt(i, c.set(i === 1 ? now.foam : now.flag));
      cloth.instanceColor.needsUpdate = true;
      const to = sun < 0 ? PIERS.east : PIERS.west;
      pole.position.set(to.x + .75, 1.82, to.z);
    },
    // `z`: the middle of the picture, `reach`: how far it goes from there.
    near(z, reach) { for (const wood of woods) wood.visible = wood.from < z + reach && wood.to > z - reach; },
    sway(t) { cloth.position.copy(pole.position); cloth.position.y += 1.46; cloth.rotation.y = .25 * Math.sin(t * 1.7); cloth.scale.y = 1 + .08 * Math.sin(t * 5); },
  };
}
