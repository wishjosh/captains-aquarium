// The sound beside the whale shark: low, even water when he keeps the right place, thin and high when he comes too near. Made in code.
export function waterSound(audio) {
  let made = null;
  function make() {
    const c = audio.ctx;
    if (!c || !audio.master) return null;
    const long = 4, buffer = c.createBuffer(1, c.sampleRate * long, c.sampleRate), a = buffer.getChannelData(0);
    let seed = 4127, low = 0;
    for (let i = 0; i < a.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; low += ((seed / 4294967296 * 2 - 1) - low) * .28; a[i] = low; }
    // The end runs into the beginning without a click.
    const seam = c.sampleRate * .3 | 0;
    for (let i = 0; i < seam; i++) { const k = i / seam; a[i] = a[i] * k + a[a.length - seam + i] * (1 - k); }
    const source = c.createBufferSource(), deep = c.createBiquadFilter(), thin = c.createBiquadFilter(), body = c.createGain(), edge = c.createGain(), all = c.createGain();
    Object.assign(source, { buffer, loop: true, loopEnd: long - .3 });
    deep.type = "lowpass"; deep.frequency.value = 420; deep.Q.value = .6;
    thin.type = "bandpass"; thin.frequency.value = 2300; thin.Q.value = 3.2;
    body.gain.value = edge.gain.value = all.gain.value = 0;
    source.connect(deep); deep.connect(body); body.connect(all);
    source.connect(thin); thin.connect(edge); edge.connect(all);
    all.connect(audio.master);
    source.start();
    return { c, source, deep, body, edge, all };
  }
  return {
    // `well`: 0 to 1, how well he goes along beside it; `close`: 0 to 1, how far he is in the band; `on`: whether anything is heard at all.
    set(well, close, on, beat = 0) {
      made ??= make();
      if (!made) return;
      const t = made.c.currentTime, slide = (p, v) => p.setTargetAtTime(v, t, .22);
      slide(made.all.gain, on ? 1 : 0);
      slide(made.body.gain, (.16 + .5 * well * (.82 + .18 * Math.sin(beat))) * (1 - .82 * close));
      slide(made.deep.frequency, 300 + 260 * well);
      slide(made.edge.gain, 1.5 * close * close + .5 * close);
    },
    // Two soft notes rise when something shows itself; each next one is a little higher.
    chime(n) { const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14][n % 7] / 12); audio.tone(f, f * 1.003, .5, .12); audio.tone(f * 1.5, f * 1.503, .75, .085, .13); },
    // The camera's soft click, and a sheet of paper laid down.
    shutter() { audio.noise(.035, .16, 2600); audio.noise(.05, .12, 1500 ); audio.tone(720, 480, .06, .04); },
    paper() { audio.noise(.07, .1, 1900); },
    away() { audio.tone(210, 120, 1.1, .1); },
    close() { if (!made) return; try { made.source.stop(); made.all.disconnect(); } catch { /* The sound was never heard. */ } made = null; },
    splash() { audio.noise(.34, .2, 1300); audio.noise(.6, .1, 520); },
  };
}
