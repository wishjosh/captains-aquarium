// The big boat leaves for the far sea: a short film of three still views, not a game.
// Everything here is a plain function of the seconds since the boat set out, so the same
// second always gives the same picture, at any frame rate.

// Each view holds still: the eye never turns, and slides slowly one way only.
//   aim: what the eye looks at, beside the boat (the bow is at +x, the deck is 1.47 up)
//   from: the way from there to the eye
//   half: half the width and half the height that must stay in the picture
//   slide: how far the eye creeps in a second
//   wide: what a screen lying on its side takes instead, where the picture is short
export const SHOTS = Object.freeze([
  { name: "bow", seconds: 3.1, fov: 40, aim: [2.2, 4.6, 0], from: [.95, .17, .225], half: [7.9, 9.4], slide: [-.9, -.1, -.2],
    wide: { aim: [2.2, 3.6, 0], half: [7.9, 12.2] } },
  { name: "helm", seconds: 2.6, fov: 34, aim: [1.02, 3.3, -.02], from: [.87, .15, .47], half: [1.58, 2.95], slide: [-.2, -.03, -.08],
    wide: { aim: [1.02, 2.8, -.02], half: [1.58, 3.1] } },
  { name: "away", seconds: 3.3, fov: 48, aim: [6, 5.5, 1.6], from: [-.95, .2, -.25], half: [13, 16], slide: [-.8, .12, -.2],
    wide: { aim: [2, 3, 1], half: [13, 18] } },
]);
export const SAIL = Object.freeze({
  seconds: SHOTS.reduce((sum, shot) => sum + shot.seconds, 0),
  // Between two views the picture dips to dark and comes back: nothing swings across the screen.
  dip: .2,
  // How fast the water goes by, in the boat's own lengths of 29.
  speed: 7.5,
});

const starts = SHOTS.reduce((list, shot) => [...list, list.at(-1) + shot.seconds], [0]);

// Which view a moment belongs to, how far into it, and how dark the dip is (0 clear, 1 dark).
export function shotAt(age) {
  const t = Math.min(Math.max(Number.isFinite(age) ? age : SAIL.seconds, 0), SAIL.seconds);
  let index = SHOTS.length - 1;
  while (index > 0 && t < starts[index]) index--;
  const into = t - starts[index], left = starts[index + 1] - t;
  // The first view opens out of the dark; the last one stays, because the talk comes over it.
  const opening = 1 - into / SAIL.dip;
  const closing = index < SHOTS.length - 1 ? 1 - left / SAIL.dip : 0;
  return { index, into, shade: Math.min(1, Math.max(0, opening, closing)) };
}

// A tap goes on to the next view, or ends the film from the last one.
export function nextShot(age) {
  const { index } = shotAt(age);
  return starts[index + 1];
}
export const sailOver = age => !(age < SAIL.seconds);

// How far back the eye must stand for the whole of `half` to fit a screen of this shape.
export function standBack([wide, tall], fov, aspect) {
  const slope = Math.tan(fov * Math.PI / 360);
  return Math.max(tall / slope, wide / (slope * Math.max(aspect, .01)));
}

// Where the eye is and what it looks at. The eye and the point it looks at slide together,
// so the eye never turns. A wide screen takes a narrower lens, so that the boat is not
// stretched at the edges.
export function viewFor(index, into, aspect) {
  const lying = aspect > 1, shot = lying ? { ...SHOTS[index], ...SHOTS[index].wide } : SHOTS[index];
  const fov = lying ? shot.fov * .72 : shot.fov;
  const length = Math.hypot(...shot.from), back = standBack(shot.half, fov, aspect);
  const position = shot.aim.map((value, i) => value + shot.from[i] / length * back + shot.slide[i] * into);
  return { position, aim: shot.aim.map((value, i) => value + shot.slide[i] * into), fov };
}

// The boat on the swell: the bow lifts and falls a little, slowly, and never jerks.
export function rideAt(age) {
  return {
    heave: .09 * Math.sin(age * 1.5 + .4) + .04 * Math.sin(age * 2.3),
    pitch: .021 * Math.sin(age * 1.5 - .9) + .007 * Math.sin(age * 2.9 + 1),
    roll: .017 * Math.sin(age * 1.15 + 2),
  };
}
