// The marker in its place at the foot of the screen: it is drawn out onto the sand and stands where the finger lets it go, or goes back by itself.
import { stake } from "./ningaloo-shore-props.mjs?v=kid66";
import { height } from "./ningaloo-shore.mjs?v=kid66";

const picture = `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M21 12h6v46l-3 5-3-5z" fill="var(--sand)" stroke="var(--text)" stroke-width="2" stroke-linejoin="round"/><path d="M21 24h6v7h-6z" fill="var(--coral)"/><path d="M27 10l17 7-17 7z" fill="var(--butter)" stroke="var(--text)" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="8" r="5" fill="var(--butter)" stroke="var(--text)" stroke-width="2"/></svg>`;
const LIFT = 34; // how far above the finger it is held

/** `onDrop(at)` gets the place on the sand and says whether the marker stays there. */
export function stakeTray(stage, { label, onDrop }) {
  const box = stage.el("div", "shore-tray"), node = stake(), { shore, sound } = stage;
  box.innerHTML = picture;
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", label);
  box.hidden = true;
  node.visible = false;
  stage.scene.add(node);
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
    // It stands in the sand from now on.
    plant(x, z) { set = { x, z, t: 0 }; node.visible = true; node.position.set(x, height(x, z), z); node.userData.lift(.5); },
    frame(dt) {
      if (set && set.t < 1) { const was = set.t; set.t = Math.min(1, set.t + dt * 3.4); node.userData.lift(.5 * (1 - set.t) ** 2 - .12 * set.t); if (was < .8 && set.t >= .8) { sound.plant(); stage.shake(24); } }
      if (back && !held) { back.t += dt * 3; node.userData.lift(.32 + Math.sin(Math.min(1, back.t) * Math.PI) * .25); node.rotation.z = Math.sin(back.t * 14) * .16 * (1 - Math.min(1, back.t)); if (back.t >= 1) { back = null; node.visible = held; node.rotation.z = 0; } }
    },
    // Where the finger that shows how begins.
    from() { const r = box.getBoundingClientRect(), o = stage.root.getBoundingClientRect(); return box.hidden ? null : { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; },
  };
}
