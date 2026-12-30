// The sounds of the beach, all made in code: the long waves, sand under a foot and a finger, a foot drawn over the sand, and a turtle that throws
// sand somewhere in the dark. Every sound is a short piece of one stretch of noise through a filter.
export function shoreSound(audio) {
  let c = null, noise = null, sea = null, drag = null, hushed = false, beat = 0;
  const alive = () => audio.enabled && audio.ctx && audio.master && !hushed;
  function ready() {
    if (!alive()) return false;
    if (c) return true;
    c = audio.ctx;
    noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const a = noise.getChannelData(0);
    let seed = 90127;
    for (let i = 0; i < a.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; a[i] = seed / 2147483648 - 1; }
    // The end runs into the beginning without a click.
    const seam = c.sampleRate * .2 | 0;
    for (let i = 0; i < seam; i++) { const k = i / seam; a[i] = a[i] * k + a[a.length - seam + i] * (1 - k); }
    return true;
  }
  const side = pan => { if (!c.createStereoPanner) return null; const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); return p; };
  // One short brush of noise: where it lies (pan), how high, how long, how loud.
  function brush({ freq = 2600, to = freq, q = .8, long = .09, gain = .2, pan = 0, delay = 0, rise = .012, type = "bandpass" }) {
    if (!ready()) return;
    const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = side(pan);
    s.buffer = noise;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + rise);
    g.gain.exponentialRampToValueAtTime(.0001, t + long);
    s.connect(f); f.connect(g);
    if (p) { g.connect(p); p.connect(audio.master); } else g.connect(audio.master);
    s.start(t, Math.random() * 2.6, long + .05);
  }
  function loop(type, freq, q) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    Object.assign(s, { buffer: noise, loop: true, loopEnd: 2.8 });
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(audio.master);
    s.start(0, Math.random() * 2);
    return { f, g, s };
  }
  return {
    brush,
    // Sand packed under a finger: a dry little crunch of two or three grains. `pan` left or right, `deep` how large the mark.
    crunch(pan = 0, deep = 1) {
      const high = 2300 + Math.random() * 900;
      brush({ freq: high, to: high * .72, q: 1.4, long: .055 + .03 * deep, gain: .3 * deep, pan });
      brush({ freq: high * 1.8, q: 2.2, long: .03, gain: .15 * deep, pan, delay: .018 + Math.random() * .02 });
      brush({ freq: 520, to: 300, q: .8, long: .08, gain: .2 * deep, pan });
    },
    step(on, fast = 0) {
      const k = .5 + .3 * fast;
      if (on === "water") { brush({ freq: 900, to: 1700, q: .7, long: .2, gain: .22 * k }); return; }
      if (on === "earth") { brush({ freq: 700, to: 420, q: 1, long: .09, gain: .22 * k }); return; }
      brush({ freq: on === "wet" ? 900 : 1900, to: on === "wet" ? 600 : 1300, q: 1, long: .1, gain: .19 * k });
      brush({ freq: 3200, q: 1.6, long: .05, gain: .06 * k, delay: .05 });
    },
    // A foot drawn over the sand; `speed` 0 to 1, 0 to lift it.
    drag(speed) {
      if (!ready()) return;
      drag ??= loop("bandpass", 1500, .7);
      const t = c.currentTime;
      drag.g.gain.setTargetAtTime(speed > .02 ? .1 + .34 * Math.min(1, speed) : 0, t, .05);
      drag.f.frequency.setTargetAtTime(1100 + 1300 * Math.min(1, speed), t, .07);
    },
    // Someone digs in the dark: one strong sweep of a flipper, and the sand that comes down after it. `near` 0 to 1.
    fling(pan, near = .5) {
      const g = .16 + .5 * near;
      brush({ freq: 480, to: 1500, q: .6, long: .46, gain: g, pan, rise: .17 });
      brush({ freq: 1700, to: 3300, q: .7, long: .34, gain: g * .5, pan, delay: .12, rise: .1 });
      for (let i = 0; i < 9; i++) brush({ freq: 2500 + Math.random() * 2600, q: 2, long: .05, gain: g * (.26 - .018 * i) * (.5 + Math.random()), pan: pan + (Math.random() - .5) * .3, delay: .36 + i * .055 + Math.random() * .05 });
    },
    // The heavy body goes back down the beach: a long drag, stroke by stroke.
    crawl(pan, near = .5) { brush({ freq: 330, to: 620, q: .7, long: .7, gain: .1 + .28 * near, pan, rise: .3 }); },
    tap() { audio.tone(330, 300, .09, .1); brush({ freq: 1400, to: 700, long: .1, gain: .3 }); },
    // The stake goes into the sand.
    plant() { brush({ freq: 1600, to: 380, q: .8, long: .22, gain: .55 }); audio.tone(196, 130, .16, .2); },
    // Two soft notes rise when something has been read; each next one is a little higher.
    chime(n = 0) { const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14][n % 7] / 12); audio.tone(f, f * 1.003, .5, .12); audio.tone(f * 1.5, f * 1.503, .75, .08, .13); },
    warm() { [392, 494, 587, 784].forEach((f, i) => audio.tone(f, f * 1.002, 1.3, .1, i * .16)); },
    // A lamp goes down: a small click and a falling breath.
    click() { audio.tone(620, 420, .05, .1); brush({ freq: 2600, to: 900, long: .05, gain: .2 }); },
    lampOut() { audio.tone(440, 196, .5, .12); brush({ freq: 1200, to: 300, long: .4, gain: .16 }); },
    cloth(k) { brush({ freq: 900 + 500 * k, to: 700, q: .6, long: .1, gain: .16 }); },
    patter(pan, k) { brush({ freq: 2700 + Math.random() * 1500, q: 2.4, long: .035, gain: .03 + .07 * k, pan }); },
    frame(dt, time) {
      beat += dt;
      if (!ready()) return;
      sea ??= [loop("lowpass", 420, .3), loop("bandpass", 1500, .4)];
      const u = time / 6.4 % 1, t = c.currentTime, run = u < .34 ? u / .34 : 1 - (u - .34) / .66;
      sea[0].g.gain.setTargetAtTime(.10 + .13 * run, t, .3);
      sea[1].g.gain.setTargetAtTime(.012 + .055 * run * run, t, .25);
      sea[1].f.frequency.setTargetAtTime(900 + 1300 * run, t, .3);
    },
    hush(value) {
      hushed = value;
      if (value && c) for (const l of [...(sea ?? []), drag].filter(Boolean)) l.g.gain.setTargetAtTime(0, c.currentTime, .05);
    },
    close() { hushed = true; for (const l of [...(sea ?? []), drag].filter(Boolean)) { try { l.s.stop(); l.g.disconnect(); } catch { /* It has stopped already. */ } } sea = drag = null; },
  };
}
