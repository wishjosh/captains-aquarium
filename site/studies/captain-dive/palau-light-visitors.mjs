// A visitor or two in the room of light. They stand with their backs half turned to us, look up at the picture and follow the sun with their heads.
// When the lights come out into the room, or go round, the child reaches up to them.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid62";
import { createVillager } from "./yaeyama4-villager.mjs?v=kid62";
import { T } from "./yaeyama-view.mjs?v=kid62";

const WHO = [{ who: 2, facing: Math.PI - .75 }, { who: 5, facing: Math.PI + .75, reaches: [[.82, .55, .2], [.5, .9, .3]] }];
export async function lightVisitors() {
  const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/nagi-rigged.glb?v=kid62", import.meta.url).href);
  const list = WHO.map(({ who, ...more }) => { const node = createVillager(asset, { who }); return { node, height: node.userData.height, ...more }; });
  const from = new T.Vector3(), to = new T.Vector3(), way = new T.Vector3(), by = new T.Quaternion(), own = new T.Quaternion(), whole = new T.Quaternion();
  // Turns the bone `a` so that `b` lies the way `[x, y, z]` of the body from it.
  function point(node, a, b, dir, weight) {
    a.getWorldPosition(from);
    b.getWorldPosition(to);
    way.set(...dir).applyQuaternion(node.getWorldQuaternion(whole)).normalize();
    by.setFromUnitVectors(to.sub(from).normalize(), way).multiply(a.getWorldQuaternion(own));
    a.quaternion.slerp(by.premultiply(a.parent.getWorldQuaternion(own).invert()), weight);
    a.updateWorldMatrix(false, true);
  }
  let up = .3, reach = 0; // the arm beside the picture
  return { list, step(dt, { sun, night, whirl, reduced }) {
    up += (.42 + .16 * Math.sin(sun.at) - up) * (1 - Math.exp(-2 * dt));
    reach += (Math.max(night, whirl) - reach) * (1 - Math.exp(-1.6 * dt));
    for (const { node, facing, reaches } of list) {
      const { bones, update } = node.userData, side = facing > Math.PI ? 1 : -1;
      update(reduced ? 0 : dt, { pose: "stand", look: side * .35 - Math.cos(sun.at) * .4 });
      bones.neck_01.rotateX(-up * .35);
      bones.Head.rotateX(-up * .65);
      if (!reaches || reach < .01) continue;
      node.updateWorldMatrix(true, true);
      point(node, bones.upperarm_l, bones.lowerarm_l, reaches[0], reach);
      point(node, bones.lowerarm_l, bones.hand_l, reaches[1], reach);
    }
  } };
}
