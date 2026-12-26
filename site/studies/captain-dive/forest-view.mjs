// What the kelp forest of the white rock looks like: the kelp itself, which the reef and the
// urchin game also show, and the small things of a visit (the flag, the net, the ruler).
import { restorationKelp } from "./reef-robot.mjs?v=kid47";
import { meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid47";
import { isGrown, sites } from "./forest-rules.mjs?v=kid47";
import { paint } from "./palette.mjs?v=kid47";

export const round = `<circle r="46" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>`;
// One picture for each kind of job, on the button and in the row of three at the top.
// Chapter four puts the first of them on its own planting button.
export const icons = {
  p: `<path d="M-30 26c2-12 12-19 30-19s28 7 30 19z" fill="var(--paper-deep)" stroke="var(--text)" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-3 9c0-16-15-17-12-34M3 9c0-15 16-15 13-32" fill="none" stroke="var(--text)" stroke-width="13" stroke-linecap="round"/>
    <path d="M-3 9c0-16-15-17-12-34M3 9c0-15 16-15 13-32" fill="none" stroke="var(--leaf)" stroke-width="8" stroke-linecap="round"/>`,
  c: `<g transform="rotate(45)" stroke="var(--text)" stroke-width="3.4" fill="none" stroke-linecap="round">
    <rect x="-22" y="-22" width="44" height="44" rx="7"/><path d="M-7.5 -22 V22 M7.5 -22 V22 M-22 -7.5 H22 M-22 7.5 H22"/></g>`,
  m: `<g transform="rotate(-38)"><rect x="-10" y="-33" width="20" height="66" rx="4" fill="var(--paper)" stroke="var(--text)" stroke-width="2.4"/>
    <path d="M-10 -22h9M-10 -11h13M-10 0h9M-10 11h13M-10 22h9" stroke="var(--text)" stroke-width="3.2" stroke-linecap="round"/></g>`,
  s: `<g stroke="var(--text)" stroke-width="2" stroke-linejoin="round" transform="scale(1.25)"><rect x="-9" y="-19" width="18" height="10" rx="3" fill="var(--coral)"/>
    <rect x="-22" y="-12" width="44" height="30" rx="7" fill="var(--paper)"/><circle cy="3" r="11.5" fill="var(--butter)"/><circle cy="3" r="7.2" fill="var(--text)"/>
    <circle cx="-2.6" cy=".4" r="2.3" fill="var(--cloud)" stroke="none"/></g>`,
};

const FRONDS = 3;
// One level for every place: 0 is bare rock, 1 a grown kelp.
export const levelsOf = record => sites.map(s => Number(isGrown(record, s.i)));
// How large a kelp stands at a level. The first third is the young kelp just planted.
const stand = level => level <= 0 ? 0 : .26 + .74 * level;

// All the kelp is one mesh, drawn in one call however wide the forest is.
export function kelpForest({ scene, T }) {
  const kelp = restorationKelp(T), form = new T.Object3D();
  const mesh = new T.InstancedMesh(kelp.geometry, kelp.material, sites.length * FRONDS);
  mesh.name = "kelp-forest";
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  let shown = sites.map(() => 0);
  function show(levels) {
    shown = levels;
    let count = 0;
    for (const site of sites) {
      const level = stand(levels[site.i]);
      if (!level) continue;
      for (let k = 0; k < FRONDS; k++) {
        const angle = site.turn + k * Math.PI * 2 / FRONDS, radius = .3 + .05 * k;
        form.position.set(site.x + Math.cos(angle) * radius * level, site.y + .02, site.z + Math.sin(angle) * radius * level);
        form.rotation.set(Math.sin(angle) * .19, angle + .51, -Math.cos(angle) * .21);
        const scale = site.size * level * [.9, .78, .84][k];
        form.scale.set(scale * 1.15, scale, scale);
        form.updateMatrix();
        mesh.setMatrixAt(count++, form.matrix);
      }
    }
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    mesh, show,
    get levels() { return shown; },
    set(record) { show(levelsOf(record)); },
    sway(time) { kelp.clock.value = time; },
  };
}

const flat = (T, color, more) => new T.MeshStandardMaterial({ color, flatShading: true, roughness: .82, ...more });
function bar(T, builder, a, b, radius, color) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), length = from.distanceTo(to);
  const rod = new T.CylinderGeometry(radius, radius, length, 5);
  rod.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
  rod.translate(...from.clone().lerp(to, .5).toArray());
  builder.part(rod, color);
}
// A scrap of the ghost net of chapter five, made the same way and smaller: two sets of
// cords that cross into diamonds, two knots, draped over the crown of a kelp. Its cords are
// paler than that net's, which hung against a dark hull: this one lies on green leaves.
function netScrap(T) {
  const builder = meshBuilder(T), rope = paint.care.rope, darkRope = paint.care.ropeDark;
  const point = (i, j) => {
    const u = i / 3 - .5, v = j / 3 - .5;
    return [u * .95 + v * .18, .16 - (u * u + v * v) * 1.5 + .05 * Math.sin(i * 2.1 + j), v * .8 - u * .12];
  };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (i < 3) bar(T, builder, point(i, j), point(i + 1, j), .043, rope);
    if (j < 3) bar(T, builder, point(i, j), point(i, j + 1), .045, darkRope);
  }
  bar(T, builder, point(3, 3), [.7, -.62, .5], .036, rope);
  bar(T, builder, point(0, 3), [-.62, -.5, .46], .036, rope);
  for (const [i, j] of [[1, 1], [2, 2]]) builder.part(new T.TorusGeometry(.085, .042, 5, 8).rotateY(.68).translate(...point(i, j)), paint.care.knot);
  return builder.finish();
}

export function forestProps({ scene, T }) {
  const root = new T.Group();
  scene.add(root);
  const dark = flat(T, paint.care.block), yellow = flat(T, paint.care.flag), stone = flat(T, paint.care.limestone);
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  };
  // The yellow flag of chapter four marks an empty rock to plant on.
  const pole = new T.CylinderGeometry(.03, .034, .95, 6), cloth = new T.BoxGeometry(.36, .23, .04), base = new T.IcosahedronGeometry(1, 0);
  const flags = Array.from({ length: 3 }, () => {
    const flag = new T.Group();
    add(flag, base, stone, 0, .05).scale.set(.5, .16, .42);
    add(flag, pole, dark, 0, .5);
    add(flag, cloth, yellow, .15, .86);
    flag.visible = false;
    root.add(flag);
    return flag;
  });
  const netShape = netScrap(T), netMaterial = modelMaterial(T);
  const nets = Array.from({ length: 3 }, () => {
    const net = new T.Mesh(netShape, netMaterial);
    net.visible = false;
    root.add(net);
    return net;
  });
  // A ruler stood beside the kelp: cream, with a dark mark every ten centimetres of the game's scale.
  const ruler = new T.Group();
  add(ruler, new T.BoxGeometry(.13, 1.5, .05), flat(T, paint.care.ruler), 0, .75);
  const tick = new T.BoxGeometry(.09, .03, .06), ink = flat(T, paint.care.ink), red = flat(T, paint.care.knot);
  for (let i = 1; i < 10; i++) add(ruler, tick, i % 5 ? ink : red, i % 5 ? -.02 : 0, i * .15).scale.x = i % 5 ? 1 : 1.45;
  ruler.visible = false;
  root.add(ruler);
  // The young kelp that Buoy sets down, before the forest picture takes it over.
  const kelp = restorationKelp(T), sprouts = Array.from({ length: 3 }, (_, i) => {
    const sprout = kelp.shrub(root, i + 1);
    sprout.visible = false;
    return sprout;
  });

  const hand = new T.Vector3();
  return {
    root, ruler,
    // jobs: this visit's three. doing: { job, u } while one is being done. since: seconds since each was done.
    draw(jobs, doing, since, time, robotAt) {
      let f = 0, n = 0, s = 0;
      ruler.visible = false;
      for (const [i, job] of jobs.entries()) {
        const u = doing?.job === job ? doing.u : 0, done = since[i] != null, age = since[i] ?? 0;
        if (job.kind === "p") {
          const flag = flags[f++], sprout = sprouts[s++];
          // The flag goes down as the kelp goes in.
          const sink = done ? 1 : Math.max(0, (u - .55) / .45);
          flag.visible = sink < 1;
          flag.position.set(job.x, job.y - .5 * sink, job.z);
          flag.rotation.y = .5 + .12 * Math.sin(time * 1.6 + i);
          sprout.visible = (done || u > .6) && !job.grown;
          sprout.position.set(job.x, job.y + .03, job.z);
          sprout.scale.setScalar(.2 + .14 * Math.min(1, done ? 1 : (u - .6) / .4));
        } else if (job.kind === "c") {
          const net = nets[n++], pull = done ? Math.min(1, age / .45) : 0;
          net.visible = pull < 1;
          if (!net.visible) continue;
          const shake = u ? Math.sin(time * 31) * .05 * u : 0;
          hand.set(job.x + shake, job.y + 1.12 + .03 * Math.sin(time * 1.5 + i), job.z + .12);
          if (pull && robotAt) hand.lerp(robotAt, pull * pull);
          net.position.copy(hand);
          net.rotation.set(.1 * Math.sin(time * 1.3 + i), i * 1.3 + shake * 3, .08 * Math.cos(time * 1.1 + i));
          net.scale.setScalar(1.35 * (1 - .85 * pull));
        } else if (job.kind === "m" && (u || (done && age < 1.5))) {
          const up = done ? Math.max(0, 1 - Math.max(0, age - 1.1) / .4) : Math.min(1, u / .35);
          ruler.visible = up > 0;
          ruler.position.set(job.x + .62, job.y, job.z + .34);
          ruler.scale.set(1, Math.max(.02, up), 1);
        }
      }
      for (; f < flags.length; f++) flags[f].visible = false;
      for (; n < nets.length; n++) nets[n].visible = false;
      for (; s < sprouts.length; s++) sprouts[s].visible = false;
      kelp.clock.value = time;
    },
  };
}
