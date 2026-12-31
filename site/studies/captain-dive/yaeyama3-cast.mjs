// The two small pools at the weir and the patch of rubble between them.
import { T, LOOK } from "./yaeyama-view.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";
import { bottom, seed, solids, treads } from "./yaeyama-sea.mjs?v=kid73";
import { loadLife3 } from "./yaeyama3-life.mjs?v=kid73";
import { STONES, HOLLOWS, newParrot, newLionfish, newOctopus } from "./yaeyama3-habits.mjs?v=kid73";

export async function winterCast(view, cast, signal) {
  const make = await loadLife3(["parrot", "lionfish2", "octopus", "octopusStone"]);
  signal?.throwIfAborted();
  // The fish that were digging and drifting here by day are out in the lagoon now.
  const away = [cast.goat, cast.puffer].map(f => ({ ...f }));
  Object.assign(cast.goat, { x: -.6, z: -5, home: { x: -.6, z: -5, rx: 1.6, rz: 1.2 } });
  Object.assign(cast.puffer, { x: -8, z: -4, home: { x: -8, z: -4, r: 1.2 } });
  const group = new T.Group();
  group.visible = false;
  view.scene.add(group);
  const parrot = newParrot(), lionfish = newLionfish(), octopus = newOctopus();
  const sleeper = make("parrot", { length: 1.56 }), fan = make("lionfish2", { length: 1.45 });
  sleeper.userData.setPose("sleep");
  // Five still stones and one that breathes share exactly the same shell.
  // Rotate the shells a little. None is marked by a special colour or size.
  const shell = { size: 1.02, kind: 1, tint: 1 };
  const small = make("octopus", shell);
  const stones = STONES.map(({ x, z }, i) => {
    const rock = make("octopusStone", shell);
    rock.position.set(x, bottom(x, z) + .02, z);
    rock.rotation.y = seed(i + 11) * Math.PI;
    return rock;
  });
  // A little crescent of disturbed water lifts with each breath. Visible even
  // before light reaches the stone, and just beyond the captain's feet.
  const wake = new T.Mesh(new T.RingGeometry(.69, .75, 22, 1, .45, 2.25).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .55, depthWrite: false }));
  group.add(sleeper, fan, small, wake, ...stones);
  const stone = new T.DodecahedronGeometry(.5);
  const rocks = new T.InstancedMesh(stone, new T.MeshLambertMaterial({ flatShading: true }), 12 + 9 * STONES.length);
  const pose = new T.Object3D(), tint = new T.Color();
  rocks.frustumCulled = false;
  group.add(rocks);
  function rock(x, z, w, h, d, n, y = bottom(x, z) + h * .2, angle, colour) {
    const i = rocks.count++;
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(.1 * seed(n), angle ?? 4 * seed(n + 9), .08 * seed(n + 5));
    pose.updateMatrix();
    rocks.setMatrixAt(i, pose.matrix);
    rocks.setColorAt(i, tint.set(colour ?? LOOK.stones[n % LOOK.stones.length]));
  }
  // Two quiet pockets in the lee of stones at the edge of the water. He goes round the great ones and steps over the low ones.
  rocks.count = 0;
  const round = [], low = [];
  for (const { x, z } of HOLLOWS) {
    round.push({ x: x - .62, z: z - .66, r: .52 }, { x: x + .32, z: z - .82, r: .48 }, { x: x + .99, z: z - .36, r: .34 });
    low.push({ x: x + .76, z: z + .59, r: .24, top: .27 }, { x: x - .8, z: z + .52, r: .2, top: .22 });
    rock(x - .62, z - .66, 1.32, 1.12, 1.4, 1);
    rock(x + .32, z - .82, 1.22, .87, 1.35, 2);
    rock(x + .99, z - .36, .92, .75, .9, 0);
    rock(x + .76, z + .59, .47, .45, .62, 3);
    rock(x - .8, z + .52, .45, .37, .33, 1);
    rock(x - .09, z - .53, 1.88, .39, 1.06, 0, bottom(x, z) + .81, .14);
  }
  // Short broken forks among the stones. One batch with the ledges and no
  // special arrangement at the living stone, wherever it has settled.
  const { rubble, crust } = paint.okinawaLife.octopus;
  for (const [i, point] of STONES.entries()) for (let j = 0; j < 3; j++) {
    const n = 3 * i + j, a = 2.1 * j + seed(i + 7), turn = seed(n + 50) * 6.28;
    const x = point.x + .88 * Math.cos(a), z = point.z + .85 * Math.sin(a);
    const colour = n % 5 ? rubble : crust;
    rock(x, z, .39, .12, .11, n, undefined, turn, colour);
    for (const side of [-1, 1]) {
      const t = turn + side * .86;
      rock(x + .11 * Math.cos(t), z - .11 * Math.sin(t), .23, .13, .09, n, undefined, t, colour);
    }
  }
  solids.push(...round);
  treads.push(...low);
  // While the octopus is looked for, each of its places has a stone on it, or the animal itself.
  const heaps = STONES.map(({ x, z }) => ({ x, z, r: .42 }));
  let heaped = false;
  const leave = (list, some) => { for (const one of some) if (list.includes(one)) list.splice(list.indexOf(one), 1); };
  function heap(on) {
    if (on === heaped) return;
    heaped = on;
    if (on) solids.push(...heaps); else leave(solids, heaps);
  }
  function draw(shade, time, dt, step) {
    group.visible = true;
    const searching = step === "octopus";
    heap(searching);
    small.visible = wake.visible = searching;
    if (!searching) for (const rock of stones) rock.visible = false;
    sleeper.visible = cast.onScreen(parrot);
    fan.visible = cast.onScreen(lionfish);
    if (sleeper.visible) {
      const p = parrot, y = bottom(p.x, p.z) + sleeper.userData.low;
      const lift = p.slide ? .68 * Math.sin(Math.PI * p.slide.t / p.slide.seconds) : 0;
      sleeper.position.set(p.x, y + lift, p.z);
      // Face into the pool from either ledge so the approaching boots do not cover the eye.
      sleeper.rotation.y = (p.index ? -1 : 1) * (p.slide ? -1.48 : 1.13);
      sleeper.userData.update(dt, p.slide ? "swim" : "sleep");
      shade(p.x, p.z, y, .65, 1.75, 1.5);
    }
    if (fan.visible) {
      const f = lionfish;
      fan.position.set(f.x, Math.max(bottom(f.x, f.z) + .53, -.65 + .28 * f.spread), f.z);
      fan.rotation.y = f.heading;
      fan.userData.update(dt, { spread: .38 + .62 * f.spread });
      shade(f.x, f.z, fan.position.y, .79 + f.spread * .68, 1.3, Math.PI - f.heading);
    }
    if (!searching) return;
    const o = octopus, breath = .5 - .5 * Math.cos(time * 1.9);
    const crawling = !!o.slide;
    for (const [i, rock] of stones.entries()) {
      const point = STONES[i];
      // One stone is uncovered behind the animal as the next one disappears beneath it.
      const d = Math.hypot(point.x - o.x, point.z - o.z);
      rock.visible = d > .05;
      if (!rock.visible) continue;
      rock.scale.setScalar(Math.min(1, d / .94));
      shade(point.x, point.z, rock.position.y, 1.1, .88);
    }
    const lift = (1 - o.awake) * breath;
    small.position.set(o.x + o.peek, bottom(o.x + o.peek, o.z) + .025, o.z);
    if (crawling) small.rotation.y = Math.atan2(o.slide.to.x - o.slide.from.x, o.slide.to.z - o.slide.from.z);
    else small.rotation.y *= Math.exp(-4 * dt);
    small.scale.set(1 + .06 * lift, 1 + .29 * lift, 1 + .05 * lift);
    small.userData.update(dt, { stone: (.82 - .16 * breath) * (1 - o.awake), crawl: crawling });
    shade(o.x + o.peek, o.z, small.position.y, 1.1, 1);
    wake.position.set(o.x, .05, o.z);
    wake.material.opacity = (.36 + .42 * breath) * (1 - o.awake);
    wake.scale.setScalar(.93 + .26 * lift);
  }
  return { parrot, lionfish, octopus, draw,
    close() {
      heap(false);
      leave(solids, round);
      leave(treads, low);
      Object.assign(cast.goat, away[0]);
      Object.assign(cast.puffer, away[1]);
      group.removeFromParent();
      for (const node of [sleeper, fan, small, ...stones]) node.userData.dispose();
      rocks.dispose();
      for (const node of [rocks, wake]) { node.geometry.dispose(); node.material.dispose(); }
    },
  };
}
