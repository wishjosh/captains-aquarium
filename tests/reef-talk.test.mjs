import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { initialRecord, registerReturn } from "../site/studies/captain-dive/reef-motion.mjs?v=kid24";
import { needsGift, seaOpen } from "../site/studies/captain-dive/reef-story.mjs?v=kid24";
import { opening, giftCall } from "../site/studies/captain-dive/reef-lines.mjs?v=kid24";
import { conversation, needsOpening, remember, lessons } from "../site/studies/captain-dive/reef-talk.mjs?v=kid24";

test("대사.md의 두 표에서 대사 열을 순서대로 줄바꿈 하나로 이은 UTF-8 원문과 일치한다", () => {
  const hash = scene => createHash("sha256").update(scene.lines.map(row => row[2]).join("\n")).digest("hex");
  assert.equal(hash(opening), "81cebbeef4717f3699eca2489b78066ee0eebcfca36b350369a1889d47b74afb");
  assert.equal(hash(giftCall), "a9e72e1588b4fd50603e285b0350fed5ab5301d3a333b86d998513d312fffd84");
  for (const scene of [opening,giftCall]) scene.lines.forEach(([side, face],i) => {
    assert.equal(side, i%2 ? "left" : "right");
    assert.ok(scene.left[face]);
  });
});
test("빈 기록은 첫 대화가 한 번 나오고 예전 수집 기록은 건너뛴다", () => {
  const empty = initialRecord(null);
  assert.ok(needsOpening(empty));
  assert.ok(needsOpening(initialRecord({ tutorial: { opening:"true" } })));
  assert.ok(!needsOpening(initialRecord({ counts:[0,1], runs:4 })));
  const seen = remember(empty,"opening");
  assert.ok(!needsOpening(initialRecord(JSON.parse(JSON.stringify(seen)))));
  assert.ok(needsOpening(empty));
  const all = Object.keys(lessons).reduce(remember, seen);
  assert.deepEqual(registerReturn(all,[1]).tutorial, {opening:true,near:true,joined:true,bowl:true});
});
test("아무리 오래 멈춰도 한 번에 한 마디, 250밀리초 안에 다시 누르면 그대로", () => {
  const heard = [];
  let ends = 0;
  const next = conversation(opening, row => heard.push(row), () => ends++);
  next(false, 1000);
  next(false, 1249);
  assert.equal(heard.length,2);
  next(false,1250);
  assert.equal(heard.length,3);
  next(false,90000);
  assert.equal(heard.length,4);
  for (let i=1; i<=9; i++) next(false,90000+i*250);
  assert.deepEqual(heard, opening.lines);
  assert.equal(ends,1);
});
test("건너뛰기와 마지막 대사는 완료 처리를 한 번만 거친다", () => {
  for (const scene of [opening,giftCall]) for (const skip of [true,false]) {
    let ends = 0;
    const advance = conversation(scene,()=>{},()=>ends++);
    advance(false, 0);
    advance(skip, 1);
    assert.equal(ends,Number(skip));
    for (let i=1; i<=12; i++) advance(false,i*300);
    advance(true,4000);
    assert.equal(ends,1);
  }
});
test("다섯 종을 옮겨도 승선 전에는 잠기고, 선물 무전을 건너뛰면 다시 울리지 않는다", () => {
  const r = initialRecord({counts:[1,1,1,0,1,1], awaitingBoard:true});
  assert.ok(!needsGift(r) && !seaOpen(r));
  delete r.awaitingBoard;
  assert.ok(needsGift(r));
  const skip = conversation(giftCall,()=>{},()=>{ r.giftSeen=true; });
  skip(true,0);
  assert.ok(!needsGift(initialRecord(r)) && seaOpen(initialRecord(r)));
});
