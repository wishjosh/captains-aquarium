// Reading what is written on the sand, by hand: a finger follows a trail and every mark gives under it with a small crunch and keeps a warm light;
// then a foot is drawn over it, a deep line across both tracks, so that nobody counts it again. For the turtles' crawls, and for any other trail
// that has the same parts (marks, legs, gait, box).
import { T, LOOK } from "./ningaloo-shore-view.mjs?v=kid71";
import { bits } from "./yaeyama-hands-shapes.mjs?v=kid71";
import { crossing, follow, FOLLOW, lineOver, nearestMark } from "./ningaloo-shore-tracks.mjs?v=kid71";

const inBox = (c, p, more) => p.x > c.box.west - more && p.x < c.box.east + more && p.z > c.box.north - more && p.z < c.box.south + more;
export function reader(stage, trails, { lines = true, onMet, onFollowed, onLined } = {}) {
  const { sand, sound, captain, shore } = stage, grains = bits(stage.scene, LOOK.morning.lit, 60, .035), waiting = [];
  let quiet = 0, tracing = null, lining = null;
  const under = p => shore.ground(p.x, p.y, .12);
  // Marks that have been met: each is pressed in a little deeper and lit, and speaks when its turn comes.
  function press(c, met) {
    for (const m of met) {
      if (c.press) c.press(sand, m);
      else { sand.row(m, c.gait, 1.18); sand.light(m.x, m.z, c.gait.half * 1.02, .85); }
      if (waiting.length < 7) waiting.push({ m, c });
      onMet?.(c, m);
    }
  }
  function trace(c, p) {
    const from = under(p);
    tracing = { c, at: from };
    stage.still = true;
    // Coming down can already be enough: then it is said here, not only when the finger moves.
    const first = follow(c, from, from);
    press(c, first.met);
    if (first.done) onFollowed?.(c);
    return {
      move(p2) {
        const to = under(p2), { met, done } = follow(c, tracing.at, to);
        tracing.at = to;
        press(c, met);
        if (done) onFollowed?.(c);
      },
      drop() { tracing = null; stage.still = false; stage.lead = null; },
    };
  }
  function draw(c, p) {
    lining = { c, at: under(p), speed: 0 };
    stage.still = true;
    return {
      move(p2) {
        const to = under(p2), from = lining.at, far = Math.hypot(to.x - from.x, to.z - from.z);
        if (far < .05) return;
        lining.at = to;
        lining.speed = Math.min(1, lining.speed + far * 1.6);
        sand.groove([[from.x, from.z, .115], [to.x, to.z, .115]], .17, { rim: .7 });
        if (Math.random() < .5) grains.throw({ x: to.x, y: .08, z: to.z }, { n: 2, out: .5, up: .8, life: .4 });
        if (lineOver(c, from, to)) onLined?.(c);
      },
      drop() { lining = null; stage.still = false; stage.lead = null; sound.drag(0); },
    };
  }
  return {
    grains, get tracing() { return tracing?.c ?? null; }, get lining() { return lining?.c ?? null; },
    // The trail a finger that comes down here means.
    take(p) {
      const g = under(p);
      if (!g) return null;
      const near = trails.filter(c => inBox(c, g, 1)).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x));
      for (const c of near) if (!c.followed && nearestMark(c, g).far < FOLLOW.start) return trace(c, p);
      for (const c of near) if (lines && c.followed && !c.lined && g.z > 2 && g.z < 8) return draw(c, p);
      return null;
    },
    frame(dt) {
      grains.step(dt);
      quiet -= dt;
      if (waiting.length && quiet <= 0) {
        const { m, c } = waiting.shift();
        quiet = waiting.length > 4 ? .034 : .055;
        c.speak ? c.speak(sound, m) : sound.crunch(m.side * .6, c.gait.pair ? 1 : .85 + .15 * m.side);
        if (c.gait.pair) sound.crunch(0, .5);
        grains.throw({ x: m.x + Math.cos(m.turn) * (m.side || 1) * c.gait.half * .7, y: .06, z: m.z + Math.sin(m.turn) * (m.side || 1) * c.gait.half * .7 }, { n: 3, out: .55, up: .9, life: .4 });
        stage.shake(8);
      }
      if (tracing) {
        // He goes along beside the finger, on the side away from the other track.
        const { c, at } = tracing, { mark, far } = nearestMark(c, at), out = (mark.x >= c.x ? 1 : -1) * (c.gait.half + .62);
        if (far < 2.2) stage.lead = { x: mark.x + out, z: mark.z + .25, near: .3, fast: .85, face: out > 0 ? -Math.PI / 2 : Math.PI / 2 };
      }
      if (lining) {
        lining.speed *= Math.exp(-5 * dt);
        sound.drag(lining.speed);
        stage.lead = { x: lining.at.x, z: lining.at.z + .22, near: .12, fast: 1 };
      }
    },
    // Where the finger that shows how goes: along the first of a trail, or across both its tracks.
    alongFirst: (c, u = 1) => { const { way } = c.legs[0], p = way[Math.floor((way.length - 1) * u)]; return shore.project({ x: p.x, y: .1, z: p.z }); },
    across(c, k, z = 4.6) { const a = crossing(c, 0, z), b = crossing(c, 1, z), s = Math.sign(b.x - a.x) || 1; return shore.project({ x: k ? b.x + .9 * s : a.x - .9 * s, y: .1, z }); },
    close() { grains.mesh.geometry.dispose(); },
  };
}
void T;
