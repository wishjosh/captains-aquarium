import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { animalsOf, lost, seas } from "../site/studies/captain-dive/check-life.mjs?v=kid78";
import { byName, groups, items, lifeGroup, placeName, stages } from "../site/studies/captain-dive/check-items.mjs?v=kid78";
import { fixText, readMarks } from "../site/studies/captain-dive/check-marks.mjs?v=kid78";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid78";
import { filmed } from "../site/studies/captain-dive/far-animals.mjs?v=kid78";
import { reefWords } from "../site/studies/captain-dive/palau2-words.mjs?v=kid78";

const game = new URL("../site/studies/captain-dive/", import.meta.url), files = readdirSync(game).filter(name => /\.(?:mjs|html|css)$/u.test(name)), read = name => readFileSync(new URL(name, game), "utf8");
const plain = name => name.replaceAll("\u200b", ""), textOf = ({ text }) => text.map(line => Array.isArray(line) ? line[1] : line);

// The lists of cards are looked for in the game's own files, so a card or a whole sea that is added there and not here fails.
async function cardLists() {
  const found = [];
  for (const name of files.filter(name => /-(?:rules|words)\.mjs$/u.test(name))) {
    if (!/^export const (?:species\d*|KINDS|cards\d*) = /mu.test(read(name))) continue;
    const module = await import(new URL(name + "?v=kid78", game).href);
    for (const [key, value] of Object.entries(module)) if (/^(?:species\d*|KINDS|cards\d*)$/u.test(key) && !Array.isArray(value) && Object.values(value).every(card => card?.name || card?.text)) found.push({ name, key, value });
  }
  return found;
}
const stageOf = name => ({ yaeyama: "okinawa", palau: "palau", mariana: "mariana", ningaloo: "ningaloo" })[name.match(/^[a-z]+/u)[0]] ?? null;

test("every card of the game's notebooks has its animal in the check room, with the words of the card", async () => {
  const lists = await cardLists();
  assert.ok(lists.length >= 16, "the lists are found: " + lists.map(it => it.name + " " + it.key).join(", "));
  for (const { name, key, value } of lists) {
    const stage = stageOf(name);
    assert.ok(stages.some(it => it.id === stage), name + ": a sea the check room does not know");
    for (const [id, card] of Object.entries(value)) {
      const animal = animalsOf(stage).find(one => one.id === id);
      assert.ok(animal?.noted, stage + " · " + id + " is on a card (" + name + ") and not in the check room");
      if (card.name && !key.startsWith("species")) assert.equal(animal.name, plain(card.name));
      if (card.latin) assert.equal(animal.latin, card.latin);
      if (card.text) assert.deepEqual(textOf(animal), [card.text].flat());
    }
  }
  const jeju = animalsOf("jeju");
  for (const fish of reefSpecies) assert.ok(textOf(jeju.find(one => one.noted && one.name === fish.name)).includes(fish.trait), fish.name);
  for (const one of Object.values(filmed)) assert.ok(jeju.some(it => it.noted && it.name === one.name), one.name);
});

test("nothing is said of an animal that the game does not say", () => {
  assert.deepEqual(lost, [], "lines the game no longer has");
  const all = files.filter(name => !name.startsWith("check")).map(read).join("\n").replaceAll("\\u200b", "").replaceAll("\u200b", "").replaceAll("\\u00a0", "\u00a0");
  for (const { stage } of seas) for (const one of animalsOf(stage)) {
    assert.ok(all.includes(one.name), stage + " · " + one.name);
    for (const line of textOf(one)) assert.ok(all.includes(line), stage + " · " + one.name + ": " + line);
    if (one.latin) assert.ok(all.includes(one.latin), one.latin);
  }
  // Those the scene names and Palau's notebook has no card for.
  for (const name of Object.values(reefWords.night.went)) assert.ok(animalsOf("palau").some(one => one.name === name), name);
});

test("each stage ends its row with its animals, and each animal is one item with a key of its own", () => {
  assert.deepEqual(seas.map(one => one.stage), stages.map(({ id }) => id), "one entry for each stage");
  assert.equal(new Set(items.map(it => it.name)).size, items.length);
  for (const { id, label } of stages) {
    const own = groups.filter(it => it.stage === id), here = items.filter(it => it.group === lifeGroup(id)), animals = animalsOf(id);
    assert.equal(own.at(-1).id, lifeGroup(id));
    assert.equal(own.at(-1).label, "생물");
    assert.deepEqual(here.map(it => [it.title, it.life, it.noted]), animals.map(one => [one.name, one.id, one.noted]));
    assert.equal(new Set(animals.map(one => one.name)).size, animals.length, label + ": two of one name");
    here.forEach((it, i) => {
      assert.equal(it.order, i + 1);
      assert.equal(it.kind, "life");
      assert.equal(placeName(it), label + " 생물");
      assert.match(it.changed, /^kid\d+$/u);
      assert.ok(it.name.startsWith(label + " 생물 · "));
    });
  }
});

test("Jeju fish encounters each have one visible animal card", () => {
  const encounters = items.filter(it => it.seed?.fish !== undefined);
  assert.equal(encounters.length, reefSpecies.length);
  assert.ok(!groups.some(group => group.id === "fish"));
  const cards = encounters.map(it => items.find(card => card.group === lifeGroup("jeju") && card.meet === it.name));
  assert.equal(new Set(cards).size, encounters.length);
  encounters.forEach((encounter, i) => {
    assert.equal(cards[i].group, lifeGroup("jeju"));
    assert.equal(cards[i].title, encounter.name);
    assert.equal(cards[i].meet, encounter.name);
    assert.equal(byName(encounter.name), encounter);
  });
});

test("the scene where an animal is met is an item of the same stage, and no scene is the animal's own page", () => {
  for (const { stage } of seas) for (const one of animalsOf(stage)) {
    if (!one.meet) continue;
    const scene = byName(one.meet);
    assert.ok(scene && scene.kind !== "life", stage + " · " + one.name + " → " + one.meet);
    assert.equal(groups.find(it => it.id === scene.group).stage, stage);
  }
  // A look has a name, and there are at least two to choose from.
  for (const { stage, looks, meet } of seas) {
    const ids = animalsOf(stage).map(one => one.id);
    for (const id of [...Object.keys(looks), ...Object.keys(meet)]) assert.ok(ids.includes(id), stage + ": no such animal, " + id);
    for (const [id, list] of Object.entries(looks)) assert.ok(list.length > 1 && list.every(([look, label]) => look && label) && new Set(list.map(([look]) => look)).size === list.length, id);
  }
});

test("the text to paste says which animal of which sea is to be mended", () => {
  const it = items.find(one => one.title === "나비고기" && one.group === "palau-life"), kept = { marks: { [it.name]: "fix" }, notes: { [it.name]: "눈이 커요" }, sent: [] };
  assert.equal(fixText(kept, items, "kid65", one => [placeName(one), one.order + "번", one.title ?? one.name].join(" · ")), "점검실 kid65\n팔라우 생물 · " + it.order + "번 · 나비고기\n→ 눈이 커요");
});

test("what was marked in an edition that plays the same is kept", () => {
  const names = items.map(it => it.name), saved = JSON.stringify({ edition: "kid64", marks: { "성대": "good", "멜은 없다": "fix", "쏠배감펭": "fix", "태풍": "fix" }, notes: { "쏠배감펭": "가시가 짧아요" }, sent: ["태풍"] });
  assert.deepEqual(readMarks(saved, "kid65", names, ["kid64"]), { marks: { "성대": "good", "쏠배감펭": "fix", "태풍": "fix" }, notes: { "쏠배감펭": "가시가 짧아요" }, sent: ["태풍"] });
  // Without that word an edition starts clean, but for what is still to be mended.
  assert.deepEqual(readMarks(saved, "kid99", names), { marks: { "쏠배감펭": "fix" }, notes: { "쏠배감펭": "가시가 짧아요" }, sent: [] });
});

test("no page of the game asks for a file of the check room", () => {
  for (const name of files.filter(name => !name.startsWith("check"))) for (const [, file] of read(name).matchAll(/["'(](?:\.\/)?(check[-\w]*\.(?:mjs|css|html))/gu))
    assert.ok(["check-store.mjs", "check.html"].includes(file), name + " → " + file);
  assert.doesNotMatch(read("check-life-view.mjs"), /localStorage|sessionStorage/u);
});
