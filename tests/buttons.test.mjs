import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const game = new URL("../site/studies/captain-dive/", import.meta.url);
const excluded = new Set(["index.html", "journey.html", "grandpa.html", "harbor-try.html", "jeju.html"]);
const inlineExamples = ["reef-compare.mjs", "reef-nursery.mjs"];
const exceptions = [
  { pattern: /^<summary>선장 모델 출처<\/summary>$/u, reason: "Native disclosure for the attribution" },
  { pattern: /^<a href="https:\/\/(?:quaternius\.com\/packs\/piratekit\.html|creativecommons\.org\/publicdomain\/zero\/1\.0\/)"/u,
    reason: "Inline source links within the attribution" },
];

test("current game markup uses the shared key or has a documented exception", () => {
  const pages = readdirSync(game).filter(name => name.endsWith(".html") && !excluded.has(name));
  const missing = [];
  for (const name of [...pages, ...inlineExamples]) {
    const source = readFileSync(new URL(name, game), "utf8");
    const controls = source.matchAll(/<button\b[^>]*>|<a\b[^>]*\bhref=[^>]*>|<summary\b[^>]*>[^<]*<\/summary>|<[^<>]+\brole="button"[^>]*>/gu);
    for (const [tag] of controls) {
      const classes = tag.match(/\bclass="([^"]*)"/u)?.[1].split(/\s+/u) ?? [];
      if (!classes.includes("key") && !exceptions.some(({ pattern }) => pattern.test(tag))) missing.push(name + " " + tag);
    }
  }
  assert.deepEqual(missing, []);
});

test("the bright key moves with the next task and leaves sky behind", async () => {
  const { leadKey } = await import("../site/studies/captain-dive/button.mjs?v=kid51");
  const key = () => {
    const held = new Set(["key", "sky"]);
    return { held, classList: { toggle: (name, on) => on ? held.add(name) : held.delete(name) } };
  };
  const [stay, leave] = [key(), key()];
  leadKey(stay, false); leadKey(leave, true);
  assert.ok(stay.held.has("sky") && !stay.held.has("primary"));
  assert.ok(leave.held.has("primary") && !leave.held.has("sky"));
  leadKey(stay, true);
  assert.ok(!stay.held.has("sky"));
});
