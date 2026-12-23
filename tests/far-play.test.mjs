import test from "node:test";
import assert from "node:assert/strict";
import { stage, farMode, farStore, normalizeFar, advanceFar, chapter4Finished, chapter4Key, finCount } from "../site/studies/captain-dive/far-gate.mjs";
import { nextKnot, stepShip, shipTask } from "../site/studies/captain-dive/far-ship-dive.mjs";
import { JUMP, catchesJump, jumpAt, stepFin, stepFilm, blocksAscent, turtlePartAngle, filmHeading, filmPan, turtleAvoids, turtleClearance, TURTLE_RANGE } from "../site/studies/captain-dive/far-film.mjs";
import { dialogue } from "../site/studies/captain-dive/far-dialogue.mjs";

function memory() {
  const data = new Map();
  return () => ({ getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) });
}

test("entry requires chapter four's completed phase, photo, grown kelp and five planted sites", () => {
  const store = memory();
  const marks = [true,true,true,true,true];
  const value = {phase:14, found:marks, planted:marks, grow:36, photo:true};
  store().setItem(chapter4Key+"-end",JSON.stringify(value));
  assert.equal(chapter4Finished(store,true),true);
  assert.equal(chapter4Finished(store,false),false);
  store().setItem(chapter4Key,JSON.stringify({...value,phase:13}));
  assert.equal(chapter4Finished(store,false),false);
  store().setItem(chapter4Key,JSON.stringify(value));
  assert.equal(chapter4Finished(store,false),true);
  assert.equal(chapter4Finished(()=>{throw Error("blocked");},true),false);
});

test("chapter flow advances in order and action gates cannot be skipped", () => {
  const state=normalizeFar(null);
  assert.equal(advanceFar(state,stage.repair),false);
  for (let i=1; i<=stage.done; i++) {
    if (i===stage.repair) {
      assert.equal(advanceFar(state,i),false);
      state.ship=normalizeFar(null,stage.turtle).ship;
    }
    if (i===stage.dolphinTalk) {
      assert.equal(advanceFar(state,i),false);
      state.turtle=[1,1,1];
    }
    if (i===stage.buoy) {
      assert.equal(advanceFar(state,i),false);
      state.fins=[1,1,1,0,0,0];
      state.leap=true;
    }
    assert.equal(advanceFar(state,i),true);
  }
  assert.equal(advanceFar(state,stage.done+1),false);
});

test("session start, per-part trials, main journey and replay have separate save keys", () => {
  const store=memory();
  const modes=["","chapter=5","chapter=5&part=ship","chapter=5&part=turtle","chapter=5&part=dolphin","chapter=5&part=end","revisit=1"]
    .map(q=>farMode(new URLSearchParams(q)));
  const records=modes.map(mode=>farStore(store,mode));
  assert.equal(new Set(records.map(record=>record.key)).size,records.length);
  assert.deepEqual(records.map(record=>record.read().stage),[0,0,1,5,7,9,5]);
  assert.equal(farMode(new URLSearchParams("chapter=5&part=constructor")),null);
  assert.equal(farMode(new URLSearchParams("chapter=4")),null);
  assert.equal(farMode(new URLSearchParams("chapter=5&part=ship&part=end")),null);
  const state=records[2].read();
  state.ship.knots[2]=.58;
  records[2].save(state);
  assert.equal(records[2].read().ship.knots[2],.58);
  assert.equal(records[1].read().ship.knots[2],0);
});

test("invalid JSON and quota errors do not break stage trials and inconsistent state is clamped", () => {
  const storage=memory();
  const store=farStore(storage,{trial:true,part:"turtle"});
  storage().setItem(store.key,"{broken");
  assert.equal(store.read().stage,stage.turtle);
  const broken=normalizeFar({stage:14,ship:{knots:[Infinity,"1",.5]},turtle:[2,null,0],fins:[0,2]});
  assert.equal(broken.stage,stage.ship);
  assert.deepEqual(broken.ship.knots,[0,0,.5]);
  const limited=farStore(()=>{ throw Error("QuotaExceededError"); },{trial:true,part:"ship"});
  assert.doesNotThrow(()=>limited.save(limited.read()));
  limited.photo("ship","data:image/jpeg;base64,a");
  assert.equal(limited.photo("ship"),"data:image/jpeg;base64,a");
});

test("work can start at the outer net knot only, stays accumulated and starts the next knot", () => {
  const work=normalizeFar(null).ship;
  const knot=i=>({active:{kind:"net",index:i},wrong:false});
  assert.equal(nextKnot(work),2);
  assert.equal(stepShip(work,knot(0),2,0),false);
  stepShip(work,knot(2),.25,0);
  const old=work.knots[2];
  stepShip(work,{active:null},3,0);
  assert.equal(work.knots[2],old);
  assert.equal(stepShip(work,knot(2),1.4,0),true);
  assert.equal(nextKnot(work),1);
  assert.equal(stepShip(work,knot(1),1.4,0),true);
  assert.equal(stepShip(work,knot(0),1.4,0),true);
});

test("each barnacle sweep has three areas and anchor work starts on the wrapped side", () => {
  const work=normalizeFar(null).ship;
  const barnacles={active:{kind:"barnacles",index:0}};
  for (const i of [1,0,2]) stepShip(work,barnacles,.60,i);
  assert.deepEqual(work.barnacles[0],[1,1,1]);
  const targets=[{kind:"anchor",index:0,point:{x:0,z:0}}];
  assert.equal(shipTask({x:-1,z:1,heading:Math.PI/4},targets,work).active,null);
  const clear=shipTask({x:1,z:1,heading:-Math.PI/4},targets,work);
  assert.equal(stepShip(work,clear,2.4,0),true);
});

test("turtle film requires view, aim and the distance band, freezes during obstruction", () => {
  const bars=[0,0,0], near={visible:true,aimed:true,distance:4,blocked:false};
  assert.equal(turtlePartAngle(1,0,.2,0),false);
  assert.equal(turtlePartAngle(2,-.64,.5,0),true);
  assert.equal(blocksAscent({x:1,y:-3,z:0},{x:0,y:-4,z:0},0),true);
  assert.equal(blocksAscent({x:1,y:-3,z:2},{x:0,y:-4,z:0},0),false);
  stepFilm(bars,0,near,.80);
  const partial=bars[0];
  for (const invalid of [{distance:2},{distance:8},{blocked:true},{aimed:false},{visible:false}]) {
    stepFilm(bars,0,{...near,...invalid},2);
    assert.equal(bars[0],partial);
  }
  assert.equal(stepFilm(bars,0,near,.95),true);
});

test("each dorsal fin counts once and a jump allows an inclusive window at the apex", () => {
  const state=normalizeFar(null,stage.dolphin);
  state.found=true;
  const good={framed:true,surfaced:true};
  assert.equal(stepFin(state,2,good,.86),"new");
  assert.equal(stepFin(state,2,good,1),"repeat");
  assert.equal(stepFin(state,3,{...good,surfaced:false},1),null);
  assert.equal(finCount(state.fins),1);
  const middle=JUMP.cue+JUMP.length/2;
  for (const d of [-JUMP.window,0,JUMP.window]) assert.equal(catchesJump(jumpAt(middle+d),.4,true,0),true);
  assert.equal(catchesJump(jumpAt(middle+JUMP.window+.012),.4,true,0),false);
  assert.equal(catchesJump(jumpAt(middle),.4,false,0),false);
  assert.equal(catchesJump(jumpAt(middle),.25,true),true);
  assert.equal(catchesJump(jumpAt(middle),.249,true),false);
  assert.equal(catchesJump(jumpAt(middle),.05,true,0),false);
  assert.ok(filmHeading(0,1,.1)>filmHeading(0,.2,.1));
});

test("dialogue retains the authorized speaker, look and research correction", () => {
  assert.deepEqual(dialogue.harborGrandpa.lines[1],["left","curious","그 배를 고치면 먼 바다에 갈 수 있어요?"]);
  assert.equal(dialogue.harborCrew.right.name,"포구 삼촌");
  assert.equal(dialogue.turtle.right.name,"감태 박사님");
  assert.equal(dialogue.finRadio.lines[0][2],"등지느러미에 난 자국을 사진으로 비교하면, 전에 본 돌고래인지 알아볼 수 있단다.");
  assert.equal(dialogue.grandpa.lines[0][2],"할아버지, 보셨어요? 돌고래가 이렇게 높이 뛰었어요!");
});


test("concurrent far visits preserve completion, progress and the first photo until a reset",()=>{
  const data=new Map();
  const access=()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
  const past=farStore(access,{}), future=farStore(access,{});
  const old=normalizeFar(null,stage.turtle), finished=normalizeFar(null,stage.done);
  past.read();
  future.read();
  old.turtle[0]=.48;
  past.save(old);
  future.save(finished);
  past.save(old);
  assert.equal(future.read().stage,stage.done);
  const first="data:image/jpeg;base64,first",second="data:image/jpeg;base64,second";
  assert.equal(future.photo("turtle",first),first);
  assert.equal(past.photo("turtle",second),first);
  const reset="reset-captain-dive-jeju-journey-v1";
  data.set(reset,"1");
  data.delete(past.key);
  data.delete(past.key+"-turtle");
  past.save(old);
  assert.equal(past.photo("turtle",second),null);
  assert.equal(data.has(past.key),false);
  const revisit=farStore(access,{revisit:true});
  revisit.read();
  revisit.save(finished);
  assert.equal(revisit.read().stage,stage.turtle);
  revisit.save(old);
  assert.equal(revisit.read().turtle[0],.48);
});

test("the pending knot outranks another one inside the same light",()=>{
  const player={x:0,z:0,heading:0};
  const targets=[{kind:"net",index:1,point:{x:0,z:-2}},{kind:"net",index:2,point:{x:.4,z:-2}}];
  const work=normalizeFar(null).ship;
  assert.equal(shipTask(player,targets,work).active.index,2);
  assert.equal(shipTask(player,[targets[0]],work).wrong,true);
});

test("telephoto pan limits near-frame speeds and keeps released aim fixed",()=>{
  const focal=7920, half=97.5, dt=.01, near=300/focal;
  const speed=thumb=>filmPan(0,thumb,near,focal,half,dt)*focal/dt;
  assert.ok(speed(10/48)<90);
  assert.ok(Math.abs(speed(.5)-250)<1e-5);
  assert.equal(filmPan(.4,0,.6,focal,half,1),.4);
  const delta=filmPan(0,1,10/focal,focal,half,.1);
  assert.ok(delta>=0&&delta<10/focal);
});

test("a following swimmer drives the turtle away and the clearance projects outside the close ring",()=>{
  const player={x:0,y:-3.8,z:0,vx:2,vz:0}, candidate={x:.8,y:-4,z:0};
  assert.equal(turtleAvoids(player,candidate,0),true);
  assert.equal(turtleAvoids({...player,vx:0},candidate,0),false);
  const clear=turtleClearance(player,candidate,0);
  assert.ok(Math.hypot(clear.x,clear.y-player.y,clear.z)>=TURTLE_RANGE[0]);
});
