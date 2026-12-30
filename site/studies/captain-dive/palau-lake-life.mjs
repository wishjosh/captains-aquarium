// Who else is in the lake, to be seen and no more: moon jellyfish that beat in one place while the golden ones go by, the anemone in the shade of
// the bank by the western pier, and Sils, who swims along beside Jin and stirs nothing. None of them has a part in the ripples or the flock.
import { makeAnemone, makeMoon } from "./palau-life-lake.mjs?v=kid63";
import { makeSils } from "./palau-people.mjs?v=kid63";
import { pieces, stone } from "./yaeyama-hands-shapes.mjs?v=kid63";
import { paint } from "./palette.mjs?v=kid63";
import { halfWidth, middle, NOOK } from "./palau-lake.mjs?v=kid63";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), P = Math.PI;
// Where the moon jellyfish hang: [z, which side of the middle]. One group at a time comes into the picture.
const moons = [[52, .42], [24, -.45], [-8, .4], [-38, -.4]];

// The rock at the foot of the bank that the anemone holds on to. Its back just comes out of the water.
function ledge() {
  const b = pieces(), tones = paint.palauLake.rock;
  stone(b, -.62, -.12, -.5, 1.5, tones, 1, .5);
  stone(b, -.05, -.2, .08, 1.45, tones, 0, .5);
  stone(b, -.62, -.16, .95, 1.25, tones, 4, .5);
  stone(b, .42, -.12, .74, .62, tones, 3, .6);
  return b.mesh();
}

export function lakeLife(scene) {
  const groups = moons.map(([z, side], i) => {
    const node = makeMoon({ count: 5, size: 1.15, phase: i * 1.7 });
    node.position.set(middle(z) + side * halfWidth(z), -.42, z);
    node.rotation.y = i * 1.1;
    scene.add(node);
    return node;
  });
  const anemone = makeAnemone({ size: 1.5 }), sils = makeSils(), rock = ledge();
  rock.position.set(NOOK.x, 0, NOOK.z);
  anemone.position.set(NOOK.x + .1, .06, NOOK.z + .1);
  anemone.rotation.x = -.35;
  scene.add(rock, anemone, sils);
  const at = { x: 0, z: 0, turn: 0 }, want = { x: 0, z: 0 };
  let side = 1;
  return {
    sils, anemone, groups,
    // `about`: the middle of the picture, `reach`: how far it is seen up and down. `sun`: the way they go. `snap`: put there at once.
    step(dt, clock, { him, sun, about, reach, snap = false, reduced = false }) {
      for (const node of groups) if ((node.visible = Math.abs(node.position.z - about) < reach + 2.5)) node.userData.update(reduced ? 0 : dt);
      if ((rock.visible = anemone.visible = Math.abs(NOOK.z - about) < reach + 2)) anemone.userData.setTime(reduced ? 0 : clock);
      // On the side with more room, a little behind.
      const off = him.x - middle(him.z), room = halfWidth(him.z);
      if (snap || Math.abs(off) > 1.6) side = off > 0 ? -1 : 1;
      want.z = him.z - sun * .7;
      want.x = clamp(him.x + side * 2.3, middle(want.z) - room + 1, middle(want.z) + room - 1);
      const k = snap ? 1 : 1 - Math.exp(-1.5 * dt), dx = (want.x - at.x) * k, dz = (want.z - at.z) * k;
      at.x += dx;
      at.z += dz;
      const go = clamp(Math.atan2(dx, Math.max(.004, sun * dz) + dt * .8) * .7, -.6, .6);
      at.turn += ((sun > 0 ? go : P - go) - at.turn) * (snap ? 1 : 1 - Math.exp(-3 * dt));
      sils.position.set(at.x, -.04 + .02 * Math.sin(clock * 1.6), at.z);
      sils.rotation.y = at.turn;
      sils.userData.update(reduced ? 0 : dt, "glide");
    },
  };
}
