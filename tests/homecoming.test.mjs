import test from "node:test";
import assert from "node:assert/strict";
import { homeRecord, matchNote, releaseState, rubBubble, safePhoto, waitForFish } from "../site/studies/captain-dive/homecoming-rules.mjs?v=kid53";
import { careStore, careKey } from "../site/studies/captain-dive/care-rules.mjs?v=kid53";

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
  waitForFish(state,.1,true);
  assert.equal(state.wait,0);
  waitForFish(state,6.4,false);
  assert.equal(state.done,false);
  waitForFish(state,1.71,false);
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
