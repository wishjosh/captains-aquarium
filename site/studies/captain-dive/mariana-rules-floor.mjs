// The floor of the trench: fine pale mud, two who live on it, and one plastic bag. It is lit first, to see that nobody lives on it,
// and drawn into the basket slowly. A slow pull is followed; a sudden one stirs the mud, and everything waits until it has settled.
import { LAMP, clamp, ease, look, moment, reachOf, smooth } from "./mariana-rules-kit.mjs?v=kid66";

export const FLOOR = Object.freeze({
  over: 3.0,             // how high over the mud the submersible hangs
  back: 3.4, bag: 9.6,   // how far he may go the other way, and where the bag lies
  things: [["xeno", -2.7], ["holothurian", 3.2], ["xeno", 4.9]], // the basket stands at 6.7: nobody lives under it
  walk: .045,            // the sea cucumber walks away from there, toward where he came from
  grip: [.9, .42],       // where its handles lie, from its middle toward him, and over the mud
  near: 3.6,             // so near to the bag its folds can be looked through
  look: 2.0,             // seconds of light for that
  park: 3.3, arm: 1.3,  // where he stops before it, and the seconds the arm takes to unfold
  basket: [.42, 2.0],    // the mouth of the basket, from the submersible
  help: 18, carry: .55,
});
export const PULL = Object.freeze({
  slow: .42, free: .80,  // units a second the bag comes: out of the mud, and then through the water
  sudden: 3.1,           // a finger faster than this stirs the mud
  peel: 1.2,             // so far until it is out of it
  settle: 3.4, wait: .4, // seconds until the cloud has settled, and the thickness at which the bag can be held again
  near: .42,
  help: [14, 26],        // a word, and then the robot does it
});

export const floor = {
  enter(s, events) {
    const side = s.seaside ?? 1, x0 = s.x;
    if (s.mud === undefined) s.mud = s.d + FLOOR.over;
    s.deepest = s.d;
    const ends = [x0 - side * FLOOR.back, x0 + side * (FLOOR.bag - FLOOR.park)].sort((a, b) => a - b);
    Object.assign(s, { lo: ends[0], hi: ends[1], night: true, drift: 0 });
    s.things = FLOOR.things.map(([id, x], i) => ({ id, x: x0 + side * x, d: s.mud, i }));
    const x = x0 + side * FLOOR.bag;
    s.bag = { x, gx: x - side * FLOOR.grip[0], gd: s.mud - FLOOR.grip[1], seen: 0, clear: false, arm: 0, lift: 0, cloud: 0, pull: null, still: 0, packed: false, looked: false };
    s.step.dull = 0;
    s.step.idle = 0;
    moment(s, events, "floor");
  },
  step(s, hand, dt, events) {
    const { bag, step } = s, side = s.seaside ?? 1, lit = s.lamp >= LAMP.lit, reach = reachOf(s.lamp);
    bag.cloud = Math.max(0, bag.cloud - dt / PULL.settle);
    step.dull = lit ? 0 : step.dull + dt; // a press too short to show anything does not count
    step.idle += dt;
    for (const it of s.things) {
      const far = Math.hypot(it.x - s.x, it.d - s.d - LAMP.below), card = s.cards[it.id];
      if (it.id === "holothurian" && !(it.rests = (it.x - s.things[0].x) * side < 1.8)) it.x -= side * dt * FLOOR.walk;
      if (lit && far < reach - .4 && card.body < 1 && look(card, "body", dt / .75)) { events.push({ type: "face", id: it.id, face: "body" }); step.idle = 0; }
      if (s.lamp < .12 && far < 4 && card.body >= 1 && card.dark < 1 && look(card, "dark", dt / 1.2)) events.push({ type: "face", id: it.id, face: "dark" });
    }
    if (bag.packed) {
      if (step.t - bag.packed > 4.6) step.leave = true;
      return;
    }
    const far = Math.abs(bag.x - s.x);
    if (!bag.clear) {
      // Lost, or no lamp: Jin lights it now and then, and the water carries him on.
      if (step.dull > (s.looks ? 22 : 12)) s.auto = far < FLOOR.near + .6 ? 3.4 : 2.4;
      s.drift = step.idle > FLOOR.help ? side * FLOOR.carry : 0;
      // And whoever goes the other way all the time finds the edge of the picture coming after him.
      if (s.drift) { const edge = side > 0 ? "lo" : "hi", to = s[edge] + side * FLOOR.carry * dt; if ((bag.x - side * FLOOR.park - to) * side > 0) s[edge] = to; }
      if (far < FLOOR.near && lit) {
        moment(s, events, "bag");
        step.idle = 0;
        s.drift = 0;
        bag.looked = true;
        bag.seen = Math.min(1, bag.seen + dt / FLOOR.look);
        if (bag.seen >= 1) {
          bag.clear = true;
          Object.assign(s, { hover: true, park: bag.x - side * FLOOR.park, nose: side });
          events.push({ type: "clear" });
          moment(s, events, "clear");
        }
      }
      return;
    }
    // Both hands are needed now: Jin keeps the lamp lit.
    s.auto = .6;
    bag.arm = Math.min(1, bag.arm + dt / FLOOR.arm);
    if (bag.arm >= 1) pulling(s, hand.grab, dt, events);
  },
};

function pulling(s, grab, dt, events) {
  const { bag } = s, side = s.seaside ?? 1, home = { x: s.x + side * FLOOR.basket[0], d: s.d + FLOOR.basket[1] };
  let lead = null;
  if (grab) {
    const point = { x: grab.x, d: -grab.y };
    if (bag.pull?.id !== grab.id) bag.pull = { id: grab.id, from: point, last: point, bag: { x: bag.gx, d: bag.gd }, speed: 0 };
    const { pull } = bag;
    pull.speed += (Math.hypot(point.x - pull.last.x, point.d - pull.last.d) / dt - pull.speed) * ease(14, dt);
    pull.last = point;
    if (pull.speed > PULL.sudden && bag.cloud < .3 && bag.gd > s.mud - 1.9) {
      bag.cloud = 1;
      bag.pull = { id: grab.id, from: point, last: point, bag: { x: bag.gx, d: bag.gd }, speed: 0 };
      bag.puffs = (bag.puffs ?? 0) + 1;
      events.push({ type: "puff" });
    }
    // While the cloud stands, the finger pulls nothing; afterwards it goes on from where it is.
    if (bag.cloud > PULL.wait) Object.assign(bag.pull, { from: point, bag: { x: bag.gx, d: bag.gd } });
    else lead = { x: bag.pull.bag.x + point.x - bag.pull.from.x, d: bag.pull.bag.d + point.d - bag.pull.from.d };
  } else bag.pull = null;
  bag.still += dt;
  if (bag.still > PULL.help[0] && !bag.asked) { bag.asked = true; events.push({ type: "help", kind: "pull" }); }
  // Nobody pulls: the robot does it, as slowly as it should be done.
  if (bag.still > PULL.help[1] && !grab) lead = home;
  if (lead && bag.cloud <= PULL.wait) {
    const dx = lead.x - bag.gx, dd = Math.min(s.mud - .35, lead.d) - bag.gd, far = Math.hypot(dx, dd), out = bag.lift < 1;
    const by = Math.min(far, dt * (out ? PULL.slow : PULL.free) * clamp(far / .35));
    if (far > .01) {
      bag.gx += dx / far * by;
      bag.gd += dd / far * by;
      bag.lift = Math.min(1, bag.lift + by / PULL.peel);
      if (grab && by > dt * .1) bag.still = Math.min(bag.still, PULL.help[0] - 6);
    }
    bag.speed = by / dt;
  } else bag.speed = 0;
  // Near the basket it goes in by itself.
  const to = Math.hypot(home.x - bag.gx, home.d - bag.gd);
  if (to < PULL.near + .5 && bag.lift >= 1) { const k = ease(2.2, dt); bag.gx += (home.x - bag.gx) * k; bag.gd += (home.d - bag.gd) * k; }
  if (to < .16 && bag.lift >= 1) {
    bag.packed = s.step.t;
    Object.assign(s, { hover: false, park: undefined, nose: undefined });
    events.push({ type: "packed" });
    moment(s, events, "packed");
  }
}
export const cloudOf = bag => smooth(bag.cloud);
