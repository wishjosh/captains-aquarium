// March, before dawn: somewhere in the dark a turtle throws sand. Then it is day, and what is written on the beach can be read: by a finger along each
// track, a foot drawn over what has been read, and a marker for the one place where eggs lie.
import { shoreStage } from "./ningaloo-shore-stage.mjs?v=kid64";
import { reader } from "./ningaloo-shore-read.mjs?v=kid64";
import { stakeTray } from "./ningaloo-shore-tray.mjs?v=kid64";
import { company } from "./ningaloo-shore-company.mjs?v=kid64";
import { NEST, placeAt } from "./ningaloo-shore-tracks.mjs?v=kid64";
import { DARK, helpAt, listen, morningTracks, newDark, READ, READ_FOR, SAY, WRONG } from "./ningaloo1-tracks-rules.mjs?v=kid64";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// Where Joey may stand: between one track and the next.
const GAPS = [-8.4, 0, 8.35, 15.4];

/** onDone({ nest: { x, z }, read: [ids] }). `onMoment(id, result)` may return a promise: "dark", "day", "read" (the first one), "nest", "end" (with the result). */
export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, onMoment, salt = Math.floor(Math.random() * 997), people = true } = {}) {
  const { side, crawls } = morningTracks(salt), nest = crawls.find(c => c.nest), steps = [];
  const stage = await shoreStage(host, { name: "거북 자국 읽기", reduced, audio, onLeave, onMoment, light: "predawn", start: { x: 0, z: 5.7, heading: 0 }, things: [{ x: nest.nest.x, z: nest.nest.z, rx: 1.55, rz: 1.1, nest: true }] });
  const { shore, sand, captain, sound, seen, focus, ground } = stage;
  for (const c of crawls) sand.crawl(c);
  const friends = await company(stage, people ? [{ who: "volunteer", x: .75, z: 9, face: .3 }, { who: "joey", x: -1.05, z: 8.4, face: -.2 }] : []);
  if (stage.closed) return { close: stage.close, get state() { return { phase: "closed" }; } };
  const joey = friends.get("joey"), { moment } = stage;
  let phase = "dark", dawn = 0, stuck = 0, helped = 0, finishing = false, found = 0, busy = true, stirred = false;
  const dark = newDark(), read = [];
  // Where the thrown sand comes down, seen for a moment in the dark at that side of the picture: for a phone without sound.
  const fling = () => {
    const far = Math.abs(nest.nest.x - captain.x), pan = clamp((nest.nest.x - captain.x) / 7, -1, 1), at = { x: captain.x + side * Math.min(far, shore.size.halfX - .5), y: .5, z: 7.6 };
    sound.fling(pan * .9, clamp(1.25 - far / 16, .25, 1));
    stage.shake(12);
    for (let i = 0; i < 3; i++) marks.grains.throw({ x: at.x, y: .3 + .25 * i, z: at.z - .3 * i }, { n: 7, out: 1.1, up: 3.1, life: 1, fall: 7, spread: .5, scale: 1.7 });
  };

  const marks = reader(stage, crawls, {
    onMet() { stuck = 0; helped = 0; },
    onFollowed(c) {
      read.push(c.id);
      stuck = 0; helped = 0;
      sound.chime(read.length - 1);
      stage.say(SAY.line);
      stage.hint(() => marks.across(c, 0), () => marks.across(c, 1));
      steps.push(["read", c.id, +stage.time.toFixed(1)]);
    },
    onLined(c) {
      stuck = 0; helped = 0;
      sound.tap();
      stage.hint(null);
      steps.push(["lined", c.id, +stage.time.toFixed(1)]);
      stage.say(READ[c.shape], asked ? READ_FOR * 2 : Infinity);
      after(c).catch(() => {});
    },
  });
  // What a track means has its time. The marker comes after the first one, and with it, once, what is looked for.
  let latest = null, told = false, asked = false;
  async function after(c) {
    latest = c;
    await stage.wait(READ_FOR);
    // Another has been read since: what that one means has its time now.
    if (latest !== c) return;
    if (!tray.set) {
      if (!told) { told = true; await moment("read"); if (stage.closed) return; }
      tray.show();
      if (!asked && stage.line === READ[c.shape]) {
        asked = true;
        stage.say(SAY.seek);
        if (!again) stage.hint(() => tray.from(), () => { const p = tray.from(); return p && { x: p.x, y: p.y - 150 }; });
      }
    }
    ending();
  }
  // After the nest: what is left may be read or left alone.
  function ending() {
    if (!tray.set || finishing || found < 2) return;
    if (crawls.every(c => c.lined)) { stage.say(SAY.all, 3); finish(1.8); }
    else { if (stage.line === "" || crawls.filter(c => c.lined).length < 2) stage.say(SAY.more, 5); done.hidden = false; }
  }
  const tray = stakeTray(stage, { label: SAY.tray, onDrop(at) {
    const { what } = placeAt(crawls, at);
    stage.hint(null);
    steps.push(["stake", what, +stage.time.toFixed(1)]);
    if (what !== "nest") {
      stage.say(WRONG[what], 6);
      stuck = Math.max(0, stuck - 6);
      // A look at the shape of that place again.
      if (what !== "sand") { Object.assign(look, { x: at.x, z: at.z, left: 1.6 }); sand.light(at.x, at.z, 1, .35); }
      return false;
    }
    phase = "nest";
    stage.say(null);
    plant().catch(() => {});
    return true;
  } });
  const look = { x: 0, z: 0, left: 0 };
  async function plant() {
    const { x, z } = nest.nest;
    // He goes to the side of the heap and sets it in beside the eggs, not over them.
    const from = captain.x < x ? -1 : 1;
    stage.lead = { x: x + from * (NEST.rx + .55), z: z - .1, near: .25, fast: .9, face: from < 0 ? Math.PI / 2 : -Math.PI / 2 };
    Object.assign(look, { x, z: z - .6, left: 99 });
    for (let t = 0; t < 1.8 && Math.hypot(captain.x - stage.lead?.x, captain.z - stage.lead?.z) > .4; t += .1) await stage.wait(.1);
    tray.plant(x + from * .95, z + .95);
    stage.act = { clip: "pick", time: .55, weight: .9 };
    await stage.wait(.42);
    stage.act = null;
    sand.light(x, z, 1.9, .8);
    sound.warm();
    stage.say(SAY.found);
    found = 1;
    if (joey) joey.camera = 1;
    steps.push(["nest", "", +stage.time.toFixed(1)]);
    await stage.wait(1.7);
    await moment("nest");
    if (stage.closed) return;
    if (joey) joey.camera = 0;
    stage.lead = null;
    look.left = 0;
    found = 2;
    phase = "read";
    if (!nest.lined && !nest.followed) stage.say(SAY.more, 5);
    ending();
  }
  const done = stage.el("button", "key shore-done", stage.over);
  done.type = "button";
  done.textContent = SAY.done;
  done.hidden = true;
  done.addEventListener("click", () => finish(0));
  async function finish(pause) {
    if (finishing) return;
    finishing = true;
    done.hidden = true;
    await stage.wait(pause);
    const result = { nest: { x: nest.nest.x, z: nest.nest.z }, read: [...read] };
    await moment("end", result);
    if (stage.closed) return;
    stage.close();
    onDone?.(result);
  }

  async function begin() {
    await moment("dark");
    if (stage.closed) return;
    busy = false;
    stage.say(SAY.dark);
  }
  async function day() {
    phase = "dawn";
    stage.say(SAY.day, 4);
    ground.field = {  west: -16.5, east: 16.5 };
    // She is done and goes back down the beach while it grows light: heard, not seen.
    for (let i = 0; i < 5; i++) { sound.crawl(side * .9, .5 - .09 * i); await stage.wait(1.05); }
    await moment("day");
    if (stage.closed) return;
    phase = "read";
    stage.say(SAY.read);
    if (!again) stage.hint(() => { const c = nearest(); return c && !c.followed ? marks.alongFirst(c, .1) : null; }, () => { const c = nearest(); return c && marks.alongFirst(c, .72); });
  }
  const nearest = () => crawls.filter(c => !c.followed && Math.abs(c.x - captain.x) < 5.6).sort((a, b) => Math.abs(a.x - captain.x) - Math.abs(b.x - captain.x))[0] ?? null;

  function help(dt) {
    if (busy || stage.talking || phase !== "read" || tray.set || finishing) return;
    if (!marks.tracing && !tray.held) stuck += dt;
    const now = helpAt(stuck);
    if (now <= helped) return;
    helped = now;
    if (!read.length) { stage.say(SAY.read); stage.hint(() => { const c = nearest(); return c ? marks.alongFirst(c, .1) : toward(0); }, () => { const c = nearest(); return c ? marks.alongFirst(c, .72) : toward(1); }); return; }
    if (now === 1) { stage.say(SAY.clue); return; }
    tray.show();
    const near = () => Math.abs(captain.x - nest.nest.x) < 4;
    stage.say(near() ? SAY.there : SAY.where[side > 0 ? 1 : 0]);
    stage.hint(() => near() ? tray.from() : toward(0), () => near() ? shore.project({ x: nest.nest.x, y: .1, z: nest.nest.z }) : toward(1));
  }
  // A thumb drawn sideways on the pad, towards the side the sound came from.
  const toward = k => ({ x: shore.size.width * (.5 + side * (k ? .24 : 0)), y: shore.size.height * .74 });

  Object.assign(seen, { gloom: 1, reach: 2.5 });
  shore.uniforms.shadow.value = 4.4;
  ground.field = { west: -3.2, east: 3.2 };
  stage.play({
    get held() { return phase === "nest" || finishing; },
    take(p, target) {
      if (finishing || phase !== "read") return null;
      const held = tray.take(p, target) ?? marks.take(p);
      if (held) stage.lead = null;
      return held;
    },
    walks() { stage.lead = null; if (look.left < 9) look.left = 0; },
    frame(dt, time) {
      friends.frame(dt);
      marks.frame(dt);
      tray.frame(dt);
      if (phase === "dark" && !busy) {
        const what = listen(dark, dt, captain.speed > .3);
        if (what === "fling") fling();
        if (what === "day") day().catch(() => {});
        if (captain.speed > .3 && !stirred && dark.time > 2) { stirred = true; stage.say(SAY.stir); }
      } else if (dawn < 1 && phase !== "dark") {
        dawn = Math.min(1, dawn + dt / 6.4);
        shore.light("predawn", "morning", smooth(dawn));
        seen.gloom = 1 - smooth(dawn * 1.5);
        seen.reach = 2.5 + 9 * dawn;
      }
      // The shade of the dune lies on the upper beach and draws back slowly as the sun climbs.
      if (phase === "read") shore.uniforms.shadow.value = Math.max(0, shore.uniforms.shadow.value - dt * (tray.set ? 1.2 : .022));
      // The picture leans to the track he is beside, or to a place worth another look.
      const c = marks.tracing ?? crawls.find(one => Math.abs(one.x - captain.x) < 3.2);
      look.left = Math.max(0, look.left - dt);
      const k = look.left > 0 ? .8 : c && phase === "read" ? .72 : 0;
      if (look.left > 0) Object.assign(focus, { x: look.x, z: look.z - 2.2 }); else if (c) Object.assign(focus, { x: c.x, z: Math.max(2.4, captain.z - 2.6) });
      focus.k += (k - focus.k) * (1 - Math.exp(-3 * dt));
      // Joey goes along behind the beach, never over the tracks.
      if (joey && !joey.goal && phase === "read" && Math.abs(joey.x - captain.x) > 5) { const gap = GAPS.map(x => x * side).sort((a, b) => Math.abs(a - captain.x) - Math.abs(b - captain.x))[0]; if (Math.abs(gap - joey.x) > .5) joey.go(gap, 9.9); }
      help(dt);
      void time;
    },
    close() { marks.close(); },
  });
  begin().catch(() => {});
  void DARK;
  return { close: stage.close, get state() { return { phase, busy, dawn, stuck, helped, side, read: [...read], lined: crawls.filter(c => c.lined).map(c => c.id), steps, tray: tray.shown, set: !!tray.set, finishing, dark: { ...dark }, captain: { ...captain }, crawls, stage, marks, shore }; } };
}
