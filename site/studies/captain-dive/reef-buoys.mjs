// The first berth is the launch. A tie keeps the earlier entry.
export const HOME = { x: -2, z: 6 };
export const DEEP_BUOY = { x: -21, z: -103 };
export const MIDDLE_BUOY = { x: -10, z: -54 };
export const BUOYS = [HOME, MIDDLE_BUOY, DEEP_BUOY];
export function nearestBuoy(p, homes = BUOYS) {
  let best = homes[0], distance = Infinity;
  for (const h of homes) {
    const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
    if (d < distance) {
      best = h;
      distance = d;
    }
  }
  return best;
}

// The dinghy gathers way, rounds its turns and glides into the berth.
export const SAIL = Object.freeze({
  speed: 17, // cruising speed on a short leg, in units per second
  longSpeed: 17.5, // and on the full crossing
  rise: 1.7, // seconds from rest to cruising speed
  brake: 2.4, // seconds of the closing glide
  turn: 2.2, // fastest swing of the bow, in radians per second
  ease: 9, // slowing into a bend
  gain: 13, // and picking up out of it
  swing: 3.6, // radius of the turn from rest; it widens with speed
  round: 3.8, // radius of the turn into the berth
  dock: 5.5, // straight run into the berth
  clear: 3.5, // from the keel line to another float
  tow: 5.9, // length of the line to the bowl
  settle: 2.4, // seconds of rocking after the stop
});
export const SAIL_SPEED = SAIL.longSpeed;
const STEP = 1 / 240, GRID = .25;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// A uniform cubic B-spline keeps the heading and the rate of turn continuous.
function spline(points) {
  const spans = points.length - 3;
  function at(w, order = 0) {
    const i = Math.min(spans - 1, Math.max(0, Math.floor(w))), u = w - i, v = 1 - u;
    const a = points[i], b = points[i + 1], c = points[i + 2], d = points[i + 3];
    let p, q, r, t;
    if (order === 0) { p = v * v * v / 6; q = (3 * u * u * u - 6 * u * u + 4) / 6; r = (-3 * u * u * u + 3 * u * u + 3 * u + 1) / 6; t = u * u * u / 6; }
    else if (order === 1) { p = -v * v / 2; q = (3 * u * u - 4 * u) / 2; r = (-3 * u * u + 2 * u + 1) / 2; t = u * u / 2; }
    else { p = v; q = 3 * u - 2; r = 1 - 3 * u; t = u; }
    return { x: p * a.x + q * b.x + r * c.x + t * d.x, z: p * a.z + q * b.z + r * c.z + t * d.z };
  }
  return { spans, at };
}

// Bow room first, an arc onto the course, an arc off it and a straight run
// into the berth, heading east as the hull lies at its mooring. A faster hull
// needs a wider arc.
function chart(start, end, homes) {
  const tx = Math.cos(start.yaw), tz = -Math.sin(start.yaw);
  // Control points one chord apart lie on an even arc.
  const chord = 2 * Math.sin(Math.PI / 8);
  // A hull already in a turn can keep to the circle it is on.
  const circle = Math.abs(start.curve) > 1e-3 ? Math.max(SAIL.round, 1 / Math.abs(start.curve)) : Infinity;
  const swing = Math.min(SAIL.swing + .55 * start.speed, circle), lead = chord * swing;
  // Carry the present rate of turn into the new course.
  let bend = -start.curve * lead * lead;
  bend = Math.max(-1.2 * lead, Math.min(1.2 * lead, bend));
  const cx = -tz * bend, cz = tx * bend;
  const mid = { x: start.x - cx / 6, z: start.z - cz / 6 };
  const out = [
    { x: mid.x + cx / 2 - lead * tx, z: mid.z + cz / 2 - lead * tz }, mid,
    { x: mid.x + cx / 2 + lead * tx, z: mid.z + cz / 2 + lead * tz },
  ];
  const round = SAIL.round, dock = SAIL.dock;
  const gate = { x: end.x - dock, z: end.z }, bow = out[2];
  // The heading at the bow point: a hull in a turn has swung on by then.
  const veer = 1.5 * Math.atan2(bend / 2, lead), bx = Math.cos(veer) * tx - Math.sin(veer) * tz, bz = Math.cos(veer) * tz + Math.sin(veer) * tx;
  const tail = [gate, { x: end.x, z: end.z }, { x: end.x + dock, z: end.z }];
  // The home berth has the beach to its south, so every arrival there comes from the north.
  const side = end.z > 0 || start.z < gate.z ? -1 : 1;
  const arrive = k => {
    const a = k * Math.PI / 4;
    return { x: gate.x - round * Math.sin(a), z: gate.z + side * round * (1 - Math.cos(a)),
      tx: Math.cos(a), tz: -side * Math.sin(a) };
  };
  const open = q => Math.abs(q.x) < 31 && q.z < 11.4 && q.z > -112;
  // One candidate course: the first swing to port or starboard, wide or tight.
  function lay(port, wide) {
    const radius = swing * wide;
    const leave = k => {
      const a = k * Math.PI / 4, sin = Math.sin(a), cos = 1 - Math.cos(a);
      return { x: bow.x + radius * (sin * bx + port * cos * -bz), z: bow.z + radius * (sin * bz + port * cos * bx),
        tx: Math.cos(a) * bx + port * sin * -bz, tz: Math.cos(a) * bz + port * sin * bx };
    };
    // The shortest pair of arcs whose ends face each other along the reach.
    let from, to, turn = [], back = [], least = Infinity;
    for (let a = 0; a <= 6; a++) for (let b = 0; b <= 5; b++) {
      const p = a ? leave(a) : { ...bow, tx: bx, tz: bz }, q = b ? arrive(b) : { ...gate, tx: 1, tz: 0 };
      const dx = q.x - p.x, dz = q.z - p.z, far = Math.hypot(dx, dz);
      if (far < 1.5 * lead) continue;
      const off = Math.acos(Math.max(-1, Math.min(1, (dx * p.tx + dz * p.tz) / far))) +
        Math.acos(Math.max(-1, Math.min(1, (dx * q.tx + dz * q.tz) / far)));
      // An arc a little past the mark costs a small double bend, never a hairpin.
      const cost = a * chord * radius + b * chord * round + far + (off > 1.1 ? 1000 * off : 6 * off);
      if (cost < least) { least = cost; from = p; to = q; turn = []; back = [];
        for (let k = 1; k <= a; k++) turn.push(leave(k));
        for (let k = b; k >= 1; k--) back.push(arrive(k)); }
    }
    if (!from) { from = { ...bow, tx: bx, tz: bz }; to = { ...gate, tx: 1, tz: 0 }; }
    const points = [...out, ...turn, ...span(from, to), ...back, ...tail];
    // How near the keel line comes to a float, apart from the two berths,
    // and whether the course doubles back on itself anywhere.
    const curve = spline(points);
    let tight = Infinity, run = 0, before = curve.at(0), trail = start.towYaw;
    for (let i = 1; i <= curve.spans * 8; i++) {
      const q = curve.at(i / 8), d = curve.at(i / 8, 1), dd = curve.at(i / 8, 2);
      if (Math.abs(d.x * dd.z - d.z * dd.x) > .8 * Math.hypot(d.x, d.z) ** 3) tight = Math.min(tight, 0);
      const step = distance(q, before);
      run += step;
      before = q;
      if (!open(q)) tight = -1;
      // The bowl on its line cuts inside every turn and is wider than the hull.
      trail += Math.sin(Math.atan2(-d.z, d.x) - trail) * Math.min(1, step / SAIL.tow);
      const bowl = { x: q.x - SAIL.tow * Math.cos(trail), z: q.z + SAIL.tow * Math.sin(trail) };
      for (const b of homes) tight = Math.min(tight, distance(bowl, b) + .3);
      if (run < 5 || distance(q, end) < 3.2) continue;
      for (const b of homes) tight = Math.min(tight, distance(q, b));
    }
    return { points, tight };
  }
  // Pass a float on the reach on its nearer side, as a shallow dogleg. Even
  // spacing beside each arc keeps a long reach from pulling it tight.
  function span(from, to) {
    const marks = [];
    const dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz) || 1;
    for (const b of homes) {
      const x = b.x - from.x, z = b.z - from.z;
      const along = (x * dx + z * dz) / far, off = (x * dz - z * dx) / far;
      // Beside either arc the hull is already swinging clear; a mark there would only kink the course.
      if (along <= 2 * lead || along >= far - 2 * chord * round || Math.abs(off) >= SAIL.clear + .8) continue;
      const push = (off > 0 ? -1 : 1) * (SAIL.clear + 1.6);
      marks.push({ x: b.x + push * dz / far, z: b.z - push * dx / far, along });
    }
    marks.sort((a, b) => a.along - b.along);
    const reach = [], legs = [from, ...marks, to];
    for (let j = 1; j < legs.length; j++) {
      const a = legs[j - 1], b = legs[j];
      const x = b.x - a.x, z = b.z - a.z, length = Math.hypot(x, z) || 1;
      const near = j === 1 ? Math.min(lead, length / 3) : 0;
      const late = j === legs.length - 1 ? Math.min(chord * round, length / 3) : 0;
      const count = Math.max(1, Math.ceil((length - near - late) / 12));
      for (let i = j === 1 ? 0 : 1; i <= count; i++) {
        const d = near + (length - near - late) * i / count;
        reach.push({ x: a.x + x / length * d, z: a.z + z / length * d });
      }
    }
    return reach;
  }
  // Turn towards the berth. If a float or the shore is in the way of that
  // swing, try it wider, then the other way round, then tighter.
  const across = (gate.x - start.x) * -tz + (gate.z - start.z) * tx;
  const port = Math.abs(across) > 1.5 ? Math.sign(across) : Math.abs(bend) > .2 ? Math.sign(bend) : tx > 0 ? -1 : 1;
  let best = null;
  for (const [way, wide] of [[port, 1], [port, 1.5], [port, 1.25], [port, 1.85], [port, .7], [port, 2.2], [port, 2.6], [-port, 1], [-port, 1.5], [-port, 1.25], [-port, 1.85], [port, .5], [-port, .7], [-port, 2.2]]) {
    const plan = lay(way, wide);
    if (!best || plan.tight > best.tight) best = plan;
    if (plan.tight >= 2.7) break;
  }
  return best.points;
}

// The whole passage is worked out when the goal changes: where the hull is,
// how it heads and how fast it goes at every 240th of a second. Frames only
// read this table, so the motion is the same at any frame rate.
function passage(start, end, homes) {
  const points = chart(start, end, homes);
  const curve = spline(points), last = curve.spans;
  // Arc length, stretch and rate of turn along the course.
  const fine = 20, count = last * fine;
  const run = new Float64Array(count + 1), bends = new Float64Array(count + 1);
  let before = curve.at(0);
  for (let i = 0; i <= count; i++) {
    const w = i / fine, q = curve.at(w), d = curve.at(w, 1), dd = curve.at(w, 2);
    if (i) run[i] = run[i - 1] + distance(q, before);
    bends[i] = Math.abs(d.x * dd.z - d.z * dd.x) / (Math.hypot(d.x, d.z) ** 3 || 1);
    before = q;
  }
  // Units of course per unit of the curve's own measure, without allocating.
  const rate = w => {
    const i = Math.min(last - 1, Math.max(0, Math.floor(w))), u = w - i;
    const a = points[i], b = points[i + 1], c = points[i + 2], d = points[i + 3];
    const p = -(1 - u) * (1 - u) / 2, q = (3 * u * u - 4 * u) / 2, r = (-3 * u * u + 2 * u + 1) / 2, t = u * u / 2;
    const x = p * a.x + q * b.x + r * c.x + t * d.x, z = p * a.z + q * b.z + r * c.z + t * d.z;
    return Math.sqrt(x * x + z * z);
  };
  const length = run[count];
  const top = SAIL.speed + (SAIL.longSpeed - SAIL.speed) * ease((length - 66) / 40);
  // The speed the bends allow, eased over the water before and after each.
  const cells = Math.max(2, Math.ceil(length / GRID)), gap = length / cells;
  let limit = new Float64Array(cells + 1);
  for (let i = 0, j = 0; i <= cells; i++) {
    const s = i * gap;
    while (j < count - 1 && run[j + 1] < s) j++;
    const u = (s - run[j]) / (run[j + 1] - run[j] || 1);
    const bend = bends[j] + (bends[j + 1] - bends[j]) * Math.min(1, Math.max(0, u));
    limit[i] = Math.min(3 * top, SAIL.turn / (bend || 1e-9));
  }
  for (let i = cells - 1; i >= 0; i--) limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] ** 2 + 2 * SAIL.ease * gap));
  for (let i = 1; i <= cells; i++) limit[i] = Math.min(limit[i], Math.sqrt(limit[i - 1] ** 2 + 2 * SAIL.gain * gap));
  for (let pass = 0; pass < 2; pass++) {
    const smooth = new Float64Array(cells + 1), half = 7;
    for (let i = 0; i <= cells; i++) {
      let sum = 0;
      for (let k = -half; k <= half; k++) sum += limit[Math.min(cells, Math.max(0, i + k))];
      smooth[i] = sum / (2 * half + 1);
    }
    limit = smooth;
  }
  const value = i => limit[Math.min(cells, Math.max(0, i))];
  function allowed(s, slope = false) {
    const f = Math.min(cells - 1e-9, Math.max(0, s / gap)), i = Math.floor(f), u = f - i;
    const a = value(i - 1), b = value(i), c = value(i + 1), d = value(i + 2);
    if (slope) return (.5 * (c - a) + u * (2 * a - 5 * b + 4 * c - d) + 1.5 * u * u * (3 * (b - c) + d - a)) / gap;
    return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  }
  // If the hull is already faster than a bend ahead allows, let it run on and
  // lose the way gradually instead of at once.
  const spare = Math.max(0, 1.08 * start.speed - allowed(0)), fade = 1.2 * start.speed + 2;
  const bends2 = (s, slope) => slope
    ? allowed(s, true) - spare * 6 * (s / fade) * (1 - s / fade) / fade * (s < fade)
    : allowed(s) + spare * (1 - ease(s / fade));
  // The slower of the throttle and the bend, without a corner between them.
  const least = (a, b) => a * b / Math.sqrt(Math.sqrt(a * a * a * a + b * b * b * b));
  // Throttle up over SAIL.rise and close the throttle over SAIL.brake.
  const glide = (t, total) => 1 - ease((t - (total - SAIL.brake)) / SAIL.brake);
  function sail(total, keep) {
    // The search for the arrival time can take coarser steps than the table.
    const h = keep ? STEP : 2 * STEP, steps = Math.max(1, Math.ceil(total / h - 1e-9));
    const g0 = Math.max(1e-4, glide(0, total)), g1 = (glide(h, total) - glide(0, total)) / h;
    // Start from the present speed and the present change of speed.
    const bend = bends2(0), now = Math.min(start.speed, .98 * bend);
    const power = now > 1e-6 ? (now ** -4 - bend ** -4) ** -.25 : 0;
    const share = now > 1e-6 ? (now / power) ** 5 : 1, lean = now > 1e-6 ? (now / bend) ** 5 : 0;
    const from = power / (top * g0);
    const kick = ((start.thrust - lean * bends2(0, true) * now) / share / (top * g0) - from * g1 / g0) * SAIL.rise;
    const throttle = t => {
      const u = t / SAIL.rise;
      if (u >= 1) return 1;
      return Math.max(0, from * (1 + u * u * (2 * u - 3)) + kick * u * (1 - u) ** 2 + u * u * (3 - 2 * u));
    };
    const speedAt = (t, s) => {
      const drive = top * throttle(t) * glide(t, total);
      return drive > 1e-9 ? least(drive, bends2(s)) : 0;
    };
    let w = 0, s = 0;
    for (let i = 0; i < steps; i++) {
      const t = i * h, v = speedAt(t, s);
      if (keep) keep(i, w, s, v);
      const half = speedAt(t + h / 2, s + v * h / 2);
      const mid = Math.min(last, w + v / rate(w) * h / 2);
      w = Math.min(last + 1, w + half / rate(mid) * h);
      s += half * h;
      if (w >= last && !keep) return last + (steps - i);
    }
    return w;
  }
  let low = .05, high = length / top + 6;
  while (sail(high) < last && high < 240) high *= 1.5;
  // The arrival time is found to a fraction of a step; the glide ends at rest.
  while (high - low > 2e-4) {
    const total = (low + high) / 2;
    if (sail(total) < last) low = total;
    else high = total;
  }
  const total = high, steps = Math.max(1, Math.ceil(total / STEP - 1e-9));
  const table = { total, steps, length, top, points,
    x: new Float64Array(steps + 1), z: new Float64Array(steps + 1), yaw: new Float64Array(steps + 1),
    tow: new Float64Array(steps + 1), speed: new Float64Array(steps + 1), left: new Float64Array(steps + 1) };
  // The coarse search and the fine table differ by a hair at the very end,
  // where the hull hardly moves. Stretch the fine run to end at the berth.
  const reached = new Float64Array(steps + 1);
  reached[steps] = sail(total, (i, w, s, v) => {
    reached[i] = w;
    table.speed[i] = v;
    table.left[i] = Math.max(0, length - s);
  });
  const fit = last / reached[steps];
  let yaw = start.yaw, trail = start.towYaw;
  for (let i = 0; i < steps; i++) {
    const at = Math.min(last, reached[i] * fit), q = curve.at(at), d = curve.at(at, 1);
    yaw += wrap(Math.atan2(-d.z, d.x) - yaw);
    // The bowl follows like a trailer and lines up astern for the berth.
    if (i) trail += Math.sin(yaw - trail) * table.speed[i - 1] / SAIL.tow * STEP;
    table.x[i] = q.x; table.z[i] = q.z; table.yaw[i] = yaw;
    table.tow[i] = yaw - wrap(yaw - trail) * ease(table.left[i] / 9);
  }
  const turns = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI;
  table.x[steps] = end.x; table.z[steps] = end.z; table.yaw[steps] = table.tow[steps] = turns;
  return table;
}

// A hull that has only just cast off is not sent round in a circle: it loses
// its way and settles back the length or so it has come.
function recall(start, end) {
  const total = 1.3 + .35 * distance(start, end) + .25 * start.speed, steps = Math.ceil(total / STEP);
  const table = { total, steps, length: distance(start, end), top: SAIL.speed, points: [], astern: true,
    x: new Float64Array(steps + 1), z: new Float64Array(steps + 1), yaw: new Float64Array(steps + 1),
    tow: new Float64Array(steps + 1), speed: new Float64Array(steps + 1), left: new Float64Array(steps + 1) };
  // Along the keel: from the present place, speed and thrust to rest at the berth.
  const p = table.length, v = start.speed * total, a = start.thrust * total * total;
  for (let i = 0; i <= steps; i++) {
    const u = Math.min(1, i * STEP / total), u2 = u * u, u3 = u2 * u;
    const place = p + v * u + a * u2 / 2 + (-10 * p - 6 * v - 1.5 * a) * u3 +
      (15 * p + 8 * v + 1.5 * a) * u3 * u + (-6 * p - 3 * v - .5 * a) * u3 * u2;
    const share = table.length > 1e-9 ? place / table.length : 0;
    table.x[i] = end.x + (start.x - end.x) * share;
    table.z[i] = end.z + (start.z - end.z) * share;
    table.yaw[i] = start.yaw * (1 - ease(u));
    table.tow[i] = start.towYaw * (1 - ease(u));
    table.left[i] = Math.abs(place);
    table.speed[i] = i ? Math.abs(place - before) / STEP : start.speed;
    var before = place;
  }
  return table;
}

// Only advance from simulation steps, never from a redraw, pause or resize.
export class BoatRoute {
  constructor(berth, homes = BUOYS) {
    this.homes = homes;
    this.berth = berth;
    this.reset();
  }
  reset(locked = false, home = this.homes[0]) {
    this.locked = locked;
    this.target = !locked && this.homes.includes(home) ? home : this.homes[0];
    this.origin = this.target;
    this.passage = null;
    const start = this.berth(this.target, 0);
    this.x = start.x;
    this.z = start.z;
    this.towYaw = this.yaw = this.age = this.remaining = this.clock = 0;
    this.speed = this.drive = this.eta = this.spin = 0;
    this.settle = Infinity;
    this.moving = false;
  }
  // Where the hull is on its passage, with what is needed to leave it smoothly.
  read(time) {
    const p = this.passage, f = Math.min(p.steps, time / STEP), i = Math.min(p.steps - 1, Math.floor(f)), u = f - i;
    const mix = k => p[k][i] + (p[k][i + 1] - p[k][i]) * u;
    return { x: mix("x"), z: mix("z"), yaw: mix("yaw"), towYaw: mix("tow"), speed: mix("speed"), remaining: mix("left"), i };
  }
  follow(p, dt) {
    const goal = this.locked ? this.homes[0] : nearestBuoy(p, this.homes);
    // A hull backing into its berth finishes that before it sets out again.
    if (goal !== this.target && !(this.moving && this.passage.astern)) {
      const start = { x: this.x, z: this.z, yaw: this.yaw, towYaw: this.towYaw, speed: 0, thrust: 0, curve: 0 };
      if (this.moving) {
        const { passage: old } = this, { i } = this.read(this.clock);
        const a = Math.max(0, i - 2), b = Math.min(old.steps, i + 3), run = old.left[a] - old.left[b];
        start.speed = this.speed;
        start.thrust = (old.speed[b] - old.speed[a]) / ((b - a) * STEP);
        start.curve = run > 1e-5 ? (old.yaw[b] - old.yaw[a]) / run * ease(this.speed) : 0;
      } else {
        this.origin = this.target;
        this.age = 0;
      }
      this.target = goal;
      const berth = this.berth(goal, 0);
      this.passage = this.moving && goal === this.origin && distance(this, berth) < 1.4 && Math.abs(this.yaw) < .2
        ? recall(start, berth) : passage(start, berth, this.homes);
      this.clock = 0;
      this.remaining = this.passage.length;
      this.eta = this.passage.total;
      this.moving = true;
    }
    if (!dt) return;
    if (!this.moving) {
      this.settle += dt;
      return;
    }
    this.age += dt;
    this.clock += dt;
    if (this.clock >= this.passage.total - 1e-9) {
      const berth = this.berth(this.target, 0);
      this.x = berth.x;
      this.z = berth.z;
      this.towYaw = this.yaw = this.remaining = this.speed = this.drive = this.eta = 0;
      // The hull rocks after it has sailed in, not when a reload puts it in its berth.
      this.settle = this.clock - this.passage.total > .5 ? Infinity : 0;
      this.passage = null;
      this.moving = false;
      return;
    }
    const now = this.read(this.clock);
    this.x = now.x;
    this.z = now.z;
    this.yaw = now.yaw;
    this.towYaw = now.towYaw;
    this.speed = now.speed;
    this.remaining = now.remaining;
    this.eta = this.passage.total - this.clock;
    // Lamp, wake and shadow follow the throttle instead of switching.
    this.drive = ease(this.speed / (.62 * SAIL.speed));
    this.spin += 20 * this.drive * dt;
  }
}

// After the stop the hull nods and swings on its own wash and comes to rest.
// Both are zero at the stop and after SAIL.settle; the hull keeps its place.
export function settleSway(seconds) {
  if (!(seconds >= 0) || seconds >= SAIL.settle) return { yaw: 0, pitch: 0 };
  const fade = ease(seconds / .45) * (1 - seconds / SAIL.settle) ** 2;
  return {
    yaw: .042 * Math.sin(seconds * 3.1 + .6) * fade,
    pitch: .034 * Math.sin(seconds * 5.2) * fade,
  };
}
