// A separate stretch of sea. The weir's swimmer resolves that particular wall and its gap inside
// every substep. On another ground use the same stroke and timing, against its own edges and floor.
import { SWIM, TIDE, newFloater, afloat as floats, giveRoom, feelsHeld, quickly } from "./yaeyama-sea.mjs?v=kid75";
import { strokeStep } from "./kid-stroke.mjs?v=kid75";

// `people`: who else is in the water, each { x, z } where they are now. `deep`: the sea stands far over his head here.
// `turns`: how he comes round to where the thumb points; Okinawa has `gently` of yaeyama-sea.mjs, Ningaloo is as it was.
export function otherGround({ bottom, keepClear, blocked = () => null, groundUnder = bottom,
  depthAt = (x, z, level) => level - bottom(x, z),
  swimHeight = (x, z, level) => Math.max(level - SWIM.level, groundUnder(x, z, level) + SWIM.clear), people = [], deep = false, turns = quickly }) {
  const blend = rate => 1 - Math.exp(-rate * SWIM.step);
  return {
    bottom, depthAt, keepClear, groundUnder, blocked, deep,
    // The weir's low tide is its own: elsewhere he swims from the hip on, whatever the level.
    afloat: (was, depth) => floats(was, depth, TIDE.full),
    newFloater(x, z, heading, vx, vz, level) {
      return { ...newFloater(x, z, heading, vx, vz, level), y: swimHeight(x, z, level) };
    },
    swim(p, intent, dt, level) {
      p.carry += dt;
      while (p.carry >= SWIM.step - 1e-9) {
        p.fromX = p.x; p.fromZ = p.z; p.fromHeading = p.heading;
        const push = intent.mode === "walk" ? intent.speed : 0;
        turns(p, intent, SWIM.step);
        const drive = strokeStep(p, Math.sin(p.heading) * push, -Math.cos(p.heading) * push, SWIM.step);
        const x = drive.x * SWIM.speed, z = drive.z * SWIM.speed;
        const rate = blend(Math.abs(x) + Math.abs(z) > .01 ? SWIM.gather : SWIM.halt);
        p.driveX += (x - p.driveX) * rate;
        p.driveZ += (z - p.driveZ) * rate;
        if (!drive.gain) p.driveX = p.driveZ = 0;
        if (p.stroke) p.stroke.gain = drive.gain;
        p.vx = p.driveX * drive.gain;
        p.vz = p.driveZ * drive.gain;
        p.x += p.vx * SWIM.step;
        p.z += p.vz * SWIM.step;
        const roomed = giveRoom(p, people, SWIM.step);
        if (keepClear(p, level) || roomed) { p.vx = (p.x - p.fromX) / SWIM.step; p.vz = (p.z - p.fromZ) / SWIM.step; }
        feelsHeld(p, SWIM.step);
        p.cruise = Math.min(1, Math.hypot(p.vx, p.vz) / SWIM.speed);
        p.y += (swimHeight(p.x, p.z, level) - p.y) * blend(6);
        p.carry -= SWIM.step;
      }
    },
  };
}
