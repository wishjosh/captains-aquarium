// A fish already brought along is there for the scene that needs it: chapter three's last picture stuck when the
// grouper had been collected on this very outing and the captain dived again from the buoy without going aboard.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const at = "../site/studies/captain-dive/";
const { Outing } = await import(at + "reef-companions.mjs?v=kid68");
const { duelEntries } = await import(at + "reef-motion.mjs?v=kid68");
const { riddles, fishOf } = await import(at + "reef-today.mjs?v=kid68");
const { GROUPER, createChapterChase, refuges } = await import(at + "reef-chase.mjs?v=kid68");
const { guideFor, words } = await import(at + "reef-guide.mjs?v=kid68");
const { T } = await import(at + "reef-world.mjs?v=kid68");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;

const sea = () => duelEntries.map(e => {
  const node = new T.Group();
  node.position.set(e.x, -3, e.z);
  return { s: e.s, e, caught: false, orb: null, bowlSlot: null, heading: 0, node, baseScale: new T.Vector3(1, 1, 1) };
});
const record = () => ({ counts: Array(15).fill(0) });
// Collected and put down at the buoy; the outing goes on.
function putDown(outing, f, kept) {
  assert(outing.join(f, 1));
  outing.unload(2);
  const next = outing.arrive(kept, Infinity);
  assert.equal(next.counts[f.s], kept.counts[f.s] + 1);
  return next;
}

test("이번 잠수에서 이미 데려온 물고기도 장면에 필요하면 제자리에서 다시 만나고, 기록과 어항은 그대로다", () => {
  for (const id of [GROUPER, ...riddles.map(r => r.s)]) {
    const animals = sea(), outing = new Outing(7), kind = animals.filter(f => f.s === id), f = kind[0];
    assert(kind.length, "사는 곳이 있다: " + id);
    assert.equal(outing.comesHome(id, animals), null, "아직 바다에 있으면 그대로 둔다");
    outing.join(f, 1);
    // In the bubble: put down first.
    assert.equal(outing.comesHome(id, animals), null);
    assert.equal(outing.holds(id, animals), kind.length === 1);
    outing.unload(2);
    const kept = outing.arrive(record(), Infinity);
    assert.equal(outing.holds(id, animals), false);
    const back = outing.comesHome(id, animals);
    assert.equal(!!back, kind.length === 1, "하나뿐인 물고기만 다시 나온다: " + id);
    if (!back) continue;
    outing.meet(back);
    assert.equal(back.caught, false);
    assert.deepEqual([back.bowlSlot, outing.stored, outing.count, outing.has(id)], [0, 1, 0, true]);
    assert.equal(outing.canJoin(id), false, "같은 잠수에서 두 번 수집하지 않는다");
    assert.equal(outing.comesHome(id, animals), null, "한 번만 나온다");
    outing.gather();
    assert.deepEqual([back.caught, back.again], [true, false], "물 위에서는 다시 어항에 있다");
    assert.equal(outing.end(kept).counts[id], 1);
  }
  // A request without a fish of its own, or none at all, asks for nobody.
  assert.equal(new Outing(7).comesHome(fishOf(undefined), sea()), null);
});

test("자바리를 데려온 뒤 부표에서 다시 잠수해도 굴 앞에서 숨바꼭질이 시작된다", () => {
  const node = () => ({ hidden: false, style: { setProperty() {} }, children: [], setAttribute() {}, append() {}, querySelector: node });
  const page = globalThis.document;
  globalThis.document = { createElement: node };
  try {
    const animals = sea(), outing = new Outing(7), f = animals.find(a => a.s === GROUPER);
    const chase = createChapterChase({ element: node, world: { animals, stirSand() {} }, audio: { cue() {} }, radio() {}, capture() {}, bump() {} });
    const player = { ...refuges[0], z: refuges[0].z + 9, heading: 0 };
    putDown(outing, f, record());
    chase.step(player, .02, true, false);
    assert.equal(chase.active, false, "어항에만 있으면 시작되지 않는다");
    outing.meet(outing.comesHome(GROUPER, animals));
    chase.step(player, .02, true, false);
    assert.equal(chase.active, true);
  } finally {
    if (page === undefined) delete globalThis.document;
    else globalThis.document = page;
  }
});

test("잠수는 장면을 보기 전에 그 물고기를 제자리에 두고, 물방울에 있으면 부표를 가리킨다", () => {
  const code = name => readFileSync(new URL(at + name, import.meta.url), "utf8");
  const reef = code("reef.mjs"), meets = reef.indexOf("  meetAgain();\n");
  assert(meets > 0 && meets < reef.indexOf("chapters.chapterChase?.step(") && meets < reef.indexOf("  updateAnimals(dt);\n", meets));
  assert.match(code("reef-trip.mjs"), /compare\?\.memo === 3 \? GROUPER_ID : chapters\.today\?\.fish/u);
  const today = code("reef-today-view.mjs");
  assert.match(today, /import \{[^}]*\bfishOf\b[^}]*\} from "\.\/reef-today\.mjs/u);
  assert.match(today, /get fish\(\) \{[^\n]*fishOf\(working\(state\)\?\.subject\)/u);
  const s = { record: { counts: Array(13).fill(1), giftSeen: true }, chapters: true, crevices: 3, away: [], has: [GROUPER], carried: 1,
    note: { asked: true, reported: true, seen: { white: true, forest: true, abalone: true, young: true, coral: true } } };
  const chase = guideFor(s);
  assert.equal(chase.line, words.grouper);
  const down = guideFor({ ...s, holds: true });
  assert.deepEqual([down.line, down.target.kind], [words.buoy, "buoy"]);
});
