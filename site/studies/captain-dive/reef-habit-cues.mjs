// The chart prompt keeps its usual place and occupies one of the two slots.
export function noticeSlots({ chart, radio, urgent, memo, timed, breath, buoy, note }) {
  const slots = [];
  if (radio) slots.push("white-radio");
  if (urgent) slots.push("note");
  if (memo) slots.push("white-memo");
  if (!urgent && timed) slots.push("note");
  if (breath) slots.push("breath-tip");
  if (buoy) slots.push("home-text");
  if (!urgent && !timed && note) slots.push("note");
  return slots.slice(0, chart ? 1 : 2);
}

// A partial sighting does not count as a watched dash.
export function dartObservation(previous, darting, visible) {
  const { active = false, complete = false, count = 0 } = previous ?? {};
  return darting
    ? { active: true, complete: visible && (!active || complete), count }
    : { active: false, complete: false, count: count + Number(active && complete && visible) };
}

export function trimDart(from, to, visible) {
  if (visible(to) || !visible(from)) return to;
  let near = 0, far = 1, result = from;
  for (let n = 0; n < 8; n++) {
    const t = (near + far) / 2;
    const test = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t,
    };
    if (visible(test)) {
      near = t;
      result = test;
    } else far = t;
  }
  return result;
}
