// The spots on the bellies of four mantas, by which one is told from another: where each lies and how large it is. No drawing.
// The model (yaeyama3-manta.mjs) and the hand scene that lays one picture on another (yaeyama3-spots.mjs) both draw these.
// Seen from below with the nose up: `x` to the right, `z` up toward the nose, `r` the radius. From wing tip to wing tip it is 2,
// the middle of the body is 0,0. As on the mantas of this sea they lie not only on the middle of the belly, but also about the
// gills (z .32 to .12, x up to .22) and on the inner wings (x beyond .3); all between the gills and the tail (z -.42).
const spots = list => Object.freeze(list.map(([x, z, r]) => Object.freeze({ x, z, r })));
export const PATTERNS = Object.freeze([
  // Three large ones in a triangle on the belly, one on the right wing, two small ones about the gills.
  spots([[0, -.02, .056], [-.135, -.17, .05], [.13, -.18, .052], [.335, .045, .034], [.03, .215, .026], [-.15, .186, .02], [.01, -.31, .026]]),
  // Five in a wide bow from wing to wing, the middle one the largest; one between the gills, two under the bow.
  spots([[-.33, .05, .034], [-.17, -.07, .042], [0, -.125, .054], [.17, -.07, .04], [.33, .05, .032], [0, .25, .022], [-.065, -.29, .028], [.07, -.3, .022]]),
  // One very large one with small ones crowding to its right out onto the wing; one at the lower left, two about the gills.
  spots([[-.05, -.09, .08], [.125, 0, .032], [.195, -.1, .036], [.11, -.185, .027], [.36, -.01, .028], [-.165, -.245, .03], [-.035, .235, .024], [.15, .137, .02]]),
  // Nearly white: one on the left wing, one between the gills, one low on the belly.
  spots([[-.355, .07, .036], [.04, .2, .028], [-.09, -.16, .03]]),
]);
