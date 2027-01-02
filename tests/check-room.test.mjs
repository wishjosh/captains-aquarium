import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { fixScopes, fixText, markCopied, noteLength, readMarks, readPlace, withoutFixes } from "../site/studies/captain-dive/check-marks.mjs?v=kid77";
import { groupOf, groups, items, makeRecords, placeName, stageOf, stages } from "../site/studies/captain-dive/check-items.mjs?v=kid77";
import { keys, readRecords } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid77";
import { opening } from "../site/studies/captain-dive/reef-lines.mjs?v=kid77";
import { talkScenes } from "../site/studies/captain-dive/reef-past.mjs?v=kid77";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid77";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid77";
import { collect, snapshot } from "../site/studies/captain-dive/reef-keep.mjs?v=kid77";
import { readYearRecords, openedCareDay } from "../site/studies/captain-dive/reef-year.mjs?v=kid77";
import { backCloses } from "../site/studies/captain-dive/reef-guide-view.mjs?v=kid77";
import { homeParts } from "../site/studies/captain-dive/homecoming-rules.mjs?v=kid77";

const game = new URL("../site/studies/captain-dive/", import.meta.url);
const start = readFileSync(new URL("check-store.mjs", game), "utf8");

function bootstrap({ name = "", parent, records } = {}) {
  const owner = {};
  const real = { localStorage: { real: "local" }, sessionStorage: { real: "session" } };
  const frame = { name, frameElement: owner, addEventListener() {}, ...real };
  frame.window = frame;
  frame.parent = parent ?? (records ? {
    captainCheckRecords(candidate) { if (candidate === owner) return records; },
  } : frame);
  runInNewContext(start, frame);
  return { frame, real };
}

test("each game page installs practice storage before other scripts", () => {
  // Pages kept out of the repository are never published, so they are not looked at.
  const pages = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"], { cwd: fileURLToPath(game), encoding: "utf8" })
    .split("\n").filter(name => name && !name.includes("/"));
  assert.ok(pages.includes("reef.html") && pages.includes("check.html"));
  for (const page of pages) {
    const html = readFileSync(new URL(page, game), "utf8");
    assert.match(html.match(/<script\b[^>]*>/u)?.[0] ?? "", /src="check-store\.mjs\?v=kid77"/u, page);
    assert.doesNotMatch(html.match(/<script\b[^>]*>/u)?.[0] ?? "", /type="module"/u, page);
    // Should it fail to arrive, a practice page stops there instead of playing on the child's record.
    assert.match(html, /check-store\.mjs\?v=kid77" onerror="[^"]*captain-check[^"]*stop\(\)/u, page);
  }
});

test("only a change of scene in the outer practice frame stops the check", async () => {
  const events = {}, moves = [], writes = [];
  const records = {
    localStorage: new Map(), sessionStorage: new Map(),
    leaveCheck: () => moves.push("stop"),
    checkProgress: () => writes.push(records.localStorage.get("stage")),
  };
  const frame = {
    name: "captain-check", frameElement: {}, URL, queueMicrotask,
    parent: { captainCheckRecords: () => records },
    location: { href: "https://game.test/check", origin: "https://game.test" },
    navigation: { addEventListener(type, fn) { events[type] = fn; } }, addEventListener() {},
  };
  frame.window = frame;
  runInNewContext(start, frame);
  frame.localStorage.setItem("stage", "before");
  frame.localStorage.setItem("stage", "after");
  await Promise.resolve();
  assert.deepEqual(writes, ["after"]);
  const navigate = { navigationType: "push", cancelable: true, downloadRequest: null,
    destination: { url: "https://game.test/next.html" }, preventDefault() { moves.push("blocked"); } };
  events.navigate({ ...navigate, hashChange: true });
  assert.deepEqual(moves, []);
  events.navigate(navigate);
  await Promise.resolve();
  assert.deepEqual(moves, ["blocked", "stop"]);
  const nested = { ...frame, name: "", parent: frame, navigation: { addEventListener(type, fn) { events[type] = fn; } } };
  nested.window = nested;
  runInNewContext(start, nested);
  events.navigate({ ...navigate, navigationType: "replace" });
  await Promise.resolve();
  assert.deepEqual(moves, ["blocked", "stop"]);
});

test("chapter checks have a stopping point, except the map, tank and exhibitions with free navigation", () => {
  const open = items.filter(it => !it.life && !it.done && !it.untilClosed && !it.endOnTalk);
  assert.deepEqual(open.map(it => it.address), ["tank.html", "jeju.html?check=1", "palau-light.html", "mariana-window.html", "ningaloo-film.html"]);
  assert.equal(items.filter(it => it.untilClosed).length, 3);
  assert.equal(items.filter(it => it.waitForCall).length, 2);
});

test("ordinary games keep the original storage objects", () => {
  const { frame, real } = bootstrap();
  assert.equal(frame.localStorage, real.localStorage);
  assert.equal(frame.sessionStorage, real.sessionStorage);
  assert.equal(frame.captainPractice, undefined);
  const named = bootstrap({ name: "captain-check" });
  assert.equal(named.frame.localStorage, named.real.localStorage);
  assert.equal(named.frame.captainPractice, undefined);
});

test("nested practice views share records and an orphaned practice area fails closed", () => {
  const records = { localStorage: new Map(), sessionStorage: new Map() };
  const { frame } = bootstrap({ name: "captain-check", records });
  const { frame: nested, real } = bootstrap({ parent: frame });
  nested.localStorage.setItem("one", 2);
  nested.localStorage.two = "3";
  nested.sessionStorage.setItem("separate", "yes");
  assert.deepEqual(Object.keys(frame.localStorage), ["one", "two"]);
  assert.equal(frame.localStorage.key(1), "two");
  assert.equal(frame.localStorage.length, 2);
  assert.equal(frame.localStorage.getItem("one"), "2");
  assert.equal(frame.sessionStorage.getItem("separate"), "yes");
  delete frame.localStorage.two;
  assert.equal(frame.localStorage.getItem("two"), null);
  assert.equal(real.localStorage.real, "local");
  const { frame: orphan } = bootstrap({ name: "captain-check", parent: {} });
  assert.equal(orphan.localStorage.getItem("one"), null);
  assert.equal(orphan.localStorage.getItem("real"), null);
  nested.localStorage.clear();
  assert.equal(records.localStorage.size, 0);
  assert.equal(records.sessionStorage.size, 1);
});

test("reset and record transfer omit the marks key", () => {
  const { frame } = bootstrap({ name: "captain-check", records: { localStorage: new Map(), sessionStorage: new Map() } });
  frame.localStorage.setItem("captain-check-marks", "{}");
  frame.localStorage.setItem(journeyKey, '{"counts":[1]}');
  frame.sessionStorage.setItem(journeyKey, '{"counts":[0]}');
  assert.equal(Object.hasOwn(snapshot(frame.localStorage), "captain-check-marks"), false);
  assert.equal(Object.hasOwn(collect({ "captain-check-marks": "{}" }), "captain-check-marks"), false);
  clearJourney(false, frame);
  assert.equal(frame.localStorage.getItem("captain-check-marks"), "{}");
  assert.equal(frame.localStorage.getItem(journeyKey), null);
  assert.equal(frame.sessionStorage.getItem(journeyKey), null);
});

test("every talk and species has exactly one direct entry", () => {
  assert.equal(new Set(items.map(item => item.name)).size, items.length);
  assert.deepEqual(items.filter(item => item.talk).map(item => item.talk).sort(), Object.keys(talkScenes).sort());
  assert.deepEqual(items.filter(item => item.seed?.fish !== undefined).sort((a, b) => a.seed.fish - b.seed.fish).map(item => item.name), reefSpecies.map(species => species.name));
});

test("short opening checks cover every line once, while the start screen keeps the full opening", () => {
  const sections = items.filter(it => it.seed?.openingRange);
  assert.deepEqual(sections.flatMap(it => opening.lines.slice(...makeRecords(it).openingRange)), opening.lines);
  assert.equal(makeRecords(items[0]).openingRange, undefined);
  const buoy = sections.find(it => it.name.includes("부이"));
  assert.ok(opening.lines.slice(...buoy.seed.openingRange).every(line => line[4] === "buoy"));
});

test("target species, return trips and radio calls can be inspected independently", () => {
  for (const it of items.filter(i => i.seed?.practiceFish)) {
    const records = makeRecords(it);
    assert.equal(records.diveAt.fish, it.seed.fish);
    records.caught = (it.seed.fish + 1) % reefSpecies.length;
    assert.equal(it.done(records), false);
    records.caught = it.seed.fish;
    assert.equal(it.done(records), true);
  }
  for (const it of items.filter(i => i.seed?.returnFish || i.seed?.lastFish)) {
    const records = makeRecords(it);
    const counts = JSON.parse(records.localStorage.get(keys.journey)).counts;
    assert.equal(counts[records.diveAt.returning], 0);
    assert.equal(it.done(records), false);
  }
  const intro = items.find(i => i.name.includes("첫 무전 듣기"));
  const records = makeRecords(intro);
  records.heardDive = true;
  assert.equal(intro.done(records), true);
});

test("the game's own rules read the intended starting records", () => {
  for (const item of items) {
    const stores = makeRecords(item);
    const get = key => stores.localStorage.get(key) ?? null;
    const state = readRecords(get), year = readYearRecords({ getItem: get });
    const seed = item.seed ?? {};
    if (seed.restore !== undefined) assert.equal(state.restore.phase, seed.restore, item.name);
    if (seed.far !== undefined) assert.equal(state.far.stage, seed.far, item.name);
    if (seed.fish !== undefined) assert.equal(JSON.parse(get(keys.journey)).target, seed.fish, item.name);
    if (seed.home) assert(homeParts.includes(seed.home) && year.care.homecoming.part === seed.home, item.name);
    if (item.verify?.day) assert.equal(openedCareDay(year, item.verify.day), item.verify.day, item.name);
    if (item.done) assert(!item.done(stores), item.name + " already done");
  }
});

test("Jeju's two comparison photos have independent completion checks", () => {
  const [white, forest] = ["하얀 바위 사진 찍기", "감태숲 사진 찍기"].map(name => items.find(item => item.name === name));
  assert.equal(white.group, "3");
  assert.equal(forest.group, "3");
  assert.equal(white.order + 3, forest.order);

  for (const [item, subject, previous] of [[white, "white", {}], [forest, "forest", { white: true }]]) {
    const records = makeRecords(item);
    const note = JSON.parse(records.localStorage.get(keys.notebook));
    assert.equal(note.asked, true);
    assert.equal(note.reported, false);
    assert.deepEqual(note.seen, previous);
    assert.equal(item.done(records), false);
    records.localStorage.set(keys.notebook, JSON.stringify({ ...note, seen: { ...previous, [subject === "white" ? "forest" : "white"]: true } }));
    assert.equal(item.done(records), false);
    records.localStorage.set(keys.notebook, JSON.stringify({ ...note, seen: { ...previous, [subject]: true } }));
    records.sessionStorage.set("captain-check-shot-" + subject, "1");
    assert.equal(item.done(records), true);
  }
});

test("forest photo checks follow the camera and have distinct starting records", () => {
  const name = "감태숲 사진 찍기", parent = items.find(it => it.name === name);
  const children = items.filter(it => it.seed?.forestCheck);
  assert.equal(makeRecords(parent).forestCheck, undefined);
  assert.deepEqual(children.map(it => [it.group, it.order, it.seed.forestCheck]), [["3", parent.order + 1, "compare"], ["3", parent.order + 2, "note"]]);
  const [compare, note] = children.map(it => makeRecords(it));
  assert.equal(compare.forestCheck, "compare");
  assert.deepEqual(JSON.parse(compare.localStorage.get(keys.notebook)).seen, { white: true });
  assert.equal(note.forestCheck, "note");
  assert.deepEqual(JSON.parse(note.localStorage.get(keys.notebook)).seen, { white: true, forest: true });
  assert.equal(children[1].done(note), false);
});

test("every chapter uses a single sequence with independent, named checks", () => {
  for (const group of groups) {
    const rows = items.filter(it => it.group === group.id);
    assert.ok(rows.length);
    assert.equal(new Set(rows.map(it => it.title ?? it.name)).size, rows.length, group.id);
    rows.forEach((it, index) => {
      assert.equal(it.parent, undefined, it.name);
      assert.equal(it.order, index + 1);
      if (!it.life) assert.ok(it.flow, it.name);
    });
  }
});

test("late checks start with the earlier parts already at the right place", () => {
  const named = name => items.find(it => it.name === name);
  const lastHole = makeRecords(named("바위틈 사진 찍기 · 마지막 바위틈 찍기"));
  assert.equal(lastHole.lastCrevice, true);
  const forest = makeRecords(named("감태숲 돌보기 · 무성해진 숲"));
  const care = JSON.parse(forest.sessionStorage.get(keys.forest));
  assert.equal(care.visits, 12);
  assert.equal(care.guests.length, 4);
  const coral = makeRecords(named("물에 잠긴 돌담 · 산호를 살피기"));
  const sheet = makeRecords(named("산호 다시 적기 · 두 그림 맞춰 보기"));
  const record = stores => JSON.parse(stores.localStorage.get("captain-yaeyama-v1"));
  assert.deepEqual([record(coral).two.step, record(coral).two.part], ["over", 3]);
  assert.deepEqual([record(sheet).two.step, record(sheet).two.part], ["again", 2]);
  assert.ok(record(sheet).corals["2"] && record(sheet).corals["3"]);
});

test("a practice page is asked for under its edition, and the game never sees that word", () => {
  const seen = [], tag = "kid1";
  const frame = {
    name: "captain-check", frameElement: {}, URL, addEventListener() {},
    location: { href: "https://game.test/dive/reef.html?deck=1&v=" + tag, origin: "https://game.test" },
    history: { state: null, replaceState: (state, title, address) => seen.push(address) },
    document: { currentScript: { src: "https://game.test/dive/check-store.mjs?v=" + tag } },
    parent: { captainCheckRecords: () => ({ localStorage: new Map(), sessionStorage: new Map() }) },
  };
  frame.window = frame;
  runInNewContext(start, frame);
  assert.deepEqual(seen, ["https://game.test/dive/reef.html?deck=1"]);
  assert.equal(frame.captainPractice.fresh("tank.html?embed=1&card=3"), "https://game.test/dive/tank.html?embed=1&card=3&v=" + tag);
  assert.equal(frame.captainPractice.fresh("https://elsewhere.test/a"), "https://elsewhere.test/a");
});

test("leaving for another page from an overlay takes the overlay's entry and is not called off", () => {
  const calls = [], timers = new Map();
  const host = {
    addEventListener() {}, setTimeout(run) { timers.set(1, run); return 1; }, clearTimeout(id) { timers.delete(id); },
    history: { state: null, pushState(state) { this.state = state; }, back() { calls.push("back"); } },
    location: { replace: address => calls.push("replace " + address), set href(address) { calls.push("go " + address); } },
  };
  const back = backCloses(host);
  back.opened(() => {});
  back.closed();
  back.go("tank.html?card=1");
  for (const run of timers.values()) run();
  assert.deepEqual(calls, ["replace tank.html?card=1"]);
  host.history.state = null;
  back.go("tank.html");
  assert.deepEqual(calls.slice(1), ["go tank.html"]);
});

test("words on what to fix are copied under their place and outlive a new edition until copied", () => {
  const [a, b, c] = items, names = items.map(it => it.name);
  const saved = JSON.stringify({ edition: "kid1", marks: { [a.name]: "fix", [b.name]: "good", [c.name]: "fix", gone: "fix" }, notes: { [a.name]: "길어요\n\n작아요 ", [b.name]: "실수" }, sent: [c.name] });
  const same = readMarks(saved, "kid1", names);
  assert.deepEqual(same.marks, { [a.name]: "fix", [b.name]: "good", [c.name]: "fix" });
  assert.equal(fixText(same, items, "kid1", it => it.name), `점검실 kid1\n${a.name}\n→ 길어요\n   작아요\n${c.name}\n→ `);
  assert.deepEqual(readMarks(saved, "kid2", names), { marks: { [a.name]: "fix" }, notes: { [a.name]: "길어요\n\n작아요 " }, sent: [] });
  // Marks kept by the first edition of the room have no words yet.
  assert.deepEqual(readMarks(JSON.stringify({ edition: "kid55", marks: { [a.name]: "fix" } }), "kid55", names), { marks: { [a.name]: "fix" }, notes: {}, sent: [] });
  for (const broken of [null, "", "{", "[]", "3", '{"marks":{"x":1},"notes":5,"sent":7}']) assert.deepEqual(readMarks(broken, "kid1", names), { marks: {}, notes: {}, sent: [] });
  const long = readMarks(JSON.stringify({ edition: "kid1", marks: { [a.name]: "fix" }, notes: { [a.name]: "가".repeat(900) } }), "kid1", names);
  assert.equal(long.notes[a.name].length, noteLength);
});

test("copy scopes include hidden fixes and animals, never good marks or another stage", () => {
  const marks = Object.fromEntries(items.map((it, i) => [it.name, i % 3 ? "fix" : "good"]));
  const all = items.filter(it => marks[it.name] === "fix");
  for (const { stage, id } of groups) {
    const place = { stage, chapter: { [stage]: id }, filter: "talk" };
    const scopes = fixScopes({ marks }, items, place, stageOf);
    assert.deepEqual(scopes.chapter, all.filter(it => it.group === id));
    assert.deepEqual(scopes.stage, all.filter(it => groupOf(it).stage === stage));
    assert.deepEqual(scopes.all, all);
  }
});

test("deleting a scope removes only its fixes, notes and copy history, including fixes with no text", () => {
  const [a, b, good] = items.filter(it => it.group === "3").map(it => it.name);
  const life = items.find(it => it.group === "jeju-life").name;
  const other = items.find(it => it.group === "palau1").name;
  const kept = {
    marks: { [a]: "fix", [b]: "fix", [good]: "good", [life]: "fix", [other]: "fix" },
    notes: { [a]: "바위", [good]: "보관", [life]: "생물", [other]: "다른 바다" },
    sent: [a, life, other],
  };
  const before = JSON.stringify(kept);
  const place = { stage: "jeju", chapter: { jeju: "3" }, filter: "talk" };
  const scopes = fixScopes(kept, items, place, stageOf);
  const chapter = withoutFixes(kept, scopes.chapter);
  assert.deepEqual(chapter, {
    marks: { [good]: "good", [life]: "fix", [other]: "fix" },
    notes: { [good]: "보관", [life]: "생물", [other]: "다른 바다" }, sent: [life, other],
  });
  assert.deepEqual(withoutFixes(kept, scopes.stage), {
    marks: { [good]: "good", [other]: "fix" }, notes: { [good]: "보관", [other]: "다른 바다" }, sent: [other],
  });
  const all = withoutFixes(kept, scopes.all);
  assert.deepEqual(all, { marks: { [good]: "good" }, notes: { [good]: "보관" }, sent: [] });
  assert.deepEqual(withoutFixes(kept, items), all);
  assert.deepEqual(withoutFixes(kept, []), kept);
  assert.equal(JSON.stringify(kept), before);
});

test("partial copies accumulate without dropping unrelated or newly edited notes on upgrade", () => {
  const kept = { edition: "old", marks: { a: "fix", b: "fix", c: "fix", d: "fix" },
    notes: { a: "먼저", c: "바꾼 글", d: "다른 장" }, sent: ["a"] };
  markCopied(kept, [["b", undefined], ["c", "처음 글"]]);
  markCopied(kept, [["b", undefined]]);
  assert.deepEqual(kept.sent, ["a", "b"]);
  const next = readMarks(JSON.stringify(kept), "new", Object.keys(kept.marks));
  assert.deepEqual(next.notes, { c: "바꾼 글", d: "다른 장" });
});

test("every item has its own place, and each stage lists only its own chapters", () => {
  assert.equal(new Set(groups.map(it => it.id)).size, groups.length);
  for (const { id } of stages) assert(groups.some(it => it.stage === id), id);
  for (const group of groups) assert(items.some(it => groupOf(it) === group), group.id);
  assert.equal(new Set(groups.map(it => placeName({ group: it.id }))).size, groups.length);
  assert.equal(placeName({ group: "4" }), "제주 4장");
  assert.equal(placeName({ group: "yaeyama4" }), "오키나와 4장");
});

test("the list comes back where it was left, each stage with its own chapter", () => {
  const names = items.map(it => it.name), read = text => readPlace(text, stages, groups, ["all", "talk"], names);
  const first = { stage: "jeju", chapter: { jeju: "1", okinawa: "yaeyama", palau: "palau1", mariana: "trench", ningaloo: "ningaloo1" }, filter: "all", last: null };
  for (const broken of [null, "", "{", "3", "null", '{"stage":"moon","chapter":7,"filter":"x","last":"gone"}']) assert.deepEqual(read(broken), first);
  const left = { stage: "okinawa", chapter: { jeju: "4", okinawa: "kume", palau: "palau1", mariana: "trench", ningaloo: "ningaloo1" }, filter: "talk", last: names[5] };
  assert.deepEqual(read(JSON.stringify(left)), left);
  // A chapter of another stage is not taken.
  assert.equal(read('{"stage":"okinawa","chapter":{"okinawa":"4"}}').chapter.okinawa, "yaeyama");
  assert.equal(read('{"stage":"jeju","chapter":{"jeju":"fish"}}').chapter.jeju, "jeju-life");
});
