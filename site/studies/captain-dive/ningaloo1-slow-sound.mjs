// The sounds of the slow boat, made in code: the small motor that hums higher as it hurries, the water at the hull, a breath at the surface,
// the plane that comes from far away and the radio's crackle.
export function boatSound(audio) {
  let made = null, stopped = false;
  function make() {
    const c = audio.ctx;
    if (!c || !audio.master || stopped) return null;
    const long = 3, buffer = c.createBuffer(1, c.sampleRate * long, c.sampleRate), a = buffer.getChannelData(0);
    let seed = 7411, low = 0;
    for (let i = 0; i < a.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; low += ((seed / 4294967296 * 2 - 1) - low) * .35; a[i] = low; }
    const seam = c.sampleRate * .3 | 0;
    for (let i = 0; i < seam; i++) { const k = i / seam; a[i] = a[i] * k + a[a.length - seam + i] * (1 - k); }
    const wash = c.createBufferSource(), band = c.createBiquadFilter(), washGain = c.createGain(), motor = c.createOscillator(), second = c.createOscillator(), warm = c.createBiquadFilter(), motorGain = c.createGain(), all = c.createGain();
    Object.assign(wash, { buffer, loop: true, loopEnd: long - .3 });
    band.type = "lowpass"; band.frequency.value = 500;
    warm.type = "lowpass"; warm.frequency.value = 260;
    motor.type = "triangle"; second.type = "sawtooth";
    motor.frequency.value = 58; second.frequency.value = 29;
    washGain.gain.value = motorGain.gain.value = all.gain.value = 0;
    wash.connect(band); band.connect(washGain); washGain.connect(all);
    motor.connect(warm); second.connect(warm); warm.connect(motorGain); motorGain.connect(all);
    all.connect(audio.master);
    for (const it of [wash, motor, second]) it.start();
    return { c, band, washGain, motor, second, warm, motorGain, all, stop() { for (const it of [wash, motor, second]) it.stop(); all.disconnect(); } };
  }
  return {
    set({ on = true, speed = 0, stir = 0, wait = false, end = false }) {
      made ??= make();
      if (!made) return;
      const t = made.c.currentTime, slide = (p, v, rate = .18) => p.setTargetAtTime(v, t, rate), run = wait || end ? .12 : .3 + .7 * speed;
      slide(made.all.gain, on ? 1 : 0, .1);
      slide(made.motor.frequency, 50 + 46 * run); slide(made.second.frequency, 25 + 23 * run);
      slide(made.warm.frequency, 170 + 300 * run);
      slide(made.motorGain.gain, wait || end ? .035 : .07 + .1 * speed);
      slide(made.washGain.gain, .1 + .62 * stir); slide(made.band.frequency, 380 + 1500 * stir);
    },
    breath(k) { audio.noise(.34, .13 * k, 2300); audio.noise(.5, .09 * k, 900); },
    chime(n) { const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14][n % 7] / 12); audio.tone(f, f * 1.003, .5, .12); audio.tone(f * 1.5, f * 1.503, .75, .085, .13); },
    still() { audio.tone(300, 226, .3, .06); },
    plane() { for (const [f, g] of [[112, .07], [168, .04], [226, .025]]) { audio.tone(f, f * 1.05, 2.6, g); audio.tone(f * 1.05, f * .88, 3.4, g * .9, 2.4); } },
    radio() { audio.noise(.07, .16, 4200); audio.tone(1180, 1180, .07, .06, .08); audio.noise(.5, .05, 2800); audio.noise(.06, .13, 4200); },
    stop() { stopped = true; made?.stop(); made = null; },
  };
}
