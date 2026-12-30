import test from "node:test";
import assert from "node:assert/strict";
import { afterDark, bed, breaks, channel, channelEdge, edge, end, follow, fork, gap, ground, hide, nextPrint, place, shine, stones }
  from "../site/studies/captain-dive/palau1-grass-rules.mjs";
import { newWalker, walk, walkIntent } from "../site/studies/captain-dive/harbor-rules.mjs";
import { againRecord, finish, palauKey, palauStore } from "../site/studies/captain-dive/palau-rules.mjs";

import { chapter1 } from "../site/studies/captain-dive/palau1-play.mjs";

test("chapter one reads the live record when the lantern is picked up", () => {
  const page = { day: {} }, { cucumber, trail, again } = chapter1(page);
  assert.deepEqual(cucumber.hand.input(), { count: 8 });
  assert.deepEqual([cucumber.who, trail.who, again.who], ["grandma", "sils", "grandma"]);
  for (const scene of [cucumber, trail, again]) {
    assert.equal(typeof scene.land, "function");
    assert.match(scene.hand.file, /^\.\/palau[14]-[a-z]+\.mjs\?v=/);
  }
  page.day = { spots: [{ x: 1, z: 2 }] };
  assert.deepEqual(again.hand.input(), { spots: page.day.spots, seen: 5 });
  assert.deepEqual(again.hand.input({ spots: [] }), { spots: [], seen: 5 });
});

function spread(places) {
  for (const [i, p] of places.entries()) {
    assert.equal(gap(bed(p), p), 0);
    assert.equal(ground(p), "sand");
    for (const other of places.slice(0, i)) assert.ok(gap(p, other) > .82);
  }
}

test("a chosen clear patch stays put, stone and grass lead to a crawl", () => {
  for (const p of [{ x: -.2, z: .13 }, { x: .14, z: .41 }]) {
    assert.deepEqual(place(p, []).to, p);
  }
  for (const [x, z] of stones) {
    const path = place({ x, z }, []);
    assert.equal(path.terrain, "stone");
    assert.ok(path.distance > 0);
    spread([path.to]);
  }
  const path = place({ x: .82, z: -1.78 }, []);
  assert.equal(path.terrain, "grass");
  assert.ok(path.distance > 0);
  spread([path.to]);
});

test("eight drops on a single point, including edges, always have eight beds and five neighbouring sightings", () => {
  for (let x = -3.5; x <= 3.5; x += .5) for (let z = -3.5; z <= 3.5; z += .5) {
    const spots = [];
    while (spots.length < 8) spots.push(place({ x, z }, spots).to);
    spread(spots);
    const list = afterDark(JSON.parse(JSON.stringify(spots)));
    spread(list);
    assert.equal(list.length, 5);
    for (const p of list) {
      assert.deepEqual(p.from, spots[p.i]);
      assert.ok(gap(p, p.from) > .45 && gap(p, p.from) < 1.55);
    }
  }
});

test("each young animal takes its own time, and the last disappears", () => {
  const times = new Set();
  for (let i = 0; i < 8; i++) {
    assert.equal(hide(i, 1), 0);
    assert.equal(hide(i, 8), 1);
    for (let t = 1; t < 8; t += .01) {
      assert.ok(hide(i, t - .01) <= hide(i, t));
      if (hide(i, t) === 1) { times.add(t); break; }
    }
  }
  assert.equal(times.size, 8);
});

test("the lamp counts each lit animal once, never counts a passing flicker and works in replays", () => {
  const list = afterDark([null, {}, { x: NaN, z: false }], 8);
  assert.equal(list.length, 5);
  spread(list);
  const away = { x: 0, z: 5 };
  for (let i = 0; i < 300; i++) assert.equal(shine(list, away, 1 / 30), 0);
  for (const p of list) {
    assert.equal(shine(list, p, .04), 0);
    assert.equal(shine(list, away, .08), 0);
  }
  const first = shine(list, list[0], .28);
  assert.ok(first > 0 && first < 5);
  assert.equal(shine(list, list[0], .28), first);
  for (const p of list) shine(list, p, .29);
  assert.equal(shine(list, away, 2), 5);
  assert.equal(afterDark([], 0).length, 0);
});

test("the same saved morning reaches the night search with or without the trail", () => {
  const data = new Map();
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
  const spots = [];
  for (const [x, z] of [[-.7, 0], [-1.75, -1.3], [2.3, 0], [1, 2], [.8, -1.78], [-1.5, 2], [0, 1], [1, 1]]) {
    spots.push(place({ x, z }, spots).to);
  }
  const morning = finish(againRecord("cucumber"), "cucumber", { placed: 8, spots });
  for (const skipped of [false, true]) {
    data.clear();
    const store = palauStore(storage);
    store.write(morning);
    store.write(finish(morning, "trail", { skipped }));
    const record = palauStore(storage).read();
    assert.equal(record.day.step, "morning");
    assert.equal(record.day.trail, skipped ? "skipped" : "found");
    assert.equal(record.day.placed, 8);
    assert.deepEqual([...data.keys()], [palauKey]);
    assert.equal(record.day.spots.length, 8);
    record.day.spots.forEach((p, i) => assert.ok(gap(p, spots[i]) < .008));
    const list = afterDark(record.day.spots);
    list.forEach(p => assert.ok(gap(p, spots[p.i]) < 1.55));
    for (let seen = 0; seen <= 5; seen++) {
      data.clear();
      const night = { ...record, day: { ...record.day, step: "again", part: 1 } };
      const save = palauStore(storage);
      save.write(night);
      save.write(finish(night, "again", { seen }));
      const day = palauStore(storage).read().day;
      assert.equal(day.step, "swap");
      assert.equal(day.seen, seen);
      assert.deepEqual(day.spots, record.day.spots);
    }
  }
});

test("the worn strip has actual choices and breaks before the blue water", () => {
  for (const s of [12, 26]) {
    assert.ok(breaks(s));
    assert.ok(channelEdge(channel(s) + .65, s) > 0);
    assert.ok(channelEdge(channel(s + 2) + .65, s + 2) < 0);
  }
  const choices = Array.from({ length: end }, (_, i) => i).filter(s => Number.isFinite(fork(s)) && Math.abs(fork(s) - channel(s)) > 2.2);
  assert.ok(choices.length >= 4);
  for (const s of choices) {
    assert.ok(channelEdge(fork(s), s) < 0);
    assert.equal(follow(s, { x: fork(s), z: -s }), s);
  }
  assert.equal(follow(1, nextPrint(end)), 1);
});

test("the captain can walk back to the strip at every bend and can never finish by idling", () => {
  for (const dt of [1 / 20, 1 / 60, 1 / 120]) {
    const p = newWalker(0, .68);
    let step = 1;
    const clear = p => edge(p, step);
    for (let n = 0; n < 200; n++) {
      walk(p, walkIntent(0, 0), dt, { clear, run: 3 });
      step = follow(step, p);
    }
    assert.equal(step, 1);
    for (let t = 0; t < 30 && step <= end; t += dt) {
      const goal = nextPrint(step);
      walk(p, walkIntent(55 * (goal.x - p.x), 55 * (goal.z - p.z), p.walking), dt, { clear, run: 3 });
      step = follow(step, p);
    }
    assert.equal(step, end + 1);
    assert.ok(gap(p, nextPrint(end)) <= 1.5);
    assert.equal(follow(step, p), step);
  }
});
