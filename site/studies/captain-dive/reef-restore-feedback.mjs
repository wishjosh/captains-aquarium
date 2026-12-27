// Short procedural effects through the game's existing audio and sound setting.
export function kelpFeedback(audio, kind, step, device = globalThis.navigator) {
  if (!audio?.enabled) return;
  if (kind === "grow") {
    const pitch = 475 + step * 90;
    audio.tone(pitch, pitch * 1.22, .13, .20);
    audio.tone(pitch * 1.45, pitch * 1.72, .19, .15, .08);
  } else {
    const pitch = 310 + step * 24;
    audio.tone(pitch, pitch * .77, .072, .21);
    audio.tone(pitch * 2, pitch * 1.35, .045, .08);
  }
  try { device?.vibrate?.(kind === "grow" ? 24 : 13); } catch { /* Optional device effect. */ }
}
