// Who else is in the lake, to be seen and no more: moon jellyfish that beat in one place while the golden ones go by, the anemone in the shade of
// the bank by the western pier, and Sils, who swims along beside Jin by strokes of her own. None of them has a part in his ripples or in the flock:
// the rings about her are only drawn.
import { makeAnemone, makeMoon } from "./palau-life-lake.mjs?v=kid71";
import { makeSils } from "./palau-people.mjs?v=kid71";
import { pieces, stone } from "./yaeyama-hands-shapes.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";
import { halfWidth, middle, NOOK } from "./palau-lake.mjs?v=kid71";
import { OUT, clipAt, swumTo } from "./palau-swim-rules.mjs?v=kid71";
import { CAPTAIN } from "./reef-motion.mjs?v=kid71";
import { near, placeFriend, swimBeside } from "./palau-friend-rules.mjs?v=kid71";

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

// `clips`: the captain's, for her strokes.
export function lakeLife(scene, clips) {
  const groups = moons.map(([z, side], i) => {
    const node = makeMoon({ count: 5, size: 1.15, phase: i * 1.7 });
    node.position.set(middle(z) + side * halfWidth(z), -.42, z);
    node.rotation.y = i * 1.1;
    scene.add(node);
    return node;
  });
  const anemone = makeAnemone({ size: 1.5 }), sils = makeSils(clips), rock = ledge();
  rock.position.set(NOOK.x, 0, NOOK.z);
  anemone.position.set(NOOK.x + .1, .06, NOOK.z + .1);
  anemone.rotation.x = -.35;
  // In the lake he is drawn at his own size, not at that of the scenes on land, and she keeps the same measure beside him.
  sils.scale.setScalar(1 / CAPTAIN.scale);
  scene.add(rock, anemone, sils);
  let friend = null, look = 0;
  const seen = { x: 0, z: 0, heading: 0, waves: [] };
  return {
    sils, anemone, groups,
    // Where she is now, and her rings.
    get friend() { return seen; },
    // `him`: the swimmer. `about`: the middle of the picture, `reach`: how far it is seen up and down. `sun`: the way they go. `snap`: put there at
    // once. `talking`: she lies still and looks at him.
    step(dt, clock, { him, sun, about, reach, snap = false, reduced = false, talking = false }) {
      for (const node of groups) if ((node.visible = Math.abs(node.position.z - about) < reach + 2.5)) node.userData.update(reduced ? 0 : dt);
      if ((rock.visible = anemone.visible = Math.abs(NOOK.z - about) < reach + 2)) anemone.userData.setTime(reduced ? 0 : clock);
      if (snap || !friend) friend = placeFriend(him, sun); else swimBeside(friend, him, sun, dt, talking);
      const at = Object.assign(seen, swumTo(friend), { waves: friend.water.waves }), turn = P - at.heading, s = friend.stroke;
      // Resting she looks over at him, on the way only now and then; whoever is behind her is not looked for.
      const side = near(Math.atan2(him.x - at.x, him.z - at.z) - turn), glance = talking || friend.still > .7 || clock % 6.5 < 1.3;
      look += ((glance && Math.abs(side) < 2 ? clamp(side, -.85, .85) : 0) - look) * (1 - Math.exp(-3.2 * dt));
      sils.position.set(at.x, -.03 + .02 * Math.sin(clock * 1.45 + 2), at.z);
      sils.rotation.y = turn;
      // Between strokes she lies stretched out as he does, and her arms open and close a little.
      sils.userData.update(dt, { pose: "swim", time: s ? clipAt(s.time) : OUT + .035 * (1 - Math.cos(clock * 1.1 + 1)), look });
    },
  };
}
