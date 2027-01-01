import assert from "node:assert/strict";
import test from "node:test";
import { clearJourney, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid77";
import { restoreTalk } from "../site/studies/captain-dive/reef-restore-lines.mjs?v=kid77";
import { nurseryStage, stirGrowth } from "../site/studies/captain-dive/reef-nursery-rules.mjs?v=kid77";
import { kelpFeedback } from "../site/studies/captain-dive/reef-restore-feedback.mjs?v=kid77";
import { brightRock, reef, LIMIT_Z, HALF_WIDTH } from "../site/studies/captain-dive/reef-sea.mjs?v=kid77";
import {
  advanceRestore, clearedUrchin, farFromRestoration, GROW_SECONDS, normalizeRestore, outcrops, phase,
  restoreKey, restoreMode, restoreSites, restoreStore, safeRestoreMove,
} from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid77";
import { DIM, FAINT, FAR, lightAt, revisitShoal, steadySite, SWITCH } from "../site/studies/captain-dive/reef-restore-near.mjs?v=kid77";
import { nearJobs } from "../site/studies/captain-dive/reef-restore-jobs.mjs?v=kid77";
import { LEAVE, NEAR, nearStep, SHOT_TIME } from "../site/studies/captain-dive/reef-compare.mjs?v=kid77";
import { jobNames, SECONDS } from "../site/studies/captain-dive/forest-rules.mjs?v=kid77";
import { restoreWords } from "../site/studies/captain-dive/reef-restore-lines.mjs?v=kid77";

class Storage {
  data = new Map();
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, value); }
  removeItem(key) { this.data.delete(key); }
}
const mode = query => restoreMode(new URLSearchParams(query));
test("a school that was missed gathers for longer on its next pass without jumping", () => {
  for (const hz of [30, 60]) {
    let state = { age: 0, help: 0, close: 0 }, start, windows = [];
    for (let i = 0; i < 14 * hz; i++) {
      const next = revisitShoal(state, 1 / hz);
      assert.ok(Math.abs(state.close - next.close) < .13);
      if (next.together && !state.together) start = i;
      if (!next.together && state.together) windows.push((i - start) / hz);
      state = next;
    }
    assert.ok(windows[0] > .6 && windows[1] > windows[0] + .8);
  }
});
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
test("five bright beds stand apart, and each can be come close to from every side", () => {
  for (const [i, s] of restoreSites.entries()) {
    assert.equal(brightRock(s.x,s.z), true);
    // Standing at one bed never offers another: they are further apart than a button holds on.
    assert.ok(restoreSites.every(other => other === s || Math.hypot(s.x - other.x, s.z - other.z) > LEAVE));
    assert.equal(clearedUrchin(s.x, s.z), true);
    // Swum straight at from sixteen sides and pushed out of every rock on the way, the captain
    // ends within reach of the button, the two beds behind the outcrops included.
    for (let k = 0; k < 16; k++) {
      const angle = k * Math.PI / 8, p = { x: s.x + Math.sin(angle) * 9, z: s.z + Math.cos(angle) * 9 };
      let near = false;
      for (let step = 0; step < 400 && !near; step++) {
        const gap = Math.hypot(s.x - p.x, s.z - p.z);
        p.y = -reef.routeDepth(p.z, p.x);
        safeRestoreMove(p, (s.x - p.x) / gap * .06, (s.z - p.z) / gap * .06);
        near = nearStep(null, [s], p).near;
      }
      assert.ok(near, "bed " + i + " from side " + k);
    }
  }
});
test("the arrow keeps to one bed until it is done or another is clearly closer", () => {
  const all = () => true, at = (x, z) => ({ x, z });
  const [a, b] = restoreSites, middle = at((a.x + b.x) / 2, (a.z + b.z) / 2);
  assert.equal(steadySite(-1, restoreSites, all, at(a.x, a.z + 3)), 0);
  // Midway between two beds a small step either way does not turn the arrow round.
  for (const previous of [0, 1]) for (const nudge of [-.6, 0, .6]) {
    const p = at(middle.x + nudge * (b.x - a.x) / 7, middle.z + nudge * (b.z - a.z) / 7);
    assert.equal(steadySite(previous, restoreSites, all, p), previous);
  }
  // Going on to the other bed, the arrow follows once it is clearly the closer one.
  assert.equal(steadySite(0, restoreSites, all, at(b.x, b.z + SWITCH)), 1);
  // A bed that is done gives the arrow up at once, and nothing is pointed to when all are done.
  assert.equal(steadySite(0, restoreSites, i => i !== 0, at(a.x, a.z)), 2);
  assert.equal(steadySite(0, restoreSites, () => false, at(0, 0)), -1);
  // Followed from any bed, with that bed and those before it done, the arrow ends at the nearest left.
  for (let start = 0; start < 5; start++) {
    const done = new Set([start]), p = { ...restoreSites[start] };
    let pointed = -1;
    while (done.size < 5) {
      pointed = steadySite(pointed, restoreSites, i => !done.has(i), p);
      assert.ok(pointed >= 0 && !done.has(pointed));
      Object.assign(p, restoreSites[pointed]);
      done.add(pointed);
    }
  }
});
test("the flag has a gesture, and planting and photography keep their own controls", () => {
  const jobs = nearJobs();
  assert.equal(jobs.find.button, undefined);
  assert.match(jobs.find.grip, /restore-flag-finger/);
  assert.match(jobs.find.grip, /restore-flag-arrow/);
  assert.equal(jobs.plant.name, jobNames.p.name);

  assert.ok(jobs.plant.button.includes("<b>" + jobNames.p.press + "</b>"));
  assert.equal(jobs.photo.button, undefined, "the photo keeps chapter three's camera");
  assert.equal(jobs.photo.name, "작은 물고기");
  // The press only takes the captain to the bed; the planting itself is done by holding the next
  // button (see reef-restore-hands.test.mjs), so it no longer takes the forest's one-press time.
  assert.ok(jobs.press.button.includes("<b>꾹 누르기</b>"));
  assert.ok(SHOT_TIME > 0 && SECONDS.p > 0);
  // The light is full from far off, thins on the way in and is out while the button is up.
  assert.equal(lightAt(FAR + 3, false), 1);
  assert.equal(lightAt(DIM - 1, false), FAINT);
  assert.ok(lightAt(5, false) < lightAt(6, false) && FAINT > 0 && DIM < NEAR && FAR > NEAR);
  for (const gap of [0, NEAR, FAR + 3]) assert.equal(lightAt(gap, true), 0);
  for (const text of [restoreWords.find, restoreWords.planting]) assert.ok(!/비추|부채|깜빡/u.test(text), text);
});
test("the outcrops and the sea's edge stop the captain", () => {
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
test("the white-rock guide disappears on approach", () => {
  assert.equal(farFromRestoration({x:-21,z:-103}),true);
  assert.equal(farFromRestoration({x:-10,z:-54}),true);
  assert.equal(farFromRestoration({x:-2,z:6}),false);
  assert.equal(farFromRestoration({x:0,z:0}),false);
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
test("three stirred stages carry over the old save and finish in 30 seconds at either sample rate", () => {
  const run = (hz, initial = 0) => {
    let grow = initial, elapsed = 0;
    const stages = new Set([nurseryStage(grow)]);
    while (grow < GROW_SECONDS && elapsed < 40) {
      grow = stirGrowth(grow, { dx: .8 / hz, seconds: 1 / hz, reach: .28, rhythm: 1 }).grow;
      elapsed += 1 / hz;
      stages.add(nurseryStage(grow));
    }
    return { grow, elapsed, stages: [...stages] };
  };
  for (const hz of [30, 60]) {
    const full = run(hz), resumed = run(hz, 23.75);
    assert.equal(full.grow, GROW_SECONDS);
    assert.ok(Math.abs(full.elapsed - 30) < .06);
    assert.deepEqual(full.stages, [0, 1, 2, 3]);
    assert.deepEqual(resumed.stages, [1, 2, 3]);
    assert.ok(Math.abs(resumed.elapsed - (36 - 23.75) / 1.2) < .06);
  }
});

test("still water does no work, and tiny strokes, strong strokes and taps can all finish", () => {
  assert.deepEqual(stirGrowth(7, { seconds: 20 }), { grow: 7, flow: "still" });
  const strong = stirGrowth(7, { seconds: .08, dx: .65 });
  assert.equal(strong.flow, "strong");
  assert.ok(strong.grow > 7 && strong.grow < stirGrowth(7, { seconds: .08, dx: .065 }).grow);
  for (const hand of [
    { seconds: .03, dx: .003 },
    { seconds: .065, dx: .5 },
    { tap: true, seconds: .44 },
  ]) {
    let grow = 0;
    for (let i = 0; i < 1700 && grow < GROW_SECONDS; i++) grow = stirGrowth(grow, hand).grow;
    assert.equal(grow, GROW_SECONDS);
  }
  assert.equal(stirGrowth(35.9, { seconds: 1, tap: true }).grow, GROW_SECONDS);
});

test("kelp cues respect the sound setting and work without vibration", () => {
  const tones = [], vibrations = [];
  const audio = { enabled: false, tone: (...tone) => tones.push(tone) };
  const device = { vibrate: ms => vibrations.push(ms) };
  kelpFeedback(audio, "grow", 1, device);
  assert.deepEqual([tones, vibrations], [[], []]);
  audio.enabled = true;
  kelpFeedback(audio, "grow", 3, device);
  kelpFeedback(audio, "root", 4, device);
  assert.equal(tones.length, 4);
  assert.deepEqual(vibrations, [24, 13]);
  assert.doesNotThrow(() => kelpFeedback(audio, "root", 2, {}));
});
test("restoration uses the specified speakers, expressions and dialogue", () => {
  const flat = Object.values(restoreTalk).flatMap(scene => scene.lines.map(([side, expression, text]) =>
    [scene[side].name, expression, text]));
  assert.equal(flat.length, 24);
  assert.equal(restoreTalk.haenyeo.right.radio, "talk-haenyeo.webp");
  assert.deepEqual(restoreTalk.morgan.lines[5], ["left","curious","이 넓은 바다에서 어떻게 찾아요?"]);
  assert.deepEqual(restoreTalk.haenyeo.lines.at(-1), ["right","smile","자리를 찾으면 성게는 우리가 거두마. 성게가 많으면 어린 감태를 많이 먹어 버리거든."]);
  assert.deepEqual(restoreTalk.grandpa.lines[1], ["left","curious","수족관에서 키워요?"]);
  assert.match(restoreTalk.haenyeo.lines[2][2], /바닷속에 들어가 일하던 자리/u);
  assert.deepEqual(restoreTalk.report.lines[0], ["left","curious","우리가 심은 감태 사이로 작은 물고기가 들어갔어요! 다음에 와도 있을까요?"]);
  assert.deepEqual(restoreTalk.report.lines[1], ["right","smile","궁금하네요! 감태가 자라서 숲이 될 때까지 어떤 물고기가 찾아오는지 자주 살펴봐요."]);
  assert.deepEqual(restoreTalk.promise.lines.at(-1), ["left","smile","고맙습니다, 삼촌!"]);
});
