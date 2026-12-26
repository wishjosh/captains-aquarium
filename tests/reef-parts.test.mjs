import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// reef.mjs and the files its work was divided into. They share one set of values (reef-state.mjs),
// so the browser must load each of them exactly once and build the page's own things first.
const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const source = name => readFileSync(new URL(name, dir), "utf8");
const built = ["reef-state.mjs", "reef-record.mjs", "reef-page.mjs"];
const declaring = ["reef-screen.mjs", "reef-collect.mjs", "reef-cues.mjs", "reef-task.mjs", "reef-trip.mjs", "reef-chapters.mjs"];
const family = ["reef.mjs", ...built, ...declaring];
const addresses = code => [...code.matchAll(/(?:from|import)\s*\(?\s*"(\.\/[^"]+)"/gu)].map(m => m[1]);

test("잠수의 파일은 어디서나 같은 주소로 불러, 한 번씩만 읽힌다", () => {
  const tag = source("reef.html").match(/src="reef\.mjs(\?v=[^"]+)"/u)[1];
  const seen = new Map();
  for (const name of readdirSync(dir).filter(n => n.endsWith(".mjs")))
    for (const address of addresses(source(name))) {
      const file = address.slice(2).split("?")[0];
      if (family.includes(file)) seen.set(file, (seen.get(file) ?? new Set()).add(address));
    }
  for (const name of [...built, ...declaring]) assert.deepEqual([...seen.get(name)], ["./" + name + tag], name);
  assert(!seen.has("reef.mjs"), "reef.mjs는 누구도 불러오지 않는다");
});

test("한 번만 만드는 것은 reef-page.mjs가 먼저 만들고, 나머지 파일은 선언만 한다", () => {
  const order = addresses(source("reef.mjs")).map(a => a.slice(2).split("?")[0]).filter(n => family.includes(n));
  assert.deepEqual(order, [...built, ...declaring]);
  for (const name of ["reef-state.mjs", "reef-record.mjs"])
    assert(!addresses(source(name)).some(a => [...declaring, "reef-page.mjs"].includes(a.slice(2).split("?")[0])), name);
  // In a declaring file every statement at the left margin opens an import, a function or a constant.
  for (const name of declaring)
    for (const line of source(name).split("\n"))
      assert(/^(?:$|\s|\/\/|[}\])]|import |export (?:async )?function |export const |(?:async )?function |const )/u.test(line), name + ": " + line);
});
