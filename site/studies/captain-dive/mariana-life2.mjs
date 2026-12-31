// The rest of the animals of the trench, and what lies on its floor.
//   const make = await loadMarianaLife(["snailfish", "amphipod"]);
//   const fish = make("snailfish"); scene.add(fish);
//   fish.userData.update(dt, { lit: 0..1, near: 0..1, face: 1 | -1 }); … fish.userData.dispose();
// They look along +X, up is +Y, and they stand about their own middle. `lit` 0: only the light they make themselves; 1: the body in the lamp.
// The round edge of the lamp (`shared.lamp` of mariana-look) cuts them too; `make(id, { round: false })` leaves that out, for a card or a tank.
const files = {
  hatchet: () => import("./mariana-life2-shoal.mjs?v=kid70"),
  lantern: () => import("./mariana-life2-shoal.mjs?v=kid70"),
  atolla: () => import("./mariana-life2-atolla.mjs?v=kid70"),
  snailfish: () => import("./mariana-life2-snail.mjs?v=kid70"),
  amphipod: () => import("./mariana-life2-amphipod.mjs?v=kid70"),
  bag: () => import("./mariana-life2-bag.mjs?v=kid70"),
  holothurian: () => import("./mariana-life2-floor.mjs?v=kid70"),
  xeno: () => import("./mariana-life2-floor.mjs?v=kid70"),
};
export const lifeIds = Object.freeze(Object.keys(files));

export async function loadMarianaLife(ids = lifeIds) {
  for (const id of ids) if (!files[id]) throw new Error(`No such animal in the trench: ${id}`);
  const kinds = Object.fromEntries(await Promise.all(ids.map(async id => [id, (await files[id]())[id]])));
  return (id, options) => {
    if (!kinds[id]) throw new Error(`Not loaded: ${id}`);
    const node = kinds[id].make(kinds[id].shape(), options);
    node.userData.id = id;
    node.userData.update(0, { lit: 0 });
    return node;
  };
}
