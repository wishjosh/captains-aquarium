// The season of the sea: without the switch it is summer, summer is the sea as it was drawn before there were seasons,
// and the other three keep what was decided about them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SEASON, SEASON_IDS, seasonOf, shoalOf } from "../site/studies/captain-dive/reef-season.mjs";
import { paint } from "../site/studies/captain-dive/palette.mjs";
import { duelEntries } from "../site/studies/captain-dive/reef-motion.mjs";
import { guideFor } from "../site/studies/captain-dive/reef-guide.mjs";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs";
import { SEASONAL_FORMS } from "../site/studies/faceted-habitat/seasonal-fish-models.mjs";

const read = name => fs.readFileSync(new URL("../site/studies/captain-dive/" + name, import.meta.url), "utf8");
const [summer, autumn, winter, spring] = ["summer", "autumn", "winter", "spring"].map(seasonOf);

test("without the switch, or with a word that is no season, the sea is summer", () => {
  assert.equal(SEASON, summer);
  assert.deepEqual(SEASON_IDS, ["summer", "autumn", "winter", "spring"]);
  for (const word of [null, undefined, "", "Summer", "nonsense", "constructor"]) assert.equal(seasonOf(word).id, "summer", String(word));
});

test("summer holds the numbers the scene used to write itself", () => {
  assert.deepEqual(summer.tones, paint);
  assert.deepEqual(summer.sun, { power: 1.92, from: [-6, 13, 2.5] });
  assert.deepEqual(summer.sky, { power: 1.65 });
  assert.deepEqual(summer.mist, { near: 0, far: 0 });
  assert.equal(summer.ripple, 1);
  assert.deepEqual(summer.weed, { amount: 1, length: 1, reach: 1, gulfweed: 1 });
  assert.deepEqual(summer.fish, { shoal: 1, shoals: {}, away: [9], grown: {}, escorts: {}, passing: [] });
  for (const entry of duelEntries) assert.equal(shoalOf(entry, summer), entry);
});

test("every season has the same items, and names no colour outside the palette", () => {
  for (const id of SEASON_IDS) {
    const season = seasonOf(id);
    assert.deepEqual(Object.keys(season), Object.keys(summer), id);
    for (const key of ["sun", "sky", "mist", "weed", "fish"]) assert.deepEqual(Object.keys(season[key]), Object.keys(summer[key]), `${id}.${key}`);
    if (id === "summer") continue;
    // A season names only roles summer has, and the one that belongs to seasons alone.
    for (const role of Object.keys(paint.seasons[id])) assert.ok(role in paint || role === "net", `${id}: ${role}`);
    assert.equal(season.tones.kelp.length, paint.kelp.length, id);
  }
  assert.doesNotMatch(read("reef-season.mjs"), /#[0-9a-f]{3,8}\b/i, "colours belong in palette.mjs");
});

test("the kelp is fewest and shortest in autumn, growing in winter, thickest and tallest in spring", () => {
  const { amount, length } = { amount: s => s.weed.amount, length: s => s.weed.length };
  assert.ok(length(autumn) < length(winter) && length(winter) < length(summer) && length(summer) < length(spring));
  assert.ok(amount(autumn) < amount(summer) && amount(autumn) < amount(winter) && amount(summer) < amount(spring) && amount(winter) < amount(spring));
});

test("autumn is the busiest, winter keeps its damsels and gives yellowtail to its play, spring has few fish", () => {
  const YELLOWTAIL = 9, DAMSEL = 0;
  const young = season => duelEntries.filter(e => !season.fish.away.includes(e.s)).reduce((n, e) => n + (shoalOf(e, season).school?.length ?? 0), 0);
  assert.ok(young(autumn) > young(summer) && young(summer) > young(winter) && young(winter) > young(spring), SEASON_IDS.map(id => young(seasonOf(id))).join(" "));
  const damsels = season => duelEntries.filter(e => e.s === DAMSEL).reduce((n, e) => n + shoalOf(e, season).school.length, 0);
  assert.ok(damsels(winter) >= 6, "a shoal still");
  assert.ok(winter.fish.away.includes(YELLOWTAIL));
  assert.equal(winter.fish.grown[YELLOWTAIL], undefined);
  assert.equal(winter.fish.escorts[YELLOWTAIL], undefined);
  // In winter the yellowtail comes through the gates of its own play (reef-yellowtail.mjs), not on a patrol.
  assert.ok(autumn.fish.away.includes(YELLOWTAIL) && spring.fish.away.includes(YELLOWTAIL));
});

test("a smaller shoal leaves out its last young, a larger one keeps the first and adds places round it", () => {
  const entry = duelEntries.find(e => e.school?.length >= 6);
  const fewer = shoalOf(entry, spring).school, more = shoalOf(entry, autumn).school;
  assert.deepEqual(fewer, entry.school.slice(0, fewer.length));
  assert.deepEqual(more.slice(0, entry.school.length), entry.school);
  assert.ok(fewer.length < entry.school.length && more.length > entry.school.length);
  assert.equal(shoalOf({ s: 3 }, autumn).school, undefined);
});

test("the scene presets only read the season and the normal journey schema stays free of it", () => {
  assert.doesNotMatch(read("reef-season.mjs"), /setItem|saveRecord/);
  for (const file of ["reef-settings.mjs", "reef-today.mjs"]) assert.doesNotMatch(read(file), /season/i, file);
});

test("the shoals that pass are horse mackerel in autumn and one of anchovy in spring, of fish the models know", () => {
  const kinds = season => [...new Set(season.fish.passing.map(shoal => shoal.kind))];
  assert.deepEqual(kinds(autumn), ["horseMackerel"]);
  assert.deepEqual(kinds(spring), ["anchovy"]);
  assert.equal(spring.fish.passing.length, 1);
  assert.deepEqual([summer, winter].map(season => season.fish.passing.length), [0, 0]);
  for (const season of [autumn, spring]) for (const shoal of season.fish.passing) {
    assert.ok(SEASONAL_FORMS[shoal.kind], shoal.kind);
    assert.ok(shoal.count >= 5 && shoal.size > .4 && shoal.size < 1.4, JSON.stringify(shoal));
  }
  // Winter's two schools are moved by the game. Summer still skips the shoal loader entirely.
  assert.match(read("reef-world.mjs"), /\(SEASON\.fish\.passing\.length \|\| winter\) \? await Promise\.all\(\[\s*loader\.loadAsync\(asset\("assets\/RedSnapper-source\.glb"\)\),\s*import\(/);
  assert.match(read("reef.mjs"), /if \(SEASON\.id === "winter"\) sea\.yellowtail = .*reef-yellowtail-view\.mjs/);
});

test("the strip asks for the active amberjack and omits both in autumn and spring", () => {
  const YELLOWTAIL = 9;
  // Seven forest fish at home, the sea beyond open: the yellowtail is the first the strip would name.
  const record = { counts: reefSpecies.map((_, id) => id === 3 || id > 7 ? 0 : 1), giftSeen: true };
  const asked = guideFor({ record, nextId: YELLOWTAIL, away: [14] });
  assert.equal(guideFor({ record, nextId: 14 }).fish, 14);
  assert.equal(asked.fish, YELLOWTAIL);
  assert.deepEqual(guideFor({ record, nextId: YELLOWTAIL, away: [] }), asked);
  for (const season of [autumn, winter, spring]) {
    const guide = guideFor({ record, nextId: YELLOWTAIL, away: season.fish.away });
    assert.notEqual(guide.fish, YELLOWTAIL, season.id);
    assert.doesNotMatch(guide.line, new RegExp(reefSpecies[YELLOWTAIL].name), season.id);
    assert.deepEqual(guide.count, asked.count, "the count of the notebook is the same");
    assert.ok(!guide.left.some(row => row.name === reefSpecies[YELLOWTAIL].name), season.id);
    // A fish he chose from the notebook is not asked for either while it is away.
    assert.notEqual(guideFor({ record, pick: YELLOWTAIL, away: season.fish.away }).fish, YELLOWTAIL, season.id);
  }
  assert.notEqual(guideFor({ record, pick: YELLOWTAIL }).fish, YELLOWTAIL);
  assert.equal(guideFor({ record, pick: YELLOWTAIL, away: [14] }).fish, YELLOWTAIL);
  // Only the yellowtail left to find, and it is away: nothing is asked for, and nothing is counted as found.
  const last = { counts: reefSpecies.map((_, id) => id === YELLOWTAIL || id > 12 ? 0 : 1), giftSeen: true };
  const free = guideFor({ record: last, away: autumn.fish.away });
  assert.equal(free.id, "free");
  assert.equal(free.fish, undefined);
  assert.deepEqual(free.count, [12, 13]);
});
