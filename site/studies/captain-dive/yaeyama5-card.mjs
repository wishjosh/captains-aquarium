// The notebook's page of Kume Island: one card of its own kind, a print of the picture he took over what is known of the animal. It
// stands apart from the animals of Yaeyama and is in none of their counts. The print is drawn from the model, as Nagi's page of corals
// is: no picture is kept in the record.
import { T } from "./yaeyama-view.mjs?v=kid62";
import { seed } from "./yaeyama-sea.mjs?v=kid62";
import { paint } from "./palette.mjs?v=kid62";
import { species5 } from "./yaeyama5-rules.mjs?v=kid62";
import { cards5, words5 } from "./yaeyama5-words.mjs?v=kid62";

// Without a connection it is asked for again (see yaeyama5-play.mjs).
if (globalThis.document) {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("yaeyama5.css?v=kid62", import.meta.url).href });
  link.onerror = () => link.remove();
  document.head.append(link);
}

const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
};
// The four on their piece of rock, as the notebook's studio puts any animal before its lens. `userData.studio`: how this one is seen.
export async function pandaPrint() {
  const { pandaColony } = await import("./yaeyama5-panda.mjs?v=kid62"), look = paint.okinawaKume;
  return () => {
    const root = new T.Group(), colony = pandaColony(4, { seed: 1 }), stone = new T.IcosahedronGeometry(.5, 1), material = new T.MeshLambertMaterial({ flatShading: true });
    // Dark rock close behind them, so that their clear bodies are seen, and low pale stones about their feet.
    const heap = new T.InstancedMesh(stone, material, 40), o = new T.Object3D(), c = new T.Color(), { niche, nicheLight, ledge } = look.near, far = [niche, nicheLight, niche, ledge], near = [...look.crust, ...look.mound, look.grain[0]];
    for (let i = 0; i < 40; i++) {
      const back = i < 22, a = seed(i * 2.3), b = seed(i * 5.1), s = back ? 1.1 + .7 * seed(i * 3.7) : .2 + .26 * seed(i * 3.7), side = a < .5 ? -1 : 1;
      if (back) o.position.set((i % 11 - 5) * .52 + .3 * (a - .5), i < 11 ? .1 + .3 * b : 1.2 + .5 * b, -1.25 - .3 * seed(i * 7.9));
      else o.position.set(i < 32 ? side * (.8 + 1.1 * Math.abs(a - .5) * 2) : (a - .5) * 2.2, -.1 + .05 * b, i < 32 ? -.35 + .9 * b : .62 + .3 * b);
      o.rotation.set(seed(i) * 3, seed(i * 4.3) * 6, 0);
      o.scale.set(s * 1.2, s * .9, s);
      o.updateMatrix();
      heap.setMatrixAt(i, o.matrix);
      heap.setColorAt(i, c.set(back ? far[i % far.length] : near[i % near.length]));
    }
    for (let i = 0; i < 12; i++) colony.userData.update(.1, { open: 1 });
    root.add(heap, colony);
    root.userData.studio = { back: look.near.niche, middle: [.07, .5, 0], eye: [.07, 1.05, 3.85] };
    root.userData.dispose = () => { colony.userData.dispose(); heap.dispose(); stone.dispose(); material.dispose(); };
    return root;
  };
}
export function kumeCard(picture) {
  const card = make("article", "sea-card kume-card"), print = make("figure", "kume-photo"), says = make("div"), { latin, text } = cards5.panda;
  print.append(picture, make("figcaption", "", words5.print));
  says.append(make("b", "kume-mark", words5.special), make("h3", "", species5.panda.name), make("i", "sea-latin", latin), ...text.map(line => make("p", "", line)));
  card.append(print, says);
  return card;
}
