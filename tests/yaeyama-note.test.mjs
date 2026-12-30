import test from "node:test";
import assert from "node:assert/strict";
import { portraits, pictureOf } from "../site/studies/captain-dive/yaeyama-note.mjs?v=kid64";
import { T } from "../site/studies/captain-dive/yaeyama-view.mjs?v=kid64";

// A page with just enough in it for the pictures of the notebook.
globalThis.innerHeight = 700;
globalThis.requestAnimationFrame = run => setTimeout(run, 1);
const toggled = [];
globalThis.document = {
  createElement: () => ({ style: {}, setAttribute() {}, getContext: () => ({ drawImage() {} }) }),
  addEventListener: (kind, run) => { if (kind === "toggle") toggled.push(run); },
};
const animal = name => { const node = new T.Mesh(new T.BoxGeometry(1, .5, .5), new T.MeshBasicMaterial()); node.name = name; return node; };
const cast = { makeLife: name => animal(name) };
const cell = (top, more = {}) => ({ isConnected: true, folded: false, closest() { return this.folded ? {} : null; }, getBoundingClientRect: () => ({ top, bottom: top + 60 }), ...more });
function book() {
  const drawn = [];
  const view = { warm: async () => {}, still: (canvas, eye, studio) => drawn.push(studio.children.at(-1).name) };
  return { drawn, portrait: portraits(view, cast, null, () => animal("porcupine")) };
}
const settled = () => new Promise(done => setTimeout(done, 120));

test("the notebook does not wait for its pictures: the ones on the screen are taken first", async () => {
  const { drawn, portrait } = book(), low = portrait("goatfish", cell(1500)), high = portrait("linckia", cell(100));
  assert.ok(low.then && high.then);
  assert.deepEqual(drawn, []);
  await Promise.all([low, high]);
  assert.deepEqual(drawn, ["linckia", "goatfish"]);
  // Taken once, it is there at once.
  assert.ok(!portrait("linckia", cell(100)).then);
});

test("a folded page's pictures wait till it is unfolded", async () => {
  const { drawn, portrait } = book(), target = cell(200, { folded: true }), picture = portrait("cyanea", target);
  await settled();
  assert.deepEqual(drawn, []);
  target.folded = false;
  toggled.at(-1)();
  await picture;
  assert.deepEqual(drawn, ["cyanea"]);
});

test("a picture whose book was closed is let go, and can be asked for again", async () => {
  const { drawn, portrait } = book();
  await assert.rejects(portrait("goatfish", cell(100, { isConnected: false })), /Closed/);
  assert.deepEqual(drawn, []);
  await portrait("goatfish", cell(100));
  assert.deepEqual(drawn, ["goatfish"]);
});

test("one picture that cannot be made is hidden, and the next one still comes", async () => {
  const drawn = [], view = { warm: async () => {}, still: (canvas, eye, studio) => drawn.push(studio.children.at(-1).name) };
  const portrait = portraits(view, { makeLife(name) { if (name === "goatfish") throw Error("broken"); return animal(name); } }, null, () => animal("porcupine"));
  const broken = pictureOf((id, canvas) => portrait(id, Object.assign(canvas, cell(50))), "goatfish");
  await portrait("linckia", cell(100));
  await settled();
  assert.equal(broken.hidden, true);
  assert.deepEqual(drawn, ["linckia"]);
});
