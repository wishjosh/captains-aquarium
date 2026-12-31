import test from "node:test";
import assert from "node:assert/strict";
import { filmed } from "../site/studies/captain-dive/far-animals.mjs?v=kid69";

test("every filmed animal has a full card and a photograph's place", () => {
  assert.deepEqual(Object.keys(filmed), ["turtle", "dolphin"]);
  for (const [kind, card] of Object.entries(filmed)) {
    assert.equal(card.slot, kind);
    for (const part of ["name", "size", "livesIn", "trait", "why", "place", "how"]) assert.ok(card[part]?.trim(), kind + " " + part);
    // Filmed, never brought: the card must not speak of collecting.
    assert.doesNotMatch(Object.values(card).join(" "), /수집|데려온|잡/u);
  }
});
