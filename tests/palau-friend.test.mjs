import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BESIDE, STANCE, near, newStance, placeFriend, stand, swimBeside } from "../site/studies/captain-dive/palau-friend-rules.mjs?v=kid72";
import { newSwimmer, swimOn, swumTo, stirs } from "../site/studies/captain-dive/palau-swim-rules.mjs?v=kid72";
import { newWater, stepWater, strike } from "../site/studies/captain-dive/palau-ripple-rules.mjs?v=kid72";
import { halfWidth, keepAfloat, middle } from "../site/studies/captain-dive/palau-lake.mjs?v=kid72";
import { talks } from "../site/studies/captain-dive/palau-words.mjs?v=kid72";

const DT = 1 / 60, P = Math.PI, facing = s => near(s.turn + s.look);

test("whoever comes near is looked at first and faced after it", () => {
  const s = newStance(0), to = 1.4;
  stand(s, to, DT, { far: 2 });
  assert.ok(s.look > 1 && s.turn < .05, "the head goes first");
  for (let i = 0; i < 120; i++) stand(s, to, DT, { far: 2 });
  assert.ok(Math.abs(near(to - s.turn)) < .1, "then the whole of them");
  // A little to the side, far away, nobody turns for at once; near by they do.
  const calm = newStance(0), close = newStance(0);
  for (let i = 0; i < 30; i++) { stand(calm, .3, DT, { far: 6 }); stand(close, .3, DT, { far: 1.5 }); }
  assert.equal(calm.turn, 0);
  assert.ok(close.turn > .1 && Math.abs(facing(calm) - .3) < 1e-6);
});

test("he may run round them as often as he likes, either way: they never get stuck looking past him, and never spin the long way round", () => {
  for (const way of [1, -1]) for (const pace of [.6, 1.2, 1.8]) for (const slow of [1, .8]) {
    const s = newStance(0); let worst = 0, last = 0;
    for (let i = 0, a = 0; i < 60 * 40; i++) {
      a += way * pace * DT;
      stand(s, a, DT, { far: 3, slow });
      if (i > 60) worst = Math.max(worst, Math.abs(near(a - facing(s))));
      assert.ok(Math.abs(near(s.turn - last)) <= STANCE.spin * DT + 1e-9, "no jump");
      last = s.turn;
    }
    assert.ok(worst < .45, `${way} ${pace} ${slow}: ${worst}`);
    for (let i = 0; i < 120; i++) stand(s, 7 * P + .3, DT, { far: 2 });
    assert.ok(Math.abs(near(7 * P + .3 - s.turn)) < .1, "and still faces him when he stops");
  }
});

// Jin along the lake for a while, as the page has it.
function company(sun, steer, seconds = 40) {
  const z = sun > 0 ? -60 : 60, him = newSwimmer(middle(z), z, sun > 0 ? P : 0), water = newWater(), f = placeFriend(him, sun), begins = { his: [], hers: [] }, away = [];
  let least = 9, turned = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const t = i * DT, had = { him: him.stroke, f: f.stroke };
    const n = swimOn(him, steer(t, him), DT, water.level, keepAfloat);
    for (let k = 0; k < n; k++) strike(water, him.x, him.z, him.push);
    stepWater(water, DT, stirs(him));
    const his = JSON.stringify([him, water]);
    swimBeside(f, him, sun, DT);
    assert.equal(JSON.stringify([him, water]), his, "she changes nothing about him or his water");
    if (him.stroke && !had.him) begins.his.push(t);
    if (f.stroke && !had.f) begins.hers.push(t);
    const a = swumTo(him), b = swumTo(f), far = Math.hypot(a.x - b.x, a.z - b.z);
    least = Math.min(least, far);
    turned = Math.max(turned, Math.abs(near(b.heading - (sun > 0 ? P : 0))));
    away.push(far);
    assert.ok(Math.abs(b.x - middle(b.z)) < halfWidth(b.z), "in the water");
  }
  return { him, f, begins, least, away, turned };
}
const go = (x, z, speed = 1) => ({ mode: "walk", x, z, speed }), rest = { mode: "idle", x: 0, z: 0, speed: 0 };

test("Sils swims the lake beside him by strokes of her own, out of beat with his", () => {
  for (const sun of [1, -1]) {
    const { begins, least, away } = company(sun, () => go(0, sun));
    assert.ok(begins.hers.length > 10, "she strokes: " + begins.hers.length);
    assert.ok(least > 1, "and never lies on him: " + least);
    assert.ok(Math.max(...away) < 7, "and keeps up: " + Math.max(...away));
    // Her strokes fall now with his, now between them.
    const beat = begins.hers.slice(3).map(t => { const i = begins.his.findLastIndex(v => v <= t), a = begins.his[i], b = begins.his[i + 1]; return b ? (t - a) / (b - a) : null; }).filter(v => v !== null);
    assert.ok(beat.length > 6 && Math.max(...beat) - Math.min(...beat) > .3, "not one beat: " + beat.map(v => v.toFixed(2)));
  }
});

test("when he stops she floats, and her rings are quiet ones kept apart from his water", () => {
  const { f, begins } = company(1, t => t < 12 ? go(0, 1) : rest, 24);
  assert.ok(f.still > 4 && !f.stroke, "afloat");
  assert.ok(begins.hers.every(t => t < 19));
  // Stopping and going on, at the pace of a child: she never turns round and swims away from where they go.
  for (const sun of [1, -1]) {
    const { turned } = company(sun, t => t % 5 < 2.6 ? go(.08, sun) : rest, 60);
    assert.ok(turned < 1.75, "she keeps the way: " + turned);
  }
  const run = company(1, () => go(0, 1), 12);
  assert.ok(run.f.water.waves.length && run.f.water.waves.every(w => w.power <= BESIDE.ring));
});

test("he may swim at her and round about: she gives way and comes along again", () => {
  const open = company(1, t => t < 4 ? go(0, 1) : t < 16 ? go(Math.cos(t * 1.6), Math.sin(t * 1.6)) : go(1, .1), 20);
  assert.ok(open.least > 1, "apart: " + open.least);
  // Along the bank, where she has no room, he goes by her and is past in a moment.
  const { least, away } = company(1, t => go(Math.cos(t * .5), Math.sin(t * .5)), 40);
  let longest = 0, now = 0;
  for (const far of away) { now = far < 1 ? now + DT : 0; longest = Math.max(longest, now); }
  assert.ok(least > .5 && longest < 1, `by the bank: ${least}, ${longest}s`);
  const back = company(-1, t => t < 10 ? go(0, 1) : go(0, -1), 40);
  assert.ok(back.away.at(-1) < 5, "beside him again: " + back.away.at(-1));
});

test("turning round by the bank she keeps her feet out of the rock", () => {
  // Now along the lake, now straight across it at the one bank and the other, as a child steers.
  for (const sun of [1, -1]) for (const [pace, cross] of [[2.2, 1.3], [3.1, 1.9], [4.3, 2.6]]) {
    let deepest = -9;
    const z = sun > 0 ? -60 : 60, him = newSwimmer(middle(z), z, sun > 0 ? P : 0), water = newWater(), f = placeFriend(him, sun);
    for (let i = 0; i < 60 * 40; i++) {
      const t = i * DT, turn = Math.floor(t / pace) % 4;
      swimOn(him, turn % 2 && t % pace < cross ? go(turn === 1 ? 1 : -1, .2 * sun) : go(0, sun), DT, water.level, keepAfloat);
      stepWater(water, DT, stirs(him));
      swimBeside(f, him, sun, DT);
      const at = swumTo(f), x = at.x - Math.sin(at.heading) * 1.2, back = at.z + Math.cos(at.heading) * 1.2;
      deepest = Math.max(deepest, Math.abs(x - middle(back)) - halfWidth(back));
    }
    assert.ok(deepest < 0, `${sun} ${pace}: ${deepest}`);
  }
});

test("nobody who is only heard speaks as if he stood there, and a voice from afar carries the radio's mark", () => {
  const css = readFileSync(new URL("../site/studies/captain-dive/palau.css", import.meta.url), "utf8");
  assert.match(css, /#talk:not\(\[data-who="morgan"\], \.unseen\) \.talk-wave \{ display: none; \}/);
  assert.match(css, /#talk \.talk-label \{ width: max-content; white-space: nowrap; \}/); // “호수 연구자” and the mark, on one line of a small page
  for (const page of ["palau.html", "palau-lake.html"]) assert.match(readFileSync(new URL("../site/studies/captain-dive/" + page, import.meta.url), "utf8"), /class="talk-wave" aria-hidden="true">◖◗</);
  const heard = JSON.stringify(talks).match(/\["(ranger|researcher|fisher)","[^"]*"/g);
  assert.ok(heard.length > 8);
  for (const line of heard) assert.doesNotMatch(line, /이 자리|이만큼|이것|여기 있|받아요|건네/, line);
});
