// How one person minds another in Yaeyama: turning round to who speaks. A child turns with small steps and no faster than these
// carry; it gathers and comes to rest and never jumps round. Rules only: no page, no drawing.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Headings are the captain's: 0 is north, toward -z.
export const headingTo = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
export const TURN = Object.freeze({ land: 3.2, water: 2.3, ease: 4, gather: 12 });

// One step of turning `who` ({ heading, turning }) toward the heading `to`, at `most` so many radians a second. Gives what is left.
export function turnRound(who, to, dt, most = TURN.land) {
  const gap = wrap(to - who.heading), want = clamp(gap * TURN.ease, -most, most);
  who.turning = (who.turning ?? 0) + (want - (who.turning ?? 0)) * (1 - Math.exp(-TURN.gather * dt));
  const by = who.turning * dt;
  who.heading += by;
  // The walker and the swimmer are drawn between two steps of theirs.
  if (who.fromHeading !== undefined) who.fromHeading += by;
  return wrap(to - who.heading);
}

// Who is spoken with at line `index`: the speaker, or, on the captain's own line, the one he answers. Only someone in `here` can be
// looked at: a voice on the radio is nowhere.
export function heeded(lines, index, here) {
  const [who] = lines[index] ?? [];
  if (who !== "kid") return here[who] || null;
  for (let i = 1; i < lines.length; i++) for (const other of [lines[index - i], lines[index + i]]) if (other && here[other[0]]) return here[other[0]];
  return null;
}
