// The ring that fills beside an animal while he stays by it as it should be done. The rule of its filling is that of yaeyama-habits.mjs.
import { RING, newRing, stepRing } from "./yaeyama-habits.mjs?v=kid79";

// `bottom(x, z)`: the height of the ground he is on now.
export function seaRing(meter, view, bottom) {
  const rings = { fill: newRing(), who: null };
  return {
    clear() { Object.assign(rings, { fill: newRing(), who: null }); },
    get value() { return rings.fill.fill; },
    // The ring that fills beside `who`; when it is full, `then` is told who it was and where.
    fill(who, at, dt, seconds, then) {
      if (rings.who !== who && who) { rings.who = who; rings.fill = newRing(); }
      const full = stepRing(rings.fill, !!who, dt, seconds);
      rings.seconds = seconds ?? RING.seconds;
      if (at) rings.at = { x: at.x, z: at.z, heading: at.heading ?? 0, y: at.y };
      if (!full) return;
      const id = rings.who, from = { ...rings.at };
      rings.fill = newRing();
      rings.who = null;
      from.y = from.y ?? bottom(from.x, from.z) + .4;
      then(id, from);
    },
    draw(playable) {
      const share = rings.fill.fill / (rings.seconds ?? RING.seconds), show = share > .03 && !!rings.at && playable;
      meter.hidden = !show;
      if (!show) return;
      const at = view.project({ x: rings.at.x, y: (rings.at.y ?? bottom(rings.at.x, rings.at.z)) + .9, z: rings.at.z });
      meter.style.transform = `translate(${at.x - 27}px,${at.y - 27}px)`;
      meter.style.setProperty("--filled", 100 * Math.min(1, share) + "%");
    },
  };
}
