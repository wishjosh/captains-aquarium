import assert from "node:assert/strict";
import test from "node:test";
import { clearJourney, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid37";
import { restoreTalk } from "../site/studies/captain-dive/reef-restore-lines.mjs?v=kid37";
import { growFrame } from "../site/studies/captain-dive/reef-nursery.mjs?v=kid37";
import { brightRock, reef, LIMIT_Z, HALF_WIDTH } from "../site/studies/captain-dive/reef-sea.mjs?v=kid37";
import {
  advanceRestore, clearedUrchin, farFromRestoration, GROW_SECONDS, normalizeRestore, outcrops, phase, restoreDetour,
  restoreKey, restoreMode, restoreOccluded, restoreSites, restoreStore, safeRestoreMove, tide,
} from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid37";

class Storage {
  data = new Map();
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, value); }
  removeItem(key) { this.data.delete(key); }
}
const mode = query => restoreMode(new URLSearchParams(query));
test("chapter four requires the ordinary sea or its own exact trial query", () => {
  assert.deepEqual(mode(""), { trial: false });
  assert.deepEqual(mode("target=1"), { trial: false });
  for (const q of ["chapter=3", "chase=1", "habitsTrial=1", "cliff=down", "edgeStart=1", "study=duel",
    "chapter=4&chase=1", "chapter=4&part=other", "part=end", "chapter=4&part=find&part=end"]) assert.equal(mode(q), null);
  for (const part of ["find","grow","plant","return","end"]) assert.deepEqual(mode("chapter=4&part=" + part), { trial: true, part });
});
test("only the next chapter phase can be saved and finds, growth and the fish gate the shift", () => {
  const s = normalizeRestore(null);
  assert.equal(advanceRestore(s, phase.find), false);
  assert.equal(advanceRestore(s, phase.haenyeo), true);
  assert.equal(advanceRestore(s, phase.find), true);
  assert.equal(advanceRestore(s, phase.haenyeo), false);
  assert.equal(advanceRestore(s, phase.found), false);
  s.found.fill(true);
  for (let i = phase.found; i <= phase.grow; i++) assert.equal(advanceRestore(s, i), true);
  assert.equal(advanceRestore(s, phase.plant), false);
  s.grow = GROW_SECONDS;
  assert.equal(advanceRestore(s, phase.plant), true);
  s.planted.fill(true);
  assert.equal(advanceRestore(s, phase.interlude), true);
  assert.equal(advanceRestore(s, phase.revisit), true);
  assert.equal(advanceRestore(s, phase.report), false);
  s.photo = true;
  for (let i = phase.report; i <= phase.done; i++) assert.equal(advanceRestore(s, i), true);
  assert.equal(advanceRestore(s, phase.done + 1), false);
});
test("phase and partial planting resume, and malformed data cannot skip milestones", () => {
  const db = new Storage(), store = restoreStore(() => db, mode("chapter=4&part=plant"));
  const s = store.read();
  s.work[2] = 2.6;
  s.planted[0] = true;
  store.save(s);
  assert.deepEqual(store.read(), s);
  db.setItem(restoreKey + "-plant", "{");
  assert.equal(store.read().phase, phase.plant);
  db.setItem(restoreKey + "-plant", JSON.stringify({ phase: 900, grow: "huge", found: ["yes"], work: [7, -5] }));
  assert.equal(store.read().phase, phase.find);
  assert.deepEqual(store.read().work, [3.5, 0, 0, 0, 0]);
});
test("trial keys isolate parts, private/quota errors do not throw, reset clears photos", () => {
  const persistent = new Storage(), session = new Storage();
  const normal = restoreStore(() => persistent), trial = restoreStore(() => session, mode("chapter=4&part=end"));
  trial.save(trial.read());
  assert.equal(restoreStore(() => session, mode("chapter=4&part=find")).read().phase, phase.find);
  assert.equal(normal.read().phase, phase.morgan);
  const photo = "data:image/jpeg;base64,AAAA";
  assert.equal(normal.photo("before", photo), photo);
  assert.equal(trial.photo("before"), null);
  clearJourney(true, { sessionStorage: session, get localStorage() { throw Error("trial touched local"); } });
  assert.equal(session.length, 1);
  assert.equal(session.getItem(journeyResetKey), "1");
  assert.equal(normal.photo("before"), photo);
  clearJourney(false, { sessionStorage: session, localStorage: persistent });
  assert.equal(persistent.length, 1);
  assert.equal(persistent.getItem(journeyResetKey), "1");
  const unavailable = restoreStore(() => { throw Error("storage inaccessible"); });
  assert.doesNotThrow(() => unavailable.save(unavailable.read()));
  assert.equal(unavailable.photo("before", photo), null);
});
test("five bright beds can be illuminated from the sea, and only the last two block an inshore approach", () => {
  const approach = (s, z) => ({ x: s.x, z, y: -reef.routeDepth(z, s.x) });
  for (const [i,s] of restoreSites.entries()) {
    assert.equal(brightRock(s.x,s.z), true);
    assert.ok(restoreSites.every(other => other === s || Math.hypot(s.x - other.x, s.z - other.z) > 3.4));
    assert.equal(restoreOccluded(approach(s, s.z - 2.3), s), false, "seaward " + i);
    assert.equal(restoreOccluded(approach(s, s.z + 3.4), s), i >= 3, "inshore " + i);
    assert.equal(clearedUrchin(s.x, s.z), true);
  }
});
test("tide warns for one second, increases after the first bed and turns at the fifth", () => {
  assert.equal(tide(0, 2.8).speed, 0);
  assert.equal(tide(1, 1.049).warn, false);
  assert.equal(tide(1, 1.05).warn, true);
  assert.equal(tide(1, 2.049).warn, true);
  assert.equal(tide(1, 2.05).warn, false);
  for (let i = 1; i < 4; i++) assert.ok(tide(i, 3).speed < tide(i + 1, 3).speed);
  assert.ok(tide(4, 3).x * tide(4, 8).x < 0);
  const [x,z,rx] = outcrops[0], p = { x: x - rx - .65, z, y: -reef.routeDepth(z,x) };
  for (let i=0; i<180; i++) safeRestoreMove(p, .05, 0);
  assert.ok(p.x < x - rx);
  const edge = { x: HALF_WIDTH-.03, z: LIMIT_Z+.03, y: -20 };
  for (let i=0; i<180; i++) safeRestoreMove(edge, .05, -.05);
  assert.equal(edge.x, HALF_WIDTH);
  assert.equal(edge.z, LIMIT_Z);
});
test("older tabs can add progress but cannot diminish the leading record or resurrect a reset", () => {
  const localStorage = new Storage(), sessionStorage = new Storage();
  const older = restoreStore(() => localStorage), newer = restoreStore(() => localStorage);
  const earlier = older.read();
  const leading = normalizeRestore(null, phase.report);
  leading.phase = phase.done;
  leading.departure = phase.revisit;
  leading.beforeSite = 3;
  newer.save(leading);
  const photo = "data:image/jpeg;base64,AAAA";
  newer.photo("before", photo, leading);
  earlier.phase = phase.find;
  earlier.found[0] = true;
  earlier.beforeSite = 0;
  older.save(earlier);
  assert.equal(newer.read().phase, phase.done);
  assert.equal(newer.read().departure, phase.revisit);
  assert.equal(newer.read().beforeSite, 3);
  assert.equal(older.photo("before", "data:image/jpeg;base64,BBBB", earlier), photo);
  clearJourney(false, { localStorage, sessionStorage });
  older.save(earlier);
  older.photo("fish", photo, earlier);
  assert.equal(localStorage.getItem(restoreKey), null);
  assert.equal(localStorage.getItem(restoreKey+"-fish"), null);
  const fresh = restoreStore(() => localStorage);
  fresh.save(earlier);
  assert.equal(fresh.read().phase, phase.find);
});
test("a reset during a storage write discards that stale write", () => {
  const localStorage = new Storage(), sessionStorage = new Storage();
  const page = restoreStore(() => localStorage), old = page.read();
  const write = localStorage.setItem.bind(localStorage);
  let resetting = false;
  localStorage.setItem = (key, value) => {
    if (key === restoreKey && !resetting) {
      resetting = true;
      clearJourney(false, { localStorage, sessionStorage });
    }
    write(key, value);
  };
  old.phase = phase.find;
  page.save(old);
  assert.equal(localStorage.getItem(restoreKey), null);
  assert.equal(localStorage.getItem(journeyResetKey), "1");
});
test("the white-rock guide disappears on approach and detours point around the rocky side", () => {
  assert.equal(farFromRestoration({x:-21,z:-103}),true);
  assert.equal(farFromRestoration({x:-10,z:-54}),true);
  assert.equal(farFromRestoration({x:-2,z:6}),false);
  assert.equal(farFromRestoration({x:0,z:0}),false);
  for (const i of [3,4]) {
    const site = restoreSites[i], [x,z,rx] = outcrops[i-3], from = {x:site.x,z:z+3};
    const cue = restoreDetour(from,site);
    assert.ok(Math.abs(cue.x-x)>rx);
    assert.equal(Math.sign(cue.x-x),Math.sign(site.x-x));
    assert.equal(restoreDetour({...from,x:cue.x},site).z,z-1.1);
  }
  assert.equal(clearedUrchin(0,-.5),true);
  assert.equal(clearedUrchin(-20,-90),false);
});
test("an oblique rock contact can slide and descent inside a rock is ejected", () => {
  for (const [x,z,rx,rz] of outcrops) {
    const stuck = {x,z,y:reef.bottom(x,z)+.65};
    safeRestoreMove(stuck,0,0,false);
    assert.ok(stuck.x>x+rx);
    const slide = {x:x-rx-.32,z:z+.4,y:stuck.y};
    for (let i=0;i<25;i++) safeRestoreMove(slide,.04,-.015,false);
    assert.ok(Math.hypot((slide.x-x)/rx,(slide.z-z)/rz) >= 1);
    assert.ok(Math.abs(slide.z-(z+.4)) > .12);
  }
});
test("flow rises on hold, falls on release and growth never retreats", () => {
  assert.ok(growFrame(7, .45, 0, true, .1).water > .45);
  assert.ok(growFrame(7, .45, 0, false, .1).water < .45);
  assert.equal(growFrame(7, 1, 0, true, .1).grow, 7);
  assert.equal(growFrame(7, 0, 0, false, .1).grow, 7);
  assert.ok(growFrame(7, .51, 0, true, .1).grow > 7);
  assert.equal(growFrame(GROW_SECONDS, .51, 0, true, .1).grow, GROW_SECONDS);
});
test("restoration uses the specified speakers, expressions and dialogue", () => {
  const flat = Object.values(restoreTalk).flatMap(scene => scene.lines.map(([side, expression, text]) =>
    [scene[side].name, expression, text]));
  assert.equal(flat.length, 24);
  assert.equal(restoreTalk.haenyeo.right.radio, "talk-haenyeo.webp");
  assert.deepEqual(restoreTalk.morgan.lines[5], ["left","curious","이 넓은 바다에서 어떻게 찾아요?"]);
  assert.deepEqual(restoreTalk.haenyeo.lines.at(-1), ["right","smile","자리를 찾으면 성게는 우리가 거두마. 성게가 많으면 어린 감태를 많이 먹어 버리거든."]);
  assert.deepEqual(restoreTalk.grandpa.lines[1], ["left","curious","수족관에서 키워요?"]);
  assert.deepEqual(restoreTalk.report.lines[1], ["right","smile","반가운 소식이네요! 하지만 숲이 되려면 오래 걸려요. 자주 살펴봐야 해요."]);
  assert.deepEqual(restoreTalk.promise.lines.at(-1), ["left","smile","고맙습니다, 삼촌!"]);
});
