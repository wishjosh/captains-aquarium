import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { check, loads, pages, retag, tags } from "../tools/tag.mjs";

const where = load => `${load.from}:${load.line} ${load.query || "(bare)"}`;

test("the game carries one cache tag, and loads no changed file without it", () => {
  const result = check();
  assert.match(result.tag, /^kid\d+$/u);
  assert.deepEqual(result.mixed.map(item => `${item.file}:${item.line} ?v=${item.tag}`), [],
    `Every game tag must be ?v=${result.tag}. Run: node tools/tag.mjs ${result.tag}`);
  assert.deepEqual(result.loose.map(item => `${item.file} (${item.why}) <- ${item.loads.map(where).join(", ")}`), [],
    "A file of the game is loaded without the game tag, so phones may keep an old copy of it. " +
    `Load it as "…?v=${result.tag}" everywhere, or accept it as it is now: node tools/tag.mjs --pin`);
  // One address for each file: a second address makes the phone fetch and run the file again.
  assert.deepEqual(result.twice.map(item => `${item.file} ${item.addresses.join(" ")}`), []);
  // The pages named in the tool are there, and the walk reaches the game's main modules from them.
  const reached = new Set(loads().map(load => load.file));
  for (const name of pages) assert.ok(fs.existsSync(new URL("../site/studies/captain-dive/" + name, import.meta.url)), name);
  for (const name of ["reef.mjs", "reef-keep-view.mjs", "reef-keep.css", "jeju-visit.css", "far.mjs", "tank.mjs", "forest.mjs", "urchin.mjs", "jeju.mjs"]) {
    assert.ok(reached.has("site/studies/captain-dive/" + name), name);
  }
});

// A small game of its own, to try the tool on.
function tree(files) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "tag-"));
  for (const [name, body] of Object.entries(files)) {
    const file = path.join(base, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return base;
}
const dive = "site/studies/captain-dive/";
// Written apart, so that the tool never rewrites this file's own examples.
const v = n => "?v=" + "kid" + n, tagNow = v(45), tagNext = v(46), older = v(44);
const small = () => ({
  [dive + "reef.html"]: Buffer.from(`<link rel="stylesheet" href="reef.css${tagNow}" />\r\n<script type="module" src="reef.mjs${tagNow}"></script>\r\n`),
  [dive + "reef.mjs"]: Buffer.concat([Buffer.from(`import { a } from "./a.mjs${tagNow}";\nimport "./old.mjs?v=1";\n// caf`), Buffer.from([0xe9, 0xff]),
    Buffer.from(`\nconst sheet = { href: "late.css${tagNow}" };\nawait import("./b.mjs${tagNow}");\n`)]),
  [dive + "a.mjs"]: "export const a = 1;\n",
  [dive + "b.mjs"]: "export {};\n",
  [dive + "old.mjs"]: "export {};\n",
  [dive + "reef.css"]: "body{}\n",
  [dive + "late.css"]: "p{}\n",
  [dive + "picture.png"]: Buffer.from(tagNow + " inside a picture is left alone"),
  "tests/a.test.mjs": `import "../site/studies/captain-dive/a.mjs${tagNow}";\r\n`,
  "docs/note.md": tagNow + " outside the two folders is left alone\n",
});

test("a new tag moves every game tag and not one other byte", () => {
  const files = small(), base = tree(files);
  try {
    assert.deepEqual(retag("kid46", base).sort(), [dive + "reef.html", dive + "reef.mjs", "tests/a.test.mjs"].sort());
    for (const [name, body] of Object.entries(files)) {
      const now = fs.readFileSync(path.join(base, name)), was = Buffer.from(body);
      const moves = name.startsWith("site/") && !name.endsWith(".png") || name.startsWith("tests/");
      assert.deepEqual(now, moves ? Buffer.from(was.toString("latin1").replaceAll(tagNow, tagNext), "latin1") : was, name);
    }
    assert.deepEqual([...new Set(tags(base).map(item => item.tag))], ["kid46"]);
    assert.equal(tags(base).length, 6);
    assert.throws(() => retag("46", base));
    assert.throws(() => retag("kid46; rm", base));
    // A second run finds nothing left to move.
    assert.deepEqual(retag("kid46", base), []);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

test("a mixed tag, a bare load and a changed untagged file are each found, with file and line", () => {
  const base = tree(small());
  try {
    const first = check(base, {});
    assert.equal(first.tag, "kid45");
    assert.deepEqual(first.mixed, []);
    assert.deepEqual(first.loose.map(item => [item.file, item.why, item.loads.map(where)]),
      [[dive + "old.mjs", "new", [dive + "reef.mjs:2 ?v=1"]]]);
    // Accepted as it stands, it passes until it changes.
    assert.deepEqual(check(base, first.bare).loose, []);
    fs.writeFileSync(path.join(base, dive + "old.mjs"), "export const changed = true;\n");
    assert.deepEqual(check(base, first.bare).loose.map(item => [item.file, item.why]), [[dive + "old.mjs", "changed"]]);
    // One file left behind by an older tag, and one loaded bare from a script and from a page.
    fs.appendFileSync(path.join(base, dive + "b.mjs"), `import "./a.mjs${older}";\nimport("./a.mjs");\n`);
    fs.appendFileSync(path.join(base, dive + "reef.html"), '<script type="module" src="b.mjs"></script>\n');
    const later = check(base, first.bare);
    assert.deepEqual(later.mixed, [{ file: dive + "b.mjs", line: 2, tag: "kid44" }]);
    assert.deepEqual(later.loose.map(item => [item.file, item.why, item.loads.map(where)]), [
      [dive + "a.mjs", "new", [dive + "b.mjs:2 " + older, dive + "b.mjs:3 (bare)"]],
      [dive + "b.mjs", "new", [dive + "reef.html:3 (bare)"]],
      [dive + "old.mjs", "changed", [dive + "reef.mjs:2 ?v=1"]],
    ]);
    assert.deepEqual(later.twice.map(item => [item.file, item.addresses.length]), [[dive + "a.mjs", 3], [dive + "b.mjs", 2]]);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});
