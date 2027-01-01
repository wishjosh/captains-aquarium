// The marker in its place at the foot of the screen: it is drawn out onto the sand and waits, pale, where the finger lets it go, or goes back by itself.
// Where it is right he comes, takes it in both hands and presses it into the sand.
import { stake } from "./ningaloo-shore-props.mjs?v=kid74";
import { height } from "./ningaloo-shore.mjs?v=kid74";

const picture = `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M21 12h6v46l-3 5-3-5z" fill="var(--sand)" stroke="var(--text)" stroke-width="2" stroke-linejoin="round"/><path d="M21 24h6v7h-6z" fill="var(--coral)"/><path d="M27 10l17 7-17 7z" fill="var(--butter)" stroke="var(--text)" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="8" r="5" fill="var(--butter)" stroke="var(--text)" stroke-width="2"/></svg>`;
const LIFT = 34; // how far above the finger it is held
// How high it waits over the sand and how deep it goes in, the height of its top, where the other hand has it, and how far from him it stands.
const POLE = Object.freeze({ up: .24, down: -.12, top: 1.29, grip: .95, arm: .6 }), ease = t => t * t * (3 - 2 * t);

/** `onDrop(at)` gets the place on the sand and says whether the marker stays there. */
export function stakeTray(stage, { label, onDrop }) {
  const box = stage.el("div", "shore-tray"), node = stake(), { shore, sound } = stage;
  box.innerHTML = picture;
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", label);
  box.hidden = true;
  node.visible = false;
  stage.scene.add(node);
  const [pole, under] = node.children, { material } = pole.children[0], palms = { l: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 } };
  function pale(on) { material.transparent = on; material.opacity = on ? .5 : 1; material.needsUpdate = true; under.visible = !on; }
  let held = false, set = null, back = null;
  const hold = p => { const g = shore.ground(p.x, p.y - LIFT, .1); if (g) { node.position.set(g.x, height(g.x, g.z), g.z); node.userData.lift(.32); } return g; };
  return {
    node, box,
    get held() { return held; }, get set() { return set; }, get shown() { return !box.hidden; },
    show(value = true) { box.hidden = !value; },
    take(p, target) {
      if (box.hidden || set || !target?.closest?.(".shore-tray")) return null;
      held = true;
      stage.still = true;
      box.classList.add("out");
      sound.click();
      return {
        move(p2) { node.visible = hold(p2) !== null; },
        drop(p2) {
          held = false;
          stage.still = false;
          box.classList.remove("out");
          const r = box.getBoundingClientRect(), o = stage.root.getBoundingClientRect(), x = p2 && p2.x + o.left, y = p2 && p2.y + o.top, home = p2 && x > r.left && x < r.right && y > r.top && y < r.bottom;
          const at = p2 && !home && node.visible ? hold(p2) : null;
          if (at && onDrop(at)) { box.hidden = true; return; }
          // Back it goes, on its own.
          if (at) { back = { x: node.position.x, z: node.position.z, t: 0 }; sound.tap(); } else node.visible = false;
        },
      };
    },
    /** The place is right: it is heard at once, he comes to the side `out` (-1 west, 1 east) of `at`, and it stands in the sand when this is over. */
    async plant(at, out) {
      sound.chime(4);
      const stand = { x: at.x + out * POLE.arm, z: at.z };
      stage.ground.keepClear(stand);
      const dx = at.x - stand.x, dz = at.z - stand.z, far = Math.hypot(dx, dz) || 1, x = stand.x + dx / far * POLE.arm, z = stand.z + dz / far * POLE.arm, face = Math.atan2(dx, -dz);
      set = { x, z, t: 0, came: 0, pressed: false, from: { x: node.position.x, z: node.position.z }, flag: out > 0 ? Math.PI : 0 };
      node.visible = true;
      pale(true);
      stage.lead = { ...stand, near: .1, fast: .9, brake: .8, face };
      const { captain } = stage, off = () => Math.hypot(captain.x - stand.x, captain.z - stand.z) + .3 * Math.abs(Math.sin((captain.heading - face) / 2));
      for (let t = 0; t < 2.6 && off() > .16 && !stage.closed; t += .05) await stage.wait(.05);
      // The hand on the side of the eye goes on its top, the other one lower on the pole.
      const [high, low] = Math.sin(face) > 0 ? ["r", "l"] : ["l", "r"], hold = off() < .5;
      if (hold) {
        stage.hands = () => { const y = node.position.y + pole.position.y; Object.assign(palms[high], { x: node.position.x, y: y + POLE.top, z: node.position.z }); Object.assign(palms[low], { x: node.position.x, y: y + POLE.grip, z: node.position.z }); return palms; };
        for (let t = 0; t < .6 && !stage.holds(high) && !stage.closed; t += .04) await stage.wait(.04);
      }
      pale(false);
      set.pressed = true;
      await stage.wait(.42);
      stage.hands = null;
    },
    frame(dt) {
      if (set && set.came < 1) { set.came = Math.min(1, set.came + dt * 4.5); const k = ease(set.came), px = set.from.x + (set.x - set.from.x) * k, pz = set.from.z + (set.z - set.from.z) * k; node.position.set(px, height(px, pz), pz); node.rotation.y = set.flag * k; node.userData.lift(.32 + (POLE.up - .32) * k); }
      if (set?.pressed && set.t < 1) { const was = set.t; set.t = Math.min(1, set.t + dt * 3.4); node.userData.lift(POLE.up + (POLE.down - POLE.up) * set.t * set.t); if (was < .9 && set.t >= .9) { sound.plant(); stage.shake(24); } }
      if (back && !held) { back.t += dt * 3; node.userData.lift(.32 + Math.sin(Math.min(1, back.t) * Math.PI) * .25); node.rotation.z = Math.sin(back.t * 14) * .16 * (1 - Math.min(1, back.t)); if (back.t >= 1) { back = null; node.visible = held; node.rotation.z = 0; } }
    },
    // Where the finger that shows how begins.
    from() { const r = box.getBoundingClientRect(), o = stage.root.getBoundingClientRect(); return box.hidden ? null : { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; },
  };
}
