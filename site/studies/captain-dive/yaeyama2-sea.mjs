// The same sea in chapter two: the hot midsummer at high water, the autumn after the typhoon, how each coral does at each
// time, the piece of the wall that fell, and where the scenes are. The lie of the land is yaeyama-sea.mjs's own and nothing of
// it moves. No page, no drawing.
import { BREACH, CORALS, STONES, THICKETS, WEIR, bottom, seed, weirAt } from "./yaeyama-sea.mjs?v=kid71";

// How a coral does. `lost`: it did not come back, and stands overgrown.
export const STATE = Object.freeze({ well: 0, pale: 1, white: 2, lost: 3 });
// In the midsummer most have paled and about one in three is white; hardly one is lost.
const SHARE = { white: .34, well: .16 }, LOST = 2;
// The corals inside the wall, which are the first the captain sees, have only paled: the white ones are met beyond it.
const inside = c => c.thicket >= 7;
// The great coral each thicket is known by.
const HEROES = [STATE.white, STATE.pale, STATE.pale, STATE.white, STATE.pale, STATE.well, STATE.pale];
function summer() {
  const states = CORALS.map(() => STATE.pale), out = CORALS.map((c, i) => ({ c, i })).filter(({ c }) => !inside(c));
  const pinned = new Set();
  THICKETS.forEach((t, k) => { if (t.hero) { const i = CORALS.findIndex(c => c.thicket === k); states[i] = HEROES[k]; pinned.add(i); } });
  // Every thicket has its share, so that none is all white and none has nothing white. Bushes and tables go before mounds.
  const rank = ({ c, i }) => seed(i * 3.7 + 11) + (c.kind === 2 ? .3 : 0);
  let lost = LOST;
  for (const k of new Set(out.map(({ c }) => c.thicket))) {
    const all = out.filter(({ c }) => c.thicket === k), list = all.filter(({ i }) => !pinned.has(i)).sort((a, b) => rank(a) - rank(b));
    const white = Math.round(all.length * SHARE.white * CORALS.length / out.length) - all.filter(({ i }) => pinned.has(i) && states[i] === STATE.white).length;
    list.forEach(({ i }, n) => { if (n < white) states[i] = STATE.white; else if (n >= list.length - all.length * SHARE.well) states[i] = STATE.well; });
    if (lost && k > 2) { states[list[white].i] = STATE.lost; lost--; }
  }
  return states;
}
export const CORALS_SUMMER = Object.freeze(summer());

// ---- The autumn: who came back ----
// The coral that Nagi stands by in the late autumn: white in the midsummer at the front of the first thicket, and it did not come back.
const FRONT = { x: -5.5, z: .75 };
export const LOST_ONE = CORALS.map((c, i) => ({ c, i })).filter(({ c, i }) => c.thicket === 0 && CORALS_SUMMER[i] === STATE.white && c.size > .8)
  .sort((a, b) => Math.hypot(a.c.x - FRONT.x, a.c.z - FRONT.z) - Math.hypot(b.c.x - FRONT.x, b.c.z - FRONT.z))[0].i;
// By the late autumn about half are well again, a quarter still pale, hardly one white, and near a quarter lost.
// Only a coral that was white in the midsummer is lost, and in every thicket more came back than were lost.
const AFTER = { well: .5, lost: .23, white: 2 };
function late() {
  const states = [...CORALS_SUMMER], list = CORALS.map((c, i) => ({ c, i })), rank = salt => (a, b) => seed(a.i * 5.3 + salt) - seed(b.i * 5.3 + salt);
  const hero = i => i === 0 || CORALS[i].thicket !== CORALS[i - 1].thicket && THICKETS[CORALS[i].thicket].hero;
  const was = state => list.filter(({ i }) => CORALS_SUMMER[i] === state);
  // First the ones that came back: the paled, thicket by thicket in the same measure.
  let more = Math.round(CORALS.length * AFTER.well) - was(STATE.well).length;
  // The great coral of the first thicket was white and has its colour again: the first thing the captain sees of the ones that came back.
  if (CORALS_SUMMER[0] === STATE.white) { states[0] = STATE.well; more--; }
  const paled = was(STATE.pale).sort(rank(3)).sort((a, b) => hero(b.i) - hero(a.i) || inside(b.c) - inside(a.c));
  for (const { i } of paled) if (more-- > 0) states[i] = STATE.well;
  const count = (k, state) => list.filter(({ c, i }) => c.thicket === k && states[i] === state).length;
  // Then the lost ones, in turn from thicket to thicket, while more stand well there than are lost. The great corals live.
  let lost = Math.round(CORALS.length * AFTER.lost) - was(STATE.lost).length;
  const white = was(STATE.white).sort(rank(9)).sort((a, b) => (b.i === LOST_ONE) - (a.i === LOST_ONE));
  for (const { c, i } of white) if (!hero(i) && lost > 0 && count(c.thicket, STATE.lost) + 1 < count(c.thicket, STATE.well)) { states[i] = STATE.lost; lost--; }
  let still = AFTER.white;
  for (const { i } of white) if (states[i] === STATE.white && !(!hero(i) && still-- > 0)) states[i] = STATE.pale;
  return states;
}
export const CORALS_LATE = Object.freeze(late());
// Between the two, just after the typhoon: some of the lost are lost already, some of the paled have their colour again, the rest is as it was.
export const CORALS_AUTUMN = Object.freeze(CORALS_SUMMER.map((state, i) => CORALS_LATE[i] !== state && seed(i * 7.9 + 2) < (state === STATE.white ? .5 : .3) && i !== LOST_ONE ? CORALS_LATE[i] : state));

// ---- The wall after the typhoon ----
// The stones of the open place, by their number in STONES: where each lies now. The waves threw them to both sides and
// left the middle free, so that he can go through; the largest are not to be stepped over (`solid`).
export const FALLEN = Object.freeze(STONES.map((s, i) => ({ s, i, along: weirAt(s.x, s.z).along })).filter(({ along }) => Math.abs(along - BREACH.at) < BREACH.half + .012).map(({ s, i }, n) => {
  const side = n % 2 ? 1 : -1, large = s.s > .44, off = (n % 5 < 3 ? -1 : 1) * (.55 + 1.75 * seed(n * 3.3 + 1)), aside = side * (large ? .95 + .75 * seed(n * 4.9) : .2 + 1.35 * seed(n * 6.1));
  const a = BREACH.at + aside / WEIR.r, r = WEIR.r + off, x = WEIR.x + Math.sin(a) * r, z = WEIR.z - Math.cos(a) * r;
  return Object.freeze({ i, x, z, y: bottom(x, z) + s.s * .16, s: s.s, wide: s.wide, flat: s.flat, turn: s.turn + 2.1, tip: (seed(n * 7.7) - .5) * 1.1, shade: s.shade, solid: large });
}));
export const RUBBLE = Object.freeze(FALLEN.filter(s => s.solid).map(s => Object.freeze({ x: s.x, z: s.z, r: s.s * .3 })));
// Built up again, the same stones lie flatter and closer than before.
export const MENDED = Object.freeze(FALLEN.map(({ i }) => { const s = STONES[i]; return Object.freeze({ i, ...s, tip: s.tip * .25, wide: s.wide * 1.08 }); }));

// ---- Where the scenes are ----
const onRing = (along, off) => ({ x: WEIR.x + Math.sin(along) * (WEIR.r + off), z: WEIR.z - Math.cos(along) * (WEIR.r + off) });
const lost = CORALS[LOST_ONE];
// `reach`: how near counts as there.
export const PLACES2 = Object.freeze({
  // The west arm of the wall comes up to the shore there, so that it is seen under the water from the first moment.
  cross: { x: -6.5, z: 2.7, reach: 0 },    // straight on from the shore, just beyond the wall
  corals: { x: -5.5, z: .75, reach: 1.3 }, // before the bushes of the first thicket
  clam: { x: 5.35, z: 1.45, reach: 1.1 },  // before the flat rock
  coral: { x: -2.3, z: 7.5, reach: 1.1 },  // before the low heads inside the wall
  breach: { ...onRing(BREACH.at, -2.1), reach: 1.2 }, // inside the wall, before the place that fell
  lost: { x: lost.x + 1.2, z: lost.z + 1.46, reach: 1 }, // beside it, so that he does not stand before what is spoken of
});
// What the fish of the thicket keep to. The two moorish idols go round over the sand before the first thicket; the
// butterflyfish pecks at three places one after another; the cleaner has its place before the great mound.
export const IDOLS = Object.freeze({ x: -2.4, z: -.7, rx: 4, rz: .75, y: -.35 });
export const PECKS = Object.freeze([{ x: -1.3, z: -1.1 }, { x: 1.5, z: -2.7 }, { x: 4.0, z: -.9 }].map(Object.freeze));
export const STATION = Object.freeze({ x: 1.0, z: -7.35, heading: .1 });
// The two anemones. The long one stands in the deep channel behind the first thicket, where he comes to it from
// the side and does not hide it; the carpet at the edge of the grass and the sand inside the wall.
export const ANEMONES = Object.freeze({
  clarkii: Object.freeze({ x: -4.6, z: -7.1, kind: "anemoneLong" }), ocellaris: Object.freeze({ x: 4.55, z: 9.25, kind: "anemoneCarpet" }),
});
// Where the porcupinefish keeps to at high water: beside the way from the shore to the wall, not on it.
export const PUFFER2 = Object.freeze({ x: -3.5, z: 11.9, r: .95 });
// Where Nagi stands: on the shore, then beyond the wall up to the chest, and so on by the step. Each is in the picture from where he starts, clear of
// the corals, of the place he goes to and of the way there. In front of the flat rock it is too deep to stand: there Nagi floats, as he does.
export const POSTS2 = Object.freeze({
  shore: { x: -8.3, z: 16.5, heading: .5 }, corals: { x: -7.9, z: .9, heading: 1.5 }, net: { x: 4.5, z: -.1, heading: 2.6 },
  thicket: { x: 1.32, z: 1.35, heading: -.9 }, anemone: { x: 1.32, z: 1.35, heading: .6 }, white: { x: -2.6, z: 5.35, heading: -1.9 }, storm: { x: -8.3, z: 16.5, heading: .5 },
  wall: { x: -5.58, z: 8, heading: 2.7 }, lost: { x: lost.x + 4.2, z: lost.z + .6, heading: -2.8 }, end: { x: -.5, z: 7.0, heading: -2.2 },
});
// Where the captain stands when a step is opened by itself.
export const STARTS2 = Object.freeze({
  shore: { x: -6.7, z: 15.1, heading: -1.6 }, corals: { x: -6.3, z: 2.6, heading: 0 }, net: { x: 1.4, z: 1.5, heading: 1.5 }, thicket: { x: 4.4, z: 1.7, heading: -1.5 },
  anemone: { x: -.6, z: -6.3, heading: -1.6 }, white: { x: -.1, z: 9.1, heading: -.9 }, storm: { x: -6.7, z: 15.1, heading: -1.6 },
  wall: { x: -4.2, z: 10.3, heading: -.9 }, again: { x: -2.4, z: 1.45, heading: -1.2 }, end: { x: -1.9, z: 8.6, heading: .5 },
});
