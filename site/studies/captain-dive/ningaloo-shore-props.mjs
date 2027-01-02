// What stands on the beach and is the beach's own: the marker for a nest, and the soft shade under someone who stands there.
import { T, LOOK } from "./ningaloo-shore-view.mjs?v=kid79";
import { pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid79";

const ball = (r, n = 1) => new T.IcosahedronGeometry(r, n);

// The soft shade under someone who stands on the sand.
export function shade(r, tint = LOOK.morning.dark) {
  const mesh = new T.Mesh(new T.CircleGeometry(r, 18).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: .36, depthWrite: false }));
  mesh.position.y = .035;
  mesh.renderOrder = 2;
  return mesh;
}

// A pale stake with a band and a little flag.
export function stake() {
  const b = pieces(), root = new T.Group(), pole = new T.Group();
  b.add(new T.CylinderGeometry(.055, .065, 1.2, 8), LOOK.stake, put(0, .56, 0)).add(new T.CylinderGeometry(.08, .08, .15, 8), LOOK.stakeBand, put(0, .84, 0));
  b.add(new T.ConeGeometry(.24, .56, 3), LOOK.stakeTop, put(.3, 1.02, 0, 0, 0, -Math.PI / 2, 1, 1, .2)).add(ball(.085), LOOK.stakeTop, put(0, 1.18, 0));
  pole.add(b.mesh({ side: T.DoubleSide }));
  root.add(pole, shade(.24));
  root.name = "stake";
  // `up`: how far over the sand it is held.
  root.userData.lift = up => { pole.position.y = up; root.children[1].material.opacity = .36 / (1 + 1.6 * up); };
  return root;
}
