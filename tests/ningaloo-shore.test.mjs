// The beach of Ningaloo without a page: the land, what turtles leave on the sand, how a finger reads it, and the night of the young turtles.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../site/studies/captain-dive"), from = name => import(new URL("../site/studies/captain-dive/" + name + "?v=kid73", import.meta.url));
const read = name => fs.readFileSync(path.join(game, name), "utf8");
const [land, tracks, sand, dawn, mixed, visit, hatch, { reader }] = await Promise.all(["ningaloo-shore.mjs", "ningaloo-shore-tracks.mjs", "ningaloo-shore-sand.mjs", "ningaloo1-tracks-rules.mjs", "ningaloo1-loggerhead-rules.mjs", "ningaloo-shore-nestcheck-rules.mjs", "ningaloo3-hatch-rules.mjs", "ningaloo-shore-read.mjs"].map(from));
const SALTS = Array.from({ length: 40 }, (_, i) => i * 7 + 1);

test("the four bands lie one behind another, and waves never reach the line of weed", () => {
  const { SHORE, wash, height } = land;
  assert.ok(SHORE.horizon < SHORE.reef && SHORE.reef < 0 && 0 < SHORE.wash && SHORE.wash < SHORE.wet && SHORE.wet < SHORE.tide && SHORE.tide < SHORE.dune && SHORE.dune < SHORE.red);
  let most = -9;
  for (let t = 0; t < 400; t += .37) for (let x = -16; x <= 16; x += 2) most = Math.max(most, wash(x, t));
  assert.ok(most > SHORE.wash * .8 && most < SHORE.wet, "a wave runs up " + most);
  for (let z = 0; z < 8; z += .5) assert.ok(height(0, z + .5) >= height(0, z), "the beach rises from the water");
});

test("he is kept on the beach and goes round whatever stands on it", () => {
  const ground = land.shoreGround({ things: [{ x: 0, z: 8, rx: 1.5, rz: 1.1 }] }), p = { x: .1, z: 8 };
  assert.ok(ground.keepClear(p));
  assert.ok(Math.hypot(p.x / (1.5 + .4), (p.z - 8) / (1.1 + .4)) > .99);
  const out = { x: 99, z: -40 };
  ground.keepClear(out);
  assert.deepEqual([out.x, out.z], [land.FIELD.east, land.FIELD.north]);
  ground.field = { west: -3, east: 3 };
  const near = { x: 9, z: 5 };
  ground.keepClear(near);
  assert.equal(near.x, 3);
  assert.equal(ground.field.north, land.FIELD.north, "what is not named stays as it was");
});

test("a green turtle's marks lie in pairs, a loggerhead's alternate", () => {
  const green = tracks.crawl({ id: "a", shape: "turn", x: 0 }), other = tracks.crawl({ id: "b", shape: "turn", x: 0, kind: "loggerhead" });
  assert.ok(green.marks.every(m => m.side === 0) && green.gait.pair && green.gait.tail);
  assert.ok(!other.gait.pair && !other.gait.tail);
  for (const leg of other.legs) leg.marks.forEach((m, i) => { if (i) assert.equal(m.side, -leg.marks[i - 1].side, "left and right in turn"); });
  assert.ok(other.gait.half < green.gait.half, "a loggerhead's track is the narrower one");
});

test("only the place with eggs is covered; the open pit and the plain tracks are not", () => {
  for (const shape of ["turn", "wander", "dig", "nest"]) {
    const c = tracks.crawl({ id: shape, shape, x: 3, salt: 5 });
    assert.equal(!!c.nest, shape === "nest");
    assert.equal(!!c.pit, shape === "dig");
    assert.equal(c.marks.some(m => m.over > .3), shape === "nest", "sand is thrown back over the way up only at a nest");
    for (const leg of c.legs) assert.ok(leg.marks.length > 8);
    assert.ok(c.marks.every(m => m.z >= land.SHORE.wash - .3 && m.z < 9.4), shape + " lies between the waves and the dune");
  }
});

test("a finger along the track reads all of it, an unsteady one too, and a tap reads nothing much", () => {
  const steady = tracks.crawl({ id: "n", shape: "nest", x: 0, salt: 3 }), way = [...steady.legs[0].way, ...steady.legs[1].way];
  let done = 0;
  for (let i = 1; i < way.length; i += 7) if (tracks.follow(steady, way[Math.max(0, i - 7)], way[i]).done) done++;
  assert.equal(done, 1, "it is said once");
  assert.ok(steady.followed && steady.marks.every(m => m.passed));
  const shaky = tracks.crawl({ id: "s", shape: "wander", x: 0, salt: 4 }), path1 = [...shaky.legs[0].way, ...shaky.legs[1].way].filter((_, i) => i % 12 === 0).map((p, i) => ({ x: p.x + .36 * Math.sin(i * 5), z: p.z + .3 * Math.cos(i * 3) }));
  for (let i = 1; i < path1.length; i++) tracks.follow(shaky, path1[i - 1], path1[i]);
  assert.ok(shaky.followed);
  const tapped = tracks.crawl({ id: "t", shape: "turn", x: 0 }), p = tapped.legs[0].way[40];
  tracks.follow(tapped, p, p);
  assert.ok(tracks.share(tapped) < .25 && !tapped.followed);
});

// The scenes' own reader without a picture: a finger's place is a place on the sand.
function hand(trails, on = {}) {
  const none = () => {}, sand = { row: none, light: none, dent: none, print: none, groove: none }, told = [];
  const stage = { scene: { add: none }, sand, sound: {}, captain: { x: 0, z: 5 }, shore: { ground: (x, y) => ({ x, z: y }) } };
  const marks = reader(stage, trails, { lines: false, onFollowed: c => told.push(c.id), ...on }), at = p => ({ x: p.x, y: p.z });
  return { told, tap(p) { const held = marks.take(at(p)); held?.drop(); return !!held; }, stroke(way) { const held = marks.take(at(way[0])); for (const p of way) held?.move(at(p)); held?.drop(); } };
}
test("a trail is told as read however it was read: in one stroke, in two, by taps, or by the finger that comes down on the last of it", () => {
  const nest = { x: 12, z: 8 }, all = [() => visit.visitors(nest).crab, () => visit.visitors(nest).feet, ...["turn", "wander", "dig", "nest"].map((shape, i) => () => tracks.crawl({ id: shape, shape, x: 0, salt: i + 3 })), () => tracks.crawl({ id: "other", shape: "wander", x: 0, kind: "loggerhead" })];
  for (const make of all) {
    const ways = { "one stroke": (h, way) => h.stroke(way.filter((_, i) => i % 4 === 0)), taps: (h, way, c) => { for (let i = 0; i < way.length && !c.followed; i += 5) h.tap(way[i]); },
      "two strokes": (h, way) => { h.stroke(way.slice(0, way.length * .62 | 0)); h.stroke(way.slice(way.length * .6 | 0)); }, "the last by a tap": (h, way, c) => { let n = way.length * .5 | 0; h.stroke(way.slice(0, n)); for (; n < way.length && !c.followed; n += 7) h.tap(way[n]); } };
    for (const [name, go] of Object.entries(ways)) {
      const c = make(), h = hand([c]);
      go(h, c.legs.flatMap(leg => leg.way), c);
      assert.ok(c.followed, c.id + ": " + name);
      assert.deepEqual(h.told, [c.id], c.id + " is told once: " + name);
    }
  }
});

test("whoever only taps about at the nest is helped too, a little later than whoever stands still", () => {
  const first = tapping => {
    const { crab, feet } = visit.visitors({ x: 12, z: 8 });
    let stuck = 0, s = 5;
    const dice = () => (s = s * 16807 % 2147483647) / 2147483647, h = hand([crab, feet], { onMet() { stuck = Math.max(0, stuck - visit.HELP.met); } });
    for (let t = 0; t < 180; t += .1) { stuck += .1; if (tapping && Math.round(t * 10) % 3 === 0) h.tap({ x: 7 + dice() * 10, z: -3 + dice() * 16 }); if (visit.helpAt(stuck)) return t; }
    return Infinity;
  };
  assert.ok(first(false) < visit.HELP.clue + .2);
  assert.ok(first(true) < visit.HELP.clue * 2, "tapping: " + first(true));
  assert.doesNotMatch(read("ningaloo-shore-nestcheck.mjs"), /walks\(\) \{[^}]*stuck/, "a touch on the pad does not send the help away");
});

test("what a track means can be read before anything else is said, and what is looked for is said once", () => {
  assert.ok(dawn.READ_FOR >= 3.5 && dawn.READ_FOR <= 4);
  assert.equal(read("ningaloo1-tracks.mjs").match(/say\(SAY\.seek\)/g).length, 1);
});

test("a line counts once it has crossed both tracks, in one go or in two, and only after they were read", () => {
  const c = tracks.crawl({ id: "n", shape: "turn", x: 0, salt: 2 }), a = tracks.crossing(c, 0, 4), b = tracks.crossing(c, 1, 4), low = Math.min(a.x, b.x), high = Math.max(a.x, b.x), mid = (low + high) / 2;
  assert.equal(tracks.lineOver(c, { x: low - 1, z: 4 }, { x: high + 1, z: 4 }), false, "not before it is read");
  c.followed = true;
  assert.equal(tracks.lineOver(c, { x: low - 1, z: 4 }, { x: mid, z: 4 }), false);
  assert.equal(tracks.lineOver(c, { x: mid, z: 4 }, { x: high + 1, z: 4.1 }), true);
  assert.equal(tracks.lineOver(c, { x: low, z: 4 }, { x: high, z: 4 }), false, "said once");
});

test("the marker is told apart: nest, open pit, plain track, sand", () => {
  for (const salt of SALTS) {
    const { crawls, side } = dawn.morningTracks(salt), by = id => crawls.find(c => c.id === id);
    assert.equal(tracks.placeAt(crawls, by("nest").nest).what, "nest");
    assert.equal(tracks.placeAt(crawls, by("dig").pit).what, "pit");
    for (const id of ["turn", "wander"]) assert.equal(tracks.placeAt(crawls, by(id).legs[0].way[60]).what, "track");
    assert.equal(tracks.placeAt(crawls, { x: 0, z: 5 }).what, "sand");
    assert.equal(Math.sign(by("nest").nest.x), side, "the nest lies on the side the sound came from");
    assert.equal(crawls.filter(c => c.nest).length, 1);
    // No two of them lie over each other, and all lie where he can walk.
    const sorted = [...crawls].sort((a, b) => a.x - b.x);
    sorted.forEach((c, i) => { if (i) assert.ok(c.box.west > sorted[i - 1].box.east, `${sorted[i - 1].id} and ${c.id} with ${salt}`); assert.ok(c.box.west > land.FIELD.west && c.box.east < land.FIELD.east); });
  }
});

test("in the dark she throws sand while it is still, and day comes for the still and the restless", () => {
  const go = walking => { const d = dawn.newDark(), heard = []; let t = 0; for (; t < 60; t += 1 / 60) { const what = dawn.listen(d, 1 / 60, walking(t)); if (what === "day") return { t, heard }; if (what) heard.push(t); } return { t, heard }; };
  const still = go(() => false), runs = go(() => true), stops = go(t => t % 6 < 2);
  assert.ok(still.heard.length >= dawn.DARK.enough && still.t > 9 && still.t < 14, "still: " + still.t);
  assert.equal(runs.heard.length, 0, "she stops when someone walks");
  assert.ok(runs.t <= dawn.DARK.latest + .1);
  assert.ok(stops.heard.length >= 3 && stops.t <= dawn.DARK.latest + .1);
});

test("exactly one of the five is a loggerhead, never the one he begins beside", () => {
  const seen = new Set();
  for (const salt of SALTS) { const { crawls, other } = mixed.mixedTracks(salt); assert.equal(crawls.length, 5); assert.deepEqual(crawls.map(c => c.kind === "loggerhead").indexOf(true), other); assert.equal(crawls.filter(c => c.kind === "loggerhead").length, 1); assert.notEqual(other, 2); assert.ok(!crawls[other].nest); seen.add(other); }
  assert.ok(seen.size >= 3, "it is not always at the same place");
});

test("the visitors' trails keep off the eggs and end where their owners are", () => {
  const nest = { x: 12, z: 8 }, { crab, feet } = visit.visitors(nest);
  for (const t of [crab, feet]) { assert.ok(t.marks.length > 8); for (const m of t.marks) assert.ok(Math.hypot((m.x - nest.x) / 1.6, (m.z - nest.z) / 1.1) > 1, t.id + " steps on the nest"); }
  const end = t => t.legs[0].way.at(-1);
  assert.ok(Math.hypot(end(crab).x - nest.x - visit.HOLE.x, end(crab).z - visit.HOLE.z) < .6);
  assert.ok(Math.hypot(end(feet).x - nest.x - visit.JOEY.x, end(feet).z - visit.JOEY.z) < .8);
  assert.ok(visit.START.z > nest.z && visit.atWater(1) && !visit.atWater(4));
});

test("a lamp goes dark under its shade or by a long press; a short pull and a short press leave it burning", () => {
  const one = () => hatch.newLamps({ x: 0, z: 8 })[0], run = (l, s, how) => { let went = null; for (let t = 0; t < s; t += 1 / 60) went = hatch.stepLamp(l, 1 / 60, how) ?? went; return went; };
  const pulled = one(); hatch.pullLamp(pulled, 60); hatch.dropLamp(pulled); assert.equal(run(pulled, 1, { reached: true }), "cover"); assert.equal(hatch.shine(pulled), 0);
  const little = one(); hatch.pullLamp(little, 20); hatch.dropLamp(little); assert.equal(run(little, 1, { reached: true }), null); assert.ok(hatch.shine(little) > .95, "the shade goes up again");
  const held = one(); assert.equal(run(held, hatch.LAMP.hold + .1, { press: true, reached: true }), "out"); assert.equal(hatch.shine(held), 0);
  const brief = one(); run(brief, .4, { press: true, reached: true }); assert.ok(hatch.shine(brief) < .8); assert.equal(run(brief, 1, { reached: true }), null); assert.ok(hatch.shine(brief) > .95);
  const far = one(); hatch.pullLamp(far, 200); assert.equal(run(far, 2, { reached: false }), null, "not before he stands beside it"); assert.equal(run(far, 1, { reached: true }), "cover");
});

test("the young turtles always look towards a lamp that burns, stay near the nest, and go to the sea only in the dark", () => {
  for (const salt of [1, 4, 9]) {
    const nest = { x: 12, z: 8 }, lamps = hatch.newLamps(nest, salt), flock = hatch.newFlock(nest, salt), jin = { x: 9, z: 5 };
    let t = 0, last;
    const run = s => { for (let i = 0; i < s * 60; i++) { t += 1 / 60; if (i % 20 === 0 && flock.freed < (lamps.every(l => l.out) ? hatch.HATCH.count : hatch.HATCH.first)) hatch.free(flock); last = hatch.stepFlock(flock, 1 / 60, lamps, jin, t); } };
    run(9);
    const order = [];
    while (lamps.some(l => !l.out)) {
      const mind = hatch.mindOf(flock), lamp = lamps.find(l => l.id === mind);
      assert.ok(lamp && !lamp.out, `they look at ${mind}, which is dark`);
      const walking = flock.list.filter(h => h.state === "sand" && h.wait <= 0 && h.mind === mind), right = walking.filter(h => Math.cos(h.turn - Math.atan2(lamp.x - h.x, h.z - lamp.z)) > .3);
      assert.ok(right.length >= walking.length * .6, `${right.length} of ${walking.length} turn to ${mind}`);
      for (const h of flock.list) if (h.state === "sand") { assert.ok(Math.hypot(h.x - nest.x, h.z - nest.z) < hatch.HATCH.ring + .7, "nobody is lost"); assert.ok(h.z > 2, "none goes to the sea yet"); }
      order.push(mind);
      lamp.out = true;
      run(4);
    }
    assert.equal(new Set(order).size, 5);
    const began = t;
    while (last.sand + last.sea + hatch.HATCH.count - flock.freed > 0 && t - began < 60) run(1);
    assert.equal(last.gone, hatch.HATCH.count);
    assert.ok(t - began > 12 && t - began < 45, "to the sea in " + (t - began));
  }
});

test("whoever has put out no lamp yet is told how, at one he can see; where to go is for finding the next", () => {
  const nest = { x: 12, z: 8 };
  for (const salt of [1, 2, 4, 9]) {
    const lamps = hatch.newLamps(nest, salt), him = { x: nest.x, z: 7 }, near = l => Math.abs(l.x - nest.x) < 5, by = id => lamps.find(l => l.id === id);
    for (const now of [1, 2]) for (const mind of ["back", "right", null]) { const { say, lamp } = hatch.helpWith(now, lamps, mind, him, near); assert.equal(say, "there"); assert.ok(near(lamp)); }
    assert.equal(hatch.helpWith(2, lamps, "far", him, () => false).say, "way", "none is in the picture: then the way to one");
    by("near").out = true;
    assert.deepEqual([hatch.helpWith(1, lamps, "back", him, near).say, hatch.helpWith(2, lamps, "back", him, near).say, hatch.helpWith(2, lamps, "right", him, near).say], ["clue", "there", "way"]);
    assert.equal(hatch.helpWith(2, lamps, "right", him, near).lamp.id, "right");
    assert.notEqual(hatch.helpWith(2, lamps, "near", him, near).lamp.id, "near", "one that is dark is not pointed at");
  }
});

test("they go round him when he stands in their way, and nobody is walked over", () => {
  const nest = { x: 0, z: 8 }, lamps = hatch.newLamps(nest, 2), flock = hatch.newFlock(nest, 2), jin = { x: 0, z: 5 };
  for (const l of lamps) l.out = true;
  let t = 0, last;
  for (let i = 0; i < 70 * 60; i++) { t += 1 / 60; if (i % 12 === 0) hatch.free(flock); last = hatch.stepFlock(flock, 1 / 60, lamps, jin, t); for (const h of flock.list) if (h.state === "sand") assert.ok(Math.hypot(h.x - jin.x, h.z - jin.z) > .38); }
  assert.equal(last.gone, hatch.HATCH.count);
});

test("help comes later and plainer, and the first words say what it is for, not where", () => {
  for (const { helpAt, HELP } of [dawn, mixed, visit, hatch]) { assert.equal(helpAt(0), 0); assert.equal(helpAt(HELP.clue), 1); assert.equal(helpAt(HELP.place), 2); assert.ok(HELP.clue >= 18); }
  assert.doesNotMatch(dawn.SAY.seek + dawn.SAY.read, /왼쪽|오른쪽|뒤집/);
  assert.doesNotMatch(mixed.SAY.seek, /번갈아|어긋|나란/);
});

test("the words are one line each, polite, and name no animal a friend or family", () => {
  const all = [dawn.SAY, dawn.READ, dawn.WRONG, mixed.SAY, visit.SAY, hatch.SAY].flatMap(o => Object.values(o).flat());
  for (const text of all) { assert.ok(text.length <= 30, text); assert.doesNotMatch(text, /친구|식구|가족|잡|쉬움|어려움|틀렸|실패/); if (text.length > 6) assert.match(text, /요[.!]$|^날이 밝아요\.$/, text); }
});

test("the sand gives back only what has changed, and the sea smooths it below its edge", () => {
  const s = sand.newSand({ x: 0, wide: 8 });
  s.settle();
  s.print(-3, 1, 0, 1).print(0, 1, 0, 1).print(1, 5, 0, 1);
  const boxes = s.settle();
  assert.equal(boxes.length, 3, "marks far apart are sent by themselves");
  assert.ok(boxes.reduce((sum, box) => sum + box.w * box.h, 0) < s.W * s.H * .03);
  for (let i = 0; i < 60; i++) s.dent((i * 37 % 70) / 10 - 3.5, (i * 23 % 90) / 10 + .5, .05, .05, 0, .03);
  assert.ok(s.settle().length <= 16);
  assert.equal(s.settle(), null);
  assert.ok(s.heightAt(0, .88) < -.01);
  assert.ok(s.smooth(() => 1.6));
  assert.equal(s.heightAt(0, .88), 0);
  assert.ok(s.heightAt(1, 4.88) < -.01, "above the wave it stays");
});

test("no scene of the beach touches the page's other files or writes a colour of its own", () => {
  for (const file of fs.readdirSync(game).filter(name => /^(ningaloo-shore|ningaloo1-(tracks|loggerhead)|ningaloo3-hatch).*\.mjs$/.test(name))) {
    const code = read(file).replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /#[0-9a-f]{6}\b/i, file + " names a colour");
    assert.doesNotMatch(code, /localStorage/, file + " keeps a record");
  }
});
