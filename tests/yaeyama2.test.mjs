// Chapter two of Yaeyama: its part of the record, the first scene from Nagi's words to the white corals, and the sea it is played in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as R from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid74";
import * as Two from "../site/studies/captain-dive/yaeyama2-rules.mjs?v=kid74";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid74";
import * as Sea from "../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid74";
import { talks2, calls2, cards2, hints2, seen2, words2 } from "../site/studies/captain-dive/yaeyama2-words.mjs?v=kid74";
import { nagiFaces } from "../site/studies/captain-dive/yaeyama-talk.mjs?v=kid74";
import { summary } from "../site/studies/captain-dive/reef-keep.mjs?v=kid74";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid74";

const dir = new URL("../site/studies/captain-dive/", import.meta.url), full = S.TIDE.full;
const again = value => R.normalize(JSON.parse(JSON.stringify(value)));
const done = R.againRecord("done");

test("a record without chapter two stays letter for letter what it was", () => {
  for (const step of [...R.steps.map(step => step.id), "done"]) {
    const record = R.againRecord(step);
    assert.ok(!Object.hasOwn(record, "two"), step);
    assert.equal(JSON.stringify(R.normalize(record)), JSON.stringify(record));
    assert.equal(JSON.stringify(R.together(record, record)), JSON.stringify(record));
  }
});
test("chapter two begins only when chapter one is done, and only once", () => {
  for (const { id } of R.steps) { const record = R.againRecord(id); assert.equal(Two.start2(record), record, id); }
  const begun = Two.start2(done);
  assert.deepEqual(begun.two, { step: "over", part: 0, temp: null });
  assert.equal(Two.start2(begun), begun);
  const { two, ...rest } = begun;
  assert.deepEqual(rest, done, "nothing of chapter one is touched");
});
test("the first scene goes on part by part, and a page opened again goes on from each", () => {
  let record = again(Two.start2(done));
  const does = [[Two.heard, Two.OVER.dip], [r => Two.dipped(r, 31), Two.OVER.cross], [Two.crossed, Two.OVER.corals]], lines = [Two.taskOf2(record.two).line];
  for (const [act, part] of does) {
    record = again(act(record));
    assert.equal(record.two.part, part);
    assert.equal(act(record), record, "twice changes nothing");
    lines.push(Two.taskOf2(record.two).line);
  }
  assert.equal(new Set(lines).size, 4, "a task of its own for each part");
  assert.equal(Two.heard(record), record, "nothing takes it back");
  assert.equal(Two.dipped(record, 20), record);
  record = again(Two.sawWhite(record));
  assert.deepEqual(record.two, { step: "net", part: 0, temp: 31 });
  assert.equal(Two.crossed(record), record);
  assert.ok(Two.stepOver2(record, "over") && !Two.stepOver2(record, "net"));
  assert.equal(record.step, "done", "chapter one stays done");
  assert.equal(Two.heard(done), done, "and without a chapter two nothing happens");
});
// Every scene from first to last as the page plays it: [what is done, the step and part it leads to].
const met = (...ids) => record => ids.reduce(Two.meet2, record);
const way = [
  [Two.heard, "over", 1], [r => Two.dipped(r, 31), "over", 2], [Two.crossed, "over", 3], [Two.sawWhite, "net", 0], [r => Two.uncovered(r, 7), "thicket", 0],
  [r => Two.introduced(r, "thicket"), "thicket", 1], [met("idol"), "thicket", 1], [met("cleaner"), "thicket", 1], [met("butterfly"), "anemone", 0],
  [r => Two.introduced(r, "anemone"), "anemone", 1], [met("ocellaris"), "anemone", 1], [met("clarkii"), "white", 0],
  [r => Two.drawWhite(r, { branch: 4, table: 3, mound: 3, temp: 31 }), "white", 1], [Two.explained, "storm", 0], [Two.stirred, "wall", 0], [Two.built, "wall", 1], [Two.cameIn, "again", 0],
  [Two.sawLost, "again", 1], [r => Two.drawAgain(r, { branch: 2, table: 1, mound: 1, temp: 26 }), "again", 2], [Two.finish2, "done", 0],
];
test("the eight scenes are played one after another; opened again after each act the record goes on from there", () => {
  assert.equal(Two.steps2.length, 8);
  let id = Two.steps2[0].id;
  for (const step of Two.steps2) { assert.equal(step.id, id); id = Two.nextOf2(id); }
  assert.equal(id, "done");
  let record = again(Two.start2(done));
  const passed = [record];
  for (const [act, step, part] of way) {
    const next = act(record);
    assert.notEqual(next, record, step + part);
    assert.deepEqual([next.two.step, next.two.part], [step, part]);
    assert.deepEqual(R.normalize(next), next, "what is written is what is read: " + step + part);
    assert.equal(act(next), next, "twice changes nothing: " + step + part);
    record = again(next);
    passed.push(record);
  }
  assert.deepEqual(record.two, { step: "done", part: 0, temp: 31, met: { idol: {}, cleaner: {}, butterfly: {}, ocellaris: {}, clarkii: {} }, clams: 7, anemone: "found", wall: true });
  assert.deepEqual(record.corals, { ...done.corals, 2: { branch: 4, table: 3, mound: 3, temp: 31 }, 3: { branch: 2, table: 1, mound: 1, temp: 26 } });
  const { two, corals, ...rest } = record, { corals: _, ...first } = done;
  assert.deepEqual(rest, first, "nothing of chapter one is touched");
  // Nothing takes a record back, and nothing happens out of turn before its step.
  for (const [act] of way.filter((_, i) => ![6, 7, 8, 10, 11].includes(i))) assert.equal(act(record), record);
  // Two pages at any two points: the further one is kept, whichever writes.
  for (const a of passed) for (const b of passed) { const kept = R.together(a, b); assert.deepEqual(kept.two, passed[Math.max(passed.indexOf(a), passed.indexOf(b))].two); assert.deepEqual(kept.corals, passed[Math.max(passed.indexOf(a), passed.indexOf(b))].corals); }
});
test("the anemones may be left for later, and their fish are met afterwards all the same", () => {
  let record = R.againRecord("anemone");
  assert.equal(Two.skipAnemone(R.againRecord("net")).two.step, "net", "only there");
  record = again(Two.skipAnemone(Two.introduced(record, "anemone")));
  assert.deepEqual([record.two.step, record.two.anemone], ["white", "skipped"]);
  const one = Two.meet2(record, "clarkii");
  assert.equal(one.two.anemone, "skipped");
  const both = again(Two.meet2(one, "ocellaris"));
  assert.deepEqual([both.two.step, both.two.anemone], ["white", "found"]);
  assert.equal(R.together(record, both).two.anemone, "found");
  assert.equal(R.together(both, record).two.anemone, "found");
});
test("every part of every step has a task of its own, with somewhere to go or someone to find", () => {
  const seen = new Set();
  for (const { id, parts } of Two.steps2) for (let part = 0; part < parts; part++) {
    const task = Two.taskOf2({ step: id, part });
    assert.ok(!seen.has(task.id));
    seen.add(task.id);
    if (task.place && task.place !== "nagi") assert.ok(Sea.PLACES2[task.place], task.place);
    for (const who of task.who ?? []) assert.ok(Two.species2[who]);
    assert.equal(!!task.skip, id === "anemone" && part === 1);
  }
  assert.deepEqual(Two.taskOf2({ step: "thicket", part: 1, met: { idol: {} } }).count, [1, 3]);
});
test("a broken part is mended, and one that is none is left out", () => {
  for (const two of [null, undefined, 3, "over", [], true]) assert.ok(!Object.hasOwn(R.normalize({ ...done, two }), "two"), String(two));
  for (const two of [{}, { step: "x" }, { step: 4, part: "a" }, { step: "over", part: 99, temp: 1e9 }, { step: "over", part: -3, temp: NaN }, { step: "constructor" }, { step: "done", part: 4 }]) {
    const record = R.normalize({ ...done, two });
    assert.ok(record.two.step === "done" || Two.isStep2(record.two.step), JSON.stringify(two));
    assert.deepEqual(R.normalize(record), record, "mending twice changes nothing");
    assert.ok(Two.taskOf2(record.two).line);
  }
  assert.deepEqual(R.normalize({ ...done, two: { temp: 31 } }).two, { step: "over", part: Two.OVER.cross, temp: 31 });
  assert.equal(R.normalize({ ...done, two: {}, corals: { 1: { branch: 1 }, 2: { branch: 3 } } }).two.step, "storm", "the drawings show how far it had come");
  assert.equal(R.normalize({ two: { step: "net" } }).step, "done", "with chapter two begun, chapter one is over");
  assert.deepEqual(R.normalize({ ...done, two: { step: "net", swept: 4 } }).two.swept, 4, "a later edition's own marks are kept");
});
test("of two pages open on one record the one further on is kept", () => {
  const items = {}, shelf = { getItem: name => items[name] ?? null, setItem: (name, text) => void (items[name] = String(text)) };
  shelf.setItem(R.yaeyamaKey, JSON.stringify(done));
  const old = R.yaeyamaStore(() => shelf), ahead = R.yaeyamaStore(() => shelf);
  const behind = old.read();
  ahead.write(Two.dipped(Two.heard(Two.start2(ahead.read())), 31));
  const kept = items[R.yaeyamaKey];
  old.write(behind);
  assert.equal(items[R.yaeyamaKey], kept);
  old.write(Two.start2(behind));
  assert.deepEqual(JSON.parse(items[R.yaeyamaKey]).two, { step: "over", part: Two.OVER.cross, temp: 31 });
  assert.deepEqual(Two.togetherTwo({ step: "net", part: 0, temp: null }, { step: "over", part: 2, temp: 30, mark: 1 }), { step: "net", part: 0, temp: 30, mark: 1 });
});
test("a scene done again starts at its own beginning, with all of chapter one done", () => {
  assert.deepEqual(R.againRecord("over").two, { step: "over", part: 0, temp: null });
  let played = Two.start2(done);
  for (const [i, { id }] of Two.steps2.entries()) {
    const record = R.againRecord(id);
    assert.equal(record.step, "done");
    assert.ok(record.corals["1"].temp, "what was measured in early summer is there to compare");
    assert.deepEqual(R.normalize(record), record);
    while (played.two.step !== id) played = way.reduce((r, [act]) => r.two.step === id ? r : act(r), played);
    assert.deepEqual([record.two, record.corals], [played.two, played.corals], "as one who played up to there has it: " + id);
    assert.ok(!Two.stepOver2(record, id) && (!i || Two.stepOver2(record, Two.steps2[i - 1].id)));
  }
});
test("what is said and asked is short, polite, and has none of the words this game does not use", () => {
  const tasks = Two.steps2.flatMap(({ id, parts }) => Array.from({ length: parts }, (_, part) => Two.taskOf2({ step: id, part }))).concat(Two.taskOf2({ step: "done", part: 0 }));
  for (const { line, why } of tasks) for (const text of [line, why]) assert.ok(text.length <= 28, text);
  for (const { why } of tasks) assert.match(why, /요\.$/u);
  const said = [...Object.values(talks2).flat().map(([, line]) => line), ...Object.values(calls2), ...Object.values(words2).flatMap(text => typeof text === "function" ? text(7) : typeof text === "object" ? Object.values(text) : text), ...Object.values(hints2), ...Object.values(seen2), ...Object.values(cards2).map(card => card.text), ...tasks.flatMap(({ line, why }) => [line, why])];
  assert.ok(talks2.sawWhite.some(([who, line]) => who === "nagi" && line.includes("살아 있어")));
  assert.ok(talks2.radio.some(([who, line]) => who === "kid" && line.includes("원래 색으로 돌아올")));
  for (const text of said) assert.doesNotMatch(text, /잡[아기은을]|친구|식구|가족|쉬움|어려움|죽|\n/u, text);
  for (const text of Object.values(hints2)) { assert.ok(text.length <= 24, text); assert.match(text, /요$/u); }
  for (const id of Two.speciesIds2) assert.ok(cards2[id]?.text && seen2[id], id);
  const faced = Object.values(talks2).flat().filter(line => line.length > 2);
  assert.ok(faced.length > 0);
  for (const [who, , face] of faced) { assert.ok(["nagi", "kid"].includes(who)); if (who === "nagi") assert.ok(existsSync(new URL(nagiFaces[face], dir)), face); else assert.equal(face, "worried"); }
  // Where Nagi worries over the corals the captain, who speaks next to that, does not smile.
  for (const [key, lines] of Object.entries(talks2)) lines.forEach(([who, line, face], i) => { if (who === "kid" && lines[i - 1]?.[0] === "nagi" && lines[i - 1][2] === "worried") assert.equal(face, "worried", key + ": " + line); });
});
test("in the midsummer most corals have paled, about a third are white and hardly one is lost", () => {
  const states = Sea.CORALS_SUMMER, share = state => states.filter(s => s === state).length / states.length;
  assert.equal(states.length, S.CORALS.length);
  assert.ok(states.every(s => Object.values(Sea.STATE).includes(s)));
  assert.ok(share(Sea.STATE.pale) > share(Sea.STATE.white) && share(Sea.STATE.pale) > .4);
  assert.ok(share(Sea.STATE.white) > .28 && share(Sea.STATE.white) < .4, "white: " + share(Sea.STATE.white));
  assert.ok(share(Sea.STATE.lost) > 0 && share(Sea.STATE.lost) < .03);
  assert.ok(share(Sea.STATE.well) > .05);
  // White ones stand where the scene ends, and none before the wall is crossed.
  assert.ok(S.CORALS.some((c, i) => states[i] === Sea.STATE.white && Math.hypot(c.x - Sea.PLACES2.corals.x, c.z - Sea.PLACES2.corals.z) < 4));
  S.CORALS.forEach((c, i) => { if (S.weirAt(c.x, c.z).off < 0 && c.z > 0) assert.notEqual(states[i], Sea.STATE.white, `inside the wall at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); });
});
test("Nagi stands in water below the chest or floats with the head out, and each place of the scene is free at high water", () => {
  const at = name => ["wall", "lost", "again", "end"].includes(name) ? S.TIDE.low : full; // from the autumn on the water is out
  for (const [name, p] of Object.entries(Sea.POSTS2)) { const deep = S.depthAt(p.x, p.z, at(name));
    // Up to 1.5 (over the chest) Nagi stands; deeper the sea holds Nagi up at the neck, with room for the legs below.
    assert.ok(deep < 1.5 || ["corals", "net"].includes(name) && deep > 1.6 && deep < 2, name + " " + deep);
    assert.equal(S.blocked(p.x, p.z, 0, at(name)), null, name); }
  for (const [name, p] of Object.entries({ ...Sea.STARTS2, cross: Sea.PLACES2.cross })) assert.equal(S.blocked(p.x, p.z, S.BODY - .02, at(name)), null, name);
  assert.ok(S.weirAt(Sea.STARTS2.shore.x, Sea.STARTS2.shore.z).off < 0 && S.weirAt(Sea.PLACES2.cross.x, Sea.PLACES2.cross.z).off > S.WEIR.half + .35, "from inside the wall to beyond it");
});
test("from the shore he swims straight over the wall to the corals, clear of the stones", () => {
  for (const rate of [60, 30]) for (const drift of [-.3, 0, .3]) {
    const p = S.newFloater(Sea.STARTS2.shore.x, Sea.STARTS2.shore.z, 0, 0, 0, full), goals = [Sea.PLACES2.cross, Sea.PLACES2.corals];
    let over = 0, t = 0;
    for (const [i, goal] of goals.entries()) for (; t < 25 && (i ? Math.hypot(p.x - goal.x, p.z - goal.z) > goal.reach : S.weirAt(p.x, p.z).off <= S.WEIR.half + .35); t += 1 / rate) {
      const a = Math.atan2(goal.z - p.z, goal.x - p.x) + drift * Math.sin(t * 2);
      S.swim(p, { mode: "walk", x: Math.cos(a), z: Math.sin(a), speed: 1 }, 1 / rate, full);
      const { off } = S.weirAt(p.x, p.z);
      if (Math.abs(off) < S.WEIR.half && p.z < S.WEIR.z) { over++; assert.ok(p.y > S.WALL.top + .25, "clear of the stones: " + p.y); assert.ok(p.y < full + .1); assert.ok(S.groundUnder(p.x, p.z, full) >= S.WALL.top - .05, "his shadow lies on them"); }
    }
    assert.ok(t < 25, `arrived (${rate}, ${drift}): ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    assert.ok(over > 0, "and passed over the wall");
  }
});
test("at low water the ground under him is the floor it was", () => {
  for (let i = 0; i < 400; i++) { const x = -13 + 26 * S.seed(i), z = -13 + 27 * S.seed(i + 900); assert.equal(S.groundUnder(x, z, S.TIDE.low), S.bottom(x, z)); assert.equal(S.groundUnder(x, z, S.TIDE.evening), S.bottom(x, z)); }
});
test("the check room has chapter two by itself, one top-level item for each of the eight scenes", () => {
  assert.equal(groups.filter(group => group.id === "yaeyama2").length, 1);
  const mine = items.filter(item => !item.seed?.seaStep && item.group === "yaeyama2" && !item.seed.yaeyamaAfter);
  assert.deepEqual(mine.map(item => item.seed.yaeyama), Two.steps2.map(step => step.id));
  for (const item of mine) {
    const { localStorage, sessionStorage } = makeRecords(item);
    assert.deepEqual([...localStorage.keys()], [R.yaeyamaKey]);
    assert.equal(R.normalize(JSON.parse(localStorage.get(R.yaeyamaKey))).two.step, item.seed.yaeyama);
    assert.equal(item.done({ localStorage, sessionStorage }), false);
    localStorage.set(R.yaeyamaKey, JSON.stringify({ ...done, two: { step: Two.nextOf2(item.seed.yaeyama) } }));
    assert.equal(item.done({ localStorage, sessionStorage }), true);
  }
});
test("the record that travels tells which chapter it is in", () => {
  const told = record => summary({ [R.yaeyamaKey]: JSON.stringify(record) }).yaeyama;
  assert.deepEqual(told(done), { chapter: 1, finished: true });
  assert.deepEqual(told(Two.start2(done)), { chapter: 2, finished: false });
  assert.deepEqual(told({ ...done, two: { step: "done" } }), { chapter: 2, finished: true });
});
test("the files of chapter two write no record themselves and take colours from the one palette", () => {
  for (const name of readdirSync(dir).filter(name => name.startsWith("yaeyama2-"))) {
    const text = readFileSync(new URL(name, dir), "utf8");
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB/u, name);
    assert.doesNotMatch(text, /#[0-9a-f]{6}/iu, name);
  }
});

test("the porcupinefish keeps beside the way from the shore to the wall", () => {
  const { PUFFER2, PLACES2, STARTS2 } = Sea;
  const from = STARTS2.shore, to = PLACES2.cross, long = Math.hypot(to.x - from.x, to.z - from.z);
  const off = Math.abs((to.x - from.x) * (from.z - PUFFER2.z) - (from.x - PUFFER2.x) * (to.z - from.z)) / long;
  assert.ok(off - PUFFER2.r * .42 > 1.5);
});

test("one coral goes on from season to season: none that is lost comes back, and only a white one is lost", () => {
  const { STATE, CORALS_SUMMER: summer, CORALS_AUTUMN: autumn, CORALS_LATE: late } = Sea, share = (list, state) => list.filter(s => s === state).length / list.length;
  summer.forEach((was, i) => {
    for (const now of [autumn[i], late[i]]) {
      if (was === STATE.lost) assert.equal(now, STATE.lost, "lost stays lost: " + i);
      if (now === STATE.lost) assert.ok(was === STATE.white || was === STATE.lost, "lost from white: " + i);
      if (was === STATE.well) assert.equal(now, STATE.well);
      if (was === STATE.pale) assert.notEqual(now, STATE.white, "the water has cooled: " + i);
    }
    if (autumn[i] === STATE.lost) assert.equal(late[i], STATE.lost);
  });
  assert.ok(share(late, STATE.well) > .45 && share(late, STATE.lost) > .18 && share(late, STATE.lost) < .27 && share(late, STATE.white) < .03);
  assert.ok(share(late, STATE.well) > share(late, STATE.lost) * 1.8, "more came back than were lost");
  assert.equal(late[Sea.LOST_ONE], STATE.lost);
  assert.ok(Math.hypot(S.CORALS[Sea.LOST_ONE].x - Sea.PLACES2.lost.x, S.CORALS[Sea.LOST_ONE].z - Sea.PLACES2.lost.z) < 2.2, "the one that is spoken of is the one beside him");
});
// From inside the wall to beyond it at low water, by the arrow, never through a stone.
function walkOut(goal) {
  const p = { x: Sea.STARTS2.wall.x, z: Sea.STARTS2.wall.z };
  let through = null;
  for (let i = 0; i < 60 * 40 && Math.hypot(p.x - goal.x, p.z - goal.z) > .6; i++) {
    const next = S.nextOnWay(p, goal, S.TIDE.low) ?? goal, d = Math.hypot(next.x - p.x, next.z - p.z) || 1, was = S.weirAt(p.x, p.z);
    p.x += (next.x - p.x) / d * 3 / 60;
    p.z += (next.z - p.z) / d * 3 / 60;
    S.keepClear(p, S.TIDE.low);
    const now = S.weirAt(p.x, p.z);
    if (Math.sign(was.off) !== Math.sign(now.off) && p.z < S.WEIR.z) through = now.along;
  }
  return { through, left: Math.hypot(p.x - goal.x, p.z - goal.z) };
}
test("through the fallen piece of the wall he can walk and the arrow leads there; built up again it is shut", () => {
  const beyond = { x: S.WEIR.x + Math.sin(S.BREACH.at) * (S.WEIR.r + 2.4), z: S.WEIR.z - Math.cos(S.BREACH.at) * (S.WEIR.r + 2.4) };
  try {
    S.setBreach(true, Sea.RUBBLE);
    const open = walkOut(beyond);
    assert.ok(open.left < .7, "arrived: " + open.left);
    assert.ok(Math.abs(open.through - S.BREACH.at) < S.BREACH.half, "through the fallen piece: " + open.through);
  } finally { S.setBreach(false); }
  const shut = walkOut(beyond);
  assert.ok(shut.left < .7, "arrived the long way: " + shut.left);
  assert.ok(Math.abs(shut.through - S.WEIR.gap.at) < S.WEIR.gap.half + .05, "by the old gap: " + shut.through);
  for (let a = -.02; a <= .02; a += .01) { const x = S.WEIR.x + Math.sin(S.BREACH.at + a) * S.WEIR.r, z = S.WEIR.z - Math.cos(S.BREACH.at + a) * S.WEIR.r; assert.equal(S.blocked(x, z, S.BODY, S.TIDE.low), "wall"); }
});
test("the fallen stones are those of the open piece, and built up again they are the same stones", () => {
  assert.deepEqual(Sea.FALLEN.map(s => s.i), Sea.MENDED.map(s => s.i));
  for (const { i, x, z } of Sea.FALLEN) { const at = S.weirAt(S.STONES[i].x, S.STONES[i].z).along; assert.ok(Math.abs(at - S.BREACH.at) < S.BREACH.half + .02); assert.ok(Math.hypot(x - S.STONES[i].x, z - S.STONES[i].z) < 4); }
  // Every stone left standing lies outside of the way through.
  const gone = new Set(Sea.FALLEN.map(s => s.i));
  S.STONES.forEach((s, i) => { if (!gone.has(i)) assert.ok(Math.abs(S.weirAt(s.x, s.z).along - S.BREACH.at) >= S.BREACH.half, "stone " + i); });
});

test("two pages that each meet the last creature the other lacks do not leave the scene without an end", () => {
  const at = (step, ids) => { const r = R.againRecord(step); r.two.part = 1; for (const id of ids) r.two.met = { ...r.two.met, [id]: {} }; return r; };
  const fish = R.together(at("thicket", ["idol", "butterfly"]), at("thicket", ["idol", "cleaner"]));
  assert.deepEqual([fish.two.step, fish.two.part], ["anemone", 0]);
  const clown = R.together(at("anemone", ["clarkii"]), at("anemone", ["ocellaris"]));
  assert.deepEqual([clown.two.step, clown.two.part, clown.two.anemone], ["white", 0, "found"]);
  // A record already left so goes on when it is read again.
  assert.equal(R.normalize(JSON.parse(JSON.stringify(at("thicket", ["idol", "butterfly", "cleaner"])))).two.step, "anemone");
  const pool = ids => ({ step: "pool", met: Object.fromEntries(ids.map(id => [id, {}])) });
  assert.equal(R.together(R.normalize(pool(["goatfish", "porcupine"])), R.normalize(pool(["goatfish", "linckia"]))).step, "coral");
  assert.equal(R.normalize(pool(["goatfish", "porcupine"])).step, "pool");
});
