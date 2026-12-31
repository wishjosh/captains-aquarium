const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const photoInstructions = "누르고 있다가 반짝이면 떼요";
export const focusTime = misses => misses >= 4 ? 0 : .56 - misses * .095;

// `top` and `bottom` keep the frame clear of the notes and buttons. `over`: when the subject itself lies under one,
// the frame goes over it as far as it must, and at the edge of the screen it stops there, also for a subject a little beyond.
// Whether it is near enough is for the button to say: a subject the button is offered for can always be taken.
export function focusFrame(point, width, height, progress, subjectWidth, {
  top = 10, bottom = height - 10, subjectHeight, over = false,
} = {}) {
  const spread = (1 - progress) ** 2;
  const w = Math.min(width - 24, subjectWidth * (1 + 1.27 * spread));
  const wanted = Math.min(height * .48, subjectHeight == null ? w * .70 : subjectHeight * (1 + spread)), room = bottom - top;
  const h = Math.max(over ? wanted * .6 : 0, Math.min(wanted, room));
  const x = clamp(point.x, 12 + w / 2, width - 12 - w / 2);
  let y = h > room ? over ? (top + bottom) / 2 : top : clamp(point.y, top + h / 2, bottom - h / 2);
  if (over) y = clamp(clamp(y, point.y - h * .3, point.y + h * .3), 10 + h / 2, height - 10 - h / 2);
  return { x, y, w, h, fits: over || Math.abs(point.x - x) < w * .44 && Math.abs(point.y - y) < h * .42 };
}

export function releasePhoto(ready, inside = true) { return ready && inside; }
