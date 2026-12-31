// The one finger of the dive: it steers when it slides, holds the lamp on when it rests on the submersible, and takes hold of a
// thing that can be drawn (the drop, the bag) when it begins there. Every touch is one of these. No page and no clock in here; places are in pixels, times in seconds.
import { stickAxes } from "./reef-controls.mjs?v=kid72";

export const PRESS = Object.freeze({
  after: .16,        // a rest this long on the submersible lights the lamp
  tap: .4,           // and one shorter than this was only a tap: the lamp has hardly come up
  short: .74,        // shorter than this it has not come up far enough to show anybody
  still: 13,         // a finger that wandered less than this is at rest
  early: .45, slip: 26, // soon after lighting, a slide this long was meant for steering
  far: 72,           // and later only a long one
  dead: 6,           // a trembling finger does not steer
  reach: 62,         // the least radius of the place that can be pressed
  hold: 58,          // and of the thing that can be taken hold of
});

export function createHand() {
  const touches = new Map();
  let knocked = null;
  const drag = touch => { touch.kind = "drag"; };
  const see = (touch, now) => {
    if (touch.kind === "rest" && now - touch.at >= PRESS.after) {
      touch.kind = touch.on ? "lamp" : "still";
      if (touch.on) touch.lit = now;
      else knocked = { x: touch.x0, y: touch.y0 };
    }
  };
  return {
    /** `sub`: where the submersible is on the screen, { x, y, r }. `thing`: what can be drawn now, { x, y, r }, or nothing. */
    down(id, x, y, sub, now, thing = null) {
      const held = thing && Math.hypot(x - thing.x, y - thing.y) <= Math.max(PRESS.hold, thing.r ?? 0);
      touches.set(id, { x0: x, y0: y, x, y, at: now, kind: held ? "grab" : "rest", on: Math.hypot(x - sub.x, y - sub.y) <= Math.max(PRESS.reach, sub.r) });
    },
    move(id, x, y, now) {
      const touch = touches.get(id);
      if (!touch) return;
      see(touch, now);
      touch.x = x;
      touch.y = y;
      if (touch.kind === "grab") return;
      const gone = Math.hypot(x - touch.x0, y - touch.y0);
      if (touch.kind === "lamp" ? gone > (now - touch.lit < PRESS.early ? PRESS.slip : PRESS.far) : touch.kind !== "drag" && gone > PRESS.still) drag(touch);
    },
    /** Returns "tap" or "short" when it was a press on the submersible too short to show anything. It is answered all the same, and counted nowhere. */
    up(id, now) {
      const touch = touches.get(id);
      touches.delete(id);
      if (!touch?.on || !["rest", "lamp"].includes(touch.kind)) return null;
      return touch.kind === "rest" || now - touch.at < PRESS.tap ? "tap" : now - touch.at < PRESS.short ? "short" : null;
    },
    clear() { touches.clear(); knocked = null; },
    /** `knock`: a rest on empty water, told once. `stick`: where the steering finger began and where it is. `grab`: the finger that holds a thing. */
    read(now) {
      let x = 0, d = 0, lamp = false, stick = null, grab = null;
      for (const [id, touch] of touches) {
        see(touch, now);
        if (touch.kind === "grab") grab ??= { id, x: touch.x, y: touch.y };
        if (touch.kind === "lamp") lamp = true;
        if (touch.kind !== "drag") continue;
        const axes = stickAxes(touch.x - touch.x0, touch.y - touch.y0);
        stick = { x: touch.x0, y: touch.y0, dx: axes.x, dy: axes.z };
        if (axes.length > PRESS.dead) { x = axes.x; d = axes.z; }
      }
      const knock = knocked;
      knocked = null;
      return { x, d, lamp, stick, knock, grab };
    },
  };
}
