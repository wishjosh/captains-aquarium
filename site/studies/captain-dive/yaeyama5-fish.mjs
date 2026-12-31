// The few fish about the great rock off Kume Island. All of them swim in the chapters before too.
import { T } from "./yaeyama-view.mjs?v=kid73";
import { loadLife2 } from "./yaeyama2-life.mjs?v=kid73";
import { HEIGHT, wallAt } from "./yaeyama5-land.mjs?v=kid73";

const FEW = 11;
export async function kumeFish(cast) {
  const life = await loadLife2(["idol", "butterfly"]);
  const pair = [life("idol", { length: 1.03 }), life("idol", { length: .97 })], fly = life("butterfly", { length: .8 }), blue = cast.makeLife("cyanea", { count: FEW });
  const pose = new T.Object3D();
  const swim = (node, dt, x, y, z, dx, dz, roll = 0) => { node.position.set(x, y, z); node.rotation.set(0, Math.atan2(dx, dz), roll); node.userData.update(dt, "swim"); };
  return {
    nodes: [...pair, fly, blue],
    draw(time, dt) {
      // The pair goes to and fro along the wall; the yellow one stays by one corner of it; the small blue ones keep over the edge of the shelf.
      pair.forEach((node, i) => {
        const a = time * .17 - i * .3 + 2.6, x = -2.6 + 3.1 * Math.cos(a), z = wallAt(x) + 1.35 + .75 * Math.sin(a);
        swim(node, dt, x, HEIGHT + .5 + .2 * Math.sin(a * 2 + i), z, -3.1 * Math.sin(a), .75 * Math.cos(a) + .25 * Math.sin(a) * x * .2);
      });
      const b = time * .21, x = 4.9 + .8 * Math.cos(b);
      swim(fly, dt, x, 1.5 + .16 * Math.sin(time * .7), wallAt(x) + .85 + .4 * Math.sin(b), -.8 * Math.sin(b), .4 * Math.cos(b));
      blue.userData.update(dt, "hold");
      for (let i = 0; i < FEW; i++) {
        const w = time * (.3 + .04 * (i % 5)) + i * 2.4, r = .4 + .75 * ((i * .37) % 1);
        pose.position.set(-3.7 + Math.cos(w) * r * 1.3, 1.1 + .3 * Math.sin(w * 1.3 + i) + .25 * ((i * .61) % 1), .5 + Math.sin(w) * r * .7);
        pose.rotation.set(0, Math.atan2(-Math.sin(w) * 1.3, Math.cos(w) * .7), 0);
        pose.scale.setScalar(.55);
        pose.updateMatrix();
        blue.userData.setMatrixAt(i, pose.matrix);
      }
      blue.userData.commit();
    },
  };
}
