// A night in May: young turtles come up out of the sand and go to whatever is brightest. While a lamp burns that is the lamp; when none is left it is the
// open sea. Which lamp still burns is told only by the way they turn. Only numbers and words: nothing is drawn here.
import { seed, SHORE, wash } from "./ningaloo-shore.mjs?v=kid69";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), near = a => Math.atan2(Math.sin(a), Math.cos(a));
export const HATCH = Object.freeze({ first: 9, count: 36, length: .6,
  ring: 2.7, // while a lamp burns none of them goes farther from the nest than this: they turn about there and look
  slow: .46, fast: 1.02, // units a second: towards a lamp, and down to the sea
  think: 1.1, // how long they stop and look round when the light has changed
  gone: -6.6 });

// The lamps, by where they stand from the nest: { dx, z }. Two are in the picture from the beginning; the others have to be found.
const LAMPS = [
  { id: "near", dx: -3.5, z: 10.3, reach: 3.5, strong: 1 },
  { id: "back", dx: 3.3, z: 11.7, reach: 3.7, strong: 1 },
  { id: "friend", dx: -6.7, z: 4.9, reach: 2.9, strong: 1.05, size: .74 },
  { id: "right", dx: 7.9, z: 8.9, reach: 3.9, strong: 1.05 },
  { id: "far", dx: -11.4, z: 9.9, reach: 4.2, strong: 1.1 },
];
/** `salt` decides which way round they stand. `lit` 1 burns, 0 is out; `cover` 1 is hidden under its shade. */
export const newLamps = (nest, salt = 0) => { const side = seed(salt * 5.9 + 3) < .5 ? -1 : 1; return LAMPS.map(l => ({ ...l, size: l.size ?? 1, x: nest.x + l.dx * side, lit: 1, cover: 0, want: 0, held: 0, out: false })); };
export const shine = l => l.out ? 0 : l.lit * (1 - l.cover);
// How bright a lamp looks from a place on the sand.
export const bright = (l, p) => shine(l) * l.strong / (1 + ((l.x - p.x) ** 2 + (l.z - p.z) ** 2) / 26);
// The brightest thing from there, or null: then it is the sea. `own`: how one of them sees it, so that a flock parts between two that are nearly alike.
export function brightest(lamps, p, own = 0) {
  let best = null, most = .055;
  lamps.forEach((l, i) => { const b = bright(l, p) * (1 + .14 * Math.sin(own * 7.1 + i * 2.6)); if (b > most) { most = b; best = l; } });
  return best;
}

// ---- A lamp under a hand ----
export const LAMP = Object.freeze({ pull: 92, hold: .95, slip: 16, enough: .45, reach: 1.5 });
// The finger has come down on it, has gone `down` pixels further, or has let go. `reached`: he stands beside it.
export function pullLamp(l, down) { l.want = clamp(l.want + down / LAMP.pull, 0, 1); }
export function dropLamp(l) { l.want = l.want >= LAMP.enough ? 1 : 0; l.held = 0; }
/** One step of a lamp. `press`: a finger rests on it without moving. Returns "cover" or "out" at the moment it goes dark. */
export function stepLamp(l, dt, { press = false, reached = false } = {}) {
  if (l.out) { if (l.how === "out") l.lit = Math.max(0, l.lit - dt * 6); return null; }
  if (!reached) return null;
  l.held = press ? l.held + dt : 0;
  l.lit += ((press ? 1 - .9 * clamp(l.held / LAMP.hold, 0, 1) : 1) - l.lit) * (1 - Math.exp(-14 * dt));
  if (l.held >= LAMP.hold) { l.out = true; l.how = "out"; return "out"; }
  l.cover += (l.want - l.cover) * (1 - Math.exp(-13 * dt));
  if (l.want >= 1 && l.cover > .97) { l.cover = 1; l.out = true; l.how = "cover"; return "cover"; }
  return null;
}

// ---- The young turtles ----
// `turn`: 0 is out to sea, east of it is positive, as the captain's heading.
export function newFlock(nest, salt = 0, count = HATCH.count) {
  return { nest, time: 0, freed: 0, list: Array.from({ length: count }, (_, i) => ({ i, x: nest.x + .55 * Math.sin(i * 2.4) * (.3 + .7 * seed(i + salt)), z: nest.z + .3 * Math.cos(i * 2.4), turn: 6.28 * seed(i * 3.7 + salt), state: "under", rise: 0, wait: 0, pace: 0, look: 0, mind: null, swim: 0, y: 0, blocked: 0, pushed: false, small: .88 + .24 * seed(i * 5.3 + salt) })) };
}
// Lets the next one come out of the sand.
export function free(flock) { const one = flock.list.find(h => h.state === "under"); if (!one) return null; one.state = "rise"; flock.freed++; return one; }
const go = (h, dt, want, speed, turnRate = 3.2) => { h.turn = near(h.turn + clamp(near(want - h.turn), -turnRate * dt, turnRate * dt)); h.pace += (speed - h.pace) * (1 - Math.exp(-5 * dt)); h.x += Math.sin(h.turn) * h.pace * dt; h.z -= Math.cos(h.turn) * h.pace * dt; };

/** One step of them all. `jin`: where he stands; they go round him and wait when he is in the way. */
export function stepFlock(flock, dt, lamps, jin, time) {
  flock.time += dt;
  const { nest, list } = flock;
  for (const h of list) {
    if (h.state === "under" || h.state === "gone") continue;
    if (h.state === "rise") { h.rise = Math.min(1, h.rise + dt * 1.1); h.pace = .12 * h.rise; h.y = -.28 * (1 - h.rise); if (h.rise >= 1) { h.state = "sand"; h.y = 0; h.wait = .4 + .8 * seed(h.i * 2.3); h.mind = undefined; } continue; }
    const wave = wash(h.x, time);
    if (h.state === "sea") {
      h.swim += (1 - h.swim) * (1 - Math.exp(-3 * dt));
      const deep = clamp(-h.z / 5.4, 0, 1);
      go(h, dt, .22 * Math.sin(h.i * 1.9), 1.05 + .35 * seed(h.i * 4.1), 2);
      h.y = -.02 - .5 * deep;
      if (h.z < HATCH.gone - 1.4 * seed(h.i * 7.7)) h.state = "gone";
      continue;
    }
    const lamp = brightest(lamps, h, h.i), mind = lamp?.id ?? "sea";
    if (mind !== h.mind) { if (h.mind !== undefined) h.wait = HATCH.think * (.55 + .9 * seed(h.i * 6.1 + flock.time)); h.mind = mind; }
    const way = lamp ? Math.atan2(lamp.x - h.x, h.z - lamp.z) : .3 * Math.sin(h.i * 2.7) * clamp(h.z / 8, 0, 1) + .12 * Math.sin(h.i + flock.time * 1.3);
    if (h.wait > 0) { h.wait -= dt; h.look = .75 * Math.sin(flock.time * 4.2 + h.i * 1.7); go(h, dt, h.turn + clamp(near(way - h.turn), -.5, .5) * .6, 0, 1.1); continue; }
    h.look += (clamp(near(h.turn - way), -.6, .6) - h.look) * (1 - Math.exp(-5 * dt));
    let want = way, speed = (lamp ? HATCH.slow : HATCH.fast) * (.74 + .42 * seed(h.i * 9.1)) * (.72 + .28 * Math.sin(flock.time * 2.3 + h.i * 2.1));
    // Not too near one another.
    let px = 0, pz = 0;
    for (const o of list) { if (o === h || o.state !== "sand") continue; const dx = h.x - o.x, dz = h.z - o.z, d2 = dx * dx + dz * dz; if (d2 < .3 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (.55 - d) / d; px += dx * k; pz += dz * k; } }
    h.x += clamp(px, -.5, .5) * dt * 2.4; h.z += clamp(pz, -.5, .5) * dt * 2.4;
    // He stands in the way: round him, or wait.
    const jx = jin.x - h.x, jz = jin.z - h.z, far = Math.hypot(jx, jz), to = Math.atan2(jx, -jz), off = near(to - want);
    if (far < 1.25 && Math.abs(off) < 1.15) { want = near(to - Math.sign(off || 1) * 1.35); speed *= far < .62 ? .12 : .55; h.blocked = Math.min(2, h.blocked + dt); } else h.blocked = Math.max(0, h.blocked - dt);
    if (far < .5) { h.x -= jx / (far || 1) * (.5 - far); h.z -= jz / (far || 1) * (.5 - far); }
    if (lamp) {
      const ox = h.x - nest.x, oz = h.z - nest.z, out = Math.hypot(ox, oz), at = HATCH.ring * (.62 + .38 * seed(h.i * 8.3));
      // At the end of the sand they know they press on, turn about and look at it: nobody is lost while he looks for the lamp.
      if (out > at) { speed *= .16; const back = clamp((out - at) * 1.6, 0, 1); h.x -= ox / out * back * dt; h.z -= oz / out * back * dt; }
    }
    go(h, dt, want, speed);
    h.y = 0;
    // The water takes them: the first wave sends some of them back up a little, and they go again.
    if (!lamp && h.z < wave) { if (!h.pushed && seed(h.i * 3.9) > .5 && h.z > .2) { h.pushed = true; h.z += .55; h.wait = .35; } else if (h.z < wave - .2) h.state = "sea"; }
  }
  const active = list.filter(h => h.state !== "under");
  return { sand: active.filter(h => h.state === "sand").length, sea: active.filter(h => h.state === "sea").length, gone: active.filter(h => h.state === "gone").length, blocked: active.filter(h => h.blocked > .7).length };
}
// Which way most of them look: the lamp they have in mind, or "sea".
export function mindOf(flock) { const votes = {}; for (const h of flock.list) if (h.state === "sand" && h.mind) votes[h.mind] = (votes[h.mind] ?? 0) + 1; return Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; }

export const SAY = Object.freeze({
  stir: "둥지 모래가 움직여요.", first: "새끼거북이 등불 쪽으로 가요.", help: "모두 바다로 가게 등불을 가리거나 꺼요.", watch: "이제 어디로 가는지 봐요.",
  clue: "새끼거북이 보는 쪽에 불빛이 남았어요.", way: ["왼쪽으로 걸어가 남은 등불을 찾아요.", "오른쪽으로 걸어가 남은 등불을 찾아요."], there: "등불을 아래로 끌어 가리거나 꾹 눌러 꺼요.",
  aside: "길을 비켜 줘요.", dark: "이제 바다가 가장 밝아요.", sea: "새끼거북들이 바다로 들어갔어요.",
});
export const HELP = Object.freeze({ clue: 22, place: 42 });
export const helpAt = seconds => seconds >= HELP.place ? 2 : seconds >= HELP.clue ? 1 : 0;
/** What is said when help `now` (1 or 2) comes, and at which lamp: { say: "clue" | "there" | "way", lamp }. `sees(lamp)`: it is in the picture. `mind`: the
 *  lamp most of the young ones look at. Whoever has not put out any yet is told how, at one that can be seen; the way to the next is for afterwards. */
export function helpWith(now, lamps, mind, from, sees) {
  const left = lamps.filter(l => !l.out), next = left.find(l => l.id === mind) ?? left[0], far = l => Math.hypot(l.x - from.x, l.z - from.z);
  const at = left.length === lamps.length ? left.filter(sees).sort((a, b) => far(a) - far(b))[0] : null;
  if (at) return { say: "there", lamp: at };
  return { say: now === 1 ? "clue" : sees(next) ? "there" : "way", lamp: next };
}
void SHORE;
