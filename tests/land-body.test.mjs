// How he turns to whoever speaks, and what shallow water shows of his feet.
import assert from "node:assert/strict";
import test from "node:test";
import { near, newTurn, stepTurn, TURN } from "../site/studies/captain-dive/land-body.mjs?v=kid75";
import { RIPPLE, shallowSteps } from "../site/studies/captain-dive/shallow-steps.mjs?v=kid75";
import { T } from "../site/studies/captain-dive/yaeyama-view.mjs?v=kid75";

const turnTo = (to, from = 0, how = {}, seconds = 3) => {
  const t = newTurn(), walker = { heading: from, fromHeading: from }, rows = [];
  for (let at = 0; at < seconds; at += 1 / 60) { const was = walker.heading; stepTurn(t, walker, to, 1 / 60, how); rows.push({ at, by: Math.abs(near(walker.heading - was)) * 60, heading: walker.heading, gaze: t.gaze, steps: t.steps }); }
  return rows;
};

test("he turns to a speaker with his head first, at a person's pace, and stays there", () => {
  for (const to of [1.2, -1.2, 2.4, -3.0, 3.1]) {
    const rows = turnTo(to, 0, { most: TURN.talk, keep: TURN.keep }), there = rows.find(r => Math.abs(near(to - r.heading)) < TURN.keep + .03);
    assert.ok(there && there.at > Math.abs(to) / TURN.talk * .5 && there.at < 1.7, `${to}: ${there?.at}`);
    assert.ok(Math.max(...rows.map(r => r.by)) <= TURN.talk + 1e-6);
    const early = rows[8];
    assert.ok(Math.abs(early.gaze) > Math.abs(near(early.heading)) && early.gaze * to > 0, "the head leads");
    const end = rows.at(-1);
    assert.ok(Math.abs(near(end.heading + end.gaze - to)) < .03, "in the end he looks at the speaker");
    assert.ok(end.by < 1e-6 && end.steps < .02 && Math.max(...rows.map(r => r.steps)) > .5, "his feet go along and come to rest");
    for (const [i, r] of rows.entries()) if (i) assert.ok(Math.abs(near(to - r.heading)) <= Math.abs(near(to - rows[i - 1].heading)) + 1e-6, "never past it and back");
  }
});
test("nobody speaks: he stays as he stands, and his head comes back", () => {
  const t = newTurn(), walker = { heading: .7, fromHeading: .7 };
  for (let i = 0; i < 60; i++) stepTurn(t, walker, 2, 1 / 60, { keep: TURN.keep });
  const kept = walker.heading;
  for (let i = 0; i < 120; i++) stepTurn(t, walker, null, 1 / 60);
  assert.ok(Math.abs(near(walker.heading - kept)) < .35 && Math.abs(t.gaze) < .01 && t.steps < .02);
});

test("on dry ground no water is drawn; in it a footfall makes a ring and drops that go again", () => {
  const scene = new T.Scene(), steps = shallowSteps(scene), legs = [{ x: 0, z: 0, r: .25 }, { x: .3, z: 0, r: .25 }];
  steps.frame(1 / 60, { legs });
  assert.equal(steps.mesh.visible, false);
  steps.step(0, .1, 0, 1);
  steps.frame(1 / 60, { y: .1, into: 1, legs });
  assert.ok(steps.count >= 4, "a ring and its drops");
  for (let at = 0; at < RIPPLE.life + 1; at += 1 / 60) steps.frame(1 / 60, { legs });
  assert.equal(steps.count, 0);
  // However long he runs, it stays one picture of no more than forty squares.
  for (let i = 0; i < 600; i++) { if (i % 9 === 0) steps.step(i, .1, 0, 1); steps.frame(1 / 60, { x: i, y: .1, into: 1, legs, film: .5 }); assert.ok(steps.count <= 40); }
  for (let i = 0; i < 180; i++) steps.frame(1 / 60, { y: .1, into: 1, stands: true, legs });
  assert.equal(steps.count, 3, "standing: a ring at each leg and one that goes out");
  assert.equal(scene.children.length, 1);
});
