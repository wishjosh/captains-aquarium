let habitMeter, flightCue;

const limbs = [
  ["pelvis", "spine_03", .44], ["spine_03", "neck_01", .42],
  ...["l", "r"].flatMap(s => [
    ["upperarm_" + s, "lowerarm_" + s, .23], ["lowerarm_" + s, "hand_" + s, .23],
    ["thigh_" + s, "calf_" + s, .27], ["calf_" + s, "foot_" + s, .23],
  ]),
];
const nearest = (p, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return { x: a.x + t * dx, y: a.y + t * dy };
};

// Use projected rig joints and the film, in CSS pixels. The previous rendered
// pose is carried to this substep's swimmer position while the camera follows.
export function habitRoom(world, player, helmetRadius) {
  const { captain, project, T } = world;
  const root = captain.root.position;
  const shift = new T.Vector3(player.x - root.x, player.y - root.y, player.z - root.z);
  const point = new T.Vector3();
  const at = marker => project(marker.getWorldPosition(point).add(shift));
  const basis = project(player), scale = Math.abs(project({ ...player, x: player.x + 1 }).x - basis.x);
  const head = at(captain.equipment?.center ?? captain.bones.Head);
  const film = helmetRadius * scale;
  const next = project({ x: player.x + player.vx * .36, y: player.y, z: player.z + player.vz * .36 });
  const advance = { x: next.x - basis.x, y: next.y - basis.y };
  const bones = limbs.filter(([a, b]) => captain.bones[a] && captain.bones[b])
    .map(([a, b, r]) => [at(captain.bones[a]), at(captain.bones[b]), r * scale]);
  const circles = [...bones, [head, head, film]];
  return {
    head,
    belowHead(p) { return project(p).y > head.y; },
    labelClear(x, y, width, height) {
      const dx = Math.max(0, Math.abs(x - head.x) - width / 2);
      const dy = Math.max(0, Math.abs(y - head.y) - height / 2);
      return Math.hypot(dx, dy) > film + 4;
    },
    clear(p, radius, margin = 0) {
      const projected = project(p);
      return circles.every(([a, b, r]) => {
        const q = nearest(projected, a, b);
        const gap = Math.hypot(projected.x - q.x, projected.y - q.y);
        return gap > r + radius * scale + (a === head ? margin : Math.min(margin, 8));
      });
    },
    sidestep(p, radius, side) {
      const q = project(p);
      let step = 0;
      for (const [a, b, r] of circles) {
        const want = r + radius * scale + 21;
        for (const dot of [a, b, nearest(q, a, b)]) {
          const forward = side * advance.x > 0 ? advance : { x: 0, y: 0 };
          for (const t of [0, 1]) {
            const height = Math.abs(q.y - dot.y - t * forward.y);
            if (height < want) step = Math.max(step, Math.sqrt(want * want - height * height) - side * (q.x - dot.x - t * forward.x));
          }
        }
      }
      return step / Math.max(1, scale);
    },
  };
}

// The tracking meter takes precedence over nearby fish's special cues.
export function fishHabitTarget(tracked, lionBeside, gurnardBeside, canMeet) {
  if (tracked) return null;
  const lion = lionBeside(), gurnard = gurnardBeside();
  if (gurnard?.gurnard.plan) return gurnard;
  return [lion, gurnard].find(f => f && !f.lionBusy && !f.gurnardBusy && canMeet(f.s) && !f.label.hidden) ?? null;
}

// A compact progress strip leaves the fish and its fins visible. The short
// arrow echoes the lean, then the sand mark shows where the glide will end.
export function showFishHabit(fish, project, place) {
  if (!habitMeter) {
    const tags = document.getElementById("name-tags");
    habitMeter = document.createElement("div");
    habitMeter.id = "fish-habit-meter";
    habitMeter.setAttribute("role", "meter");
    habitMeter.setAttribute("aria-valuemin", "0");
    habitMeter.setAttribute("aria-valuemax", "3");
    for (let i = 0; i < 3; i++) habitMeter.append(document.createElement("i"));
    flightCue = document.createElement("i");
    flightCue.id = "gurnard-flight-cue";
    flightCue.setAttribute("aria-hidden", "true");
    tags.append(habitMeter, flightCue);
  }
  const state = fish?.gurnard ?? fish?.lionfish;
  habitMeter.hidden = !state;
  flightCue.hidden = !fish?.gurnard?.plan;
  if (!state) return;
  const value = String(state.progress);
  if (habitMeter.getAttribute("aria-valuenow") !== value) habitMeter.setAttribute("aria-valuenow", value);
  habitMeter.setAttribute("aria-label", fish.gurnard ? "성대 수집 물방울" : "쏠배감펭 수집 물방울");
  for (let i = 0; i < 3; i++) habitMeter.children[i].classList.toggle("filled", i < state.progress);
  const q = project(fish.node.position);
  const water = document.getElementById("water");
  const insideX = x => Math.max(35, Math.min(water.clientWidth - 35, x));
  const insideY = y => Math.max(115, Math.min(water.clientHeight - 95, y));
  const tag = fish.habitTag ?? (!flightCue.hidden ? { x: insideX(q.x), y: insideY(q.y - 42) } : null);
  habitMeter.hidden = !tag;
  if (tag) place(habitMeter, tag.x, tag.y);
  if (flightCue.hidden) return;
  const target = project({ ...state.plan.to, y: state.plan.from.y });
  const dx = target.x - q.x, dy = target.y - q.y;
  const x = insideX(target.x), y = insideY(target.y);
  const arrow = state.phase === "lean" || x !== target.x || y !== target.y;
  flightCue.classList.toggle("lean", arrow);
  if (arrow) {
    const gap = Math.hypot(dx, dy) || 1;
    flightCue.style.setProperty("--direction", Math.atan2(dy, dx) + "rad");
    place(flightCue, insideX(q.x + 43 * dx / gap), insideY(q.y + 43 * dy / gap));
  } else place(flightCue, x, y);
}

// The chart prompt keeps its usual place and occupies one of the two slots.
export function noticeSlots({ chart, urgent, memo, timed, breath, buoy, note }) {
  const slots = [];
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
