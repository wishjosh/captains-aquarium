import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The pictures on the grass are drawn on a canvas, which is not there without a page.
const pen = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 1 }) : /^create|^getImage/.test(String(key)) ? () => ({ addColorStop() {}, data: new Uint8ClampedArray(4 * 512 * 512) }) : () => {}, set: () => true });
globalThis.addEventListener ??= () => {};
globalThis.window ??= globalThis;
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.document ??= { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, documentElement: { style: {} }, body: {}, createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }), createElementNS: () => ({ style: {} }) };
const { palauLand } = await import("../site/studies/captain-dive/palau-frame-land.mjs?v=kid76");

const person = () => { const node = new T.Group(); node.userData.update = () => {}; return node; };

test("the two of them come along from one scene to the next: the land before is given back only after the new one is made", () => {
  const people = { sils: person(), grandma: person() };
  let land = palauLand({ time: "dawn", aboard: true, ashore: true, people });
  for (const next of [{ time: "dawn" }, { time: "noon", over: "deep", aboard: true }, { time: "night", aboard: true }, { time: "morning" }]) {
    const made = palauLand({ ...next, people });
    land.dispose();
    land = made;
    for (const [who, node] of Object.entries(people)) assert.equal(node.parent, land.root, `${who} is there in ${JSON.stringify(next)}`);
  }
  land.dispose();
  for (const node of Object.values(people)) assert.equal(node.parent, null, "and they are let go of with the last one, whole");
});
