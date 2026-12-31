// Two cards of Palau take their picture from the scenes themselves: the way a dugong left in the sea grass, and the golden jellyfish of the lake.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { jellyFlock } from "./palau-jelly.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const flat = (hex, more) => new T.MeshLambertMaterial({ color: hex, flatShading: true, ...more });
const own = {
  dugong() {
    const root = new T.Group(), grass = new T.ConeGeometry(.07, .62, 4), floor = new T.Mesh(new T.PlaneGeometry(12, 9).rotateX(-Math.PI / 2), flat(paint.okinawaMorning.sand));
    const blades = new T.InstancedMesh(grass, flat(paint.okinawa.grass[2]), 900), at = new T.Object3D(), way = z => .55 * Math.sin(z * 1.1);
    let n = 0;
    for (let i = 0; i < 1500 && n < 900; i++) {
      const s = k => { const v = Math.sin(i * 12.9 + k) * 43758.5; return v - Math.floor(v); }, x = (s(1) - .5) * 7, z = (s(2) - .5) * 5.4, off = Math.abs(x - way(z));
      if (off < .42) continue;
      at.position.set(x, .25, z);
      at.rotation.set(.25 * (s(3) - .5), s(4) * 6, .3 * (s(5) - .5));
      at.scale.setScalar(.7 + .6 * s(6) * Math.min(1, off));
      at.updateMatrix();
      blades.setMatrixAt(n++, at.matrix);
    }
    blades.count = n;
    root.add(floor, blades);
    Object.assign(root.userData, { studio: { turn: .35, high: 1.05, margin: .62 }, dispose() { grass.dispose(); floor.geometry.dispose(); floor.material.dispose(); blades.material.dispose(); blades.dispose(); } });
    return root;
  },
  // Three of the lake's own flock, close by. Their shape is worked out where it is drawn, so they stand where they are put here.
  golden() {
    const root = new T.Group(), look = paint.goldenJelly, value = v => ({ value: v }), light = { sunWay: value(new T.Vector3(-.4, .8, .45).normalize()), gold: value(0),
      deepTone: value(new T.Color(paint.palauLake.deep)), shadeTone: value(new T.Color(paint.palauLake.shade)), litTone: value(new T.Color(look.lit)), dotTone: value(new T.Color(look.dot)) };
    const flock = jellyFlock(root, light, 3);
    [[0, 0, 0, 1, .4, -.35, .1], [-1.02, .2, -.5, .62, 1.3, -.5, .5], [.98, -.3, -.7, .55, -.5, -.45, .8]].forEach(([x, y, z, size, way, lean, beat], i) => {
      flock.at.setXYZW(i, x, y, z, size);
      flock.turn.setXYZW(i, way, lean, way, beat);
      flock.mood.setXYZ(i, 1, 0, .3 * i);
    });
    flock.show(3);
    Object.assign(root.userData, { studio: { back: paint.palauLake.body, high: .5, margin: 3 }, dispose() { flock.mesh.geometry.dispose(); flock.mesh.material.dispose(); } });
    return root;
  },
};
export const makeCard = id => own[id];
