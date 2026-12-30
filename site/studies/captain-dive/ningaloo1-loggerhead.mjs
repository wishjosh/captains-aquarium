// The same beach on another morning: five tracks, and one of them was left by another kind of turtle. The finger feels it: a green turtle's marks
// come both at once, a loggerhead's left and right in turn.
import { shoreStage } from "./ningaloo-shore-stage.mjs?v=kid64";
import { reader } from "./ningaloo-shore-read.mjs?v=kid64";
import { stakeTray } from "./ningaloo-shore-tray.mjs?v=kid64";
import { company } from "./ningaloo-shore-company.mjs?v=kid64";
import { nearestMark } from "./ningaloo-shore-tracks.mjs?v=kid64";
import { helpAt, mixedTracks, SAY } from "./ningaloo1-loggerhead-rules.mjs?v=kid64";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

/** onDone({ found: true, read, tries }). `onMoment(id, result)`: "start", "found", "end" (with the result). */
export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, onMoment, salt = Math.floor(Math.random() * 997), people = true } = {}) {
  const { crawls, other } = mixedTracks(salt), odd = crawls[other], steps = [], read = [], tried = [];
  const stage = await shoreStage(host, { name: "붉은바다거북 자국 찾기", reduced, audio, onLeave, onMoment, light: "morning", start: { x: 2.9, z: 5.9, heading: -.5 }, things: crawls.filter(c => c.nest).map(c => ({ x: c.nest.x, z: c.nest.z, rx: 1.55, rz: 1.1 })) });
  const { shore, sand, captain, sound, focus } = stage;
  for (const c of crawls) sand.crawl(c);
  const friends = await company(stage, people ? [{ who: "joey", x: 3.15, z: 9.9, face: -.2 }] : []);
  if (stage.closed) return { close: stage.close, get state() { return { phase: "closed" }; } };
  const joey = friends.get("joey"), look = { x: 0, z: 0, left: 0 };
  let phase = "read", stuck = 0, helped = 0;
  const marks = reader(stage, crawls, { lines: false,
    onMet() { stuck = Math.max(0, stuck - .4); },
    onFollowed(c) { read.push(c.id); stuck = 0; helped = 0; sound.chime(read.length - 1); stage.hint(null); steps.push(["read", c.kind, +stage.time.toFixed(1)]); },
  });
  const tray = stakeTray(stage, { label: SAY.tray, onDrop(at) {
    const near = crawls.map(c => ({ c, ...nearestMark(c, at) })).sort((a, b) => a.far - b.far)[0];
    stage.hint(null);
    // The turned sand of a nest belongs to its track too.
    const c = near.far < 1.25 ? near.c : crawls.find(one => one.nest && Math.hypot(one.nest.x - at.x, one.nest.z - at.z) < 1.9);
    steps.push(["stake", c?.kind ?? "sand", +stage.time.toFixed(1)]);
    if (c !== odd) {
      stage.say(c ? SAY.pair : SAY.sand, 6);
      if (c) { tried.push(c.id); Object.assign(look, { x: at.x, z: at.z, left: 1.5 }); rows(c, near.mark, 4); }
      return false;
    }
    phase = "found";
    found(at, near.mark).catch(() => {});
    return true;
  } });
  // Some rows light up again, one after another, as the flippers set them.
  async function rows(c, from, n) {
    const leg = c.legs[from.leg].marks, i = leg.indexOf(from), list = leg.slice(clamp(i - (n >> 1), 0, Math.max(0, leg.length - n))).slice(0, n);
    for (const m of list) { if (stage.closed) return; sand.light(m.x, m.z, c.gait.half * 1.02, .95); sound.crunch(m.side * .7, 1.1); if (c.gait.pair) sound.crunch(-.7, .9); await stage.wait(c.gait.pair ? .34 : .26); }
  }
  async function found(at, mark) {
    const out = captain.x < at.x ? -1 : 1;
    stage.lead = { x: at.x + out * 1.15, z: at.z, near: .25, fast: .9, face: out < 0 ? Math.PI / 2 : -Math.PI / 2 };
    Object.assign(look, { x: odd.x, z: at.z - .4, left: 99 });
    for (let t = 0; t < 1.6 && Math.hypot(captain.x - stage.lead.x, captain.z - stage.lead.z) > .4; t += .1) await stage.wait(.1);
    tray.plant(at.x + out * .5, at.z + .1);
    stage.act = { clip: "pick", time: .55, weight: .9 };
    await stage.wait(.42);
    stage.act = null;
    if (joey) joey.camera = 1;
    stage.say(SAY.found);
    await rows(odd, mark, 9);
    sound.warm();
    await stage.wait(1.6);
    if (joey) joey.camera = 0;
    await stage.moment("found");
    if (stage.closed) return;
    const result = { found: true, read: [...read], tries: tried.length };
    await stage.moment("end", result);
    if (stage.closed) return;
    stage.close();
    onDone?.(result);
  }
  const nearest = () => crawls.filter(c => !c.followed && Math.abs(c.x - captain.x) < 5.6).sort((a, b) => Math.abs(a.x - captain.x) - Math.abs(b.x - captain.x))[0] ?? null;
  const toward = (side, k) => ({ x: shore.size.width * (.5 + side * (k ? .24 : 0)), y: shore.size.height * .74 });
  function help(dt) {
    if (phase !== "read" || stage.talking) return;
    if (!marks.tracing && !tray.held) stuck += dt;
    const now = helpAt(stuck);
    if (now <= helped) return;
    helped = now;
    if (now === 1) { stage.say(SAY.clue); stage.hint(() => { const c = nearest(); return c && marks.alongFirst(c, .1); }, () => { const c = nearest(); return c && marks.alongFirst(c, .72); }); return; }
    const side = Math.sign(odd.x - captain.x) || 1, near = () => Math.abs(odd.x - captain.x) < 3.6, m = odd.legs[1].marks[6];
    stage.say(near() ? SAY.there : SAY.way[side > 0 ? 1 : 0]);
    stage.hint(() => near() ? tray.from() : toward(side, 0), () => near() ? shore.project({ x: m.x, y: .1, z: m.z }) : toward(side, 1));
  }
  stage.play({
    get held() { return phase === "found"; },
    take(p, target) { if (phase !== "read") return null; const held = tray.take(p, target) ?? marks.take(p); if (held) stage.lead = null; return held; },
    walks() { stage.lead = null; if (look.left < 9) look.left = 0; },
    frame(dt) {
      friends.frame(dt);
      marks.frame(dt);
      tray.frame(dt);
      const c = marks.tracing ?? crawls.find(one => Math.abs(one.x - captain.x) < 2.8);
      look.left = Math.max(0, look.left - dt);
      const k = look.left > 0 ? .8 : c ? .72 : 0;
      if (look.left > 0) Object.assign(focus, { x: look.x, z: look.z - 2.2 }); else if (c) Object.assign(focus, { x: c.x, z: Math.max(2.4, captain.z - 2.6) });
      focus.k += (k - focus.k) * (1 - Math.exp(-3 * dt));
      if (joey && !joey.goal && Math.abs(joey.x - captain.x) > 5) { const gap = [-15.6, -9.45, -3.15, 3.15, 9.45, 15.6].sort((a, b) => Math.abs(a - captain.x) - Math.abs(b - captain.x))[0]; if (Math.abs(gap - joey.x) > .5) joey.go(gap, 9.9); }
      help(dt);
    },
    close() { marks.close(); },
  });
  stage.moment("start").then(() => {
    if (stage.closed) return;
    stage.say(SAY.seek);
    tray.show();
    if (!again) stage.hint(() => { const c = nearest(); return c && marks.alongFirst(c, .1); }, () => { const c = nearest(); return c && marks.alongFirst(c, .72); });
  });
  return { close: stage.close, get state() { return { phase, stuck, helped, other, read: [...read], tries: tried.length, steps, tray: tray.shown, set: !!tray.set, captain: { ...captain }, crawls, stage, marks, shore }; } };
}
