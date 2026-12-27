import test from "node:test";
import assert from "node:assert/strict";
import { chartPoint, nextFamily, expedition, habitatOval } from "../site/studies/captain-dive/reef-chart.mjs";
import { forestSpecies, FOREST_EDGE, story, GOAL } from "../site/studies/captain-dive/reef-story.mjs";
import { reefSpecies, homeOf, YELLOWTAIL_ID, GREATER_AMBERJACK_ID } from "../site/studies/captain-dive/reef-species.mjs";
const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { initialRecord, onDeck, boatPlace, HOME, DEEP_BUOY } = await import("../site/studies/captain-dive/reef-motion.mjs?chart-test");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;
import { BUOYS, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs";
import { zAt } from "../site/studies/captain-dive/reef-sea.mjs";

test("the four corners run from shore at the bottom to offshore at the top", () => {
  for (const [x,u] of [[-33,0],[33,66]]) {
    assert.deepEqual(chartPoint({x,z:zAt(0)}),[u,135]);
    assert.deepEqual(chartPoint({x,z:zAt(135)}),[u,0]);
  }
  assert.deepEqual(BUOYS.map(chartPoint), [[31,120],[23,60],[12,11]]);
  const boat = new BoatRoute(boatPlace,[HOME,DEEP_BUOY]);
  assert.deepEqual(chartPoint(boat), chartPoint(boatPlace(HOME,0)));
  let previousY = chartPoint(boat)[1];
  for (let i=0;i<110;i++) {
    boat.follow(DEEP_BUOY,.1);
    const [x,y] = chartPoint(boat);
    assert(x>0 && x<66 && y>0 && y<=previousY);
    previousY = y;
  }
  assert.deepEqual(chartPoint(boat),chartPoint(boatPlace(DEEP_BUOY,0)));
});

test("each habitat mark spans its habitat, including the two species sharing a cave",()=>{
  for (const id of reefSpecies.keys()) {
    const {x,z,rx,rz} = habitatOval(id);
    assert.deepEqual([x-rx,x+rx],homeOf(id).x);
    assert.deepEqual([z-rz,z+rz],homeOf(id).z);
  }
  assert.deepEqual(habitatOval(1),habitatOval(6));
});

test("the nearest choice stays put until sent even after a detour and another collection",()=>{
  const boat = onDeck(HOME,0), right = {x:16,z:zAt(12)};
  const {seen,next} = expedition(initialRecord(null),boat,true);
  assert.equal(next,7);
  assert.equal(nextFamily(right,seen,true),4);
  seen.add(5);
  assert.equal(nextFamily(right,seen,true,next),7);
  seen.add(7);
  assert.equal(nextFamily(right,seen,true,next),4);
  assert.equal(nextFamily(right,seen,true,0),0);
  assert.equal(nextFamily(right,seen,true,8),4);
});
test("the first crossing after the gift offers open water unless the book chose a resident",()=>{
  const counts = [1,1,1,0,1,1,0,0,0,0], boat = onDeck(HOME,0);
  const record = initialRecord({counts,giftSeen:true});
  assert.equal(expedition(record,boat,false).next,GREATER_AMBERJACK_ID);
  assert.equal(expedition({...record,target:7},boat,false).next,7);
  assert.equal(expedition({...record,kelpRadioSeen:true},boat,false).next,7);
  assert.equal(expedition({...record,target:0},boat,true).next,7);
});
test("the two clue species wait until every radar contact is home, wherever the captain is",()=>{
  const radar = [3,10,11,GREATER_AMBERJACK_ID];
  for (const at of [{x:11.65,z:zAt(120.6)},{x:-23.6,z:zAt(121)},{x:0,z:5}]) {
    const seen = new Set(forestSpecies), order = [];
    for (let i=0;i<6;i++) {
      order.push(nextFamily(at,seen,false));
      seen.add(order[i]);
    }
    assert.deepEqual(order.slice(0,4).sort((a,b)=>a-b),radar);
    assert.deepEqual(order.slice(4).sort((a,b)=>a-b),[8,12]);
    // The lionfish arrived after the story: it is offered once the story's own species are home.
    assert.equal(nextFamily(at,seen,false),13);
    seen.add(13);
    assert.equal(nextFamily(at,seen,false),null);
  }
  assert.equal(nextFamily({x:0,z:5},new Set(forestSpecies),false,8),8);
});
test("the gift waits for return even after seven stamps and ten has no next resident",()=>{
  const edge = {x:0,z:FOREST_EDGE}, seen = new Set(forestSpecies);
  assert.equal(nextFamily(edge,seen,true),null);
  assert.equal(nextFamily(edge,seen,false),GREATER_AMBERJACK_ID);
  seen.delete(0);
  assert.equal(nextFamily(edge,seen,true),0);
  assert.equal(nextFamily(edge,new Set(reefSpecies.keys()),false),null);
});
test("the boundary names the current resident and stops requesting more after all seven",()=>{
  for (const id of forestSpecies) {
    const name = reefSpecies[id].name;
    const message = story.edge(3,name);
    assert(message.includes("3/"+GOAL) && message.includes(name));
    const [warning, ...progress] = message.split("\n");
    assert.equal(warning, "물방울이 떨려요. 더 큰 물방울이 필요해요.");
    assert.deepEqual(progress, ["앞바다 3/"+GOAL+"종", "해도의 "+name+"부터 수집해 봐요."]);
  }
  assert.match(story.edge(6,"자리돔"),/6\/7종\n해도의 자리돔부터/);
  assert.match(story.edge(7),/7\/7종\n부표에서 배에 올라/);
  assert.match(story.edge(5,"자리돔",true),/부표에서 큰 어항/);
  assert.doesNotMatch(story.edge(7),/undefined/);
});
test("a species that is not in the sea this season is never the next one on the chart",()=>{
  for (const at of [{x:0,z:FOREST_EDGE},{x:-23.6,z:zAt(121)}]) {
    const seen = new Set(forestSpecies), gone = [YELLOWTAIL_ID];
    for (let id; (id = nextFamily(at,seen,false,9,false,gone)) !== null;) {
      assert.notEqual(id,9);
      seen.add(id);
    }
    assert.equal(seen.size,reefSpecies.length-2);
    assert.equal(nextFamily(at,seen,false,null,false,[GREATER_AMBERJACK_ID]),null);
    seen.delete(GREATER_AMBERJACK_ID);
    assert.equal(nextFamily(at,seen,false,null,false,[GREATER_AMBERJACK_ID]),YELLOWTAIL_ID);
  }
  // The first crossing would offer the open water: with nobody there it offers the others.
  assert.notEqual(nextFamily({x:0,z:5},new Set(forestSpecies),false,null,true,[9]),9);
});
