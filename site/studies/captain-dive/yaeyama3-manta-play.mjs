// The mantas' rock as it is played: he waits on the sand beside it, keeps still, and one of them comes over his head.
// thirdChapter opens the place, tells it each frame what is going on, and asks it for the mark, the hint and the picture.
import { T } from "./yaeyama-view.mjs?v=kid63";
import { ground, bottom, GREAT, LOW, WAIT, START, LEVEL } from "./yaeyama3-land.mjs?v=kid63";
import * as H from "./yaeyama3-manta-habits.mjs?v=kid63";
import { loadManta } from "./yaeyama3-manta.mjs?v=kid63";
import { createRock } from "./yaeyama3-rock.mjs?v=kid63";
import { loadLife2 } from "./yaeyama2-life.mjs?v=kid63";
import { mantaWords as words } from "./yaeyama3-manta-words.mjs?v=kid63";

// Beside him they are as large as grown mantas beside a child.
export const SPANS = Object.freeze([6.4, 5.4]), PATTERNS_HERE = Object.freeze([0, 2]);
const face = heading => Math.PI - heading; // the rules' 0 is north; a model's nose is +z
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

// `met` is called once the picture has been looked at.
export async function mantaRock(page, met) {
  const { view, captain, cast } = page;
  const [make, life] = await Promise.all([loadManta(), loadLife2(["cleaner", "idol", "butterfly"])]);
  const nodes = SPANS.map((span, i) => make("manta", { span, pattern: PATTERNS_HERE[i], start: i * 2.6 })), place = createRock(view, nodes);
  const wrasses = H.CLEANERS.map((_, i) => life("cleaner", { length: .78 - .06 * i }));
  // A few that live about the rock: a pair of idols, a butterflyfish, and the small blue ones over the corals.
  const pair = [life("idol", { length: .95 }), life("idol", { length: .88 })], fly = life("butterfly", { length: .85 }), blue = cast.makeLife("cyanea", { count: 9 });
  const all = [...nodes, ...wrasses, ...pair, fly, blue];
  place.root.add(...all);
  let sea = H.newMantas(), cleaners = H.newCleaners(), open = false, said = {}, pushed = 0, mine = PATTERNS_HERE[0], home = null;
  const mark = { x: WAIT.x, z: WAIT.z, y: undefined, wide: 1.25, tall: 1.2, reach: WAIT.reach }, pose = new T.Object3D(), at = { x: 0, y: 0, z: 0 };
  const near = () => Math.hypot(captain.x - GREAT.x, captain.z - GREAT.z) < 7.2;

  const say = (id, seconds) => { if (!said[id]) { said[id] = true; page.say("나기", words[id], seconds); } };
  // What Nagi says as it happens: each once.
  function speak(dt) {
    if (!page.playable) return;
    const [first] = sea.mantas;
    if (sea.stage === "shadow" && sea.t > .7) say("shadow", 4);
    if (first.mode === "stay" && first.t > .9) say("stay", 4.5);
    if (sea.passes === 2) say("closer", 3.5);
    // The rock is the mantas' place: he swims round it.
    const press = captain.speed > .3 && Math.hypot((captain.x - GREAT.x) / (GREAT.rx + .62), (captain.z - GREAT.z) / (GREAT.rz + .62)) < 1;
    pushed = press ? pushed + dt : Math.max(0, pushed - dt);
    if (pushed > .7) { pushed = -6; page.say("나기", words.rock, 4); }
  }
  const set = (node, x, y, z, heading, roll = 0) => { node.position.set(x, y, z); node.rotation.set(0, face(heading), roll); };
  function drawFish(time, dt) {
    cleaners.forEach((c, i) => { set(wrasses[i], c.x, c.y, c.z, c.heading, -.3 * Math.sin(c.heading)); wrasses[i].userData.update(dt * (c.at ? 1.5 : 1), "swim"); });
    // The pair goes round beyond the low rock, clear of where he waits; the yellow one stays by the great rock's corals.
    const a = time * .16;
    pair.forEach((node, i) => { const b = a - i * .34, x = LOW.x + 1.35 + Math.cos(b) * (1.3 + .2 * i), z = LOW.z + 1 + Math.sin(b) * (1.2 + .2 * i); set(node, x, bottom(x, z) + 1.05 + .08 * Math.sin(time * .9 + i), z, Math.atan2(-Math.sin(b), -Math.cos(b)), -.32 * -Math.sin(b)); node.userData.update(dt, "swim"); });
    const b = -time * .13 + 1, fx = GREAT.x + Math.cos(b) * (GREAT.rx + .75), fz = GREAT.z + Math.sin(b) * (GREAT.rz + .75);
    set(fly, fx, 1.0 + .1 * Math.sin(time * .8), fz, Math.atan2(Math.sin(b), Math.cos(b)), .3 * -Math.sin(b));
    fly.userData.update(dt, "swim");
    blue.userData.update(dt, "hold");
    for (let i = 0; i < 9; i++) {
      const [ox, oz, oy] = i < 5 ? [GREAT.x + 1.9, GREAT.z + 1.15, 1.75] : [LOW.x + .1, LOW.z - .2, 1.05], w = time * (.35 + .05 * i) + i * 2.4, r = .35 + .5 * ((i * .37) % 1);
      pose.position.set(ox + Math.cos(w) * r, oy + .22 * Math.sin(w * 1.3 + i), oz + Math.sin(w) * r * .8);
      pose.rotation.set(0, Math.atan2(-Math.sin(w), Math.cos(w)), 0);
      pose.scale.setScalar(.55);
      pose.updateMatrix();
      blue.userData.setMatrixAt(i, pose.matrix);
    }
    blue.userData.commit();
  }
  const shot = {
    name: words.print, at, hide: [...place.ground, ...pair, fly, blue, cast.nagi.node], on: false, ready: false,
    // From the sand straight below, a little before it, so that its nose is up in the picture and the whole white belly is seen.
    shot() {
      const m = home ?? sea.mantas[0], sin = Math.sin(m.heading), cos = -Math.cos(m.heading);
      place.sky.position.set(m.x, m.y + 12, m.z);
      place.sky.updateMatrix();
      place.sky.updateMatrixWorld(true);
      place.sky.visible = true;
      mine = PATTERNS_HERE[m.id];
      const k = SPANS[m.id] / 2;
      return { eye: [m.x + sin * .62 * k, m.y - 2.5 * k, m.z + cos * .62 * k], look: [m.x + sin * .035 * k, m.y, m.z + cos * .035 * k], fov: 35 };
    },
    taken() { page.seenPhoto("manta", () => { shot.met = true; met(); }); },
  };
  return {
    START, sea: () => sea, nodes, wrasses, place, get mine() { return mine; }, get cleaners() { return cleaners; }, get opened() { return open; },
    // The place is shown; the sea of the weir is put away by the page.
    open() {
      if (open) return;
      open = true;
      view.scene.add(place.root);
      page.setGround(ground);
      view.level = LEVEL;
    },
    close() {
      if (!open) return;
      open = false;
      place.root.removeFromParent();
      page.setGround();
    },
    begin() { sea = H.newMantas(); cleaners = H.newCleaners(); said = {}; pushed = 0; shot.met = false; },
    // Every frame, also while someone talks or the picture is looked at. `waiting`: it is the mantas' scene and he has been told of it.
    step(dt, waiting) {
      if (!open) return;
      place.sky.visible = false;
      H.stepMantas(sea, captain, dt, { waiting: waiting && page.playable && near(), aiming: page.aiming || page.busy });
      H.stepCleaners(cleaners, sea, SPANS[0] / 2, dt);
      if (waiting) speak(dt);
    },
    hint() {
      if (sea.stage === "none") return null;
      if (H.mantaOver(sea)) return words.now;
      return sea.stir ? words.moved : words.still;
    },
    target() { return sea.stage !== "none" && near() ? null : mark; },
    // While he waits there the picture leans a little toward the great rock.
    // On a wide screen it also goes a little further out, so that the one over the rock is all in it (see `below` in yaeyama-play.mjs).
    get below() { return open && near() && view.size.width > view.size.height * 1.2 ? -3.4 : null; },
    get aside() {
      if (!open) return 0;
      const lean = near() ? clamp(-.42 * (captain.x - GREAT.x), -1.15, 1.15) : 0;
      return Math.max(lean, Math.min(1.8, cast.nagi.x - captain.x - 3.7));
    },
    subject(on) {
      const over = H.mantaOver(sea);
      if (over) home = over; else if (!page.aiming) home = null;
      const m = home ?? sea.mantas[0];
      Object.assign(at, { x: m.x, y: m.y, z: m.z });
      return Object.assign(shot, { on: on && sea.stage === "round" && !shot.met, ready: !!over && !shot.met });
    },
    draw(time, dt) {
      if (!open) return;
      // setGround hides the weir and its cast. Bring only Nagi back beside the low rock.
      const { nagi } = cast, watch = sea.stage === "none" ? captain : H.mantaOver(sea) ?? GREAT;
      const to = Math.atan2(watch.x - nagi.x, nagi.z - watch.z);
      const turn = Math.atan2(Math.sin(to - nagi.heading), Math.cos(to - nagi.heading));
      nagi.heading += turn * (1 - Math.exp(-2.4 * dt));
      nagi.node.visible = true;
      set(nagi.node, nagi.x, bottom(nagi.x, nagi.z), nagi.z, nagi.heading);
      nagi.node.userData.update(dt, { look: -.55 * turn, nod: sea.stage === "none" ? 0 : -.35 });
      sea.mantas.forEach((m, i) => {
        const node = nodes[i];
        // High up in the light only its shadow is in the picture.
        node.visible = m.mode !== "away" && m.mode !== "shade";
        node.userData.update(dt, m.state);
        node.position.set(m.x, m.y, m.z);
        node.rotation.set(m.mode === "come" ? .16 * (1 - clamp(m.t / H.MANTA.come, 0, 1)) : 0, face(m.heading), -m.bank, "YXZ");
      });
      place.draw(time, sea.mantas);
      drawFish(time, dt);
    },
  };
}
