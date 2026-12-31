import assert from "node:assert/strict";
import test from "node:test";
import { access, readFile } from "node:fs/promises";
import { openSeas, seas } from "../site/studies/captain-dive/seas.mjs?v=kid68";
import { chapter5Key, normalizeFar, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid68";
import { againRecord as okinawa, yaeyamaKey } from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid68";
import { finish4, found } from "../site/studies/captain-dive/yaeyama4-rules.mjs?v=kid68";
import * as P from "../site/studies/captain-dive/palau-rules.mjs?v=kid68";
import * as M from "../site/studies/captain-dive/mariana-record.mjs?v=kid68";
import * as N from "../site/studies/captain-dive/ningaloo-rules.mjs?v=kid68";

const dir = new URL("../site/studies/captain-dive/", import.meta.url), text = name => readFile(new URL(name, dir), "utf8");
const jeju = { [chapter5Key]: JSON.stringify(normalizeFar(null, stage.done)) }, moon = { [yaeyamaKey]: JSON.stringify(finish4(found(okinawa("summer")))) }, day = { [P.palauKey]: JSON.stringify(P.againRecord("done")) };
const list = (records, here = "jeju") => openSeas(key => records[key] ?? null, here).map(sea => sea.id + " " + sea.state);

test("nothing is opened before Jeju is over, whatever a broken record says", () => {
  assert.deepEqual(list({}), ["jeju here"]);
  assert.deepEqual(list({ [chapter5Key]: "{" }), ["jeju here"]);
  assert.deepEqual(list({ [chapter5Key]: JSON.stringify({ stage: stage.harbor }) }), ["jeju here"]);
});
test("each sea opens the next one, and one he has begun stays open", () => {
  assert.deepEqual(list(jeju), ["jeju here", "yaeyama new"]);
  assert.deepEqual(list({ ...jeju, [yaeyamaKey]: JSON.stringify(okinawa("gather")) }), ["jeju here", "yaeyama on"]);
  assert.deepEqual(list({ ...jeju, ...moon }), ["jeju here", "yaeyama done", "palau new"]);
  assert.deepEqual(list({ ...jeju, ...moon, [P.palauKey]: JSON.stringify(P.againRecord("night")) }), ["jeju here", "yaeyama done", "palau on"]);
  assert.deepEqual(list({ ...jeju, ...moon, ...day }), ["jeju here", "yaeyama done", "palau done", "mariana new", "ningaloo new"]);
  assert.deepEqual(list({ ...jeju, [M.marianaKey]: JSON.stringify(M.againRecord("night")) }), ["jeju here", "yaeyama new", "mariana on"]);
  assert.deepEqual(list({ ...jeju, ...moon, ...day, [M.marianaKey]: JSON.stringify(M.told(M.rising(M.normalize(null)))) }, "mariana"), ["jeju done", "yaeyama done", "palau done", "mariana here", "ningaloo new"]);
  // The trench may be passed by: after Palau both are open, and Ningaloo asks for nothing else.
  assert.deepEqual(list({ ...jeju, ...moon, ...day, [N.ningalooKey]: JSON.stringify(N.againRecord("left")) }), ["jeju here", "yaeyama done", "palau done", "mariana new", "ningaloo on"]);
  assert.deepEqual(list({ ...jeju, ...moon, ...day, [N.ningalooKey]: JSON.stringify(N.againRecord("done")) }, "ningaloo"), ["jeju done", "yaeyama done", "palau done", "mariana new", "ningaloo here"]);
});
test("every sea of the list has its page and its picture", async () => {
  assert.deepEqual(seas.map(sea => sea.id), ["jeju", "yaeyama", "palau", "mariana", "ningaloo"]);
  for (const sea of seas.filter(sea => !sea.coming)) {
    await access(new URL(sea.page, dir));
    await access(new URL("sea-pick/" + sea.id + ".webp", dir));
  }
});
test("the map and every sea lead out by the one key", async () => {
  assert.match(await text("jeju.html"), /<button id="to-seas"[^>]* hidden>/u);
  assert.match(await text("jeju.mjs"), /check \? null : seaPick\(\{ key: \$\("to-seas"\), here: "jeju"/u, "the grown-up's map leads to no other sea");
  for (const name of ["jeju.html", "yaeyama.html", "palau.html", "palau-lake.html", "ningaloo.html"]) assert.match(await text(name), /href="sea-pick\.css\?v=/u, name);
  for (const name of ["yaeyama.html", "palau.html", "palau-lake.html", "ningaloo.html"]) assert.match(await text(name), /<a id="to-jeju" href="jeju\.html"[^>]*>제주도로<\/a>/u, name + " leads to Jeju even without its script");
});
