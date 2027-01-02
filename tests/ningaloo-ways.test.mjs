import assert from "node:assert/strict";
import test from "node:test";
import { access, readdir, readFile } from "node:fs/promises";
import * as N from "../site/studies/captain-dive/ningaloo-rules.mjs?v=kid78";
import * as W from "../site/studies/captain-dive/ningaloo-words.mjs?v=kid78";
import { words as slowWords } from "../site/studies/captain-dive/ningaloo1-slow-words.mjs?v=kid78";
import * as calendarWords from "../site/studies/captain-dive/ningaloo3-calendar-words.mjs?v=kid78";
import { atMoment, files } from "../site/studies/captain-dive/ningaloo-frame-scenes.mjs?v=kid78";
import { seaCall } from "../site/studies/captain-dive/sea-call.mjs?v=kid78";
import { LEFT, PHOTO, VISITOR } from "../site/studies/captain-dive/ningaloo-cast.mjs?v=kid78";
import { scarsIn } from "../site/studies/captain-dive/ningaloo-frame-pictures.mjs?v=kid78";
import { flankScars, SCARS, wears } from "../site/studies/captain-dive/ningaloo-scars.mjs?v=kid78";
import { last as palauLast } from "../site/studies/captain-dive/palau-words.mjs?v=kid78";
import { collect, keepWords, pack, replace, snapshot, summary, unpack } from "../site/studies/captain-dive/reef-keep.mjs?v=kid78";
import { clearJourney, isRecordName } from "../site/studies/captain-dive/reef-settings.mjs?v=kid78";
import { palauKey, againRecord as beforeTrail, finish as finishPalau } from "../site/studies/captain-dive/palau-rules.mjs?v=kid78";
import { sawTrail } from "../site/studies/captain-dive/ningaloo-note.mjs?v=kid78";
import { marianaKey } from "../site/studies/captain-dive/mariana-record.mjs?v=kid78";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid78";

const dir = new URL("../site/studies/captain-dive/", import.meta.url), text = name => readFile(new URL(name, dir), "utf8"), json = value => JSON.parse(JSON.stringify(value));
function store(entries = {}) {
  const map = new Map(Object.entries(entries));
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}
const ids = N.scenes.map(scene => scene.id), straight = { pattern: VISITOR, side: LEFT, straight: .95 };
const results = { tracks: { nest: { x: 11, z: 7 }, read: ["a", "b"] }, slow: { seen: ["turtle", "dugong"] }, first: { seen: ["eye", "remora"] }, left: { photos: [straight], chosen: straight },
  calendar: { visitor: [4, 3, 2, 1, 0], photo: { years: [4, 3, 1], empty: [2] } }, bundle: { pattern: 12, years: [3, 1], empty: [2] }, farewell: { known: "hand" }, sunset: { leaf: true } };
const until = (step, over = {}) => { let record = N.normalize(null); for (const id of ids) { if (id === step) break; record = N.finish(record, id, over[id] ?? results[id]); } return record; };

// ---- The record ----
test("a record that is broken in any way is read as a whole one, and reading it twice changes nothing", () => {
  const broken = [null, 3, "x", [], {}, { season: 4 }, { season: { step: "moon" } }, { season: { step: "first", part: 9 } }, { season: { nest: { x: "a" } } }, { season: { nest: { x: 1e9, z: 0 } } }, { season: { photos: [1, null, { pattern: 2 }, straight] } },
    { season: { chosen: { pattern: -1, side: LEFT } } }, { season: { sights: "eye" } }, { season: { sights: ["eye", "wing", "eye"] } }, { season: { visitor: [9, "x"] } }, { season: { photo: { years: [1, 1, 4], empty: [1, 2] } } },
    { season: { met: { shark: 1, whale: {} } } }, { season: { loggerhead: "won" } }, { season: { known: 3 } }, { season: { solved: { pattern: "a", years: [1] } } }];
  for (const value of broken) {
    const record = N.normalize(value), name = JSON.stringify(value), { season } = record;
    assert.equal(record.v, 1, name);
    assert.ok(season.step === "done" || ids.includes(season.step), name);
    assert.ok(Object.keys(season.met ?? {}).every(id => N.speciesIds.includes(id)), name);
    assert.ok((season.sights ?? []).every(id => N.SIGHTS.includes(id)), name);
    assert.deepEqual(json(N.normalize(json(record))), json(record), name);
    // Whatever comes out, every scene can be opened from it and gets what it needs.
    for (const id of ids) assert.ok(Object.values(N.inputOf(id, record)).every(Boolean), name + " " + id);
  }
  assert.deepEqual(N.normalize({ season: { sights: ["fish", "eye", "wing"] } }).season.sights, ["eye", "fish"]);
  assert.deepEqual(N.normalize({ season: { photo: { years: [1, 1, 4], empty: [1, 2] } } }).season.photo, { years: [4, 1], empty: [2] });
  assert.equal(N.normalize({ season: { photos: Array.from({ length: 60 }, () => straight) } }).season.photos.length, 24);
});
test("a step that was lost is found again from what the record shows to have been done", () => {
  for (const id of ids.slice(1)) {
    const whole = until(id), torn = json(whole);
    torn.season.step = "moon";
    // The scene before it left a trace, so it goes on there or after a challenge.
    assert.equal(N.normalize(torn).season.step, id, id);
  }
  assert.equal(N.normalize({ season: { step: "moon", met: { humpback: {} } } }).season.step, "tracks", "a creature in the book proves nothing");
});
test("the twelve scenes run in their order, each leaves what the next ones need, and the captain can go on in the middle of any", () => {
  assert.deepEqual(ids, ["tracks", "loggerhead", "slow", "first", "nestcheck", "left", "calendar", "bundle", "hatch", "farewell", "quiet", "sunset"]);
  let record = N.normalize(null);
  for (const id of ids) {
    assert.equal(record.season.step, id);
    assert.equal(N.normalize(json(N.heard(record, id))).season.part, 1, id + ": the opening talk is heard once");
    assert.equal(N.finish(record, id === "tracks" ? "slow" : "tracks", {}), record, "only the scene he stands at can end");
    record = N.normalize(json(N.finish(N.heard(record, id), id, results[id])));
  }
  assert.ok(N.finished(record));
  const { season } = record;
  assert.deepEqual([season.nest, season.chosen, season.sights, season.visitor, season.photo, season.solved, season.known], [{ x: 11, z: 7 }, straight, ["eye", "remora"], [4, 3, 2, 1, 0], { years: [4, 3, 1], empty: [2] }, { pattern: 12, years: [3, 1], empty: [2] }, "hand"]);
  assert.deepEqual(Object.keys(season.met).sort(), ["crab", "dugong", "eggs", "humpback", "krill", "loggerhead", "remora", "shark", "turtle"]);
  assert.deepEqual([N.inputOf("nestcheck", record), N.inputOf("hatch", record), N.inputOf("calendar", record)], [{ nest: { x: 11, z: 7 } }, { nest: { x: 11, z: 7 } }, { mine: straight }]);
  assert.deepEqual([N.inputOf("left", record).pattern, N.inputOf("farewell", record).pattern, N.inputOf("quiet", record).pattern], [VISITOR, PHOTO, VISITOR]);
});
test("a scene that tells nothing still leaves a season that can be finished", () => {
  let record = N.normalize(null);
  for (const id of ids) record = N.finish(record, id, undefined);
  assert.ok(N.finished(record));
  assert.ok(record.season.nest && record.season.chosen && record.season.photo);
});
test("a challenge may be passed by and done later; passing by never takes a mark away", () => {
  let record = N.normalize(null);
  for (const id of ids) record = N.finish(record, id, N.challenges.includes(id) ? { skipped: true } : results[id]);
  assert.ok(N.finished(record));
  assert.deepEqual(N.challenges.map(id => record.season[id]), ["skipped", "skipped", "skipped"]);
  assert.ok(!record.season.met.loggerhead && !record.season.solved);
  const kept = store({ [N.ningalooKey]: JSON.stringify(record) }), page = N.ningalooStore(() => kept);
  page.read();
  for (const id of N.challenges) { const start = N.againRecord(id); assert.equal(start.season.step, id); assert.ok(page.writeReplaySightings(start, N.finish(start, id, results[id]))); }
  const { season } = N.normalize(JSON.parse(kept.getItem(N.ningalooKey)));
  assert.deepEqual([N.challenges.map(id => season[id]), season.step, season.solved, !!season.met.loggerhead], [["found", "found", "found"], "done", { pattern: 12, years: [3, 1], empty: [2] }, true]);
  const start = N.againRecord("quiet");
  assert.equal(page.writeReplaySightings(start, N.finish(start, "quiet", { skipped: true })), false);
});
test("a challenge that others did for him is over, leaves no mark and can still be done", () => {
  for (const id of ["bundle", "quiet"]) {
    const before = until(id), helped = N.finish(before, id, { ...results[id], own: false }), alone = N.finish(before, id, { ...results[id], own: true }), said = N.finish(before, id, results[id]);
    assert.deepEqual([helped.season.step, helped.season[id]], [N.nextOf(id), "skipped"], id);
    assert.deepEqual([alone.season[id], said.season[id]], ["found", "found"], id + ": without a word about it, it was his own work");
    // Done again by himself it gets its mark; done again by others it changes nothing, and never takes a mark away.
    const kept = store({ [N.ningalooKey]: JSON.stringify(helped) }), page = N.ningalooStore(() => kept), start = N.againRecord(id);
    page.read();
    assert.equal(page.writeReplaySightings(start, N.finish(start, id, { ...results[id], own: false })), false, id);
    assert.ok(page.writeReplaySightings(start, N.finish(start, id, results[id])), id);
    assert.equal(N.normalize(JSON.parse(kept.getItem(N.ningalooKey))).season[id], "found", id);
    assert.equal(N.finish(N.normalize({ ...before, season: { ...before.season, [id]: "found" } }), id, { own: false }).season[id], "found", id);
  }
  // `own` says something about challenges only.
  assert.equal(N.finish(until("hatch"), "hatch", { own: false }).season.hatch, true);
});
test("Joey's leaf is in the record only after it was given, and a last scene done again can bring it", () => {
  const without = N.finish(until("sunset"), "sunset", {}), given = N.finish(until("sunset"), "sunset", { leaf: true });
  assert.deepEqual([without.season.sunset, without.season.leaf, given.season.leaf], [true, undefined, true]);
  const kept = store({ [N.ningalooKey]: JSON.stringify(without) }), page = N.ningalooStore(() => kept), start = N.againRecord("sunset");
  page.read();
  assert.equal(start.season.leaf, undefined);
  assert.ok(page.writeReplaySightings(start, N.finish(start, "sunset", { leaf: true })));
  assert.equal(N.normalize(JSON.parse(kept.getItem(N.ningalooKey))).season.leaf, true);
  assert.equal(page.writeReplaySightings(start, N.finish(start, "sunset", { leaf: true })), false, "it is given once");
  // Before the season is over the leaf cannot come ahead of it.
  const early = store({ [N.ningalooKey]: JSON.stringify(until("first")) }), other = N.ningalooStore(() => early);
  other.read();
  assert.equal(other.writeReplaySightings(start, N.finish(start, "sunset", { leaf: true })), false);
});
test("the last sheet is kept as read only when the season is over, and either of two windows may have read it", () => {
  assert.equal(N.told(until("sunset")).season.told, undefined);
  const over = until("done"), read = N.told(over);
  assert.deepEqual([over.season.told, read.season.told, N.normalize(json(read)).season.told], [undefined, true, true]);
  assert.ok(N.together(over, read).season.told && N.together(read, over).season.told);
  assert.equal(N.normalize({ season: { ...over.season, told: 3, leaf: "yes" } }).season.told, undefined);
});
test("a scene done again adds what is new and touches nothing else", () => {
  const known = until("done"), kept = store({ [N.ningalooKey]: JSON.stringify(known) }), page = N.ningalooStore(() => kept);
  page.read();
  const start = N.againRecord("first");
  assert.deepEqual([start.season.step, start.season.sights], ["first", undefined]);
  assert.equal(page.writeReplaySightings(start, N.finish(start, "first", { seen: ["eye"] })), false);
  assert.equal(kept.getItem(N.ningalooKey), JSON.stringify(known), "nothing new, not a letter is changed");
  assert.ok(page.writeReplaySightings(start, N.finish(start, "first", { seen: ["eye", "scar", "fish"] })));
  const { season } = N.normalize(JSON.parse(kept.getItem(N.ningalooKey)));
  assert.deepEqual([season.sights, season.step, !!season.met.goldfish, season.chosen], [["eye", "remora", "scar", "fish"], "done", true, straight]);
  // The photo he gave to Joey stays the one on the wall.
  const left = N.againRecord("left"), other = { ...straight, straight: .5 };
  assert.equal(page.writeReplaySightings(left, N.finish(left, "left", { photos: [other], chosen: other })), false);
});
test("two windows on one record keep what either has, and neither goes back", () => {
  const shared = store(), a = N.ningalooStore(() => shared), b = N.ningalooStore(() => shared);
  a.read(); b.read();
  a.write(until("nestcheck"));
  b.write(until("slow", { loggerhead: { skipped: true }, tracks: { nest: { x: 3, z: 3 }, read: ["c"] } }));
  const { season } = N.normalize(JSON.parse(shared.getItem(N.ningalooKey)));
  assert.equal(season.step, "nestcheck");
  assert.equal(season.loggerhead, "found", "what one has managed the other cannot pass by");
  assert.deepEqual([...season.tracks].sort(), ["a", "b", "c"]);
  assert.ok(season.met.remora && season.met.dugong);
});
test("a name of a later edition is kept as it is", () => {
  const record = N.normalize({ later: 5, season: { step: "first", moon: { a: 1 } } });
  assert.deepEqual([record.later, record.season.moon, N.finish(record, "first", {}).season.moon], [5, { a: 1 }, { a: 1 }]);
});
test("the record goes along to another phone, and a fresh start clears it with its photo", () => {
  const record = JSON.stringify(until("hatch")), out = unpack(pack(collect({ [N.ningalooKey]: record })));
  assert.deepEqual(JSON.parse(out.entries[N.ningalooKey]), JSON.parse(record));
  const there = store({ [N.ningalooKey]: "{}" });
  assert.equal(replace(there, out.entries).ok, true);
  assert.deepEqual(JSON.parse(snapshot(there)[N.ningalooKey]), JSON.parse(record));
  assert.deepEqual(collect({ [N.ningalooKey]: "[3]" }), {});
  assert.ok(isRecordName(N.ningalooKey) && isRecordName(N.ningalooPhotoKey));
  const localStorage = store({ [N.ningalooKey]: record, [N.ningalooPhotoKey]: "data:image/webp;base64,UklGRg==", other: "1" });
  clearJourney(false, { localStorage, sessionStorage: store() });
  assert.deepEqual([localStorage.getItem(N.ningalooKey), localStorage.getItem(N.ningalooPhotoKey), localStorage.getItem("other")], [null, null, "1"]);
});
test("the comparison of two records names the scene the season stands at", () => {
  const story = record => keepWords.ningalooStory(summary(record ? { [N.ningalooKey]: JSON.stringify(record) } : {}).ningaloo), all = [null, ...ids, "done"].map(at => story(at && until(at)));
  assert.ok(all.every(line => typeof line === "string" && line.length > 1), all.join("|"));
  assert.ok(new Set(all).size >= 6, all.join("|"));
  assert.equal(story(null), "없음");
});
test("one file alone knows the key of the season, beside those that carry and clear it and the tank that opens the door", async () => {
  const named = [];
  for (const name of (await readdir(dir)).filter(name => /\.(mjs|html|css)$/u.test(name))) if ((await text(name)).includes("captain-ningaloo-v1")) named.push(name);
  assert.deepEqual(named.sort(), ["ningaloo-rules.mjs", "reef-settings.mjs", "tank.mjs"]);
});

// ---- The words ----
const seasons = [{}, { chosen: { straight: .5 } }, { chosen: { straight: 1 } }, { photo: {} }];
const spoken = [
  ...Object.entries(W.talks).flatMap(([id, { open, done }]) => [[id + " open", open], ...(typeof done === "function" ? seasons.map((it, i) => [id + " done " + i, done(it)]) : [[id + " done", done]])]),
  ...Object.entries(W.moments).flatMap(([id, all]) => Object.entries(all).map(([name, said]) => [id + " " + name, said])),
  ...Object.entries(W.asides).flatMap(([id, all]) => Object.entries(all).map(([name, line]) => [id + " " + name, typeof line === "function" ? [line(false), line(true)] : [line]])), ["prologue", W.prologue.open],
];
const flat = value => typeof value === "string" ? [value] : typeof value === "function" ? [1, 2, 3].flatMap(n => { try { return flat(value(n)); } catch { return []; } }) : value && typeof value === "object" ? Object.values(value).flatMap(flat) : [];
const all = [...flat(spoken), ...[W, slowWords, calendarWords].flatMap(flat), ...Object.values(N.species).flatMap(({ name, how }) => [name, how])].join("\n");
test("every scene has its talks, its task, its month, its time and its place, and a challenge has its offer", () => {
  for (const scene of N.scenes) {
    assert.ok(W.talks[scene.id]?.open && W.talks[scene.id]?.done && W.tasks[scene.id], scene.id);
    assert.ok(W.months[scene.month] && W.times[scene.time] && W.places[scene.at], scene.id);
    assert.equal(!!W.offers[scene.id], !!scene.skip, scene.id);
    if (scene.skip) assert.ok(W.book.marks[scene.id], scene.id);
  }
  assert.deepEqual(Object.keys(W.cards), N.speciesIds);
});
test("a talk is five lines at the most, every line fits its window, and each speaks in the own way", () => {
  for (const [name, lines] of spoken) {
    assert.ok(lines.length >= 1 && lines.length <= 5, name + ": " + lines.length);
    for (const [who, line] of lines) {
      const ends = line.split(/(?<=[.!?])\s+/u);
      assert.ok(W.names[who], name + ": " + who);
      assert.ok(line.length <= 62, name + ": " + line);
      if (["morgan", "ranger"].includes(who)) assert.ok(ends.every(part => /(요|다)[.!?]$/u.test(part)), who + ": " + line);
      if (who === "volunteer") assert.ok(!/(요|니다)[.!?]$/u.test(line), who + ": " + line);
    }
  }
  // With grown-ups the two of them are polite, with one another they are not.
  for (const [name, lines] of spoken) if (lines.every(([who]) => ["kid", "joey"].includes(who))) for (const [, line] of lines) assert.ok(!/(요|니다)[.!?]?$/u.test(line), name + ": " + line);
});
test("Joey asks at the end of what they say, but not at the farewell: there the camera is down and next to nothing is said", () => {
  const joeys = spoken.filter(([name]) => !name.startsWith("farewell")).flatMap(([, lines]) => lines).filter(([who]) => who === "joey").map(([, line]) => line), asks = joeys.filter(line => line.endsWith("?"));
  assert.ok(asks.length / joeys.length > .6 && asks.length < joeys.length, asks.length + " of " + joeys.length);
  const bye = W.talks.farewell.done, said = bye.filter(([who]) => who === "joey");
  assert.ok(bye.every(([, , mood]) => mood === "quiet"));
  assert.ok(said.length <= 2 && said.every(([, line]) => line.length <= 12 && !line.includes("?")), JSON.stringify(said));
  assert.match(bye.at(-1)[1], /모르겠어/u);
});
test("the ranger gives distances and right of way before Jin asks about the shark", () => {
  const said = W.talks.first.open.filter(([who]) => who === "ranger").map(([, line]) => line).join(" ");
  assert.match(said, /3m.+4m/u);
  assert.match(said, /앞길도 비워/u);
  assert.match(W.talks.first.open[1][1], /고래상어가 불편하면/u);
});
test("only a completed trail in Palau prompts Jin to remember it at Ningaloo", () => {
  const record = skipped => JSON.stringify(finishPalau(beforeTrail("trail"), "trail", { skipped }));
  const recall = text => sawTrail(() => ({ getItem: key => key === palauKey ? text : null }));
  assert.equal(recall(record(false)), true);
  assert.match(W.asides.slow.dugong(true)[1], /팔라우/u);
  for (const text of [record(true), null, "{"]) {
    assert.equal(recall(text), false);
    assert.doesNotMatch(W.asides.slow.dugong(recall(text))[1], /팔라우/u);
  }
  assert.equal(sawTrail(() => { throw Error("no storage"); }), false);
});
test("an absent photo two years ago leaves this year's visit open", () => {
  const lines = W.talks.calendar.done.map(([, line]) => line);
  assert.match(calendarWords.words.empty(2), /두 해 전 칸/u);
  assert.match(lines[0], /두 해 전 사진/u);
  assert.match(lines[1], /못 봤을 수도/u);
  assert.match(lines[2], /올해는 올까/u);
  assert.match(W.book.otherWait, /올해는 만날 수 있을까요/u);
  assert.match(W.book.otherNote, /올해는 제가 직접 만났어요/u);
});
test("nothing that is not certain, and no word the game does not use", () => {
  for (const never of [/알을 먹/u, /배(와|에|가|의)? ?(때문|부딪|치여|받아서)/u, /다쳤|다친/u, /산호(는|가) ?(아주 |모두 )?건강/u, /비행기가 (찾아|알려)/u, /다시 (내려|태워) ?주/u, /(모두|다|전부) (살아|무사)/u, /살아남/u,
    /바이웅구|바융구|탈란지|달란지|이니구디라|잉가르다|원주민|옛이야기|구자와리|전설/u, /baiyungu|thalanyji|yinigurdira|gujawari/iu, /친구|식구|가족/u, /쉬움|어려움|쉬워|어려워/u, /잡아요|잡기|잡았/u, /실패|틀렸|점수|벌점/u, /죽었|죽는/u])
    assert.ok(!never.test(all), String(never) + " " + all.split("\n").find(line => never.test(line)));
  // The large females pass an island far off. That those of Ningaloo go there nobody knows, and nobody says so.
  assert.ok(!/갈라파고스(로|까지) (가|간|떠)/u.test(all));
  assert.match(W.talks.sunset.done.at(-1)[1], /아직 몰라요/u);
  assert.equal(W.book.next, "다음 바다는 준비하고 있어요");
});
test("what nobody knows stays open: three things on Joey's leaf, an empty year to come", () => {
  assert.equal(W.swap.unknown.length, 3);
  assert.equal(W.swap.next, "다음 해");
  assert.doesNotMatch(W.swap.paste, /사진/, "Joey only looked and took no photo that evening");
  assert.deepEqual([...N.CALENDAR.photo.empty], [2]);
});

// ---- The scenes, the pages and the way in ----
test("every scene has its file, which can be opened, and the moments the talks wait for are named in it or in what it is made of", async () => {
  const sources = Object.fromEntries(await Promise.all((await readdir(dir)).filter(name => /^ningaloo.*\.mjs$/u.test(name)).map(async name => [name, await text(name)])));
  const reach = name => { const seen = new Set(), go = file => { if (seen.has(file) || !sources[file]) return; seen.add(file); for (const [, next] of sources[file].matchAll(/from "\.\/([\w-]+\.mjs)/gu)) go(next); }; go(name); return [...seen].map(file => sources[file]).join("\n"); };
  assert.deepEqual(Object.keys(files), ids);
  for (const [id, { file, first, last, leaves }] of Object.entries(files)) {
    const plain = path => path.slice(2).replace(/\?.*/u, ""), name = plain(file), body = reach(name) + (leaves ? reach(plain(leaves)) : "");
    assert.match(sources[name], /export (async )?function open|export const open|export \{[^}]*open/u, name);
    for (const moment of [first, last, ...Object.keys(W.moments[id] ?? {}), ...Object.keys(W.asides[id] ?? {})].filter(Boolean)) assert.ok(body.includes(`"${moment}"`) || new RegExp(`\\b${moment}\\b`, "u").test(body), id + ": " + moment);
  }
});
test("the last scene is not over when he stands beside Joey: the talk and the leaves come first, whatever the scene hands over", async () => {
  const scene = await text("ningaloo-shore-sunset.mjs"), leaves = await text("ningaloo-frame-swap.mjs"), frame = await text("ningaloo-frame.mjs");
  // The real scene names its last moment with a result in hand. That must not end it.
  assert.match(scene, /moment\("together", \{\}\)/u);
  for (const result of [undefined, null, {}, { any: 1 }]) assert.equal(atMoment("sunset", "together", result), "leaves");
  assert.equal(atMoment("sunset", "start"), "say");
  // Of the others each ends at its last moment, when the result is there, and at no other.
  for (const [id, { first, last }] of Object.entries(files)) if (id !== "sunset") {
    assert.deepEqual([atMoment(id, first), atMoment(id, last, {}), atMoment(id, last), atMoment(id, "elsewhere", {})], ["begin", "finish", "say", "say"], id);
    for (const name of [...Object.keys(W.moments[id] ?? {}), ...Object.keys(W.asides[id] ?? {})]) assert.equal(atMoment(id, name), "say", id + " " + name);
  }
  assert.match(frame, /const does = atMoment\(id, name, result\)/u);
  // All parts of the leaves in their order, and the way out only at the very end.
  const order = ['set("given")', 'moment("given")', 'set("read")', 'set("turning")', 'set("paste")', 'set("tape")', 'set("taped")', 'moment("pasted")'];
  assert.ok(order.every(part => leaves.includes(part)), order.filter(part => !leaves.includes(part)).join());
  assert.equal(leaves.match(/onDone\?\.\(/gu).length, 1);
});
test("a notice waits till it could be read; what someone says goes by with its moment", () => {
  globalThis.document ??= { createElement: () => ({}) };
  let covered = false;
  const box = { hidden: true, said: "", replaceChildren() { this.said = ""; }, append(part) { this.said += typeof part === "string" ? part : part.textContent + ": "; } }, call = seaCall(box, () => covered), run = seconds => { for (let t = 0; t < seconds - 1e-6; t += .1) call.step(.1); };
  covered = true;
  call.notice("not kept");
  run(30);
  covered = false;
  assert.deepEqual([box.hidden, box.said], [false, "not kept"], "behind a talk its time stands still");
  run(1.5); covered = true; run(20); covered = false; run(5.8);
  assert.equal(box.hidden, false, "cut short, it is there again for its whole time");
  run(.4);
  assert.equal(box.hidden, true);
  // Seen for most of its time, it does not come back.
  call.notice("not kept"); run(4.5); covered = true; run(1); covered = false; run(.1);
  assert.equal(box.hidden, true);
  // A line of someone's lies over it for a moment, and it is there after that.
  call.notice("not kept"); run(1); call.say("Joey", "look", 5);
  assert.equal(box.said, "Joey: look");
  run(5.1);
  assert.deepEqual([box.hidden, box.said], [false, "not kept"]);
  run(6.1);
  // Said behind a talk, a line is over when the talk is.
  covered = true; call.say("Joey", "look", 5); run(6); covered = false;
  assert.equal(box.hidden, true);
  // Two notices one after the other.
  call.notice("one"); call.notice("two"); run(6.1); assert.equal(box.said, "two"); run(6.1); assert.equal(box.hidden, true);
  // A talk that begins ends what was said; a notice comes back after it for its whole time.
  call.say("Joey", "look", 5); call.hush(); run(.1); assert.equal(box.hidden, true);
  call.notice("not kept"); run(5); call.hush(); assert.equal(box.hidden, true); run(.1); assert.equal(box.said, "not kept"); run(5.8); assert.equal(box.hidden, false); run(.3); assert.equal(box.hidden, true);
});
test("in the trench a notice also waits till the dive itself has nothing to say", () => {
  let free = false;
  const box = { hidden: true, said: "", replaceChildren() { this.said = ""; }, append(part) { this.said += part; } }, call = seaCall(box, () => false, () => free);
  call.notice("not kept"); for (let i = 0; i < 200; i++) call.step(.15);
  assert.equal(box.hidden, true);
  free = true; call.step(.15);
  assert.deepEqual([box.hidden, box.said], [false, "not kept"]);
  free = false; for (let i = 0; i < 39; i++) call.step(.15);
  assert.equal(box.hidden, false, "once it is there it stays for its time");
  call.step(.3); assert.equal(box.hidden, true);
});
test("what was put right in the frame of Palau holds in every later sea", async () => {
  const [faces, call, palau, own, trench, land] = await Promise.all(["sea-faces.mjs", "sea-shell.mjs", "palau-frame-shell.mjs", "ningaloo-frame.mjs", "mariana-frame.mjs", "ningaloo-frame.css"].map(text));
  // Nobody stands in the place of a speaker who has no picture.
  assert.match(faces, /if \(who !== "kid"\) face\(who, mood\);/u);
  assert.match(faces, /toggle\("unseen", who !== "kid" && !near\[who\] && !radio\[who\]\)/u);
  assert.ok(!/unseen #talk-near/u.test(land));
  assert.match(land, /\.talk-label \{ width: max-content; white-space: nowrap; \}/u);
  // One card at a time.
  for (const frame of [palau, own]) assert.match(frame, /for \(const card of met\) pages\.push\(\[words\.metOne, \[card\]\]\);/u);
  // The words on a curtain may say more than its light does.
  assert.match(palau, /shell\.draw\(times\[when\], /u);
  // One corner line for all of them.
  for (const frame of [call, trench]) { assert.match(frame, /seaCall\(/u); assert.match(frame, /call\.notice\((?:store|\w+)\.stale \? /u); assert.ok(!/setTimeout\([^)]*line\.hidden/u.test(frame)); }
  // A scene that could not be fetched whole gives its stage back.
  assert.match(own, /if \(one\.scene\) one\.scene\.close\(\); else host\.closeStage\?\.\(\);/u);
});
test("the photo is kept only beside a record that was kept", async () => {
  const frame = await text("ningaloo-frame.mjs"), settled = frame.indexOf("shell.settle(now.id, result)"), photo = frame.indexOf("setItem(R.ningalooPhotoKey");
  assert.ok(settled > 0 && photo > settled);
  assert.match(frame.slice(settled, photo), /result\.picture && !again && shell\.kept/u);
  assert.match(await text("sea-shell.mjs"), /get kept\(\) \{ return store\.kept; \}/u);
  // A window left behind by a fresh start: its record is refused, so nothing says that it was kept.
  const kept = store(), page = N.ningalooStore(() => kept);
  page.read();
  page.write(until("left"));
  assert.equal(page.kept, true);
  clearJourney(false, { localStorage: kept, sessionStorage: store() });
  page.write(until("calendar"));
  assert.deepEqual([page.kept, page.stale, kept.getItem(N.ningalooKey)], [false, true, null]);
});
test("the faces of the season are there, and none that is not used", async () => {
  const known = (await text("sea-faces.mjs")) + (await text("ningaloo-frame-talk.mjs"));
  for (const name of (await readdir(dir)).filter(name => /^talk-(joey|ranger|volunteer|pilot)/u.test(name))) assert.ok(known.includes(name) || known.includes(name.replace(/^talk-|(-quiet|-moved)?\.webp$/gu, "")), name);
  for (const name of ["talk-joey.webp", "talk-joey-quiet.webp"]) await access(new URL(name, dir));
  assert.ok(!(await readdir(dir)).some(name => /^talk-joey-[a-z](-|\.)/u.test(name)), "the drafts are gone");
});
test("the photo Palau ends with is the left flank of the one that is met at the farewell", async () => {
  assert.equal(PHOTO, 7);
  assert.match(await text("palau-photo.mjs"), /morganPicture as spotsPhoto \} from "\.\/ningaloo-photo\.mjs/u);
  assert.match(await text("ningaloo-photo.mjs"), /flank\(canvas\.getContext\("2d"\), 0, 0, 600, 380, PHOTO\)/u);
  assert.equal(palauLast.march, "3월로 가요");
});
test("the older a photograph of the calendar, the fewer scars it shows, and this year it shows those of the living one", () => {
  for (const [number, years] of [[VISITOR, N.CALENDAR.visitor], [PHOTO, [...N.CALENDAR.photo.years, 0]]]) {
    const worn = years.map(ago => scarsIn(number, ago) ?? Object.keys(SCARS).filter(name => !ago && wears(number, name)));
    worn.forEach((names, i) => { if (i) assert.ok(worn[i - 1].every(name => names.includes(name)), number + ": " + years[i]); });
    assert.equal(worn[0].length, 0, "four years ago there was none");
  }
  assert.deepEqual(scarsIn(VISITOR, 0), ["fin", "slash", "nicks"]);
  assert.equal(flankScars(PHOTO, LEFT).length, 1);
});
test("the digital tank stands only for a captain whose season is over, writes nothing, and says that it is a film", async () => {
  const door = await text("ningaloo-film-door.mjs"), page = await text("ningaloo-film.mjs"), html = await text("ningaloo-film.html");
  assert.match(door, /!record \|\| !finished\(record\)/u);
  assert.match(page, /finished\(/u);
  assert.match(page, /location\.replace\("tank\.html"\)/u);
  assert.match(html, /영상/u);
  assert.ok(!/\.write\(|setItem/u.test(page), "it writes nothing");
});
test("the check room opens every scene at its own step, in a record that stands there", () => {
  const mine = items.filter(item => /^ningaloo\d/u.test(item.group));
  assert.deepEqual(mine.filter(item => item.seed.seaStep).map(item => item.seed.ningaloo), N.scenes.map(scene => scene.id));
  assert.deepEqual(groups.filter(group => group.stage === "ningaloo").map(group => group.id), ["ningaloo1", "ningaloo2", "ningaloo3", "ningaloo4", "ningaloo5", "ningaloo-life"]);
  for (const scene of N.scenes) assert.ok(mine.some(item => item.group === "ningaloo" + scene.chapter && item.seed.ningaloo === scene.id), scene.id);
  for (const item of mine) {
    const { localStorage } = makeRecords(item), saved = N.normalize(JSON.parse(localStorage.get(N.ningalooKey) ?? "null"));
    assert.ok(localStorage.has(palauKey), item.name);
    if (ids.includes(item.seed.ningaloo)) assert.equal(saved.season.step, item.seed.ningaloo, item.name);
    if (item.done) assert.equal(!!item.done({ localStorage }), false, item.name + " is not over when it is opened");
  }
});
test("the trench may be passed by: whoever has been there gets one line more, and nothing else is asked", async () => {
  const frame = await text("ningaloo-frame.mjs");
  assert.match(W.prologue.trench, /깊은 바다에서 올라온 밤/u);
  assert.match(frame, /prologue\.trench/u);
  assert.equal(marianaKey, "captain-mariana-v1");
});

test("the finger of the last leaves comes back after a touch that did not finish the part", async () => {
  const leaves = await text("ningaloo-frame-swap.mjs"), drop = leaves.slice(leaves.indexOf("    drop() {"), leaves.indexOf("    frame(dt) {"));
  assert.match(drop, /if \(held\) hints\[part\]\?\.\(\);/);
  for (const part of ["give", "paste", "tape"]) assert.match(leaves, new RegExp(`    ${part}: \\(\\) => stage\\.hint\\(`));
});
