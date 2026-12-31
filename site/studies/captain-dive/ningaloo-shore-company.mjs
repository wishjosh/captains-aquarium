// Who is on the beach with him: Joey and the grown-ups, on the same sand. They look at him, step aside, and go along the foot of the dune, never over the tracks.
import { T, LOOK } from "./ningaloo-shore-view.mjs?v=kid68";
import { height } from "./ningaloo-shore.mjs?v=kid68";
import { shade } from "./ningaloo-shore-props.mjs?v=kid68";
import { sceneModule } from "./yaeyama-load.mjs?v=kid68";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), near = a => Math.atan2(Math.sin(a), Math.cos(a));
const makers = { joey: "makeJoey", ranger: "makeRanger", volunteer: "makeVolunteer" };

// How far apart two of them walk and stand in a row: the shoe one sets forward stays clear of the one the other leaves behind.
export const APART = 1.75;

/** `list`: { who, x, z, face } each; `face` 0 looks out to sea, as the captain's heading. */
export async function company(stage, list) {
  if (!list.length) return { get: () => null, frame() {}, room() {} };
  const made = await sceneModule(new URL("./ningaloo-people.mjs?v=kid68", import.meta.url));
  if (stage.closed) return { get: () => null, frame() {}, room() {} };
  const all = list.map(({ who, x, z, face = Math.PI, state = "stand" }) => {
    const node = made[makers[who]](), under = shade(who === "joey" ? .54 : .60, LOOK.predawn.dark), one = { who, node, x, z, face, turn: face, state, camera: 0, goal: null, pace: 0, spin: 0, r: .34, things: null };
    node.add(under);
    stage.scene.add(node);
    stage.ground.list.push(one);
    return Object.assign(one, { go: (gx, gz, then) => { one.goal = { x: gx, z: gz, then }; }, watch: at => { one.things = at; } });
  });
  stage.person = who => all.find(one => one.who === who);
  function frame(dt) {
    // While they talk they look at him, whatever they were watching.
    const talks = !!stage.speaker;
    for (const one of all) {
      let want = one.face;
      const at = talks ? stage.captain : one.things ?? stage.captain;
      if (one.goal) {
        const dx = one.goal.x - one.x, dz = one.goal.z - one.z, far = Math.hypot(dx, dz);
        one.pace += (Math.min(2.4, far * 2.2) - one.pace) * (1 - Math.exp(-6 * dt));
        if (far < .12) { const { then } = one.goal; one.goal = null; one.pace = 0; then?.(); }
        else { const go = Math.min(far, one.pace * dt); one.x += dx / far * go; one.z += dz / far * go; want = Math.atan2(dx, -dz); }
      } else {
        one.pace = 0;
        // A hand is waved at somebody: the body turns to him for as long, and afterwards back again. The head does the last of it, so that the hand is not behind the hat.
        const waves = one.state === "wave", to = Math.atan2(stage.captain.x - one.x, -(stage.captain.z - one.z)), off = near(to - one.face);
        if (waves || talks) want = one.face + off - clamp(off, -(waves ? .4 : .5), waves ? .4 : .5);
      }
      // They turn as people do: the speed comes and goes, and it has a limit.
      const rest = near(want - one.turn), most = one.goal ? 6 : 3.3;
      one.spin += (clamp(rest * 6, -most, most) - one.spin) * (1 - Math.exp(-11 * dt));
      one.turn = near(one.turn + (Math.abs(one.spin * dt) > Math.abs(rest) && one.spin * rest > 0 ? rest : one.spin * dt));
      const way = Math.atan2(at.x - one.x, -(at.z - one.z)), look = one.goal ? 0 : clamp(near(way - one.turn), -.9, .9), far = Math.hypot(at.x - one.x, at.z - one.z);
      one.node.position.set(one.x, height(one.x, one.z), one.z);
      one.node.rotation.y = Math.PI - one.turn;
      one.node.userData.update(dt, { pose: one.goal && one.pace > .35 ? "walk" : one.state, look: -look, nod: far < 3 ? .1 : 0, camera: one.camera, ground: height });
    }
  }
  frame(0);
  // He has work to do at `x`, nearer to the sea than they stand: they make room on the side `out` of it, so that he can be seen.
  function room(x, out) {
    const near = all.filter(one => (one.x - x) * out < 3 && (one.x - x) * out > -2).sort((a, b) => (a.x - b.x) * out);
    near.forEach((one, i) => { if ((one.x - x) * out < 1.65 + APART * i) one.go(x + out * (1.65 + APART * i), one.z); });
  }
  return { all, get: who => all.find(one => one.who === who), frame, room };
}
void T;
