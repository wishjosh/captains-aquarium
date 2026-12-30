// Small fish that go about together, each kind baked to four draws however many there are:
// young mottled spinefoot, silver and nearly clear, and the blue devils' group of one male and his females.
import * as T from "./runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { createSeasonalFish } from "./seasonal-fish-models.mjs?v=kid62";
import { createCoastalSchool } from "./coastal-fish-school.mjs?v=kid62";
import { createYaeyamaSchool } from "./yaeyama-fish.mjs?v=kid62";

const { PI, sin, cos, exp } = Math, seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// The grown spinefoot's own shape and rig in the young one's colours. It is slimmer; `tall` thins it.
function silverYoung(asset, C, length) {
  const fish = createSeasonalFish(asset, { kind: "spinefoot", length, light: true });
  let done = false;
  fish.userData.validation.model.traverse(o => {
    if (!o.isMesh || o.userData.sourceMaterial === "Eyes") return;
    if (!o.userData.breamBody) { o.material.color.set(o.userData.sourceMaterial === "RedSnapper_Fins" ? C.tail : C.fin); o.material.transparent = true; o.material.opacity = .62; o.material.forceSinglePass = true; return; }
    if (done) return;
    done = true;
    const paint = o.material.onBeforeCompile.bind(o.material), key = o.material.customProgramCacheKey();
    o.material.onBeforeCompile = (s, renderer) => { paint(s, renderer); for (const role of ["back", "side", "belly", "ink", "accent"]) s.uniforms["season_" + role] = { value: new T.Color(C[role]) }; 
      // The white spots come only after it has settled on the bottom.
      s.fragmentShader = s.fragmentShader.replace("dotted*.80", "dotted*.0"); };
    o.material.customProgramCacheKey = () => key + "-young";
  });
  return fish;
}
// `schools`: [school, how many, how tall]. The fish are numbered through all of them.
// node.userData.update(dt, state): 'swim' (default) keeps them in a loose, slowly turning bunch with noses to +Z;
// 'circle' sends them round the middle, as about somebody's feet; 'hold' leaves the places to setMatrixAt / commit.
function together(name, schools, clock, { length, spread }) {
  const node = new T.Group(), count = schools.reduce((n, [, c]) => n + c, 0), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, "YXZ"), at = new T.Vector3(), size = new T.Vector3(), one = new T.Matrix4();
  node.name = name;
  const owner = []; for (const [school, n, tall = 1] of schools) { node.add(school.group); for (let i = 0; i < n; i++) owner.push([school, i, tall]); }
  let time = 0, round = 0;
  const write = (i, matrix) => { const [school, k, tall] = owner[i]; school.setMatrixAt(k, tall === 1 ? matrix : one.copy(matrix).scale(size.set(1, tall, 1))); };
  const commit = () => schools.forEach(([s]) => s.commit());
  const place = () => {
    for (let i = 0; i < count; i++) {
      // A place of its own in the bunch, evenly filled, with a small wander.
      const a = i * 2.39996, r = Math.sqrt((i + .5) / count), w = time * (.5 + .3 * seed(i)), off = seed(i * 7.3) * 2 * PI;
      const x = cos(a) * r * spread[0] + .22 * length * sin(w + off), y = (seed(i * 3.9) - .5) * 2 * spread[1] + .12 * length * sin(w * 1.3 + off), z = sin(a) * r * spread[2] + .3 * length * cos(w * .8 + off);
      const ring = spread[0] * (.62 + .5 * seed(i * 5.1)), t = a * 1 + time * (.75 + .12 * seed(i * 2.7));
      at.set(x + (cos(t) * ring - x) * round, y, z + (-sin(t) * ring - z) * round);
      // Round the middle the nose follows the ring: the way of (cos t, -sin t) as t grows.
      const ahead = .3 * sin(w * .9 + off), along = Math.atan2(-sin(t), -cos(t));
      e.set(.10 * sin(w * 1.3 + off), ahead + (along - ahead) * round, 0);
      write(i, m.compose(at, q.setFromEuler(e), size.setScalar(.86 + .28 * seed(i * 9.1))));
    }
    commit();
  };
  Object.assign(node.userData, {
    count, length, setMatrixAt: write, commit,
    update(dt, state = "swim") { const step = Math.min(dt, .1); time += step; clock.value += step; if (state === "hold") return; round += ((state === "circle" ? 1 : 0) - round) * (1 - exp(-1.6 * step)); place(); },
    inspect: () => ({ count, draws: schools.reduce((n, [s]) => n + s.report.batches, 0), triangles: schools.reduce((n, [s]) => n + s.report.triangles, 0) }),
    dispose() { schools.forEach(([s]) => s.dispose()); },
  });
  place();
  return node;
}
export function createSpinefootShoal(asset, { colours, count = 24, length = .42, spread = [length * 3, length * .8, length * 3.6] }) {
  const clock = { value: 0 };
  return together("rabbitfish-shoal", [[createCoastalSchool(asset, { kind: "spinefoot", count, time: clock, root: silverYoung(asset, colours, length) }), count, .84]], clock, { length, spread });
}
// Fish 0 is the male, blue to the tail; the others are his females.
export function createCyaneaGroup(asset, { colours, count = 5, length = .93, spread = [length * 1.5, length * .5, length * 1.4] }) {
  const clock = { value: 0 }, of = (n, female) => [createYaeyamaSchool(asset, { kind: "cyanea", colours, count: n, time: clock, length, female }), n];
  return together("cyanea-group", [of(1, false), ...count > 1 ? [of(count - 1, true)] : []], clock, { length, spread });
}
