// The wall calendar in Joey's room as rules only: no page, no drawing. Photographs of whale sharks are put into the years they were taken in.
// Two questions stand behind every photograph: whose spots are these, and in which year was it. A mark that a whale shark carries stays, so of
// two photographs of one shark the one with fewer marks is the older; and all photographs of one year bear that year's stamp.
// A year is counted back from now: 0 is this year, 1 last year, 4 four years ago.
import { dice, girth, spotsOf } from "./ningaloo-spots.mjs?v=kid72";

export const VISITOR = 2, PHOTO = 7;
export const YEARS = Object.freeze([0, 1, 2, 3, 4]);
// The stamp of each year, and the marks in the order in which the visitor got them.
export const STAMPS = Object.freeze(["star", "crab", "shell", "leaf", "wave"]);
export const MARKS = Object.freeze(["fin", "slash", "nicks"]);
const pick = (roll, list) => list[Math.floor(roll() * list.length)];
export function shuffle(roll, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// ---- Which patterns can be told apart by eye ----
// The figure of stars on the left flank, in body lengths: along the body, and round it.
export const figure = number => { const { dots, stars } = spotsOf(number, -1); return stars.map(i => ({ x: dots[i].u, y: dots[i].v * girth(dots[i].u), r: dots[i].r })); };
/** How different two figures are: how far on average a star of one lies from the nearest star of the other, in body lengths. */
export function unlike(a, b) {
  const far = (from, to) => from.reduce((sum, p) => sum + Math.min(...to.map(q => Math.hypot(p.x - q.x, p.y - q.y))), 0) / from.length;
  const A = figure(a), B = figure(b);
  return (far(A, B) + far(B, A)) / 2;
}
export const APART = .0155;
// Patterns whose stars are many and stand well apart; the two of the story are not among them.
export const NUMBERS = Object.freeze(Array.from({ length: 60 }, (_, i) => i + 1).filter(n => n !== VISITOR && n !== PHOTO && spotsOf(n, -1).stars.length >= 7));

// ---- The photographs ----
// How a photograph was taken: `yaw` from straight beside it (0) toward its tail (+) or its head (-), `pitch` from above, `far` 1 is close,
// `roll` the tilt of the camera, `light` the water of that day, `phase` where its body was in its beat.
const eye = (yaw = 0, pitch = .08, far = 1, roll = 0, light = "clear", phase = 0) => Object.freeze({ yaw, pitch, far, roll, light, phase });
const anyEye = (roll, slanted) => eye(slanted ? (roll() < .5 ? -1 : 1) * (.72 + .12 * roll()) : (roll() - .5) * .5, .02 + .16 * roll(), 1 + .16 * roll(), (roll() - .5) * .16, pick(roll, ["clear", "pale", "dim", "green"]), roll() * 6.28);
/** Whether so much of the pattern shows that the photograph is a straight one. */
export const straightOf = view => Math.max(0, Math.min(1, Math.cos(view.yaw)));
const photo = (id, pattern, ago, marks, view, more) => ({ id, pattern, ago, marks, order: MARKS, stamp: true, eye: view, turn: ((id * 37) % 11 - 5) * .011, ...more });

/** Joey's wall. `mine`: the child's own photograph, { pattern, side, straight }. */
export function wallOf(mine = {}) {
  // However it was taken, enough of the pattern shows: it is what all the others are held against.
  const straight = Math.max(.72, Math.min(1, mine.straight ?? 1)), own = photo(0, mine.pattern ?? VISITOR, 0, 3, eye(Math.acos(straight), .06, 1, 0, "clear", .6), { mine: true, turn: 0 });
  const who = own.pattern, other = who === PHOTO ? VISITOR : PHOTO;
  return {
    kind: "wall", who, next: other, mine: own,
    // Four of the visitor hang there from the start, so that their marks can be held against each other; what else hangs there comes in between.
    cord: [
      photo(1, who, 2, 2, eye(.16, .12, 1.1, .05, "pale", 2.1)),
      photo(2, other, 4, 0, eye(-.2, .05, 1.06, -.04, "clear", 4)),
      photo(3, who, 4, 0, eye(-.28, .1, 1.12, -.06, "dim", 5.2)),
      photo(4, who, 1, 3, eye(-.74, .06, 1, .03, "green", 1.2)),
      photo(5, who, 3, 1, eye(.24, .04, 1.05, .04, "clear", 3.3)),
      photo(6, 44, 2, 1, eye(.12, .1, 1.08, -.05, "clear", .9), { order: ["nicks", "fin", "slash"] }),
      photo(7, other, 3, 0, eye(.7, .08, 1, -.03, "pale", 2.7)),
      photo(8, 16, 1, 0, eye(-.1, .06, 1.12, .06, "green", 1.9)),
    ],
    // What Morgan sent: the same whale shark as two of those that hang there. Nobody has one of the year in between.
    sent: photo(9, other, 1, 1, eye(.05, .05, 1, 0, "dim", 3.9), { order: ["slash", "fin", "nicks"], sent: true, turn: 0 }),
    empty: [2],
  };
}

// ---- A bundle nobody has solved: another each time ----
const together = (list, test) => list.every((a, i) => list.every((b, j) => j <= i || test(a, b)));
/** Every way in which `list`, photographs of one whale shark, can lie in the years as far as stamps and marks tell. */
export function readings(list, years = YEARS) {
  const found = [];
  const go = (i, taken) => {
    if (i === list.length) {
      const at = new Map(taken);
      if (together(list, (a, b) => a.marks === b.marks || (a.marks < b.marks) === (at.get(a.id) > at.get(b.id)))) found.push(at);
      return;
    }
    for (const ago of years) if (!taken.some(([, other]) => other === ago) && (!list[i].stamp || list[i].ago === ago)) go(i + 1, [...taken, [list[i].id, ago]]);
  };
  go(0, []);
  return found;
}
export function bundleOf(number = 1) {
  const roll = dice(number * 7 + 3);
  let who, others;
  do { who = pick(roll, NUMBERS); others = shuffle(roll, NUMBERS).filter(n => n !== who && unlike(n, who) > APART).slice(0, 2); } while (others.length < 2 || unlike(...others) < APART * .7);
  for (let turn = 0; ; turn++) {
    // Three or four years of the five have a photograph. Its marks came one after another.
    const many = 3 + Math.floor(roll() * 2), years = shuffle(roll, YEARS).slice(0, many).sort((a, b) => b - a), order = shuffle(roll, MARKS);
    let marks = Math.floor(roll() * 2);
    const own = years.map((ago, i) => { if (i) marks = Math.min(3, marks + (roll() < .8 ? 1 : 0)); return { ago, marks }; });
    const given = own[Math.floor(roll() * own.length)], left = own.filter(p => p !== given);
    // One or two have lost their stamp; their marks still tell the year.
    const smudged = new Set(shuffle(roll, left).slice(0, turn % 3 ? 1 : 2));
    let id = 1;
    const make = (pattern, { ago, marks }, more) => photo(id++, pattern, ago, marks, anyEye(roll, !more?.given && roll() < .3), { order, ...more });
    const first = make(who, given, { given: true, turn: 0 }), rest = left.map(p => make(who, p, { stamp: !smudged.has(p) }));
    if (readings([first, ...rest]).length !== 1) continue;
    const empty = YEARS.filter(ago => !years.includes(ago));
    // Strangers, one of them with the stamp of a year that stays empty.
    const strange = [pick(roll, empty), ...shuffle(roll, YEARS)].slice(0, 3).map((ago, i) => make(others[i % 2], { ago, marks: Math.floor(roll() * 3) }, { order: shuffle(roll, MARKS) }));
    const near = shuffle(roll, [...rest, ...strange.slice(0, Math.max(1, 4 - rest.length))]);
    return { kind: "bundle", number, who, sent: first, cord: [...near, ...strange.filter(p => !near.includes(p))], empty };
  }
}

// ---- Putting them up ----
export const newBoard = (who, place = []) => ({ who, at: new Map(place.map(p => [p.ago, p])), notes: new Set() });
/** Everything that hangs or could hang there and shows the same whale shark as the board. */
const same = (board, all) => all.filter(p => p.pattern === board.who);
/** What comes of laying photograph `p` on the year `ago`. `all`: every photograph in the room.
 *  { ok } or { why: "spots" | "stamp" | "marks" | "other", mate: the photograph to hold it against, more: it has more marks than the mate } */
export function judge(board, p, ago, all) {
  if (board.at.has(ago) || board.notes.has(ago)) return { ok: false, why: "full" };
  const own = ownOf(board);
  if (p.pattern !== board.who) return { ok: false, why: "spots", mate: own };
  if (p.ago === ago) return { ok: true };
  // The stamps speak only once the wall has shown what they stand for.
  if (board.stamps && p.stamp) return { ok: false, why: "stamp", ago };
  // Held against one that speaks against it: an older one with more marks, a newer one with fewer, or the one that belongs there.
  const kin = same(board, all).filter(q => q !== p), up = new Set(board.at.values());
  const against = kin.filter(q => q.marks !== p.marks && (q.ago === ago || (q.ago > ago ? q.marks > p.marks : q.marks < p.marks)))
    .sort((a, b) => (up.has(b) - up.has(a)) * 2 + (b.ago === ago) - (a.ago === ago));
  if (against.length) return { ok: false, why: "marks", mate: against[0], more: p.marks > against[0].marks };
  return { ok: false, why: "other", mate: kin.find(q => q.ago === ago) ?? own };
}
/** The photograph all others are held against. */
export const ownOf = board => [...board.at.values()].find(p => p.mine || p.sent || p.given) ?? [...board.at.values()][0];
export function putUp(board, p, ago) { board.at.set(ago, p); }
/** The note with the question mark: only for a year of which there is no photograph. */
export function judgeNote(board, ago, all) {
  if (board.at.has(ago) || board.notes.has(ago)) return { ok: false, why: "full" };
  const has = same(board, all).find(p => p.ago === ago);
  return has ? { ok: false, why: "photo", mate: has } : { ok: true };
}
export const freeYears = board => YEARS.filter(ago => !board.at.has(ago) && !board.notes.has(ago) && !(board.later && ago === 0));
/** What is still to be put up: photographs in the order the room would take them, oldest first. */
export const missing = (board, all) => same(board, all).filter(p => !board.at.has(p.ago)).sort((a, b) => b.ago - a.ago);

// ---- Help ----
// Seconds without anything put up: words that say what to look for, the photograph stirs on its peg, a finger shows the way, Joey puts it up.
// A hand that has not touched the screen at all is helped sooner. `look`: looking at photographs is searching too, but a careful look is not hurried.
export const HELP = Object.freeze({ words: 24, stir: 42, show: 58, joey: 84, resting: 56, wrong: 9, look: .5 });
export const newHelp = () => ({ since: 0, wrong: 0, untouched: 0, joey: 0 });
export function helpStep(help, dt, { touched, busy, looking = false }) {
  if (looking) help.since += dt * HELP.look;
  if (busy || looking) return helpLevel(help);
  help.since += dt;
  help.untouched = touched ? 0 : help.untouched + dt;
  return helpLevel(help);
}
export const helpLevel = help => {
  // Each wrong place counts like some seconds of searching for what is said and shown. Joey puts one up only after a long time without any:
  // trying every place in turn does not call for that. For someone whose hand has rested since Joey last helped it goes at double the pace.
  const rest = help.untouched > 20 && help.joey ? help.since : 0, t = help.since + help.wrong * HELP.wrong + rest;
  return help.since + rest >= (help.untouched > 20 ? HELP.resting : HELP.joey) ? 4 : t >= HELP.show ? 3 : t >= HELP.stir ? 2 : t >= HELP.words ? 1 : 0;
};
export const helped = help => Object.assign(help, { since: 0, wrong: 0 });

/** What goes on to the story: the years with a photograph and the years without, counted back from now. */
export const yearsOf = board => [...board.at.keys()].sort((a, b) => b - a);
