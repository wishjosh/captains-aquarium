const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const focusTime = misses => Math.max(.27, .56 - misses * .095);

export function focusFrame(point, width, height, progress, subjectWidth) {
  const spread = (1 - progress) ** 2;
  const w = Math.min(width - 24, subjectWidth * (1 + 1.27 * spread));
  const h = Math.min(height * .48, w * .70);
  const x = clamp(point.x, 10 + w / 2, width - 10 - w / 2);
  const y = clamp(point.y, 10 + h / 2, height - 10 - h / 2);
  return { x, y, w, h, fits: Math.abs(point.x - x) < w * .44 && Math.abs(point.y - y) < h * .42 };
}

export function releasePhoto(ready, inside = true) { return ready && inside; }
