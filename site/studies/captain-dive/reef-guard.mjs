// The one button for standing in the grouper's way, at its den and in the
// chase of the third chapter, and the way it is about to run, shown as light
// in the water. The stance and what it stops are in kid-guard.mjs and kid-brace.mjs;
// here are only the button, the light and who is asking.
import { GUARD, beginGuard, guarding, stepGuard } from "./kid-guard.mjs?v=kid64";
import { createLane } from "./reef-lane.mjs?v=kid64";
import { bottom, smooth } from "./reef-motion.mjs?v=kid64";

export const guardWords = { press: "막기" };

// The run from where the fish is now: what is behind it is not shown.
export function laneAhead(points, place) {
  if (!points || points.length < 2) return null;
  let nearest = 0, least = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(points[i].x - place.x, points[i].z - place.z);
    if (d < least) {
      least = d;
      nearest = i;
    }
  }
  return nearest ? points.slice(nearest) : points;
}

export function createGuard({ hud, world }) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "reef-guard.css?v=kid64";
  document.head.append(css);
  const button = document.createElement("button");
  button.id = "guard-button";
  button.type = "button";
  button.className = "key art-key hand";
  button.hidden = true;
  // The captain from in front, arms and legs wide.
  button.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="46" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>
    <g fill="none" stroke="var(--text)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-31 -9 L-11 -3 L11 -3 L31 -9"/><path d="M-17 30 L-6 10 L6 10 L17 30"/><path d="M0 -3 L0 10"/></g>
    <circle cy="-17" r="10.5" fill="var(--text)"/></svg><b>${guardWords.press}</b>`;
  hud.append(button);
  let asked = 0;
  button.addEventListener("pointerdown", e => {
    if (e.button) return;
    e.preventDefault();
    asked = .25;
  });
  button.addEventListener("click", () => { asked = .25; });
  button.addEventListener("contextmenu", e => e.preventDefault());

  const lane = createLane(world);
  // What is about to run, as the rules last told it, and how long ago that was.
  let threat = null, since = 9, points = null, door = null, key = null, fresh = false, offered = false;
  return {
    button,
    // Called by the rules on every step while a fish is about to run or running, and
    // while it is stopped between two runs (then with `offer` false: nothing to press).
    // `way`: the run from the fish on (or null while it is not to show yet); `run`: changes with each new run.
    watch(place, way, end, run, offer = true) {
      threat = place;
      since = 0;
      points = way;
      door = end;
      offered = offer;
      if (run !== key) fresh = true;
      key = run;
    },
    // The blocking play is on: nothing else should ask for the eye.
    get busy() { return since < GUARD.lost; },
    press() {
      if (button.hidden) return false;
      asked = .25;
      return true;
    },
    // One step of the swimmer: the heading to hold while on guard, undefined otherwise.
    step(player, ax, az, dt) {
      since += dt;
      asked = Math.max(0, asked - dt);
      const to = since < GUARD.lost ? threat : null;
      if (asked && to && offered && !guarding(player)) {
        asked = 0;
        beginGuard(player, to, ax, az);
      }
      return stepGuard(player, to, ax, az, dt);
    },
    frame(player, dt, time, open) {
      const live = open && since < .12 && !!threat;
      const near = live && Math.hypot(threat.x - player.x, threat.z - player.z) <= GUARD.offer;
      const show = near && offered && !guarding(player) && !asked;
      if (button.hidden === show) button.hidden = !show;
      if (live && points) lane.show(points, door, fresh);
      else lane.hide();
      if (live && points) fresh = false;
      // Where the arms shut the way, at the feet.
      const g = open ? player.guard : null;
      lane.stand(g && { x: player.x, y: Math.max(player.y - .98, bottom(player.x, player.z) + .07), z: player.z }, g?.facing, g ? g.reach + g.r : 0, g ? smooth(g.w) : 0);
      lane.draw(dt, time);
    },
  };
}
