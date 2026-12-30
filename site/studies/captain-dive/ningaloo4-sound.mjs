// The sound of the farewell: one slow chord that grows deeper and warmer along the way, opens when it is let go, and thins out to single notes with the stars.
// Far off, a humpback's low gliding calls. Made in code.
export function waySound(audio) {
  // From the reef's edge to the deep: each chord is five notes, in half steps from the low D.
  const CHORDS = [[0, 7, 12, 16, 21], [-2, 5, 14, 17, 21], [-5, 7, 11, 14, 19], [-7, 5, 9, 16, 21], [0, 7, 14, 18, 23]], note = n => 73.42 * 2 ** (n / 12);
  let made = null, chord = -1;
  function make() {
    const c = audio.ctx;
    if (!c || !audio.master) return null;
    const all = c.createGain(), soft = c.createBiquadFilter();
    all.gain.value = 0;
    soft.type = "lowpass"; soft.frequency.value = 500; soft.Q.value = .4;
    soft.connect(all);
    all.connect(audio.master);
    const voices = CHORDS[0].map((n, i) => {
      const gain = c.createGain(), pair = [-3, 3].map(cents => { const o = c.createOscillator(); o.type = i < 2 ? "triangle" : "sine"; o.frequency.value = note(n); o.detune.value = cents + i; o.connect(gain); o.start(); return o; });
      const swell = c.createOscillator(), much = c.createGain();
      swell.frequency.value = .05 + .017 * i; much.gain.value = .03; swell.connect(much); much.connect(gain.gain); swell.start();
      gain.gain.value = [.11, .09, .08, .06, .045][i];
      gain.connect(soft);
      return { pair, swell };
    });
    return { c, all, soft, voices };
  }
  return {
    // `way`: 0 to 1 along the way, `loud`: 0 to 1, `open`: 0 to 1, how light it is.
    set(way, loud, open = 0) {
      made ??= make();
      if (!made) return;
      const t = made.c.currentTime, next = open > .3 ? 4 : Math.min(3, Math.floor(way * 4));
      made.all.gain.setTargetAtTime(audio.enabled ? loud : 0, t, .8);
      made.soft.frequency.setTargetAtTime(420 + 260 * way + 900 * open, t, 1.2);
      if (next !== chord) { chord = next; made.voices.forEach(({ pair }, i) => { for (const o of pair) o.frequency.setTargetAtTime(note(CHORDS[chord][i]), t, .5 + .12 * i); }); }
    },
    // Three calls, each a long slide, and what comes back of them from far away.
    song() {
      const call = (from, to, long, at, much) => { audio.tone(from, to, long, much, at); audio.tone(from * 2.01, to * 2.01, long * .8, much * .22, at + .04); audio.tone(from, to, long, much * .28, at + 1.1); };
      call(164, 233, 1.6, .1, .07); call(246, 138, 2.3, 2.4, .06); call(147, 208, 1.9, 6, .05); call(220, 110, 2.8, 8.6, .045);
    },
    // Its mouth in the cloud of krill: water going in and out.
    gulp() { audio.noise(.9, .07, 520); },
    match() { [0, 4, 7, 12, 16].forEach((n, i) => audio.tone(293.7 * 2 ** (n / 12), 293.7 * 2 ** (n / 12) * 1.002, 1.1 + .15 * i, .1 - .012 * i, i * .11)); },
    let() { [0, 7, 14, 18].forEach((n, i) => audio.tone(146.8 * 2 ** (n / 12), 146.8 * 2 ** (n / 12), 3.2, .07 - .01 * i, .1 + i * .28)); },
    // One star's note, very soft.
    star(n) { const f = 587.3 * 2 ** ([0, 7, 4, 12, 9, 16, 14, 19, 12][n % 9] / 12); audio.tone(f, f, 1.7, .035); audio.tone(f * 2, f * 2, 1.1, .01, .05); },
    close() { if (!made) return; try { for (const { pair, swell } of made.voices) { for (const o of pair) o.stop(); swell.stop(); } made.all.disconnect(); } catch { /* The sound was never heard. */ } made = null; },
  };
}
