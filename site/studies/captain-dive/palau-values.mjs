// Every number of the jellyfish lake that is felt by the hand, in one place. The rules read them; none keeps one of its own.
// Lengths are the game's units (the captain is about 1.7 long), times are seconds.

// One stroke and the glide after it.
export const STROKE = Object.freeze({
  add: 2.9,            // the speed one full stroke adds: a part with the arms at once, the rest with the legs
  arms: .46, legs: .72, whole: 1.06, // when, within a stroke, the arms are done, the legs begin to push, and it is over
  share: .5,           // how much of it the arms give
  most: 4.3,           // he never goes faster than this
  calmGlide: 1.35,     // how long the speed lasts in quiet water (the time it takes to fall to a third)
  roughGlide: 1.0,     // and in water he has churned himself
  keel: 5,             // how quickly a turn takes his way along with it
  turn: 7,             // how quickly he comes round to the thumb: the same as in Okinawa
  rest: .05,           // below this speed he is lying still
});

// The water he stirs. `level` is what is left of his last strokes: 0 is quiet, 1 is churned.
export const RIPPLE = Object.freeze({
  small: .24,          // how strong the ring of a stroke in quiet water is
  add: .34,            // what one stroke leaves behind
  settle: .22, settleMore: .62, // how fast it dies down once he stops: about 1 s after one stroke, 2 s after many
  speed: 2.9,          // how fast a ring runs out
  from: .35,           // and how far from his middle it starts
  life: [1.5, 2.5],    // how long a small and a great ring are seen
  reach: 2.5,          // how far out a ring keeps most of its strength
  topple: .4,          // what turns a jellyfish over
});

// The jellyfish.
export const JELLY = Object.freeze({
  size: [.42, .92],            // across the bell
  toppled: 1.75, dazed: .9,    // how long one tumbles, and how long until it has found the sun again
  shove: 2.5,                  // how hard a ring throws it, for its strength
  beat: 1.9,                   // seconds from one closing of the bell to the next
  stop: 3.4,                   // how far before the shade it begins to slow down
  aside: .62,                  // how close under him one gives way
});

// The two times of day. `speed`: how fast the flock goes, `ride`: how much of that it gives to him while it is quiet, `count`: how many
// there are, `fewer`: how many on a phone that could not keep up in the morning.
export const DAY = Object.freeze({
  morning: Object.freeze({ count: 120, speed: .42, ride: .75 }),
  afternoon: Object.freeze({ count: 440, fewer: 260, speed: 1.05, ride: .95 }),
});
// The quiet at the end: how long the water has to be still, the longest he is kept there, and how long at the pier if he swam on to it.
export const QUIET = Object.freeze({ still: 6, longest: 16, landed: 2.5 });
// What he is told of his waves: what they do, after this long in water stirred up to `rough` (where the next stroke turns the jellyfish over) and
// this many turned over, and how to still them, once he has gone on for as long again. A short rest between two pulls takes little of it away.
export const HINT = Object.freeze({ rough: .45, churned: 10, toppled: 25, fade: .1 });
