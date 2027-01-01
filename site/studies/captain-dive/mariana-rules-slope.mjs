// The slope of the trench. Nobody makes light here: what is read is movement. In the lamp the amphipods stream one way; he puts it
// out, goes that way and lights it again. The third time the snailfish comes. In the dark the flakes still drift the way they went,
// and a few pass close by in Buoy's faint light: whoever watches can find the way with the lamp lit only twice.
import { LAMP, clamp, ease, facing, finish, look, moment, smooth } from "./mariana-rules-kit.mjs?v=kid76";

export const SLOPE = Object.freeze({
  open: 5.2, wall: 2.4, // how far the submersible may go to the open sea and to the slope
  ledge: 19,            // how deep under the top of the slope the ledge is
  over: 3.0,            // how high above it he comes to rest
  food: 1.9,            // where on it the food lies, toward the slope
  lit: 2.2, dark: 1.1,  // so near to the place they went to, it is found: with the lamp, and without
  edge: 3.2, leave: 1.0, // so far out the ledge is behind him, and how fast the water takes him there
  gather: 1.3,          // they hang about this long before they go on
  hint: 20,             // whoever has been elsewhere for so many seconds gets a word about the way
  help: 24, carry: .5,  // and then the water carries him that way
  found: 46,            // and after so many they come to him
  dark1: 2.4,           // seconds of the drifting flakes for the dark face of the amphipods
});
export const MEET = Object.freeze({
  pink: 2.8, come: 6.8, face: 4.4, // seconds in the light: at its edge, on the way, before the window
  own: 1.9,                        // after so long before the window his own letting go is the end of the light too
  dark: 6.4, fade: 1.9,            // nothing is asked for so long, and the lamp goes out slowly
  tails: [[1.2, .62], [2.9, -.46], [4.7, .28]], // when its tail stirs the water, and how strongly the drop swings: the first soon after the lamp has gone, so that the dark is not taken for a fault
  after: 6, away: 1.15, // it goes its way, so fast; and only then may somebody speak
});
const at = (s, k) => s.seaside * k;

export const slope = {
  enter(s, events) {
    s.seaside = s.seed % 2 ? -1 : 1;
    const ends = [at(s, -SLOPE.wall), at(s, SLOPE.open)].sort((a, b) => a - b);
    Object.assign(s, { lo: ends[0], hi: ends[1], ledge: s.top + SLOPE.ledge, deepest: s.top + SLOPE.ledge - SLOPE.over, night: true });
    s.trail = { leg: -1, to: null, dir: s.seaside, age: 0, looks: 0, dull: 0, counted: false, gather: 0 };
    s.swarm = { x: s.x, d: s.d + 5, rush: 0, face: s.seaside, food: false };
    s.meet = null;
    moment(s, events, "slope");
  },
  step(s, hand, dt, events) {
    const { trail, swarm } = s, lit = s.lamp >= LAMP.lit, foodX = at(s, -SLOPE.food);
    // The ledge ends a little beyond him: he goes round its edge before he sinks on.
    if (s.done) {
      const round = s.x * s.seaside > SLOPE.edge, edge = s.seaside > 0 ? "lo" : "hi", now = s[edge] * s.seaside;
      s.drift = round ? 0 : s.seaside * SLOPE.leave;
      // The way back closes behind him, whatever the hand does.
      s[edge] = at(s, Math.min(SLOPE.edge + .2, Math.max(now, s.x * s.seaside - .4) + SLOPE.leave * dt));
      if (round) s.deepest = Infinity;
      return;
    }
    if (s.meet) return meeting(s, dt, events);
    if (s.d - s.top < 3.5) return;
    // How often he lit it himself on the way to the fish.
    if (lit && s.lampOn && !trail.counted) { trail.counted = true; if (s.held) trail.looks++; events.push({ type: "glance", looks: trail.looks }); }
    if (!s.lampOn) trail.counted = false;
    // Presses too short to show anything do not count, here and in the meeting: whoever only taps would wait for ever.
    trail.dull = lit ? 0 : trail.dull + dt;
    // One who never lights it: Jin does, now and then.
    if (trail.dull > (trail.leg < 0 ? 15 : 12) && !s.looks || trail.dull > 26) { s.auto = 2.8; trail.helped = true; }
    if (trail.leg < 0) {
      // The first look: they all go one way. Always far enough to be a way to go.
      if (lit) {
        const out = s.x * s.seaside;
        trail.leg = 0;
        trail.to = at(s, out > 1 ? out - 3.7 : Math.min(SLOPE.open - .5, out + 4.6));
        events.push({ type: "rush" });
      }
    } else {
      trail.age += dt;
      const far = trail.to - s.x, near = Math.abs(far) < (lit ? SLOPE.lit : SLOPE.dark) || trail.age > SLOPE.found;
      if (trail.gather > 0) {
        trail.gather -= dt;
        if (trail.gather <= 0) { trail.leg = 1; trail.to = foodX; trail.age = 0; events.push({ type: "rush" }); }
      } else if (near && trail.leg === 0) { trail.gather = SLOPE.gather; events.push({ type: "spot", leg: 0 }); }
      else if (near && trail.leg === 1 && s.d > s.deepest - 1.6) {
        s.meet = { stage: "gather", t: 0, lit: 0, off: 0 };
        swarm.food = true;
        events.push({ type: "spot", leg: 1 });
      }
      if (trail.gather <= 0 && Math.abs(trail.to - s.x) > .2) trail.dir = facing(trail.to - s.x);
      const card = s.cards.amphipod;
      if (lit) seen(s, dt, events);
      if (s.lamp < .12 && card.dark < 1 && look(card, "dark", dt / SLOPE.dark1)) events.push({ type: "face", id: "amphipod", face: "dark" });
    }
    // Lost for a while: one word about the way.
    trail.astray = trail.leg < 0 || trail.gather > 0 || Math.abs(trail.to - s.x) < SLOPE.lit ? 0 : (trail.astray ?? 0) + dt;
    if (trail.astray > SLOPE.hint && !s.meet && !s.told.slopeHint) { s.told.slopeHint = true; events.push({ type: "help", kind: "slopeHint" }); }
    // Lost for long: the water itself goes that way.
    s.drift = trail.leg >= 0 && trail.age > SLOPE.help && !s.meet ? trail.dir * SLOPE.carry : 0;
    if (s.drift) trail.helped = true;
    const going = trail.leg >= 0 && trail.gather <= 0;
    swarm.rush = going ? 1 : 0;
    swarm.face = trail.dir;
    const to = s.meet ? foodX : trail.gather > 0 ? trail.to : s.x + (going ? trail.dir * .5 : 0);
    swarm.x += (to - swarm.x) * ease(s.meet ? 1.2 : 2.4, dt);
    swarm.d += (Math.min(s.ledge - .55, s.d + 2.5) - swarm.d) * ease(2.4, dt);
  },
};

// The bodies of the small ones, in the lamp.
function seen(s, dt, events) {
  const card = s.cards.amphipod;
  if (card.body < 1 && look(card, "body", dt / .9)) { events.push({ type: "face", id: "amphipod", face: "body" }); moment(s, events, "amphipods"); }
}
// The meeting. It is the quietest place of the dive.
function meeting(s, dt, events) {
  const { meet, swarm, trail } = s, lit = s.lamp > .4, side = s.seaside, foodX = at(s, -SLOPE.food), card = s.cards.snailfish;
  meet.t += dt;
  meet.lit += lit ? dt : 0;
  meet.off = lit ? 0 : meet.off + dt;
  s.drift = 0;
  const next = stage => { Object.assign(meet, { stage, t: 0, lit: 0, off: 0 }); events.push({ type: "meet", stage }); };
  // Nobody waits in the dark for ever: he lights the lamp himself.
  const jin = (after, long) => { if (meet.off > after && !s.auto) { s.auto = long; trail.helped = true; } };
  swarm.rush = 0;
  swarm.x += (foodX - swarm.x) * ease(1.6, dt);
  swarm.d += (s.ledge - .55 - swarm.d) * ease(2, dt);
  const window = { x: s.x + side * 3.86, d: s.d - .16 };
  if (meet.stage === "gather" || meet.stage === "pink") { if (lit) seen(s, dt, events); }
  if (meet.stage === "gather") {
    jin(8, 3.2);
    if (meet.lit > .9) {
      // Found by himself: neither Jin's lamp nor the water has helped.
      if (trail.looks <= 2 && trail.looks > 0 && !trail.helped) { s.feats.two = true; events.push({ type: "feat", id: "two" }); }
      s.hover = true;
      s.park = foodX + side * .35;
      s.nose = side;
      s.fade = MEET.fade;
      // It waits where the light ends.
      s.fish = { x: s.park + side * 4.5, d: s.d + 2.5, k: 0, near: 0, face: -side, gone: 0 };
      meet.from = { ...s.fish };
      next("pink");
    }
    return;
  }
  const { fish } = s;
  if (meet.stage === "pink") {
    jin(4.5, 3);
    fish.x = meet.from.x - side * .55 * smooth(meet.lit / MEET.pink);
    if (meet.lit > .8) moment(s, events, "pink");
    if (meet.lit > MEET.pink) { meet.from = { x: fish.x, d: fish.d }; next("come"); }
  } else if (meet.stage === "come") {
    jin(4.5, 4);
    // A slow bow: first along under him, then up to the window.
    const k = fish.k = smooth(meet.lit / MEET.come), low = { x: s.x + side * 2.5, d: s.d + 2.9 }, a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k;
    fish.x = a * meet.from.x + b * low.x + c * window.x;
    fish.d = a * meet.from.d + b * low.d + c * window.d;
    fish.near = smooth((k - .75) / .25);
    if (k >= 1) next("face");
  } else if (meet.stage === "face") {
    jin(4.5, 4);
    fish.near = 1;
    fish.x += (window.x - fish.x) * ease(2, dt);
    fish.d += (window.d - fish.d) * ease(2, dt);
    if (lit && card.body < 1 && look(card, "body", dt / .9)) { events.push({ type: "face", id: "snailfish", face: "body" }); moment(s, events, "snailfish"); }
    // He puts it out, or the one who plays does.
    if (meet.lit > MEET.face || meet.lit > MEET.own && !s.lampOn) { s.bar = true; next("dark"); }
  } else if (meet.stage === "dark") {
    if (meet.t > 1.6) moment(s, events, "there");
    meet.stir ??= 0;
    const tail = MEET.tails[meet.stir];
    if (tail && meet.t > tail[0]) { meet.stir++; events.push({ type: "tail", push: tail[1] * side }); }
    if (meet.t > 2.6 && card.dark < 1 && look(card, "dark", dt / 2.4)) events.push({ type: "face", id: "snailfish", face: "dark" });
    fish.gone = smooth((meet.t - 2) / 4) * .12;
    if (meet.t > MEET.dark) { s.bar = false; fish.face = side; next("after"); }
  } else if (meet.stage === "after") {
    // It turns and goes its way; whoever lights the lamp now sees it go.
    const k = clamp(meet.t / MEET.after);
    fish.near = Math.max(0, fish.near - dt);
    fish.gone = .12 + .88 * k;
    fish.x += side * dt * MEET.away * smooth(meet.t / 2);
    fish.d += dt * .2 * smooth(meet.t / 2);
    if (k >= 1) {
      Object.assign(s, { meet: null, hover: false, park: undefined, nose: undefined, fade: undefined });
      s.fish = null;
      finish(s, 5);
      moment(s, events, "afterMeet");
    }
  }
}
