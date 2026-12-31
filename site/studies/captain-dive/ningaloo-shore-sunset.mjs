// The last evening: the long red light on the same land, and the two places by the water where he and Joey stand. What they do there comes later.
import { shoreStage } from "./ningaloo-shore-stage.mjs?v=kid70";
import { company } from "./ningaloo-shore-company.mjs?v=kid70";

// They stand beside each other above the wet sand and look at the sun; `face` 0 is out to sea.
export const STANDS = Object.freeze({ jin: Object.freeze({ x: -.95, z: 3.5, face: .35 }), joey: Object.freeze({ x: .95, z: 3.5, face: -.35 }) });
export const SAY = Object.freeze({ go: "조이가 물가에서 기다려요." });

/** `onMoment("start")` first; `onMoment("together", {})` once he stands in his place; onDone({}) after it. */
export async function open(host, { reduced = false, audio, onDone, onLeave, onMoment, x = 0, people = true } = {}) {
  const jin = { x: x + STANDS.jin.x, z: STANDS.jin.z }, stage = await shoreStage(host, { name: "해 질 녘 바닷가", reduced, audio, onLeave, onMoment, light: "sunset", x, field: { west: x - 9, east: x + 9 }, start: { x: x - 2.6, z: 9.2, heading: .3 }, ahead: 5.4 });
  const { shore, captain, focus } = stage;
  // The sun stands low over the water, straight out from the two of them.
  shore.uniforms.disc.value.set(x, .55, .98, 1);
  const friends = await company(stage, people ? [{ who: "joey", x: x + STANDS.joey.x, z: STANDS.joey.z, face: STANDS.joey.face }] : []);
  if (stage.closed) return { close: stage.close, get state() { return { phase: "closed" }; } };
  const joey = friends.get("joey");
  let phase = "walk", idle = 0;
  async function together() {
    phase = "together";
    stage.say(null);
    stage.hint(null);
    stage.lead = { ...jin, near: .1, fast: .5, face: STANDS.jin.face };
    if (joey) { joey.state = "wave"; await stage.wait(1.4); joey.state = "stand"; }
    await stage.wait(1.6);
    if (joey) joey.watch({ x, z: -30 });
    await stage.moment("together", {});
    if (stage.closed) return;
    stage.close();
    onDone?.({});
  }
  stage.play({
    get held() { return phase !== "walk"; },
    walks() { stage.lead = null; idle = 0; },
    frame(dt) {
      friends.frame(dt);
      idle = stage.walking ? 0 : idle + dt;
      if (phase === "walk" && Math.hypot(captain.x - jin.x, captain.z - jin.z) < 1) together().catch(() => {});
      const k = phase === "together" ? 1 : 0;
      Object.assign(focus, { x, z: -2.6 });
      focus.k += (k - focus.k) * (1 - Math.exp(-1.1 * dt));
      focus.free = focus.k;
    },
  });
  stage.moment("start").then(() => {
    if (stage.closed) return;
    stage.say(SAY.go);
    const { width: w, height: h } = shore.size;
    stage.hint(() => ({ x: w * .46, y: h * .8 }), () => ({ x: w * .54, y: h * .8 - 60 }));
  });
  return { close: stage.close, stands: STANDS, get state() { return { phase, idle, steps: [], captain: { ...captain }, stage, shore, jin }; } };
}
