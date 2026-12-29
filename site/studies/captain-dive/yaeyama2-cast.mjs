// The animals of chapter two in the sea, drawn from the rules of yaeyama2-habits.mjs: the three of the thicket and the
// cleaner's guest, the two anemones with their fish and the circle round each, the glitter where the butterflyfish goes next, and
// the small fish that come into the wall when it stands again. Each kind is there only at its own time.
import { T, LOOK } from "./yaeyama-view.mjs?v=kid60";
import { loadLife2 } from "./yaeyama2-life.mjs?v=kid60";
import { BREACH, WEIR, bottom, seed } from "./yaeyama-sea.mjs?v=kid60";
import { ANEMONES, PECKS } from "./yaeyama2-sea.mjs?v=kid60";
import * as H from "./yaeyama2-habits.mjs?v=kid60";

const face = heading => Math.PI - heading;
const SMALL = 7, DASHES = 30;

export async function createCast2(view, cast) {
  const { scene } = view, make = await loadLife2(["butterfly", "idol", "cleaner", "clarkii", "ocellaris", "anemoneLong", "anemoneCarpet"]);
  const add = node => { scene.add(node); node.visible = false; return node; };
  cast.make2 = make;

  // ---- The thicket ----
  const idols = H.newIdols(1), butterfly = H.newButterfly(0), cleaner = H.newCleaner();
  const pair = [add(make("idol")), add(make("idol"))], fly = add(make("butterfly")), clean = add(make("cleaner", { length: 1.15 })), guest = add(cast.makeLife("goatfish"));
  Object.assign(cast.nodes, { idol: pair[0], butterfly: fly, cleaner: clean });
  // A few bright grains that rise off the floor.
  const glitter = add(new T.InstancedMesh(new T.OctahedronGeometry(.085, 0), new T.MeshBasicMaterial({ color: LOOK.mark, transparent: true, opacity: .95, depthWrite: false }), 7));
  glitter.renderOrder = 4;
  glitter.frustumCulled = false;

  // ---- The anemones ----
  const hosts = Object.fromEntries(Object.keys(ANEMONES).map(id => {
    const rule = H.newHostFish(id), body = add(make(rule.home.kind)), node = add(make(id));
    body.position.set(rule.home.x, bottom(rule.home.x, rule.home.z) - .02, rule.home.z);
    cast.nodes[id] = node;
    return [id, { rule, body, node, turn: 0 }];
  }));
  // The circle not to be crossed: a ring of short strokes that lies on the floor.
  const position = [], index = [];
  for (const { x, z } of Object.values(ANEMONES)) for (let i = 0; i < DASHES; i++) {
    const n = position.length / 3, a = i / DASHES * Math.PI * 2, wide = .6 * Math.PI * 2 / DASHES;
    for (const [turn, r] of [[a, H.HOST.ring - .05], [a, H.HOST.ring + .05], [a + wide, H.HOST.ring - .05], [a + wide, H.HOST.ring + .05]]) { const px = x + Math.cos(turn) * r, pz = z + Math.sin(turn) * r; position.push(px, bottom(px, pz) + .07, pz); }
    index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const circle = add(new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(position, 3)).setIndex(index), new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })));
  circle.renderOrder = 2;

  // ---- The small fish of the wall ----
  const small = add(cast.makeLife("cyanea", { count: SMALL })), pose = new T.Object3D();
  let since = null;

  const set = (node, x, y, z, heading, roll = 0) => { node.position.set(x, y, z); node.rotation.set(0, face(heading), roll); };
  // A fish going across leans its back a little away, so that the marks on its side are seen from above.
  const lean = (heading, by) => -by * Math.sin(heading);
  const mid = (x, z, up, down) => Math.max(bottom(x, z) + up, Math.min(view.level - down, bottom(x, z) + up + 1.4));
  // The cleaner and its guest keep to the water at the height of a swimmer's knees, so that they are seen where he is.
  const stationY = () => view.level - 1.25;
  function thicket(shade, time, dt) {
    const held = cast.held.id;
    // Side by side, the one that is nearer to the corals a little behind.
    const sin = Math.sin(idols.heading), cos = -Math.cos(idols.heading), half = H.IDOL.pair / 2;
    pair.forEach((node, i) => {
      if (i === 0 && held === "idol") return;
      const side = i ? 1 : -1, x = idols.x - cos * side * half - sin * .3 * i, z = idols.z + sin * side * half - cos * .3 * i;
      if (!(node.visible = cast.onScreen(idols))) return;
      const y = mid(x, z, .5, .95) + .05 * Math.sin(time * 1.1 + i * 2);
      set(node, x, y, z, idols.heading, lean(idols.heading, .15));
      node.userData.update(dt, "swim");
      shade(x, z, y, .35, .9, idols.heading);
    });
    if (held !== "butterfly" && (fly.visible = cast.onScreen(butterfly))) {
      const y = mid(butterfly.x, butterfly.z, .62 - .22 * butterfly.down, .7);
      set(fly, butterfly.x, y, butterfly.z, butterfly.heading, lean(butterfly.heading, .3));
      fly.userData.update(dt, butterfly.mode === "peck" ? "peck" : "swim");
      shade(butterfly.x, butterfly.z, y, .35, .9, butterfly.heading);
    }
    const there = cast.onScreen(cleaner), g = cleaner.guest;
    if (held !== "cleaner" && (clean.visible = there)) {
      const y = stationY() + .05 * Math.sin(time * 1.3);
      set(clean, cleaner.x, y, cleaner.z, cleaner.heading, lean(cleaner.heading, .75));
      clean.userData.update(dt, H.guestThere(cleaner) && g.mode === "stay" ? "clean" : cleaner.hidden ? "swim" : "dance");
      shade(cleaner.x, cleaner.z, y, .2, .7, cleaner.heading);
    }
    guest.visible = there && g.mode !== "away";
    if (guest.visible) {
      const y = stationY() - .12;
      set(guest, g.x, y, g.z, g.heading);
      guest.userData.update(dt, g.mode === "stay" ? "look" : "swim");
      shade(g.x, g.z, y, .4, 1.3, g.heading);
    }
  }
  function sparkle(time) {
    const at = PECKS[H.nextPeck(butterfly)];
    for (let i = 0; i < glitter.count; i++) {
      const t = (time * .42 + i / glitter.count) % 1, a = i * 2.4 + Math.floor(time * .42 + i / glitter.count) * 1.7, r = .12 + .42 * seed(i * 3.7);
      pose.position.set(at.x + Math.cos(a) * r, bottom(at.x, at.z) + .12 + .75 * t, at.z + Math.sin(a) * r);
      pose.rotation.set(0, a, 0);
      pose.scale.setScalar(Math.sin(t * Math.PI));
      pose.updateMatrix();
      glitter.setMatrixAt(i, pose.matrix);
    }
    glitter.instanceMatrix.needsUpdate = true;
  }
  // Someone who waits behind the anemone would see it from the back: while no picture is taken it turns so far that its face
  // is seen from above too.
  let aimed = null;
  function shown(host, dt) {
    const { rule } = host, h = Math.atan2(Math.sin(rule.heading), Math.cos(rule.heading)), side = 1.9 * (h < 0 ? -1 : 1);
    const want = aimed === rule.id || Math.abs(h) > 1.9 || rule.mode === "bar" ? 0 : side - h;
    host.turn += (want - host.turn) * (1 - Math.exp(-6 * dt));
    return rule.heading + host.turn;
  }
  const room = { x: 0, y: 0, z: 0, wide: .4 };
  function anemones(shade, dt) {
    for (const host of Object.values(hosts)) {
      const { rule, body, node } = host;
      body.visible = node.visible = cast.onScreen(rule.home);
      if (!body.visible) continue;
      const bars = rule.mode === "bar", y = bottom(rule.home.x, rule.home.z);
      set(node, rule.x, y + body.userData.nest.y + (rule.id === "clarkii" ? .3 : .12) * rule.out + (bars && rule.id === "clarkii" ? .15 : 0), rule.z, shown(host, dt));
      // The arms lean out of his way.
      const { x: gx, y: gy, z: gz } = node.position;
      body.userData.update(dt, { guest: Object.assign(room, { x: gx - body.position.x, y: gy - body.position.y, z: gz - body.position.z }) });
      node.userData.update(dt, rule.mode === "look" ? "peek" : bars ? rule.id === "clarkii" ? "guard" : "hide" : "swim");
      shade(rule.home.x, rule.home.z, y, 1.5, 1.4);
    }
  }
  // Out of the shallow water beyond, over the stones and in among them.
  function wallFish(shade, time, dt) {
    since += dt;
    small.userData.update(dt, "hold");
    for (let i = 0; i < SMALL; i++) {
      const t = Math.min(1, Math.max(0, (since - .35 * i) / 2.6)), k = t * t * (3 - 2 * t), a = BREACH.at + (.16 * (seed(i * 4.1) - .5) + .012 * Math.sin(time * .8 + i * 2)) * (1 + .6 * (1 - k));
      const off = 3.4 * (1 - k) + k * (-1.05 - .5 * seed(i * 6.3)) + .1 * Math.sin(time * 1.1 + i), r = WEIR.r + off, x = WEIR.x + Math.sin(a) * r, z = WEIR.z - Math.cos(a) * r;
      const y = Math.max(bottom(x, z) + .09, t < 1 && Math.abs(off) < .8 ? .62 : view.level - .06), inward = Math.atan2(-Math.sin(a), -Math.cos(a));
      pose.position.set(x, y, z);
      pose.rotation.set(0, face(t < 1 ? inward : inward + 1.3 * Math.sin(time * .5 + i * 1.9)), 0);
      pose.scale.setScalar(since > .35 * i ? .62 : 0);
      pose.updateMatrix();
      small.userData.setMatrixAt(i, pose.matrix);
      if (t >= 1) shade(x, z, y, .2, .45);
    }
    small.userData.commit();
  }
  const reef = [...pair, fly, clean, guest], sea = Object.values(hosts).flatMap(({ body, node }) => [body, node]);
  return {
    idols, butterfly, cleaner, hosts, circle,
    make,
    // `shown`: what is to be seen besides the animals themselves.
    shown: { glitter: false, circle: false },
    get wallFish() { return since; }, set wallFish(value) { since = value; small.visible = value !== null; },
    step(captain, dt, aiming) {
      const held = cast.held.id;
      aimed = aiming;
      if (held !== "idol") H.stepIdols(idols, captain, dt);
      if (held !== "butterfly") H.stepButterfly(butterfly, captain, dt);
      if (held !== "cleaner") H.stepCleaner(cleaner, captain, dt);
      for (const [id, { rule }] of Object.entries(hosts)) H.stepHostFish(rule, captain, dt, aiming === id);
    },
    draw(shade, time, dt) {
      thicket(shade, time, dt);
      glitter.visible = this.shown.glitter && cast.held.id !== "butterfly";
      if (glitter.visible) sparkle(time);
      anemones(shade, dt);
      circle.visible = this.shown.circle;
      if (since !== null) wallFish(shade, time, dt);
    },
    everything: [...reef, ...sea],
  };
}
