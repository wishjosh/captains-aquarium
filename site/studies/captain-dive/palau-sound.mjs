// The sound of the lake. A stroke splashes as much as its ring is great, the churned water goes on murmuring and dies down to nothing
// once he lets go; then one drop falls, and the quiet flock is heard: a soft note with every beat. No music.
export function lakeSound(audio) {
  let loop = null, murmur = 0, drops = 0, lastTopple = -9, still = 0, sung = -1, bird = 5, note = 0;
  const NOTES = [392, 493.88, 587.33, 739.99, 587.33, 493.88]; // high enough for the small speaker of a phone
  function murmuring() {
    const c = audio.ctx;
    if (loop || !c || !audio.enabled || !audio.master) return loop;
    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), data = buffer.getChannelData(0);
    let seed = 4021, last = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      last += .12 * (seed / 2147483648 - 1 - last);
      data[i] = last * 2.4 * (.7 + .3 * Math.sin(i / data.length * Math.PI * 14));
    }
    const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "bandpass";
    filter.Q.value = .6;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start();
    return loop = { source, filter, gain };
  }
  return {
    get murmur() { return murmur; }, get drops() { return drops; },
    stroke(power) {
      audio.noise(.34 + .4 * power, .13 + .46 * power * power, 420 + 1500 * power);
      if (power > .5) audio.noise(.16, .16 * power, 3200);
      audio.tone(180 + 40 * power, 95, .3, .06 + .07 * power);
    },
    topple(many, now) {
      if (now - lastTopple < .13) return;
      lastTopple = now;
      const f = 330 + 60 * (note++ % 4);
      audio.tone(f, f * .55, .24, Math.min(.16, .06 + .02 * many));
    },
    // Its scene is over: the murmur fades within a moment and is given back.
    stop() {
      if (!loop) return;
      const { source, gain } = loop, t = audio.ctx.currentTime;
      gain.gain.setTargetAtTime(0, t, .05);
      source.onended = () => gain.disconnect();
      source.stop(t + .3);
      loop = null;
    },
    // `level`: how churned the water is, `beat`: the flock's beat, `near`: how much of the quiet flock is about him, 0 to 1.
    step(level, beat, near, dt, morning) {
      murmur = level;
      const l = murmuring();
      if (l) {
        const t = audio.ctx.currentTime;
        l.gain.gain.setTargetAtTime(.5 * level ** 1.4, t, .09);
        l.filter.frequency.setTargetAtTime(320 + 1100 * level, t, .12);
      }
      if (level > .12) still = 0;
      else {
        const before = still;
        still += dt;
        if (before < .15 && still >= .15) { drops++; audio.tone(1180, 1560, .16, .08); audio.tone(1560, 1560, .4, .035, .05); }
      }
      if (still > .8 && near > .2 && Math.floor(beat) !== sung) {
        const strong = Math.min(1, (still - .8) / 2.5) * near;
        audio.tone(NOTES[note++ % NOTES.length], NOTES[(note - 1) % NOTES.length], 1.5, .13 * strong);
      }
      sung = Math.floor(beat);
      if (morning && (bird -= dt) < 0) {
        bird = 7 + 5 * Math.abs(Math.sin(beat * 7));
        for (let i = 0; i < 3; i++) audio.tone(2100 + 260 * (i % 2), 2500, .09, .008, i * .16);
      }
    },
  };
}
