// Early May, at night: the sand of the nest moves. The young turtles go to the lamps of the camp; he covers them or puts them out, one after another,
// and finds the next by the way the young ones turn. When the last is dark they go down to the sea under the stars. Nobody touches them.
import { shoreStage, T, LOOK } from "./ningaloo-shore-stage.mjs?v=kid70";
import { loadNingalooLife } from "./ningaloo-life.mjs?v=kid70";
import { company } from "./ningaloo-shore-company.mjs?v=kid70";
import { bits } from "./yaeyama-hands-shapes.mjs?v=kid70";
import { height, wash } from "./ningaloo-shore.mjs?v=kid70";
import { bright, dropLamp, free, HATCH, helpAt, helpWith, LAMP, mindOf, newFlock, newLamps, pullLamp, SAY, shine, stepFlock, stepLamp } from "./ningaloo3-hatch-rules.mjs?v=kid70";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** `nest` { x, z } as `tracks` gave it. onDone({ lamps, seconds }). `onMoment(id)`: "stir", "first", "lamp" (each time one goes dark and others still burn),
 *  "lampJoey" (the one beside Joey went dark), "dark", "sea" (with the result). */
export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, onMoment, nest = { x: 12, z: 8 }, salt = Math.floor(Math.random() * 997), people = true } = {}) {
  const lamps = newLamps(nest, salt), flock = newFlock(nest, salt), steps = [], side = Math.sign(lamps[0].x - nest.x);
  const stage = await shoreStage(host, { name: "새끼거북이 가는 길", reduced, audio, onLeave, onMoment, light: "night", x: nest.x, field: { west: nest.x - 14, east: nest.x + 14 }, start: { x: nest.x - 2 * side, z: 7.2, heading: side * 1.2 }, ahead: 1.6,
    things: [{ x: nest.x, z: nest.z, rx: 1.2, rz: .8, nest: true }, ...lamps.map(l => ({ x: l.x, z: l.z, r: .3 * l.size }))] });
  const { shore, sand, captain, sound, focus, seen, scene } = stage;
  const [make, friends] = await Promise.all([loadNingalooLife(["hatchling", "lamp"]), company(stage, people ? [{ who: "joey", x: nest.x - 4.75 * side, z: 5.15, face: 2.1 * side }, { who: "volunteer", x: nest.x - 3.5 * side, z: 5.35, face: 2.2 * side }] : [])]);
  if (stage.closed) return { close: stage.close, get state() { return { phase: "closed" }; } };
  sand.nest({ x: nest.x, z: nest.z, turn: .1 }, 1, { x: nest.x - 1, z: nest.z - .4 }, 1);
  // Joey's own lamp has been left burning on the far side from the first of the camp's. Joey and the volunteer stand by him, off the way to the sea, and watch the young ones.
  const own = lamps.find(l => l.id === "friend"), joey = friends.get("joey"), eyes = { x: nest.x, z: nest.z };
  for (const one of friends.all ?? []) one.watch(eyes);
  const young = make("hatchling", { count: HATCH.count, length: HATCH.length }), nodes = lamps.map(l => { const node = make("lamp", { size: l.size }); node.position.set(l.x, height(l.x, l.z), l.z); node.rotation.y = l.x * 3; scene.add(node); return node; });
  scene.add(young);
  const warm = new T.PointLight(LOOK.lamp, 0, 7, 1.2), grains = bits(scene, LOOK.night.lit, 60, .04);
  scene.add(warm);

  let phase = "stir", time = 0, next = 0, stuck = 0, helped = 0, asked = 0, stars = 0, took = null, busy = true, count = { sand: 0, sea: 0, gone: 0, blocked: 0 }, trailAt = 0, patter = 0, began = 0;
  const left = () => lamps.filter(l => !l.out), reached = l => Math.hypot(captain.x - l.x, captain.z - l.z) < LAMP.reach;
  const lampAt = p => {
    let best = null, far = 66;
    for (const l of left()) { const a = shore.project({ x: l.x, y: height(l.x, l.z) + .95 * l.size, z: l.z }), d = Math.hypot(a.x - p.x, (a.y - p.y) * .8); if (d < far) { far = d; best = l; } }
    return best;
  };
  // He goes to the side of the lamp he comes from, as near as his arms need it.
  const far = l => Math.hypot(captain.x - l.x, captain.z - l.z), ARM = 1.12, beside = l => .3 * l.size + .5;
  const walkTo = l => { const dx = captain.x - l.x, dz = captain.z - l.z, d = Math.hypot(dx, dz) || 1, to = Math.min(d, beside(l)); stage.lead = { x: l.x + dx / d * to, z: l.z + dz / d * to, near: .1, fast: 1, face: Math.atan2(-dx, dz) }; };
  // Both hands on the rim of the shade: it hangs lower and closer the more the lamp is covered (ningaloo-life-lamp.mjs).
  let grip = null;
  const palms = { l: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 } };
  function rim() {
    const l = grip, turn = Math.atan2(captain.x - l.x, captain.z - l.z), wide = (.40 - .03 * l.cover) * l.size, y = height(l.x, l.z) + (1.25 - .54 * l.cover) * l.size;
    for (const [side, by] of [["l", -.85], ["r", .85]]) Object.assign(palms[side], { x: l.x + Math.sin(turn + by) * wide, y, z: l.z + Math.cos(turn + by) * wide });
    return palms;
  }
  const unsettled = l => !l.out && (Math.abs(l.want - l.cover) > .02 || l.lit < .98);
  const above = l => shore.project({ x: l.x, y: height(l.x, l.z) + 1.25 * l.size, z: l.z }), below = l => { const a = above(l); return { x: a.x, y: a.y + 62 }; };
  function takeLamp(l, p) {
    took = { l, moved: 0, press: true, since: stage.time };
    stage.still = reached(l);
    walkTo(l);
    void p;
    return {
      move(p2, dx, dy) {
        took.moved += Math.hypot(dx, dy);
        if (took.moved > LAMP.slip) { took.press = false; const was = l.want; pullLamp(l, dy); if (Math.abs(l.want - was) > .015) sound.cloth(l.want); }
      },
      drop() {
        const quick = took?.press && stage.time - took.since < .5;
        dropLamp(l);
        took = null;
        stage.still = false;
        // Only touched: he goes there, and the finger shows what can be done.
        if (quick) { stage.say(SAY.there); stage.hint(() => l.out ? null : above(l), () => below(l)); }
      },
    };
  }
  async function dark(l, how) {
    steps.push([how, l.id, +stage.time.toFixed(1)]);
    sound.lampOut();
    stage.shake(20);
    stage.hint(null);
    stuck = 0; helped = 0;
    if (!left().length) night().catch(() => {});
    else { stage.say(SAY.watch); await stage.moment("lamp"); }
    // Joey looks at it: that one was not the camp's.
    if (l !== own || !joey || stage.closed) return;
    joey.watch(own);
    stage.wait(3).then(() => joey.watch(eyes));
    await stage.moment("lampJoey");
  }
  async function night() {
    phase = "dark";
    stage.say(null);
    sound.warm();
    // He goes back to the nest and stands beside it, out of their way, unless he would rather walk himself.
    const by = captain.x < nest.x ? -1 : 1;
    await stage.wait(.7);
    if (!stage.walking) stage.lead = { x: nest.x + by * 3.2, z: 6.9, near: .3, fast: 1, face: -by * 1.1 };
    await stage.wait(1.5);
    await stage.moment("dark");
    if (stage.closed) return;
    phase = "run";
    began = stage.time;
    stage.say(SAY.dark, 6);
  }
  async function end() {
    phase = "end";
    steps.push(["sea", "", +stage.time.toFixed(1)]);
    stage.say(SAY.sea);
    sound.warm();
    await stage.wait(3.2);
    const result = { lamps: lamps.length, seconds: Math.round(stage.time) };
    await stage.moment("sea", result);
    if (stage.closed) return;
    stage.close();
    onDone?.(result);
  }
  function help(dt) {
    if (phase !== "lamps" || stage.talking) return;
    if (!took) stuck += dt * (stage.walking ? .6 : 1);
    const now = helpAt(stuck);
    if (now <= helped) return;
    helped = now;
    const sees = one => Math.abs(above(one).x - shore.size.width / 2) < shore.size.width / 2 - 14, { say, lamp: l } = helpWith(now, lamps, mindOf(flock), captain, sees), to = Math.sign(l.x - captain.x) || 1, seenIt = () => sees(l);
    if (say === "clue") { stage.say(SAY.clue); return; }
    stage.say(say === "there" ? SAY.there : SAY.way[to > 0 ? 1 : 0]);
    const pad = k => ({ x: shore.size.width * (.5 + to * (k ? .24 : 0)), y: shore.size.height * .74 });
    stage.hint(() => l.out ? null : seenIt() ? above(l) : pad(0), () => seenIt() ? below(l) : pad(1));
  }
  function emerge(dt) {
    next -= dt;
    const all = phase === "run" || phase === "end", most = all ? HATCH.count : HATCH.first;
    if (flock.freed >= most || next > 0 || phase === "stir" || phase === "dark") return;
    next = all ? .16 + .12 * Math.sin(flock.freed) ** 2 : .5;
    const one = free(flock);
    if (!one) return;
    grains.throw({ x: one.x, y: .12, z: one.z }, { n: 4, out: .7, up: 1.2, life: .5 });
    sound.patter(0, .8);
  }

  Object.assign(seen, { gloom: 0, reach: 9 });
  shore.uniforms.glint.value *= .7;
  const glint = shore.uniforms.glint.value;
  stage.play({
    take(p) { if (phase !== "lamps" || took) return null; const l = lampAt(p); return l ? takeLamp(l, p) : null; },
    walks() { stage.lead = null; },
    frame(dt, now) {
      time += dt;
      friends.frame(dt);
      grains.step(dt);
      if (phase === "stir" && !busy) {
        // The sand over the nest sinks and trembles.
        if (Math.random() < dt * 9) grains.throw({ x: nest.x + (Math.random() - .5) * 1.3, y: .1, z: nest.z + (Math.random() - .5) * .7 }, { n: 3, out: .3, up: .8, life: .5 });
        if ((next += dt) > .55 && next < 3) { next -= .55; sand.dent(nest.x + (Math.random() - .5) * .9, nest.z + (Math.random() - .5) * .4, .5, .36, 0, .06, { wet: .25 }); sound.patter((Math.random() - .5) * .4, 1); }
      }
      emerge(dt);
      count = stepFlock(flock, dt, lamps, captain, now);
      let n = 0;
      for (const h of flock.list) {
        if (h.state === "under" || h.state === "gone") continue;
        young.userData.place(n++, { x: h.x, y: (h.z > 0 ? height(h.x, h.z) + .015 : .03) + h.y, z: h.z, turn: Math.PI - h.turn, size: h.small, walk: h.state === "rise" ? .8 : clamp(h.pace / .3, 0, 1) * (1 - h.swim), swim: h.swim, look: h.look, pace: h.state === "rise" ? .25 : h.pace });
      }
      young.userData.count = n;
      young.visible = n > 0;
      young.userData.update(dt);
      // Their small trails, a few at a time.
      if ((trailAt += dt) > .26) {
        trailAt = 0;
        for (const h of flock.list) if (h.state === "sand" && h.pace > .16 && h.z > .4 && (h.i + Math.floor(now * 3.8)) % 2) { const o = [Math.cos(h.turn), Math.sin(h.turn)]; for (const s of [-1, 1]) sand.dent(h.x + o[0] * .15 * s, h.z + o[1] * .15 * s, .045, .07, h.turn, .02); }
        if (count.sand && (patter = (patter + 1) % 2)) sound.patter(clamp((flock.nest.x - captain.x) / 6, -1, 1), clamp(count.sand / 20, .2, 1));
      }
      // The lamps, and what they throw on the sand.
      let best = null, most = 0;
      // What moves on a lamp moves under his hands: it waits till they are there.
      grip = took?.l ?? lamps.find(l => unsettled(l) && far(l) < ARM) ?? null;
      const works = grip && far(grip) < ARM;
      stage.hands = works ? rim : null;
      lamps.forEach((l, i) => {
        const at = took?.l === l, close = reached(l) && (l !== grip || !works && !stage.lead || works && stage.holds());
        const went = stepLamp(l, dt, { press: at && took.press && close, reached: close });
        if (went) dark(l, went).catch(() => {});
        const s = shine(l), flicker = reduced ? 1 : 1 + .018 * Math.sin(now * 7 + i * 2) + .012 * Math.sin(now * 17 + i);
        nodes[i].userData.update(dt, { lit: l.lit, cover: l.cover });
        // As the shade comes down the round of light draws in under it; as the flame goes down it fades.
        shore.lamp(i, { x: l.x, z: l.z, reach: l.reach * (.34 + .66 * (1 - l.cover)) * flicker, burns: l.out ? Math.max(0, (l.how === "out" ? l.lit : 0)) : l.lit * (1 - .55 * l.cover), narrow: 1 });
        const b = bright(l, captain);
        if (b > most) { most = b; best = l; }
        void s;
      });
      if (took && reached(took.l)) stage.still = true;
      if (best) { warm.position.set(best.x, 1.5, best.z); warm.intensity = 9 * most; } else warm.intensity = 0;
      // Someone who stands in their way is asked to step aside.
      if (count.blocked && now - asked > 9 && phase !== "stir" && stage.idle < 12 && !stage.lead) { asked = now; stage.say(SAY.aside, 4); }
      // Under the dark the stars and the pale sea come out.
      const night1 = phase === "run" || phase === "end" || phase === "dark" ? 1 : 0;
      stars += (night1 - stars) * (1 - Math.exp(-.9 * dt));
      shore.uniforms.stars.value = .55 + .45 * stars;
      shore.uniforms.glint.value = glint * (1 + 1.3 * stars);
      // The open sea in front of the nest is the brightest thing there is now.
      shore.uniforms.disc.value.set(nest.x, 60, 0, .54 * stars);
      // The picture goes along: at the nest with him, then down with the first of them and out over the sea.
      const out = flock.list.filter(h => h.state === "sand" || h.state === "sea"), mid = out.length ? out.reduce((a, h) => ({ x: a.x + h.x / out.length, z: a.z + h.z / out.length }), { x: 0, z: 0 }) : { x: nest.x, z: -5 };
      Object.assign(eyes, phase === "run" || phase === "end" ? mid : nest);
      if (night1) {
        // On a tall screen the nest, the sea and the stars over it are all in one picture; on a low one it goes down the beach with them.
        Object.assign(focus, { x: nest.x + (mid.x - nest.x) * .4, z: shore.size.halfZ > 9 ? 9.7 - shore.size.halfZ : clamp(mid.z - 2.4, -8.6, 4) });
        const k = 1 - Math.exp(-1.1 * dt);
        focus.k += (1 - focus.k) * k;
        focus.free += (1 - focus.free) * k;
      } else { Object.assign(focus, { x: nest.x, z: nest.z - 2.6 }); const near1 = Math.abs(captain.x - nest.x) < 3.4 ? .6 : 0; focus.k += (near1 - focus.k) * (1 - Math.exp(-2 * dt)); }
      if (phase === "run" && flock.freed === HATCH.count && (count.sand + count.sea === 0 || now - began > 45)) end().catch(() => {});
      help(dt);
    },
    ease: 2.4,
    close() { grains.mesh.geometry.dispose(); },
  });
  async function begin() {
    await stage.moment("stir");
    if (stage.closed) return;
    stage.say(SAY.stir);
    busy = false;
    await stage.wait(again ? 1.6 : 3);
    phase = "first";
    next = 0;
    await stage.wait(4.6);
    stage.say(SAY.first);
    await stage.wait(2.2);
    await stage.moment("first");
    if (stage.closed) return;
    phase = "lamps";
    stage.say(SAY.help);
    const l = lamps[0];
    if (!again) stage.hint(() => l.out ? null : above(l), () => below(l));
  }
  begin().catch(() => {});
  void wash; void smooth;
  return { close: stage.close, get state() { return { phase, stuck, helped, steps, count, lamps, left: left().map(l => l.id), mind: mindOf(flock), flock, took: !!took, captain: { ...captain }, stage, shore, nest, lampOn: l => above(l) }; } };
}
