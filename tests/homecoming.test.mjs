import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { gestureHint, homeRecord, matchNote, releaseState, route, rubBubble, safePhoto, WAIT, waitForFish } from "../site/studies/captain-dive/homecoming-rules.mjs?v=kid76";
import { careStore, careKey } from "../site/studies/captain-dive/care-rules.mjs?v=kid76";
import { courseOf, coveRock, mouthOf } from "../site/studies/captain-dive/reef-homecoming.mjs?v=kid76";
import { bottom } from "../site/studies/captain-dive/reef-sea.mjs?v=kid76";
import { CAPTAIN, rocks, slideRocks } from "../site/studies/captain-dive/reef-motion.mjs?v=kid76";
import { outcrops } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid76";

test("the hand shows at first, hides with progress, and returns after six idle seconds", () => {
  assert.equal(gestureHint(0, -Infinity), true);
  assert.equal(gestureHint(400, 400), false);
  assert.equal(gestureHint(6399, 400), false);
  assert.equal(gestureHint(6400, 400), true);
});

test("a photo belongs beside only its own old drawing and can be placed once", () => {
  const start = homeRecord(null);
  assert.equal(matchNote(start,"young","white"),start);
  assert.equal(matchNote(start,"unknown","unknown"),start);
  const next = matchNote(start,"white","white");
  assert.deepEqual(next.matched,["white"]);
  assert.equal(matchNote(next,"white","white"),next);
});

test("rubbing opens the bubble, but only time with fingers off brings out the shy fish", () => {
  const state = releaseState();
  rubBubble(state,295);
  waitForFish(state,11,false);
  assert.equal(state.age,0);
  rubBubble(state,135);
  assert.equal(state.wear,1);
  waitForFish(state,3.6,false);
  const before = state.wait;
  waitForFish(state,.1,true);
  // A touch sends it back a little, and does not start the wait over.
  assert.ok(state.wait < before && state.wait > before - .3);
  waitForFish(state,20,true);
  assert.equal(state.wait,0);
  assert.equal(state.done,false);
  waitForFish(state,WAIT.done/WAIT.pace-.1,false);
  assert.equal(state.done,false);
  waitForFish(state,.2,false);
  assert.equal(state.done,true);
  rubBubble(state,12);
  assert.equal(state.done,true);
});

test("care store carries release, photo and part under one key", () => {
  const db=new Map();
  const store=careStore(()=>({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}));
  const photo="data:image/jpeg;base64,YQ==";
  store.update(current=>({...current,released:true,homecoming:{part:"cover",photo,ending:3,finished:true}}));
  assert.deepEqual([...db.keys()],[careKey]);
  const reread=store.read();
  assert.equal(reread.released,true);
  assert.equal(reread.homecoming.photo,photo);
  assert.equal(reread.homecoming.finished,true);
  assert.equal(safePhoto("https://example.com/not-a-save.jpg"),null);
  assert.equal(homeRecord({part:"random",waypoint:99}).part,"note");
});

test("a round-two record keeps its checkpoint and farewell photo", () => {
  const saved = homeRecord({ part:"cover", ending:2, photo:"data:image/jpeg;base64,YQ==",
    matched:["forest","white","fish","grouper"], waypoint:3 });
  assert.deepEqual(saved.matched,["white","grouper"]);
  assert.equal(saved.ending,2);
  assert.equal(saved.speech,0);
  assert.equal(saved.waypoint,3);
  assert.equal(saved.photo,"data:image/jpeg;base64,YQ==");
  assert.equal(homeRecord({speech:2}).speech,2);
});

test("the swim to the cove takes well under twenty seconds with the finger held", () => {
  let far = 0;
  for (let i = 1; i < route.length; i++) far += Math.hypot(route[i].x-route[i-1].x, route[i].z-route[i-1].z);
  const speed = Number(fs.readFileSync(new URL("../site/studies/captain-dive/homecoming-sea.mjs",import.meta.url),"utf8").match(/swimSpeed = ([\d.]+)/)[1]);
  assert.ok(far/speed > 8 && far/speed < 16, `${(far/speed).toFixed(1)} s`);
});

test("on the whole way to the cove he swims under water and clear of the bed", () => {
  for (let i = 1; i < route.length; i++) for (let k = 0; k <= 40; k++) {
    const x = route[i-1].x + (route[i].x-route[i-1].x)*k/40, z = route[i-1].z + (route[i].z-route[i-1].z)*k/40;
    for (const side of [-3,0,3]) {
      const y = courseOf(x+side,z);
      assert.ok(y < -1.2, `the water closes over him: ${y.toFixed(2)} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(y > bottom(x+side,z) + .8, `clear of the bed: ${y.toFixed(2)}`);
    }
  }
});

test("the cove stands on the bed, and its mouth is where a grouper lies on the bed", () => {
  const { x, y, z } = mouthOf();
  assert.ok(y > bottom(x,z) + .3 && y < bottom(x,z) + 1);
  // He comes to it from above, no more than his own length over the mouth.
  const last = route.at(-1), above = courseOf(last.x,last.z) - y;
  assert.ok(above > 0 && above < 2.15, above.toFixed(2));
});

test("no rock stands in the way to the cove, and off it he goes round the tall ones", () => {
  const stones = [...outcrops, coveRock];
  for (let i = 1; i < route.length; i++) for (let k = 0; k <= 60; k++) {
    const p = { x: route[i-1].x + (route[i].x-route[i-1].x)*k/60, z: route[i-1].z + (route[i].z-route[i-1].z)*k/60 };
    p.y = courseOf(p.x,p.z);
    const was = { ...p };
    slideRocks(p,CAPTAIN.padding,rocks);
    slideRocks(p,CAPTAIN.padding,stones);
    assert.deepEqual(p,was);
  }
  for (const [x,z] of stones) {
    const p = { x: x+.2, z, y: courseOf(x,z) };
    slideRocks(p,CAPTAIN.padding,stones);
    assert.ok(Math.hypot(p.x-x,p.z-z) > 1.2);
  }
});
