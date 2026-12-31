// A step opened anew shows what is there when it is come to by play: whoever stops in the middle of a chapter and goes on another day misses nobody.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const nothing = () => {}, element = () => ({ style: {}, classList: { add: nothing, toggle: nothing }, setAttribute: nothing, append: nothing, addEventListener: nothing, querySelector: () => element(), get firstElementChild() { return element(); }, get lastElementChild() { return element(); } });
globalThis.document ??= { createElement: element, head: element(), addEventListener: nothing, getElementById: () => element(), querySelector: () => null };
globalThis.window ??= globalThis;
globalThis.matchMedia ??= () => ({ matches: false, addEventListener: nothing });
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };

const dir = "../site/studies/captain-dive/";
const { T } = await import(dir + "yaeyama-view.mjs?v=kid71");
const { loadLife } = await import(dir + "yaeyama-life.mjs?v=kid71");
const { secondChapter } = await import(dir + "yaeyama2-play.mjs?v=kid71");
const { fourthChapter } = await import(dir + "yaeyama4-play.mjs?v=kid71");
const R = await import(dir + "yaeyama-rules.mjs?v=kid71");

// The page as far as a chapter needs it to begin. `fetched`: what it was given to load.
async function pageAt(record) {
  const scene = new T.Scene(), named = name => { const node = new T.Group(); node.name = name; scene.add(node); return node; };
  named("blue native-style school"); named("cyanea-group");
  const view = { T, scene, level: 1, centre: { x: 0, z: 0 }, camera: new T.OrthographicCamera(-5, 5, 8, -8), size: { width: 412, height: 785 }, wade: nothing, moonWalkers: nothing, ready: async () => {} };
  const nagi = { x: 0, z: 0, node: new T.Group() }, makeLife = await loadLife(["goatfish", "cyanea"]);
  const cast = { nodes: { goatfish: new T.Group() }, solids: [], held: { id: null }, puffer: { home: null, x: 0, z: 0 }, bowl: new T.Group(), turtleNode: new T.Group(), nagi, makeLife, onScreen: () => true, post: nothing };
  const fetched = [];
  return { fetched, record, view, cast, captain: { x: 0, z: 9, heading: 0, speed: 0 }, rig: { root: new T.Group() }, audio: { noise: nothing, tone: nothing, cue: nothing }, near: {}, curtain: nothing, cut: then => then(), save: nothing, say: nothing, tell: nothing,
    loadScene: (load) => { fetched.push(load); return load(); } };
}

test("the village is there on the whole of its day, also when its second half is opened anew", async () => {
  for (const step of ["village", "measure", "plates"]) {
    const page = await pageAt(R.againRecord(step)), chapter = fourthChapter(page);
    assert.equal(page.record.four.step, step);
    chapter.enter(true);
    await Promise.all(page.fetched.map(load => load()));
    const { shown, need, ready, folk } = chapter.life;
    assert.equal(shown.village, step !== "plates", step);
    assert.equal(page.fetched.includes(need.village), shown.village, `${step}: the people come with their mats and baskets`);
    assert.equal(ready.village, shown.village);
    if (shown.village) assert.ok(folk.length && folk.every(f => f.node));
    chapter.leave();
  }
});

test("the small fish that came into the wall are still there when the winter is opened anew, and not before the wall is built", async () => {
  for (const [step, there] of [["thicket", false], ["wall", false], ["again", true]]) {
    const page = await pageAt(R.againRecord(step)), chapter = secondChapter(page);
    assert.equal(page.record.two.step, step);
    await chapter.ready();
    chapter.step(1 / 30);
    assert.equal(chapter.life.wallFish !== null, there, step);
    // They are in already: nobody swims in again.
    if (there) assert.ok(chapter.life.wallFish > 7);
  }
});

test("the key to the other seas is looked at again at every step, for the end of a chapter may open one", () => {
  const source = readFileSync(new URL(dir + "yaeyama-play.mjs", import.meta.url), "utf8"), entered = source.match(/^function entered\([\s\S]*?^\}/m)?.[0] ?? "";
  assert.match(entered, /ways\?\.refresh\(\);[\s\S]*if \(chapter\)/);
});
