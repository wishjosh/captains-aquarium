import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const folder = new URL("../site/studies/captain-dive/", import.meta.url);
const source = readFileSync(new URL("screen-fit.mjs", folder), "utf8");
function phone(values) {
  const set = {}, heard = {}, listen = (name, fn) => (heard[name] ??= []).push(fn);
  const seen = { scale: 1, height: 800, addEventListener: listen, ...values.seen };
  const document = { documentElement: { style: { setProperty: (k, v) => { set[k] = v; } } }, activeElement: values.active ?? null, addEventListener: listen };
  const world = { innerHeight: 800, outerHeight: 882, screen: { height: 882 }, visualViewport: seen, document, Event: class {},
    addEventListener: listen, dispatchEvent: () => { world.told = (world.told ?? 0) + 1; }, setTimeout: fn => fn(), ...values.page };
  world.window = world;
  vm.runInNewContext(source, world);
  return { set, heard, world, seen, document };
}

test("the page takes the smallest height the phone reports", () => {
  assert.equal(phone({}).set["--tall"], "800px");
  assert.equal(phone({ seen: { height: 744.6 } }).set["--tall"], "744px");
  assert.equal(phone({ page: { innerHeight: 930 }, seen: { height: 930 } }).set["--tall"], "882px");
  assert.equal(phone({ page: { outerHeight: 0 } }).set["--tall"], "800px");
});

test("an enlarged page or an open keyboard does not shrink it", () => {
  assert.equal(phone({ seen: { scale: 1.6, height: 500 } }).set["--tall"], "800px");
  const p = phone({});
  p.document.activeElement = { matches: () => true };
  p.seen.height = 420;
  p.heard.resize.forEach(fn => fn());
  assert.equal(p.set["--tall"], "800px");
  p.document.activeElement = null;
  p.heard.resize.forEach(fn => fn());
  assert.equal(p.set["--tall"], "420px");
  assert.equal(p.world.told, 1);
});

test("every page of the game measures the screen before it is drawn", () => {
  for (const name of readdirSync(folder).filter(n => n.endsWith(".html"))) {
    const html = readFileSync(new URL(name, folder), "utf8");
    if (!html.includes("palette.css")) continue;
    assert.ok(html.indexOf("screen-fit.mjs") > 0 && html.indexOf("screen-fit.mjs") < html.indexOf("palette.css"), name);
    assert.ok(!html.includes("viewport-fit=cover"), name);
  }
});
