// April, evening: a look at the nest that was marked. Two small trails go by it; each leads to the one who left it. Then back to the water, round the nest,
// where the waves take his own footprints away.
import { shoreStage } from "./ningaloo-shore-stage.mjs?v=kid70";
import { reader } from "./ningaloo-shore-read.mjs?v=kid70";
import { stake } from "./ningaloo-shore-props.mjs?v=kid70";
import { loadNingalooLife } from "./ningaloo-life.mjs?v=kid70";
import { company } from "./ningaloo-shore-company.mjs?v=kid70";
import { height, SHORE, wash } from "./ningaloo-shore.mjs?v=kid70";
import { atWater, HELP, helpAt, HOLE, JOEY, SAY, START, visitors } from "./ningaloo-shore-nestcheck-rules.mjs?v=kid70";

/** `nest` { x, z } as `tracks` gave it. onDone({ read: ["crab", "feet"] }). `onMoment(id, result)`: "start", "crab", "feet", "water" (with the result). */
export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, onMoment, nest = { x: 12, z: 8 }, people = true } = {}) {
  const trails = visitors(nest), both = [trails.crab, trails.feet], steps = [], read = [], hole = { x: nest.x + HOLE.x, z: HOLE.z }, stands = { x: nest.x + JOEY.x, z: JOEY.z };
  const stage = await shoreStage(host, { name: "둥지 살피기", reduced, audio, onLeave, onMoment, light: "evening", x: nest.x, field: { west: nest.x - 6.5, east: nest.x + 6.5, south: 12.6 }, start: { x: nest.x + START.x, z: START.z, heading: 0 }, ahead: 3.4,
    things: [{ x: nest.x, z: nest.z, rx: 1.75, rz: 1.2, nest: true }, { x: hole.x, z: hole.z, r: .25 }] });
  const { shore, sand, captain, sound } = stage;
  // Both trails and the water stay in the picture all the time.
  Object.assign(stage.focus, { x: nest.x, z: 4.4, k: 1 });
  // A month of wind has smoothed the heap. The trails are new.
  sand.nest({ x: nest.x, z: nest.z, turn: .1 }, 1, { x: nest.x - 1, z: nest.z - .4 }, .8);
  sand.hole(hole.x, hole.z, .2, 4);
  sand.steps(trails.crab.legs[0].way);
  for (const m of trails.feet.marks) sand.print(m.x + Math.cos(m.turn) * .15 * m.side, m.z + Math.sin(m.turn) * .15 * m.side, m.turn, m.side, .075, .92);
  // How each trail gives under the finger, and how it sounds.
  trails.crab.press = (s, m) => { s.light(m.x, m.z, .34, .95); s.dent(m.x, m.z, .09, .09, 0, .03); };
  trails.crab.speak = (a, m) => { a.crunch(m.side * .4, .42); };
  trails.feet.press = (s, m) => { const x = m.x + Math.cos(m.turn) * .15 * m.side, z = m.z + Math.sin(m.turn) * .15 * m.side; s.light(x, z, .36, .95); s.print(x, z, m.turn, m.side, .03, .92); };
  trails.feet.speak = (a, m) => { a.crunch(m.side * .5, .8); };
  const mark = stake(), [make, friends] = await Promise.all([loadNingalooLife(["crab"]), company(stage, people ? [{ who: "joey", x: stands.x, z: stands.z, face: Math.PI * .86, state: "look" }] : [])]);
  if (stage.closed) return { close: stage.close, get state() { return { phase: "closed" }; } };
  mark.position.set(nest.x + .95, height(nest.x + .95, nest.z + .95), nest.z + .95);
  mark.userData.lift(-.12);
  const one = make("crab", { size: .56, hole: false, beside: .8 });
  one.position.set(hole.x, height(hole.x, hole.z) + .02, hole.z);
  stage.scene.add(mark, one);
  const joey = friends.get("joey");
  let phase = "read", stuck = 0, helped = 0, peek = 0, hide = 1, done = false;
  const marks = reader(stage, both, { lines: false,
    onMet() { stuck = Math.max(0, stuck - HELP.met); },
    onFollowed(t) {
      read.push(t.id);
      helped = 0; stuck = 0;
      steps.push(["read", t.id, +stage.time.toFixed(1)]);
      sound.chime(read.length + 1);
      stage.hint(null);
      stage.say(SAY[t.id]);
      if (t.id === "crab") peek = 5.2;
      else if (joey) { joey.state = "wave"; stage.wait(1.8).then(() => { joey.state = "stand"; }); }
      next(t.id).catch(() => {});
    },
  });
  async function next(id) {
    await stage.wait(2.4);
    await stage.moment(id);
    if (stage.closed || read.length < 2 || phase !== "read") return;
    phase = "back";
    stage.say(SAY.back);
    const side = captain.x < nest.x ? -1 : 1, { width: w, height: h } = shore.size;
    stage.hint(() => ({ x: w * .5 + side * 30, y: h * .82 }), () => ({ x: w * .5 + side * 44, y: h * .82 - 64 }));
  }
  function help(dt) {
    if (done || marks.tracing || stage.talking) return;
    stuck += dt * (stage.walking ? HELP.walking : 1);
    const now = helpAt(stuck), left = both.find(t => !t.followed);
    if (now <= helped || (phase === "read" && !left)) return;
    helped = now;
    if (phase === "back") { stage.say(now > 1 ? SAY.round : SAY.back); return; }
    stage.say(SAY.clue[left.id === "crab" ? 0 : 1]);
    stage.hint(() => marks.alongFirst(left, .08), () => marks.alongFirst(left, .9));
  }
  async function water() {
    if (done) return;
    done = true;
    stage.hint(null);
    stage.say(SAY.wash);
    steps.push(["water", "", +stage.time.toFixed(1)]);
    // Until a wave has been over the last of his steps.
    const from = { x: captain.x, z: captain.z };
    for (let t = 0; t < 9 && !(wash(from.x, stage.tide) > from.z - .15 && t > 1.6); t += .1) await stage.wait(.1);
    await stage.wait(1.3);
    sound.warm();
    await stage.wait(1.2);
    const result = { read: [...read] };
    await stage.moment("water", result);
    if (stage.closed) return;
    stage.close();
    onDone?.(result);
  }
  stage.play({
    get held() { return done; },
    take(p) { if (phase !== "read") return null; const held = marks.take(p); if (held) stage.lead = null; return held; },
    walks() { stage.lead = null; },
    frame(dt) {
      friends.frame(dt);
      marks.frame(dt);
      peek = Math.max(0, peek - dt);
      // It comes up, looks about, and goes down again when he is close.
      const close = Math.hypot(captain.x - hole.x, captain.z - hole.z) < 1.3;
      hide += ((peek > 0 && !close ? 0 : 1) - hide) * (1 - Math.exp(-4.5 * dt));
      one.userData.update(dt, { hide, walk: peek > 0 && hide > .05 ? .8 : 0, bold: hide < .1 ? .4 + .4 * Math.sin(stage.time * 2.4) : 0 });
      one.visible = hide < .985;
      // On a low screen the picture goes up to the water with him.
      if (phase === "back" && shore.size.halfZ < 9) { stage.focus.free = 1; stage.focus.z += (Math.max(1.6, Math.min(4.7, captain.z + .8)) - stage.focus.z) * (1 - Math.exp(-3 * dt)); }
      if (phase === "back" && atWater(captain.z)) water().catch(() => {});
      if (done) stage.lead = { x: captain.x, z: Math.min(captain.z, SHORE.wash + .3), near: .2, fast: .5 };
      help(dt);
    },
    close() { marks.close(); },
  });
  stage.moment("start").then(() => {
    if (stage.closed) return;
    stage.say(SAY.seek);
    if (!again) stage.hint(() => { const t = both.find(o => !o.followed); return t && marks.alongFirst(t, .08); }, () => { const t = both.find(o => !o.followed); return t && marks.alongFirst(t, .9); });
  });
  return { close: stage.close, get state() { return { phase, stuck, helped, read: [...read], steps, done, peek, captain: { ...captain }, trails, stage, marks, shore, nest }; } };
}
