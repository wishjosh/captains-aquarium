import { bottom, DEN, HALF_WIDTH, LIMIT_Z, routeDepth } from "./reef-sea.mjs?v=kid53";
import { deltaAngle, fishBodyClear, rockBlocksTrack } from "./reef-motion.mjs?v=kid53";
import { reefSizes } from "./reef-size.mjs?v=kid53";
import { edgeMark } from "./reef-compare.mjs?v=kid53";
import { fishBlow, layBlow, part, touch } from "./kid-brace.mjs?v=kid53";

export const GROUPER = 8;
export const CHASE = Object.freeze({
  approach: 3.85, turn: .24, tells: [1.42, 1.37, 1.33], dashSpeed: 5.35, escapeSpeed: 7.6,
  lane: .93, lead: .78, reach: 2.6, gate: 3.1, stop: .53, hide: .19, pose: 3.2, stay: 7, flash: .48,
  // Only a captain on guard stops it (kid-guard.mjs): anywhere along the way from
  // `guardGate` on, and this far to either side, where its flank still meets an open arm.
  // The tells are .15 s longer than they were: the time it takes to press.
  // It is stopped when it has run up to them (`guardReach`), not from a way off.
  guardLane: 1.5, guardGate: .6, guardReach: 1.6,
  shows: .5, // seconds into the tell before the way lights up: the head turns first
});
const words = {
  rest: "바위굴 앞으로 가 봐요.",
  tell: "어느 쪽을 보나요?",
  dash: "앞질러 길을 막아요!",
  block: "막았어요!",
  miss: "바위 그늘로 숨었어요. 다시 가 봐요.",
  pose: "지금이에요! 사진을 찍어요.",
  radio: "자바리는 달아나기 전에 고개를 먼저 돌린단다. 그쪽 길에 먼저 가서 막아 보렴.",
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const headingTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const SWIM_LIFT = 1.68;
const water = (x, z) => ({ x, y: -routeDepth(z, x) + SWIM_LIFT, z });
const interpolate = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t,
});
const den = water(DEN[0], DEN[1] + DEN[3] + 1.17);
// Open water immediately beside the existing rock faces on the deep shelf.
export const refuges = Object.freeze([
  den, water(5, -101.35), water(17.9, -102.7), water(12, -95.65),
  water(1, -102.5), water(-3, -103.15), water(18.7, -97.95),
  water(-2, -97.2), water(4, -96.25), water(22, -101.2),
  water(8.5, -98.7), water(15, -95.1), water(1.4, -99.1), water(19.8, -94.8),
  water(-1, -94), water(6.8, -94.2), water(23, -96), water(10, -94),
].map(Object.freeze));

export function chaseClear(a, b) {
  // Leave room to turn anywhere along a run, including at a block.
  const body = reefSizes[GROUPER];
  const hull = { ...body, width: Math.max(body.front, body.tail), below: Math.max(body.below, .47) };
  const samples = Math.max(1, Math.ceil(distance(a, b) / .22));
  for (let i = 0; i <= samples; i++) {
    const p = interpolate(a, b, i / samples);
    if (Math.abs(p.x) + hull.width > HALF_WIDTH || p.z - hull.width < LIMIT_Z ||
        !fishBodyClear(p, 0, hull) || p.y < bottom(p.x, p.z) + .85) return false;
  }
  return !rockBlocksTrack(a, b, .48, 1);
}

// A block is a bump. The fish runs on into the swimmer, is stopped there and
// held off them until it leaves: only what is drawn changes, and the swimmer
// is kept out of its body while it stands. The rules above know nothing of it.
export function blockScene(fish, bump) {
  const body = reefSizes[GROUPER], still = { squash: 0, bow: 0, roll: 0 };
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  let run = null;
  return {
    begin(state, player) {
      const heading = state.route.heading, x = Math.sin(heading), z = Math.cos(heading);
      const gap = reach => touch({ x: state.pos.x + x * reach, z: state.pos.z + z * reach }, heading, body, player).gap;
      // Where its nose meets them: on ahead, or back from where the rules stopped it.
      // Passing just wide of them, it is stopped where it comes nearest.
      let reach = 0;
      if (gap(0) > 0) {
        let least = gap(0);
        for (let ahead = .04; ahead <= CHASE.reach; ahead += .04) {
          const room = gap(ahead);
          if (room <= 0) break;
          if (room >= least && ahead > reach + .3) break;
          if (room < least) {
            least = room;
            reach = ahead;
          }
        }
      } else while (reach > -2 && gap(reach) <= 0) reach -= .04;
      const turn = deltaAngle(heading, state.third ? state.heading : state.escape.heading);
      run = { heading, x, z, reach, rest: Math.min(0, reach), lunge: reach > 0 ? Math.max(.03, Math.min(.14, reach / CHASE.dashSpeed)) : 0,
        side: turn < 0 ? -1 : 1, age: 0, hit: null, struck: 0, leave: 0 };
    },
    paint(state, player, dt) {
      let pos = state.pos, pose = still;
      if (run && !["block", "pose", "escape"].includes(state.phase)) run = null;
      if (run) {
        run.age += dt;
        if (state.phase === "escape") run.leave += dt;
        if (!run.hit && run.age >= run.lunge) {
          const at = { x: state.pos.x + run.x * run.reach, z: state.pos.z + run.z * run.reach };
          const meet = touch(at, run.heading, body, player);
          run.hit = { kind: "front", power: .8, off: 0, side: run.side, nx: meet.nx, nz: meet.nz,
            x: at.x + run.x * (body.front - .1), z: at.z + run.z * (body.front - .1) };
          run.struck = run.age;
          bump(run.hit, run.heading, state.pos.y);
        }
        const since = run.age - run.struck;
        // Out to the blow, back to where it may stand, and off with the rules when it goes.
        const out = (run.hit ? run.rest + (run.reach - run.rest) * (1 - ease(since / .3)) : run.reach * run.age / run.lunge) *
          (1 - ease(run.leave / .25));
        pos = { x: state.pos.x + run.x * out, y: state.pos.y, z: state.pos.z + run.z * out };
        if (run.hit) pose = fishBlow(run.hit, since, state.phase === "pose" ? 1.3 : .5);
        if (state.phase !== "escape") {
          // A swimmer with rock at their back gives no more: then the fish does.
          const left = part(pos, state.heading, body, player);
          pos.x += left.x;
          pos.z += left.z;
        }
        if (run.leave >= .25 && since > 1.8) run = null;
      }
      layBlow(fish.node, fish.baseScale, pos, state.heading, pose, body);
      fish.heading = state.heading;
    },
    reset() {
      run = null;
      layBlow(fish.node, fish.baseScale, fish.node.position, fish.heading, still, body);
    },
  };
}

export function newChase(random = Math.random) {
  return {
    phase: "rest", time: 0, round: 0, misses: 0, radio: false, radioLeft: 0,
    pos: den, completed: [], heading: 0, visited: false, random,
  };
}

function routesFrom(from) {
  return refuges.flatMap(to => {
    const length = distance(from, to);
    if (length < 4 || length > 14.5 || !chaseClear(from, to)) return [];
    return [{ from, to, length, heading: headingTo(from, to) }];
  });
}
const paths = new Map(refuges.map(p => [p, routesFrom(p)]));
const angleBetween = (a, b) => Math.abs(deltaAngle(a, b));
const unused = (state, to) => state.completed.every(p => distance(p, to) > 2.8);

// On this pitched camera a swimmer coming from below puts the helmet
// above their centre. Signal earlier within that narrow approach cone.
function withinReach(pos, player) {
  const d = distance(pos, player);
  const south = Math.max(0, (player.z - pos.z) / (d || 1));
  return d <= CHASE.approach + south ** 6;
}

function prepareRun(state, player, retry = false) {
  const from = state.pos;
  const playerAngle = headingTo(from, player);
  const routes = paths.get(from).filter(r => r.length >= 5 && unused(state, r.to));
  // Re-aim only once per departure. Never shorten the replacement signal.
  const alternatives = routes.filter(r => angleBetween(r.heading, state.heading) > .65);
  const options = (retry && alternatives.length ? alternatives : routes).map(r => {
    const angle = angleBetween(playerAngle, r.heading);
    const turn = angleBetween(state.heading, r.heading);
    const rating = Math.abs(angle - 1.36) + (turn < .7 ? .95 : 0) +
      (retry ? (Math.PI - turn) * 2 : 0) + .055 * r.length + state.random() * 1.8;
    return { ...r, rating };
  }).sort((a,b) => a.rating - b.rating);
  state.route = retry ? options.find(r => r.to !== state.route.to) : options[0];
  state.recent = { x: player.x, z: player.z };
  state.turnFrom = state.heading;
  state.approach = { x: player.x, z: player.z };
  state.retry = retry;
  state.phase = "tell";
  state.time = 0;
  state.visited = true;
}

function escapeRoute(state, player) {
  const { route, pos } = state;
  // Check the actual point of interception, including the full turning circle.
  const ways = routesFrom(pos).filter(r => r.to !== route.to), far = ways.filter(r => distance(route.from, r.to) > 4);
  // Stopped close to where it set off there may be no such way: then any other way, or back where it came from.
  const open = [far.filter(r => unused(state, r.to) && angleBetween(route.heading, r.heading) > .75),
    far.filter(r => unused(state, r.to)), far, ways].find(list => list.length);
  if (!open) return { from: pos, to: route.from, length: distance(pos, route.from), heading: headingTo(pos, route.from) };
  return open.map(r => ({ ...r, rating: Math.abs(r.length - 8.5) + 2 * Math.max(0, 5 - distance(r.to, player))
      + state.random() * 3 }))
    .sort((a,b) => a.rating - b.rating)[0];
}

function lanePosition({ from, to, length }, player) {
  const dx = (to.x - from.x) / length, dz = (to.z - from.z) / length;
  const x = player.x - from.x, z = player.z - from.z;
  return { along: x * dx + z * dz, side: Math.abs(x * dz - z * dx) };
}

export function stepChase(state, player, dt) {
  state.time += dt;
  state.radioLeft = Math.max(0, state.radioLeft - dt);
  const { phase, time, route, pos } = state;
  if (phase === "rest" || phase === "miss") {
    if ((!state.visited || time >= CHASE.hide) &&
        withinReach(pos, player) && Math.abs(pos.y - player.y) < 2.2 &&
        !rockBlocksTrack(player, pos, 0, .78)) prepareRun(state, player);
  } else if (phase === "tell") {
    const duration = CHASE.tells[state.round] + (state.misses >= 2 ? .25 : 0);
    const t = Math.min(1, time / CHASE.turn);
    state.heading = state.turnFrom + deltaAngle(state.turnFrom, route.heading) * t * t * (3 - 2 * t);
    const { along, side } = lanePosition(route, player);
    if (time >= duration) {
      if (!state.retry && !player.guard?.on && along > 0 && along < CHASE.gate && side <= CHASE.lane &&
          distance(player, state.recent) < .25) {
        prepareRun(state, player, true);
        return "turn";
      }
      state.phase = "dash";
      state.heading = route.heading;
      state.time = 0;
    } else if (time < duration - .18) state.recent = { x: player.x, z: player.z };
  } else if (phase === "dash" || phase === "escape") {
    const travel = Math.min(route.length, time * (phase === "escape" ? CHASE.escapeSpeed : CHASE.dashSpeed));
    state.pos = travel < route.length ? interpolate(route.from, route.to, travel / route.length) : route.to;
    const { along, side } = lanePosition(route, player);
    if (phase === "dash" && player.guard?.on && travel >= CHASE.guardGate && along >= travel + CHASE.lead &&
        along <= Math.min(route.length, travel + CHASE.guardReach) && side <= CHASE.guardLane &&
        Math.abs(player.y - interpolate(route.from, route.to, along / route.length).y) < 1.55) {
      state.phase = "block";
      state.time = 0;
      state.misses = 0;
      state.third = state.round === 2;
      if (!state.third) {
        state.escape = escapeRoute(state, player);
        state.completed.push(route.from);
        state.round++;
      }
      return "block";
    }
    if (travel >= route.length) {
      state.time = 0;
      if (phase === "escape") {
        state.phase = "rest";
        return null;
      }
      state.phase = "miss";
      state.misses++;
      if (state.misses === 3 && !state.radio) {
        state.radio = true;
        state.radioLeft = 6;
        return "radio";
      }
      return "miss";
    }
  } else if (phase === "block") {
    const target = state.third ? (Math.sin(state.heading) >= 0 ? Math.PI / 2 : -Math.PI / 2) : state.escape.heading;
    const turn = Math.max(0, Math.min(1, (time - .24) / (CHASE.stop - .24)));
    state.heading = route.heading + deltaAngle(route.heading, target) * turn;
    if (time >= CHASE.stop) {
      state.phase = state.third ? "pose" : "escape";
      if (!state.third) state.route = state.escape;
      state.time = 0;
    }
  } else if (phase === "pose" && time >= CHASE.pose && distance(pos, player) > CHASE.stay) {
    // Worn out, it rests as long as the captain stays by it.
    state.third = false;
    state.phase = "escape";
    state.heading = route.heading;
    state.time = distance(route.from, pos) / CHASE.escapeSpeed;
  } else if (phase === "flash" && time >= CHASE.flash) {
    state.phase = "note";
    return "note";
  }
  return null;
}

// The way of the run from where the fish is now, just under its belly, for
// the light in the water. Nothing shows until the head has turned.
export function chaseLane(state) {
  const { phase, route, pos } = state;
  if (phase !== "dash" && !(phase === "tell" && state.time >= CHASE.shows)) return null;
  const under = reefSizes[GROUPER].below + .08, length = distance(pos, route.to), count = Math.max(2, Math.ceil(length / .5) + 1);
  return Array.from({ length: count }, (_, i) => {
    const p = interpolate(pos, route.to, i / (count - 1));
    return { x: p.x, y: p.y - under, z: p.z };
  });
}
// Not braced in its way, the swimmer is brushed past: eased out of its body, and told so once a run.
function shoulder(state, player, dt, bump) {
  if (state.phase !== "dash" || Math.abs(player.y - state.pos.y) > 1.55) return;
  const body = reefSizes[GROUPER], meet = touch(state.pos, state.heading, body, player);
  if (meet.gap >= 0) return;
  if (state.brushed !== state.route) {
    state.brushed = state.route;
    const x = Math.sin(state.heading), z = Math.cos(state.heading), off = meet.nx * z - meet.nz * x;
    bump({ kind: "brush", power: .7, off, side: off > 0 ? -1 : 1, nx: meet.nx, nz: meet.nz,
      x: state.pos.x + x * body.front, z: state.pos.z + z * body.front }, state.heading, state.pos.y);
  }
  part(state.pos, state.heading, body, player, undefined, 8 * dt);
}
// What the button and the light are told on every step.
function tell(guard, state) {
  if (state.phase === "tell" || state.phase === "dash") {
    const way = chaseLane(state);
    guard?.watch(state.pos, way, way?.at(-1), state.route);
  } else if (state.phase === "block") guard?.watch(state.pos, null, null, state.route, false);
}

// The chase of the third chapter, on the run rules and cues above. Its camera is the
// chapter's own button: reef-compare.mjs takes the picture while the fish is `posing`.
export function createChapterChase({ element, world, audio, radio, capture, bump, guard }) {
  const hud = element("hud");
  const fish = world.animals.find(f => f.s === GROUPER);
  const notices = hud.querySelector(".bottom-ui");
  const [edge, head, dot] = ["field-chase-edge", "chase-head", "chase-fish"].map(id => {
    const node = document.createElement("div");
    node.id = id;
    node.hidden = true;
    node.setAttribute("aria-hidden", "true");
    hud.append(node);
    return node;
  });
  const count = document.createElement("div");
  count.id = "chase-count";
  count.innerHTML = "<i></i><i></i><i></i>";
  count.hidden = true;
  notices.append(count);
  let state, photo, materials;
  const scene = blockScene(fish, bump);
  const place = (node, x, y) => {
    node.style.left = x + "px";
    node.style.top = y + "px";
  };
  function reset() {
    if (state) {
      for (const { material, units, offset } of materials) {
        material.polygonOffsetUnits = units;
        material.polygonOffset = offset;
      }
      fish.struggling = false;
      world.stirSand(fish.node.position, 0);
      scene.reset();
    }
    state = photo = null;
    count.hidden = edge.hidden = head.hidden = dot.hidden = true;
  }
  return {
    reset,
    get active() { return !!state; },
    get betweenRuns() { return state?.phase === "rest" || state?.phase === "miss"; },
    get status() { return state ? words[state.phase] : ""; },
    get posing() { return state?.phase === "pose" ? state.pos : null; },
    taken(picture) {
      for (const { material } of materials) material.polygonOffset = false;
      photo = picture;
      state.phase = "flash";
      state.time = 0;
    },
    controls(f) { return !!state && f === fish; },
    step(player, dt, eligible, interrupted) {
      if (!eligible) {
        if (state) reset();
        return;
      }
      if (!state && !interrupted && !fish.caught && distance(player, den) < 15 && Math.abs(player.y - den.y) < 4.2) {
        state = newChase();
        fish.den = null;
        materials = [];
        fish.node.traverse(node => {
          if (!node.isMesh) return;
          for (const material of [node.material].flat()) {
            if (materials.some(item => item.material === material)) continue;
            materials.push({ material, units: material.polygonOffsetUnits, offset: material.polygonOffset });
            material.polygonOffsetUnits = -1200000;
          }
        });
      }
      if (!state) return;
      const event = interrupted && state.phase !== "flash" ? null : stepChase(state, player, dt);
      for (const { material } of materials) material.polygonOffset = state.phase === "tell" || state.phase === "pose";
      if (event === "block") scene.begin(state, player);
      else if (!interrupted) shoulder(state, player, dt, bump);
      if (!interrupted) tell(guard, state);
      scene.paint(state, player, dt);
      fish.struggling = ["tell", "dash", "escape"].includes(state.phase);
      world.stirSand(fish.node.position, state.phase === "block" ? 1 - .76 * state.time / CHASE.stop :
        state.phase === "tell" ? .52 * Math.max(0, 1 - state.time) : 0);
      if (event === "radio") {
        audio.cue("secured");
        const round = state.round;
        radio(words.radio, { valid: () => state?.round === round && !state.third });
      }
      if (event === "note") capture(photo);
    },
    frame(player, visible) {
      count.hidden = edge.hidden = head.hidden = dot.hidden = true;
      if (!state || !visible || ["flash", "note"].includes(state.phase)) return;
      const { phase, heading, pos } = state;
      const successes = state.round + Number(!!state.third);
      count.hidden = false;
      count.setAttribute("aria-label", successes + "/3");
      [...count.children].forEach((node, i) => node.classList.toggle("filled", i < successes));
      const p = world.project(pos), origin = world.project(player);
      const width = hud.clientWidth, height = hud.clientHeight;
      const box = notices.getBoundingClientRect();
      const top = p.x > box.right + 23 ? 26 : Math.min(height - 110, box.bottom + 19);
      const slope = ["miss", "rest", "escape"].includes(phase) && Math.abs(player.y - pos.y) >= 1.75;
      const inside = p.x >= 12 && p.x <= width - 12 && p.y >= top && p.y < height - 12 && Math.abs(p.depth) <= 1;
      if (!inside || slope) {
        const target = slope ? world.project({ ...pos, y: player.y }) : p;
        const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
        const radius = Math.min(104, width * .29, height * .22);
        const mark = edgeMark({ x: p.x, y: p.y < top ? -1 : p.y }, width, height, top);
        if (inside) place(edge, origin.x + radius * Math.cos(angle), origin.y + radius * Math.sin(angle));
        else place(edge, mark.x, mark.y);
        edge.style.setProperty("--turn", angle + "rad");
        edge.hidden = false;
      } else if (phase !== "tell") {
        place(dot, p.x, p.y - 15);
        dot.hidden = phase === "pose";
      } else if (state.round === 0 || state.misses >= 2) {
        const point = world.project({ x: pos.x + Math.sin(heading), y: pos.y, z: pos.z + Math.cos(heading) });
        head.style.setProperty("--turn", Math.atan2(point.y - p.y, point.x - p.x) + "rad");
        place(head, Math.min(width - 23, Math.max(23, p.x)), Math.max(23, p.y - 37));
        head.hidden = false;
      }
    },
  };
}
