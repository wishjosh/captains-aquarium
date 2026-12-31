// The sound of the dive. Every animal that shines has its own small bells, heard only in the dark; the lamp has a warm breath
// instead. On the slope there is only the soft rustle of many small feet, and where the snailfish is, almost nothing.
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid69";
import { nearest } from "./mariana-rules.mjs?v=kid69";

const LOW = .0001;
// [seconds between two calls, notes: (from, to, seconds, loudness, delay)]
const calls = {
  comb: [2.6, [[1180, 1240, .5, .10, 0], [1480, 1540, .5, .08, .14], [1860, 1900, .7, .06, .28]]],
  chain: [3.1, [[590, 588, .9, .11, 0], [660, 658, .9, .09, .26], [785, 782, .9, .08, .52], [880, 876, 1.2, .07, .78]]],
  hatchet: [2.8, [[990, 984, .5, .08, 0], [880, 876, .5, .08, .10], [990, 984, .8, .06, .20]]],
  lantern: [2.3, [[1320, 1316, .28, .05, 0], [1568, 1562, .28, .05, .09], [1397, 1392, .28, .05, .18], [1760, 1752, .4, .04, .27]]],
  angler: [3.4, [[392, 440, 1.5, .15, 0], [784, 880, 1.2, .035, .1]]],
  atolla: [2.9, [[523, 521, .8, .09, 0], [698, 695, .8, .07, .22], [932, 928, 1.1, .06, .44]]],
};
export function createSound() {
  const audio = new CaptureAudio(), next = {};
  let hum = null, warm = null, quiet = 1;
  const drone = (list, type) => {
    const c = audio.ctx, gain = c.createGain();
    gain.gain.value = LOW;
    gain.connect(audio.master);
    for (const f of list) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain); o.start(); }
    return gain;
  };
  const to = (node, value, seconds) => node.gain.setTargetAtTime(Math.max(LOW, value), audio.ctx.currentTime, seconds);
  const play = (notes, loud = 1) => { for (const [f, g, seconds, gain, delay] of notes) audio.tone(f, g, seconds, gain * loud, delay); };
  const steps = {
    // Water that closes over him, and opens again.
    leave: () => { audio.noise(1.6, .16, 700); audio.tone(330, 196, 1.6, .06); },
    top: () => { audio.noise(1.2, .14, 900); play([[523, 523, .8, .08, .2], [659, 659, .8, .07, .5], [784, 784, 1.3, .07, .8]]); },
    hung: () => play([[784, 786, .5, .12, 0], [1047, 1050, .8, .10, .16]]),
    clear: () => play([[659, 660, .4, .10, 0], [880, 882, .6, .10, .15]]),
    puff: () => audio.noise(.9, .14, 320),
    packed: () => play([[587, 588, .4, .12, 0], [740, 741, .4, .11, .14], [880, 882, .8, .11, .28]]),
    feat: () => play([[784, 785, .4, .1, 0], [988, 989, .4, .1, .13], [1175, 1177, .4, .1, .26], [1568, 1570, 1, .08, .39]]),
    star: () => play([[1047, 1044, 1.6, .05, 0], [1319, 1315, 2, .035, .5]]),
    rush: () => audio.noise(.7, .10, 1500),
    // The tail that is not seen: one breath of water.
    tail: () => audio.noise(1.1, .10, 260),
    snailfish: () => play([[440, 441, 1.6, .06, 0], [554, 555, 1.8, .045, .35]]),
  };
  return {
    audio,
    unlock() {
      audio.unlock();
      if (!audio.ctx || !audio.enabled || hum) return;
      hum = drone([98, 147.4], "sine");
      warm = drone([262, 330, 392.6], "sine");
    },
    /** `deep`: 0..1, how far down. `hush`: the page is not looked at. */
    step(s, deep, hush = false) {
      if (!hum) return;
      // Everything falls silent while the snailfish is there.
      quiet = s.meet && s.meet.stage !== "gather" ? s.meet.stage === "dark" ? .12 : .4 : 1;
      to(hum, hush ? 0 : (.05 + .06 * deep) * quiet, .8);
      to(warm, hush ? 0 : .055 * s.lamp * (quiet < 1 ? .5 : 1), .18);
      if (hush || s.phase === "over") return;
      const due = (id, every) => s.time >= (next[id] ?? 0) && (next[id] = s.time + every);
      // Small feet: nearer to where they went, they are heard better.
      if (s.zone === "slope" && s.trail?.leg >= 0 && !s.done && (!s.meet || s.meet.stage === "gather") && due("feet", .55)) audio.noise(.34, .035 + .10 * Math.max(0, 1 - Math.abs(s.trail.to - s.x) / 5), 1700);
      for (const it of s.animals) {
        const call = calls[it.id];
        if (!call || it.id === "atolla" && it.startle < .3) continue;
        const [every, notes] = call, far = nearest(s, it);
        if (s.lamp > .1) { next[it.id] = Math.max(next[it.id] ?? 0, s.time + .9); continue; }
        if (far > 9 || !due(it.id, every)) continue;
        play(notes, Math.min(1, 1.25 - far / 9));
      }
    },
    answer(share) { [1320, 1570, 1760, 2090, 2350].forEach((f, i) => audio.tone(f, f * .985, .9, .055 * (.35 + .65 * share), i * .11)); },
    face(done) { audio.tone(660, 662, .3, .12); audio.tone(880, 882, .4, .12, .12); if (done) audio.tone(1175, 1178, .7, .12, .26); },
    knock() { audio.tone(520, 500, .16, .07); },
    /** A tap on the submersible: the lamp only blinks. */
    tap() { audio.tone(698, 704, .16, .06); audio.tone(1047, 1050, .22, .03, .05); },
    /** One thing that happened, by its name; nothing for a name it does not know. */
    tell(name) { steps[name]?.(); },
    again() { for (const id in next) delete next[id]; },
  };
}
