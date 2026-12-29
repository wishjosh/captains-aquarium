import test from "node:test";
import assert from "node:assert/strict";
import { ENGINE, engineAt, forestPullStep, helpPull, newForestPull, newPullHelp, pullBeatAt, releaseTime } from "../site/studies/captain-dive/far-pull-rules.mjs?v=kid57";

test("부이가 자리 잡고 신호를 보낸 뒤 추진기는 4초대에 힘차게 돈다", () => {
  assert.equal(engineAt(0).travel, 0);
  assert.equal(engineAt(ENGINE.arrive).travel, 1);
  assert.ok(engineAt(ENGINE.arrive + .2).flash > .5);
  assert.equal(engineAt(ENGINE.signal).angle, 0);
  assert.ok(engineAt(ENGINE.signal + .1).speed < engineAt(ENGINE.running).speed);
  assert.ok(ENGINE.short >= ENGINE.running + .4);
  assert.ok(ENGINE.end >= 3 && ENGINE.end <= 5);
  for (const hz of [30, 60]) {
    let age = 0, angle = 0;
    for (let i = 0; i < hz * 4; i++) {
      age += 1 / hz;
      assert.ok(engineAt(age).angle >= angle);
      angle = engineAt(age).angle;
    }
    assert.ok(Math.abs(angle - engineAt(4).angle) < 1e-9);
  }
});

test("줄은 풀리기 전에 버티고 마지막 당김일수록 세게 튕긴다", () => {
  assert.deepEqual(pullBeatAt(releaseTime / 2, 1), { held: true, recoil: 0, thump: 0 });
  const after = releaseTime + .09;
  assert.ok(pullBeatAt(after, 1.1).recoil > pullBeatAt(after, .5).recoil * 2);
  assert.ok(pullBeatAt(after, 1.1).thump > .1);
  assert.ok(Math.abs(pullBeatAt(1, 1.1).recoil) < .01);
});

test("서툰 손은 톡톡 누르거나 문질러도 도움을 받지만 가만히 두면 진행하지 않는다", () => {
  for (const hz of [30, 60]) {
    const help = newPullHelp(), dt = 1 / hz;
    for (let i = 0; i < 12 * hz; i++) assert.equal(helpPull(help, dt, 0, 0, true), false);
    for (let i = 0; i < 5; i++) assert.equal(helpPull(help, dt, 0, 1, true), false);
    assert.equal(helpPull(help, dt, 0, 1, true), true);
    for (let i = 0; i < 10; i++) assert.equal(helpPull(help, dt, .33, 0, false), false);
    for (let i = 0; i < 3; i++) assert.equal(helpPull(help, dt, .33, 0, true), false);
    assert.equal(helpPull(help, dt, .33, 0, true), true);
  }
});

test("감태숲 그물은 어느 쪽으로든 두 번 당겨야 풀리고 쉬어도 한 일은 남는다", () => {
  for (const sign of [-1, 1]) {
    const pull = newForestPull();
    assert.equal(forestPullStep(pull, sign * 17, 0, false), false);
    assert.equal(pull.tension, .5);
    assert.equal(pull.x, sign * 17);
    assert.equal(forestPullStep(pull, sign * 18, 0, false), true);
    assert.equal(forestPullStep(pull, sign * 18, 0, false), false);
    assert.equal(pull.amount, .5);
    forestPullStep(pull, 0, 0, true);
    assert.equal(pull.amount, .5);
    assert.equal(pull.tension, 0);
    assert.equal(forestPullStep(pull, 0, sign * 35, false), true);
    assert.equal(pull.amount, 1);
  }
});
