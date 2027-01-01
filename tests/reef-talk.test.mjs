import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { initialRecord, registerReturn } from "../site/studies/captain-dive/reef-motion.mjs?v=kid74";
import { needsGift, seaOpen } from "../site/studies/captain-dive/reef-story.mjs?v=kid74";
import { opening, giftCall } from "../site/studies/captain-dive/reef-lines.mjs?v=kid74";
import { conversation, needsOpening, remember, lessons } from "../site/studies/captain-dive/reef-talk.mjs?v=kid74";

test("첫 무전의 바위와 큰 물방울을 받은 진의 다음 탐험이 이어진다", () => {
  const hash = scene => createHash("sha256").update(scene.lines.map(row => row[2]).join("\n")).digest("hex");
  assert.equal(hash(opening), "863d73a6d39245ebf039c7fa24eddaa2c10da615c4f50f9867aa031c21e47794");
  assert.equal(opening.lines.length, 16); // 제주 도입 두 화면과 첫 무전 열네 마디
  assert.match(opening.lines[2][2], /진아.*선장.*어디부터/);
  assert.ok(opening.lines.some(([,, line]) => line.includes("줄어드는 물고기를 지킬 때만")));
  assert.equal(hash(giftCall), "66c7b89c4f7d7a8181f616a282b9aa1886b559d9a8e026f34525b035f9e58e8e");
  assert.ok(opening.lines.some(([who,, line]) => who === "left" && line.includes("왜 날마다 저기 모이는지")));
  assert.ok(giftCall.lines.some(([who,, line]) => who === "left" && line.includes("감태숲 너머")));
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
  const remaining = opening.lines.length - heard.length;
  for (let i = 1; i <= remaining + 1; i++) next(false, 90000 + i * 250);
  assert.deepEqual(heard, opening.lines);
  assert.equal(ends,1);
});
test("이전 대사로 돌아가도 완료는 마지막 대사에서만 한다", () => {
  const shown = [];
  let ended = 0;
  const move = conversation({ lines: ["첫 줄", "둘째 줄"] }, text => shown.push(text), () => ended++);
  move(false, 0, true);
  move(false, 0);
  move(false, 250, true);
  move(false, 500);
  assert.deepEqual(shown, ["첫 줄", "둘째 줄", "첫 줄", "둘째 줄"]);
  assert.equal(ended, 0);
  move(false, 750);
  move(false, 1000, true);
  assert.equal(ended, 1);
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
test("앞바다 종을 모두 옮겨도 승선 전에는 잠기고, 선물 무전을 건너뛰면 다시 울리지 않는다", () => {
  const r = initialRecord({counts:[1,1,1,0,1,1,1,1], awaitingBoard:true});
  assert.ok(!needsGift(r) && !seaOpen(r));
  delete r.awaitingBoard;
  assert.ok(needsGift(r));
  const skip = conversation(giftCall,()=>{},()=>{ r.giftSeen=true; });
  skip(true,0);
  assert.ok(!needsGift(initialRecord(r)) && seaOpen(initialRecord(r)));
});
