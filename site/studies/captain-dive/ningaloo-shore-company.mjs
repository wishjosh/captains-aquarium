// Who is on the beach with him: Joey and the grown-ups, on the same sand. They look at him, step aside, and go along the foot of the dune, never over the tracks.
import { T, LOOK } from "./ningaloo-shore-view.mjs?v=kid66";
import { height } from "./ningaloo-shore.mjs?v=kid66";
import { shade } from "./ningaloo-shore-props.mjs?v=kid66";
import { sceneModule } from "./yaeyama-load.mjs?v=kid66";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), near = a => Math.atan2(Math.sin(a), Math.cos(a));
const makers = { joey: "makeJoey", ranger: "makeRanger", volunteer: "makeVolunteer" };

/** `list`: { who, x, z, face } each; `face` 0 looks out to sea, as the captain's heading. */
export async function company(stage, list) {
  if (!list.length) return { get: () => null, frame() {} };
  const made = await sceneModule(new URL("./ningaloo-people.mjs?v=kid66", import.meta.url));
  if (stage.closed) return { get: () => null, frame() {} };
  const all = list.map(({ who, x, z, face = Math.PI, state = "stand" }) => {
    const node = made[makers[who]](), under = shade(who === "joey" ? .46 : .54, LOOK.predawn.dark), one = { who, node, x, z, face, turn: face, state, camera: 0, goal: null, pace: 0, r: .34, things: null };
    node.add(under);
    stage.scene.add(node);
    stage.ground.list.push(one);
    return Object.assign(one, { go: (gx, gz, then) => { one.goal = { x: gx, z: gz, then }; }, watch: at => { one.things = at; } });
  });
  function frame(dt) {
    for (const one of all) {
      let want = one.face;
      const at = one.things ?? stage.captain;
      if (one.goal) {
        const dx = one.goal.x - one.x, dz = one.goal.z - one.z, far = Math.hypot(dx, dz);
        one.pace += (Math.min(2.4, far * 2.2) - one.pace) * (1 - Math.exp(-6 * dt));
        if (far < .12) { const { then } = one.goal; one.goal = null; one.pace = 0; then?.(); }
        else { const go = Math.min(far, one.pace * dt); one.x += dx / far * go; one.z += dz / far * go; want = Math.atan2(dx, -dz); }
      } else one.pace = 0;
      one.turn = near(one.turn + near(want - one.turn) * (1 - Math.exp(-6 * dt)));
      const way = Math.atan2(at.x - one.x, -(at.z - one.z)), look = one.goal ? 0 : clamp(near(way - one.turn), -.9, .9), far = Math.hypot(at.x - one.x, at.z - one.z);
      one.node.position.set(one.x, height(one.x, one.z), one.z);
      one.node.rotation.y = Math.PI - one.turn;
      one.node.userData.update(dt, { pose: one.goal && one.pace > .35 ? "walk" : one.state, look: -look, nod: far < 3 ? .1 : 0, camera: one.camera });
    }
  }
  frame(0);
  return { all, get: who => all.find(one => one.who === who), frame };
}
void T;
