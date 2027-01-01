import test from "node:test";
import assert from "node:assert/strict";
import { items, makeRecords } from "../site/studies/captain-dive/check-items.mjs";
import * as Y from "../site/studies/captain-dive/yaeyama-rules.mjs";
import * as Two from "../site/studies/captain-dive/yaeyama2-rules.mjs";
import * as Three from "../site/studies/captain-dive/yaeyama3-rules.mjs";
import * as Four from "../site/studies/captain-dive/yaeyama4-rules.mjs";
import * as P from "../site/studies/captain-dive/palau-rules.mjs";
import * as N from "../site/studies/captain-dive/ningaloo-rules.mjs";

const starts = items.filter(item => item.seed?.seaStep);
const sections = { yaeyama2: "two", yaeyama3: "three", yaeyama4: "four", kume: "kume" };
test("each sea checkpoint survives a normal read, ends its introduction and leaves its own action open", () => {
  for (const [area, key, normalize, section, count] of [
    ["yaeyama", Y.yaeyamaKey, Y.normalize, null, 29],
    ["palau", P.palauKey, P.normalize, "day", P.scenes.length],
    ["ningaloo", N.ningalooKey, N.normalize, "season", N.scenes.length],
  ]) {
    const steps = starts.filter(item => item.seed[area]);
    assert.equal(steps.length, count);
    for (const item of steps) {
      const id = item.seed[area], first = items.find(row => row.seed?.[area] === id);
      assert.ok(first.order < item.order, item.name);
      assert.equal(item.address, first.address);
      const records = makeRecords(item);
      const read = normalize(JSON.parse(records.localStorage.get(key)));
      records.localStorage.set(key, JSON.stringify(read));
      const state = read[section ?? sections[item.group]] ?? read;
      assert.equal(state.step, id, item.name);
      if (section || sections[item.group]) assert.ok(state.part > 0, item.name);
      assert.equal(first.done(records), true, item.name);
      assert.equal(item.done(records), false, item.name);
      assert.equal(first.done(makeRecords(first)), false, item.name);
    }
  }
});

test("each encounter opens with only the named guest left, and meeting it finishes the check", () => {
  for (const [step, ids, species, meet] of [
    ["pool", Y.poolGuests, Y.species, Y.meet],
    ["thicket", Two.thicketFish, Two.species2, Two.meet2],
    ["anemone", Two.anemoneFish, Two.species2, Two.meet2],
    ["lamp", Three.lampFish, Three.species3, Three.meet3],
    ["village", Four.speciesIds4, Four.species4, Four.meet4],
  ]) {
    const copies = starts.filter(item => item.seed.yaeyama === step);
    assert.equal(copies.length, ids.length);
    for (const item of copies) {
      const records = makeRecords(item);
      const record = Y.normalize(JSON.parse(records.localStorage.get(Y.yaeyamaKey)));
      const state = record[sections[item.group]] ?? record;
      const left = ids.filter(id => !state.met[id]);
      assert.equal(left.length, 1);
      assert.equal(item.title, species[left[0]].name + " 만나기");
      records.localStorage.set(Y.yaeyamaKey, JSON.stringify(meet(record, left[0])));
      assert.equal(item.done(records), true, item.name);
    }
  }
});
