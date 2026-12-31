// How the people of the game hold themselves: the captain's own joints as he stands and as he walks (Idle_Loop and Walk_Loop of
// kid-captain-rigged.glb), kept here as numbers for everyone who is on his bones. Arms hang clear of the body, knees and elbows give,
// and the feet stand apart, one a little ahead of the other.
//   const s = createStance({ loose, legs, mirror, wait, slow })
//   loose: 1 stands as the captain does; less is quieter (an old man .7), with the arms still off the body.  legs: the same for the feet and knees alone.  mirror: the other foot is ahead.
//   wait: seconds that breath and weight run ahead, so that no two people move in one beat.  slow: how much longer a breath is than a child's.
//   s.feet.l, s.feet.r { x, z, yaw }: where the feet stand, in shares of the body's height.  s.sink: how far the hips come down.  s.turn: how far they turn.
//   s.beat(time): to be asked first in each picture: { breath, shift, tilt } the breath (-1..1; the arms and shoulders rise with it), the hips over to the foot that bears him (shares of the height), and their tilt; kept in s.now.
//   s.arm(side, walk, even, odd): { upper, lower, hand, collar } each joint's turn from the resting pose, in the body's space (the collar's: in its own).
//   walk: 0 standing, 1 walking.  even, odd: the cosine and the sine of the stride, which begins as the left foot comes down; smaller for small steps.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

const { PI, sin, tanh } = Math, mix = (a, b, k) => a + (b - a) * k;
// Turns about x, y and z in degrees, for the left arm; the right arm's are given as if it were the left one.
const JOINTS = ["upper", "lower", "hand", "collar"];
const STAND = {
  l: { upper: [12, -21, 10], lower: [-10, -34, 2], hand: [-20, -42, -4], collar: [-2, -6, -3] },
  r: { upper: [18, 29, 10], lower: [-9, -3, 2], hand: [-21, -11, -3], collar: [-3, 6, -3] },
};
// Through a stride of the left foot: the middle, what goes with its cosine and what with its sine.
const WALK = {
  upper: [[13, -12, 9], [5, 24, -6], [1, 5, -1]], lower: [[-19, -19, -4], [14, 17, -1], [3, 4, 2]],
  hand: [[-31, -28, -6], [17, 19, 0], [13, 9, 3]], collar: [[0, 3, 0], [0, 3, 0], [0, 0, 0]],
};
// Arms let down along the sides: what quieter people come nearer to.
const DOWN = { upper: [-4, -1, -9], lower: [-11, -6, -20], hand: [-14, -8, -18], collar: [0, 0, 0] };
// The captain's feet, and how people stand at rest in the model.
const FEET = { l: [.130, .060, -.10], r: [-.104, -.120, -.77] }, REST = [.084, -.007];
const SINK = .012, TURN = -.23;
// As the chest fills the shoulders rise and the elbows open: degrees about z.
const BREATH = { upper: 1.3, lower: .7, hand: .7, collar: 2.2 };

export function createStance({ loose = 1, legs = loose ** 1.6, mirror = false, wait = 0, slow = 1 } = {}) {
  // The legs grow quiet sooner than the arms: a careful person's feet come together while the arms still hang free.
  const other = { l: "r", r: "l" }, feet = {}, out = {}, turn = new T.Vector3();
  for (const side of ["l", "r"]) {
    const from = mirror ? other[side] : side, sign = side === "l" ? 1 : -1, [x, z, yaw] = FEET[from];
    feet[side] = { x: sign * mix(REST[0], Math.abs(x), legs), z: mix(REST[1], z, legs), yaw: (mirror ? -yaw : yaw) * legs };
    out[side] = Object.fromEntries(JOINTS.map(name => [name, new T.Quaternion()]));
  }
  const beat = { breath: 0, shift: 0, tilt: 0 };
  return {
    loose, feet, now: beat, sink: SINK * legs * legs, turn: (mirror ? -TURN : TURN) * legs,
    beat(time) {
      const t = time + wait;
      beat.breath = sin(t * 1.9 / slow);
      // The weight stays over one foot for a while, then goes over to the other.
      const over = tanh(2.2 * sin(t * .83 / slow));
      beat.shift = .0075 * over;
      beat.tilt = .020 * over;
      return beat;
    },
    arm(side, walk = 0, even = 0, odd = 0) {
      const sign = side === "l" ? 1 : -1, far = sign * walk * loose ** .5, stand = STAND[mirror ? other[side] : side];
      for (const name of JOINTS) {
        const [middle, c, s] = WALK[name], down = DOWN[name], still = stand[name];
        const [x, y, z] = middle.map((m, i) => (mix(down[i], mix(still[i], m, walk), loose) + (c[i] * even + s[i] * odd) * far) * PI / 180);
        turn.set(x, y * sign, (z + BREATH[name] * beat.breath * PI / 180) * sign);
        const angle = turn.length();
        out[side][name].setFromAxisAngle(angle > 1e-6 ? turn.divideScalar(angle) : turn.set(1, 0, 0), angle);
      }
      return out[side];
    },
  };
}
