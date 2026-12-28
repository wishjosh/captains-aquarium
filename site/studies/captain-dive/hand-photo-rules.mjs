const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const photoInstructions = "누르고 있다가 반짝이면 떼요";
export const focusTime = misses => misses >= 4 ? 0 : .56 - misses * .095;

export function focusFrame(point, width, height, progress, subjectWidth, {
  top = 10, bottom = height - 10, subjectHeight,
} = {}) {
  const spread = (1 - progress) ** 2;
  const w = Math.min(width - 24, subjectWidth * (1 + 1.27 * spread));
  const h = Math.max(0, Math.min(height * .48, bottom - top, subjectHeight == null ? w * .70 : subjectHeight * (1 + spread)));
  const x = clamp(point.x, 12 + w / 2, width - 12 - w / 2);
  const y = clamp(point.y, top + h / 2, bottom - h / 2);
  return { x, y, w, h, fits: Math.abs(point.x - x) < w * .44 && Math.abs(point.y - y) < h * .42 };
}

export function releasePhoto(ready, inside = true) { return ready && inside; }
