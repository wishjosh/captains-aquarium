// Both clips have identical end poses and identical first 0.40 s.
// The simulation owns this clock. Render frames only sample it.
export const SHORT = 40 / 30, LONG = 52 / 30, KICK = 0.71, GLIDE = 0.32;

// Integral of a raised cosine, normalized to area 1.
function pulse(t, start, width) {
  const u = Math.max(0, Math.min(1, (t - start) / width));
  return u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
}
function travel(t, period) {
  const pull = period - SHORT + 0.686;
  return 0.70 * t + period * (0.17 * pulse(t, 0.40, 0.36) + 0.13 * pulse(t, pull, 0.50));
}

// Seconds ahead of a uniform swimmer. Zero at both ends of every stroke.
export function strokeLead(s) {
  return travel(s.time, s.period) - s.time;
}

export function strokeStep(p, x, z, dt) {
  const held = Math.hypot(x, z) > 0.09;
  let s = p.stroke;
  if (!s && !held) return { x, z, gain: 1 };
  if (!s || (held && s.glide > 0)) {
    s = { period: SHORT, time: 0, glide: 0, released: false, x, z };
  } else s = { ...s };
  p.stroke = s;
  if (held) {
    s.x = x;
    s.z = z;
  } else {
    s.released = true;
    // Finish the kick with reduced thrust even after a brief touch.
    x = s.x * 0.45;
    z = s.z * 0.45;
  }
  const end = held ? s.period : Math.max(s.time, KICK);
  const next = Math.min(end, s.time + dt);
  const left = dt - (next - s.time);
  let distance = travel(next, s.period) - travel(s.time, s.period);
  s.time = next;
  if (held && next >= end - 1e-9) {
    s.period = s.released ? SHORT : LONG;
    s.released = false;
    s.time = Math.max(0, left);
    distance += travel(s.time, s.period);
  } else if (!held && left > 1e-9) {
    if (!s.glide) {
      // Continue from the current speed and freeze the clip while standing up.
      s.entry = (travel(next, s.period) - travel(next - 0.001, s.period)) / 0.001;
    }
    const u = Math.min(1, (s.glide + left) / GLIDE);
    distance += left * s.entry * (1 - u * u * (3 - 2 * u));
    s.glide += left;
    if (u >= 1 - 1e-9) {
      p.stroke = null;
      return { x: 0, z: 0, gain: 0 };
    }
  }
  return { x, z, gain: distance / dt };
}
