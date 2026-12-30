// What every part of the dive's rules needs: small help with numbers, the submersible and its lamp, and three things that happen.
export const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const toward = (from, to, step) => from < to ? Math.min(to, from + step) : Math.max(to, from - step);
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const facing = side => side < 0 ? -1 : 1;

export const SUB = Object.freeze({
  fast: 1.4, creep: .46, side: 2.1, // units a second, and how it goes on with the lamp held for long
  rest: 2.1,      // it hangs still this long after the lamp goes out
  stay: 7,        // and stands no longer than this for one look or many short ones; then it sinks on, slowly, lamp or no lamp
  free: 1.5,      // until it has gone its way in the dark for so long
  x: 2.05, up: 1.45, down: 1.5, // the room it takes up: nobody swims behind it
});
export const LAMP = Object.freeze({
  on: 1.05, off: .55,    // seconds from dark to full, and back
  near: 1.5, reach: 4.4, // how far the light goes while it comes up, and at its full
  below: 1.1,            // the middle of the light is under the submersible
  lit: .55,              // from this brightness it counts as a look
  tire: 9.5, nap: 3.4,   // a lamp held on without end rests by itself for a moment, and the lights are there
});
export const reachOf = lamp => LAMP.near + (LAMP.reach - LAMP.near) * smooth(lamp);

/** One face of a card is seen a little more. True when it is all seen. */
export function look(card, face, share) {
  card[face] = Math.min(1, card[face] + share);
  return card[face] >= 1;
}
/** A place where somebody may speak: told once in a dive. */
export const moment = (s, events, id) => { if (!s.moments[id]) { s.moments[id] = true; events.push({ type: "moment", id }); } };
/** This zone has given what it had: the next one is `long` units below. */
export const finish = (s, long = 4) => { if (!s.done) { s.done = true; s.foot = s.d + long; } };
