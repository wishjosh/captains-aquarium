// Boundary feedback has its own clock. Neither the automatic turn nor the
// four-second instruction controls the duration of the helmet animation.
export const EDGE_DURATION = 1.2;
const normal = { dent: .30, count: 6, light: .9 };
const strong = { dent: .43, count: 8, light: 1 };
export function edgeContact(time, previous, level, audio, device) {
  const alert = !previous || time - previous.start >= 2;
  if (alert) {
    audio.cue("edge");
    // Browsers can expose the API but deny vibration in the current document.
    try { device?.vibrate?.([32, 64, 32]); } catch { /* optional haptics */ }
  }
  return { start: time, alert, ...(level === "1" ? normal : strong) };
}

export function edgeFrame(hit, time) {
  if (!hit) return null;
  const age = time - hit.start;
  if (age < 0 || age >= EDGE_DURATION) return null;
  // Press once, rebound, then settle with a smaller second crest.
  const t = age / EDGE_DURATION;
  const wave = Math.sin(5 * Math.PI * t) * (1 - t) ** 2 / .82;
  const pulse = center => Math.max(0, 1 - Math.abs(age - center) / .18);
  const flash = hit.alert ? hit.light * Math.sin(Math.PI / 2 * Math.max(pulse(.18), pulse(.56))) : 0;
  return { start: hit.start, age, count: hit.count, squeeze: hit.dent * wave, flash };
}
