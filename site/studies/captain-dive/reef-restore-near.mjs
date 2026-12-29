// Chapter four at arm's length: which bed the arrow keeps to and the light that shows a bed
// from far off. The name, the glow and the button are chapter three's.
import { paint as tone } from "./palette.mjs?v=kid60";
import { SHOAL, shoalAt } from "./reef-restore-hands.mjs?v=kid60";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Widen the next opportunity at the end of a cycle, when the fish are apart.
// Changing the cycle sooner would snap the fish into a different formation.
export function revisitShoal(previous, dt) {
  let { age, help } = previous;
  age += dt;
  const cycle = SHOAL.apart + SHOAL.together + SHOAL.more * help;
  if (age >= cycle + SHOAL.first - SHOAL.apart) {
    age -= cycle;
    help = Math.min(SHOAL.easy, help + 1);
  }
  return { age, help, ...shoalAt(age, help) };
}
// A bed's light is full beyond FAR and thins to FAINT at DIM, on the way in. With the button up it goes out.
export const FAR = 6.5, DIM = 3.5, FAINT = .3;
export const lightAt = (gap, buttonUp) => buttonUp ? 0 : Math.max(FAINT, Math.min(1, FAINT + (1 - FAINT) * (gap - DIM) / (FAR - DIM)));
// Another bed takes the arrow only when it is this much closer than the one it points to.
export const SWITCH = 2.5;
export function steadySite(previous, sites, open, swimmer, margin = SWITCH) {
  let best = -1;
  for (let i = 0; i < sites.length; i++)
    if (open(i) && (best < 0 || distance(swimmer, sites[i]) < distance(swimmer, sites[best]))) best = i;
  const kept = Number.isInteger(previous) && previous >= 0 && previous < sites.length && open(previous);
  return kept && distance(swimmer, sites[previous]) - distance(swimmer, sites[best]) < margin ? previous : best;
}

// A column of warm light over each bed, drawn over the rocks so that it shows from any side.
export function bedLights({ scene, T }, sites) {
  const root = new T.Group();
  root.name = "restoration-bed-lights";
  scene.add(root);
  const paint = (width, height, draw) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"));
    return new T.CanvasTexture(canvas);
  };
  const beam = paint(48, 160, ink => {
    const across = ink.createLinearGradient(0, 0, 48, 0);
    for (const [at, colour] of [[0, tone.beam.edge + "00"], [.28, tone.beam.band + "b0"], [.5, tone.beam.core], [.72, tone.beam.band + "b0"], [1, tone.beam.edge + "00"]])
      across.addColorStop(at, colour);
    ink.fillStyle = across;
    ink.fillRect(0, 0, 48, 160);
    // The light thins out toward the top.
    ink.globalCompositeOperation = "destination-in";
    const up = ink.createLinearGradient(0, 0, 0, 160);
    up.addColorStop(0, "#fff0");
    up.addColorStop(.5, "#fff8");
    up.addColorStop(1, "#ffff");
    ink.fillStyle = up;
    ink.fillRect(0, 0, 48, 160);
  });
  const pool = paint(64, 64, ink => {
    const fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, tone.beam.core);
    fade.addColorStop(.45, tone.beam.band + "d0");
    fade.addColorStop(1, tone.beam.edge + "00");
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 64, 64);
  });
  const star = paint(32, 32, ink => {
    ink.fillStyle = tone.beam.star;
    ink.beginPath();
    for (let i = 0; i < 8; i++) {
      const reach = i % 2 ? 4 : 15, angle = i * Math.PI / 4;
      ink.lineTo(16 + Math.sin(angle) * reach, 16 - Math.cos(angle) * reach);
    }
    ink.fill();
  });
  const sprite = (map, parent) => {
    const item = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
    parent.add(item);
    return item;
  };
  const lights = sites.map(site => {
    const at = new T.Group();
    at.position.set(site.x, site.y, site.z);
    at.visible = false;
    root.add(at);
    const column = sprite(beam, at), base = sprite(pool, at), sparks = [0, 1, 2].map(() => sprite(star, at));
    column.center.set(.5, 0);
    return { at, column, base, sparks };
  });
  return {
    root,
    // `lift` raises the light to what swims over the bed. The light is for finding the bed from far off:
    // with the button up at bed `met` it is gone, and the bed and what is done there show as they are.
    // `others`: how much of their light the beds other than `met` keep.
    show(on, dt, time, swimmer, met = -1, lift = 0, others = 1) {
      for (const [i, light] of lights.entries()) {
        const { at, column, base, sparks } = light;
        at.visible = on(i);
        if (!at.visible) { light.strength = undefined; continue; }
        at.position.y = sites[i].y + lift;
        const beat = .5 + .5 * Math.sin(time * 3.1 + i * 1.7), goal = lightAt(distance(swimmer, sites[i]), met === i) * (met === i ? 1 : others);
        const strength = light.strength = light.strength === undefined ? goal : light.strength + (goal - light.strength) * (1 - Math.exp(-dt * 7));
        column.scale.set(1.25 + .2 * beat, 5.4 + .5 * beat, 1);
        column.material.opacity = (.8 + .2 * beat) * strength;
        base.scale.setScalar(3 + .6 * beat);
        base.material.opacity = (.8 + .2 * beat) * strength;
        // Small sparks climb the column one after another.
        for (const [k, spark] of sparks.entries()) {
          const rise = (time * .55 + k / 3 + i * .21) % 1;
          spark.position.set(.42 * Math.sin(time * 1.3 + k * 2.1 + i), .4 + rise * 3.6, 0);
          spark.scale.setScalar(.34 + .12 * Math.sin(time * 7 + k));
          spark.material.opacity = Math.sin(Math.PI * rise) * strength;
        }
      }
    },
  };
}
