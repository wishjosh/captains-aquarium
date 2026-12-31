// The water the captain stirs. A stroke in quiet water sends out one small ring. A stroke while the last ones are still about sends out
// a greater one, and so on. What is left dies down as soon as he stops stroking.
import { RIPPLE } from "./palau-values.mjs?v=kid67";

const mix = (a, b, t) => a + (b - a) * t;
export const newWater = () => ({ level: 0, waves: [], made: 0 });
// He strokes: `push` is how hard. Returns the ring.
export function strike(water, x, z, push = 1) {
  const power = Math.min(1, mix(RIPPLE.small, 1, water.level) * (.7 + .3 * push));
  const wave = { id: ++water.made, x, z, age: 0, power, life: mix(...RIPPLE.life, power), from: 0, front: RIPPLE.from };
  water.waves.push(wave);
  water.level = Math.min(1, water.level + RIPPLE.add * push);
  return wave;
}
// `stirring`: he is stroking now, so nothing settles.
export function stepWater(water, dt, stirring) {
  if (!stirring && water.level > 0) water.level = Math.max(0, water.level - (RIPPLE.settle + RIPPLE.settleMore * water.level) * dt);
  for (const w of water.waves) {
    w.age += dt;
    w.from = w.front;
    w.front = RIPPLE.from + RIPPLE.speed * w.age;
  }
  while (water.waves.length && water.waves[0].age > RIPPLE.life[1]) water.waves.shift();
}
// How long until the water is quiet if he does nothing from now on.
export const settling = level => Math.log(1 + RIPPLE.settleMore * level / RIPPLE.settle) / RIPPLE.settleMore;
// What a ring still is this far from where it began, and `deep` under the water.
export function strengthAt(wave, far, deep = 0) {
  const out = Math.max(0, far - .8) / RIPPLE.reach;
  return wave.power / (1 + out * out) * (1 - .22 * Math.min(2, Math.max(0, deep - .8)));
}
// Whether the ring has just run over a place `far` from its middle.
export const passes = (wave, far) => wave.age < wave.life && far <= wave.front && (far > wave.from || wave.from <= RIPPLE.from);
