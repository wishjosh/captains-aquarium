import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APART, beds, behindStone, comesUp, doJob, FIELD, forestAfter, forestFull, forestKey, forestOpen, forestShare, forestStore, freshForest,
  frontier, GROW, GROWN_CM, grownCount, guests, isGrown, jobNames, JOBS, leafLength, normalizeForest, photoKey, planVisit, radioLine,
  RANGE, ROOM, SECONDS, sites, SPACING, spotOf, words, YOUNG_CM } from "../site/studies/captain-dive/forest-rules.mjs";
import { patches, randomFrom, urchinKey } from "../site/studies/captain-dive/urchin-rules.mjs";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs";
import { outcrops, phase, restoreSites } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs";
import { rocks } from "../site/studies/captain-dive/reef-sea.mjs";
import { jejuProgress, keys, readRecords, visitPlan, visitOver, readVisit, visitNote, visitHere } from "../site/studies/captain-dive/jeju-rules.mjs";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const source = name => readFileSync(new URL(name, dir), "utf8");
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function memory(data = {}) {
  const map = new Map(Object.entries(data));
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), map };
}
// One whole visit, as the page does it: the first job is the one that counts the visit.
function visit(record, random, plan = planVisit(record, random)) {
  const grew = [], arrived = [];
  plan.jobs.forEach((job, i) => {
    const out = doJob(record, plan, job, i === 0);
    record = out.record;
    grew.push(...out.grew);
    if (out.arrived) arrived.push(out.arrived);
  });
  return { record, plan, grew, arrived };
}
const seeds = [1, 2, 3, 7, 11, 20, 33, 58];

test("숲의 기록은 여정 이름 아래 새 칸 하나에 들고, 사진은 그 밑에 든다", () => {
  assert.equal(forestKey, "captain-dive-jeju-journey-v1-forest");
  assert.equal(forestKey, journeyKey + "-forest");
  assert.equal(keys.forest, forestKey);
  assert.equal(photoKey(5), forestKey + "-photo-5");
  assert.notEqual(forestKey, urchinKey);
  for (const other of Object.values(keys)) assert(other === forestKey || !forestKey.startsWith(other + "-") || other === journeyKey, other);
});

test("감태가 설 자리는 하얀 바위 안에 고르게 놓이고 돌과 심은 자리, 성게 자리를 비킨다", () => {
  assert(sites.length >= 130 && sites.length <= 150, "자리 수 " + sites.length);
  sites.forEach((s, i) => {
    assert.equal(s.i, i);
    assert(Math.abs(s.x) <= FIELD.x && s.z <= FIELD.near + .3 && s.z >= FIELD.far - .3);
    assert(restoreSites.every(b => gap(b, s) >= 1.1), "심은 자리와 겹친다");
    assert(patches.every(p => gap(p, s) >= .78), "성게를 거둔 자리와 겹친다");
    for (const [x, z, rx, rz] of [...outcrops, ...rocks]) assert(((s.x - x) / rx) ** 2 + ((s.z - z) / rz) ** 2 >= 1, "돌 속이다");
    assert(sites.every(o => o === s || gap(o, s) > SPACING * .55), "둘이 붙었다");
    // 이어진 숲: 어느 자리에서든 가까운 이웃이 있다.
    assert(sites.some(o => o !== s && gap(o, s) < SPACING * 1.9) , "외딴 자리 " + i);
  });
  assert.equal(beds.length, 5);
});

test("한 번 들어가면 할 일은 셋이고 종류는 둘 이상이다", () => {
  let hiddenJobs = 0;
  for (const seed of seeds) {
    const random = randomFrom(seed);
    let record = freshForest();
    for (let v = 0; v < 16; v++) {
      const plan = planVisit(record, random);
      assert.equal(plan.jobs.length, JOBS, `seed ${seed} visit ${v}`);
      assert(new Set(plan.jobs.map(job => job.kind)).size >= 2, `한 가지뿐이다: seed ${seed} visit ${v} ${plan.kinds}`);
      assert.equal(plan.kinds, plan.jobs.map(job => job.kind).sort().join(""));
      for (const job of plan.jobs) {
        assert(Object.hasOwn(SECONDS, job.kind));
        assert(SECONDS[job.kind] <= 2, "누르면 1~2초 안에 끝난다");
        assert(Number.isFinite(job.x) && Number.isFinite(job.z));
        // 이름표 둘이 한자리에 서지 않는다.
        for (const other of plan.jobs) if (other !== job && job.kind !== "s" && other.kind !== "s") assert(gap(job, other) >= ROOM - 1e-9);
        // 빈 바위가 넉넉한 동안에는 세 가지가 한곳에 모여 있다.
        if (job.kind !== "s" && grownCount(record) <= sites.length * .6) assert(gap(job, plan.center) <= RANGE + .5, `너무 멀다: seed ${seed} visit ${v} ${gap(job, plan.center).toFixed(1)}`);
        if (job.kind === "s") assert(gap(job, plan.center) <= 16, "사진 찍을 생물이 너무 멀다");
        if (job.kind === "p") assert(!isGrown(record, Number(job.key.slice(1))), "빈 바위에 심는다");
        // 내려다보는 그림에서 큰 돌 바로 뒤는 가려진다. 다 찰 때까지는 그런 자리를 고르지 않는다.
        if (job.kind !== "s" && grownCount(record) <= sites.length * .8) assert(!behindStone(job), `돌 뒤에 숨었다: seed ${seed} visit ${v} ${job.kind}`);
        if (job.kind !== "s" && behindStone(job)) hiddenJobs++;
        if (job.kind === "c" || job.kind === "m") assert(job.key[0] === "b" || isGrown(record, Number(job.key.slice(1))), "서 있는 감태를 돌본다");
      }
      record = visit(record, random, plan).record;
    }
  }
  console.log("돌 뒤에 놓인 할 일:", hiddenJobs);
  assert(hiddenJobs <= 8, "돌 뒤에 숨은 할 일이 잦다: " + hiddenJobs);
});

test("앞 방문과 할 일의 조합도 자리도 겹치지 않는다", () => {
  for (const seed of seeds) {
    const random = randomFrom(seed);
    let record = freshForest(), before = null;
    for (let v = 0; v < 18; v++) {
      const plan = planVisit(record, random);
      if (before) {
        assert.notEqual(plan.kinds, before.kinds, `조합이 같다: seed ${seed} visit ${v}`);
        // 숲의 가장자리가 한곳에만 남았을 때는 그곳에서 가장 먼 자리를 고른다.
        const edge = forestFull(record) ? sites : frontier(record);
        const far = edge.some(s => gap(s, before.center) >= APART);
        if (far) assert(gap(plan.center, before.center) >= APART, `자리가 같다: seed ${seed} visit ${v}`);
        else assert(gap(plan.center, before.center) > 0);
      }
      before = plan;
      record = visit(record, random, plan).record;
      assert.deepEqual(record.last, { kinds: plan.kinds, x: plan.center.x, z: plan.center.z });
    }
  }
});

test("첫 방문부터 숲이 넓어지고 열두 번 안팎이면 바위를 덮는다", () => {
  for (const seed of seeds) {
    const random = randomFrom(seed);
    let record = freshForest(), full = 0;
    for (let v = 1; v <= 14 && !full; v++) {
      const before = grownCount(record), out = visit(record, random);
      record = out.record;
      assert.equal(record.visits, v);
      assert.equal(record.jobs, v * JOBS);
      assert.equal(grownCount(record) - before, out.grew.length);
      assert(out.grew.length >= Math.min(JOBS * GROW, sites.length - before), `덜 자랐다: seed ${seed} visit ${v}`);
      assert(new Set(out.grew).size === out.grew.length);
      if (v === 1) assert(forestShare(record) >= .08, "첫 방문의 차이가 눈에 띄지 않는다");
      if (forestFull(record)) full = v;
    }
    assert(full >= 10 && full <= 13, `seed ${seed}: ${full}번`);
  }
});

test("감태는 방금 돌본 곳 둘레에서 올라오고 숲은 이어져서 퍼진다", () => {
  for (const seed of seeds) {
    const random = randomFrom(seed);
    let record = freshForest();
    while (!forestFull(record)) {
      const standing = [...beds, ...sites.filter(s => isGrown(record, s.i))];
      const out = visit(record, random);
      const spots = [out.plan.center, ...out.plan.jobs.filter(job => job.kind === "p")];
      // 빈 바위가 넉넉한 동안에는 모두 돌본 곳 가까이에서 올라온다. 뒤에는 남은 빈 곳을 메운다.
      const roomy = grownCount(record) <= sites.length * .6;
      const all = [...standing, ...out.grew.map(i => sites[i])];
      for (const i of out.grew) {
        if (roomy) assert(spots.some(p => gap(p, sites[i]) <= 4.8), `seed ${seed}: 돌본 곳에서 멀다 ${Math.min(...spots.map(p => gap(p, sites[i]))).toFixed(2)}`);
        assert(all.some(o => o !== sites[i] && gap(o, sites[i]) < SPACING * 1.9), "외따로 올라왔다");
      }
      record = out.record;
    }
  }
  const record = forestAfter(1);
  assert.deepEqual(comesUp(freshForest(), sites[0], 3).length, 3);
  // 심은 자리는 어디든 그 자리에서 올라온다.
  assert.equal(comesUp(freshForest(), sites[70], GROW, 70)[0], 70);
  assert(comesUp(record, sites[0]).every(i => !isGrown(record, i)));
});

test("숲이 다 찬 뒤에도 돌보기는 이어지고 숲은 그대로다", () => {
  for (const seed of seeds.slice(0, 4)) {
    const random = randomFrom(seed);
    let record = freshForest();
    while (!forestFull(record)) record = visit(record, random).record;
    const grown = record.grown;
    for (let v = 0; v < 30; v++) {
      const visits = record.visits, out = visit(record, random);
      assert.equal(out.plan.jobs.length, JOBS);
      assert(!out.plan.kinds.includes("p"), "빈 바위가 없는데 심는다");
      assert(new Set(out.plan.jobs.map(job => job.kind)).size >= 2);
      assert.deepEqual(out.grew, []);
      record = out.record;
      assert.equal(record.grown, grown);
      assert.equal(record.visits, visits + 1);
    }
    // 서른여섯 번을 넘겨도 자란 때의 표시는 한 글자로 남는다.
    assert.equal(normalizeForest(JSON.parse(JSON.stringify(record))).grown, grown);
  }
  for (const line of Object.values(words)) if (typeof line === "string") assert(!line.includes("끝"), line);
});

test("찾아오는 생물은 이미 있는 종이고, 숲이 넓어지는 차례대로 온다", () => {
  assert.deepEqual(guests.map(g => g.s), [0, 5, 7, 3]);
  for (const g of guests) {
    const s = reefSpecies[g.s];
    assert.equal(g.name, s.name);
    // 종 자료에 이미 얕은 바위나 해조류에 산다고 적혀 있다.
    assert(/얕은 바다|해조류/u.test(s.livesIn), s.name + ": " + s.livesIn);
  }
  assert(guests.every((g, i) => i === 0 || g.at > guests[i - 1].at));
  assert(guests.at(-1).at <= sites.length);
  for (const seed of seeds) {
    const random = randomFrom(seed);
    let record = freshForest();
    const cameAt = [];
    for (let v = 1; v <= 14; v++) {
      const waiting = record.guests.find(g => !g.shot);
      const out = visit(record, random);
      // 온 다음 방문에 사진을 찍는다. 한 번 찍으면 다시 '처음'이 아니다.
      if (waiting) {
        assert(out.plan.jobs.some(job => job.kind === "s" && job.s === waiting.s), `seed ${seed} visit ${v}: 사진 찍기가 없다`);
        assert(out.record.guests.find(g => g.s === waiting.s).shot);
      }
      for (const guest of out.arrived) {
        cameAt.push(v);
        assert(Math.abs(guest.x) <= FIELD.x && guest.z <= FIELD.near && guest.z >= FIELD.far, "바위 밖에 산다");
        assert(gap(guest, out.plan.center) < 8, "돌본 곳에서 멀다");
      }
      record = out.record;
      assert.deepEqual(record.guests.map(g => g.s), guests.slice(0, record.guests.length).map(g => g.s));
      record.guests.forEach((g, i) => assert(grownCount(record) >= guests[i].at));
    }
    assert.equal(cameAt.length, guests.length, "seed " + seed);
    assert(cameAt[0] === 1, "첫 방문에 첫 생물이 온다");
    assert(cameAt.every((v, i) => i === 0 || v - cameAt[i - 1] >= 2), "두 방문에 걸쳐 잇달아 오지 않는다: " + cameAt);
    assert(record.guests.every(g => g.shot));
  }
});

test("잰 잎 길이는 15cm에서 48cm 사이이고 돌볼수록 길어진다", () => {
  assert.equal(YOUNG_CM, 15);
  assert.equal(GROWN_CM, 48);
  const random = randomFrom(5);
  let record = freshForest();
  const seen = new Map();
  for (let v = 0; v < 20; v++) {
    record = visit(record, random).record;
    for (const key of [...beds.map(b => b.key), ...sites.filter(s => isGrown(record, s.i)).map(s => "s" + s.i)]) {
      const cm = leafLength(record, key);
      assert(Number.isInteger(cm) && cm >= 12 && cm <= GROWN_CM, key + " " + cm);
      assert(cm >= (seen.get(key) ?? 0), "줄었다");
      seen.set(key, cm);
      assert(spotOf(key));
    }
  }
  assert.equal(leafLength(freshForest(), "s0"), 0, "아직 없는 감태");
  assert(Math.max(...seen.values()) <= GROWN_CM && Math.max(...seen.values()) >= GROWN_CM - 3);
  // 글에는 실제로 잰 값이라고 쓰지 않는다.
  for (const text of [words.measured({ now: 21, before: null }), words.measured({ now: 21, before: 15 }), words.note]) assert(!/실제|조사|평균/u.test(text));
});

test("같은 자리를 다시 재면 앞 길이와 나란히 보인다", () => {
  let record = forestAfter(1);
  const plan = { center: { x: 0, z: -4 }, kinds: "cmp" }, job = { kind: "m", key: "b2", x: beds[2].x, z: beds[2].z };
  const first = doJob(record, plan, job, true);
  assert.equal(first.length.before, null);
  assert.equal(words.measured(first.length), `잎 길이 ${first.length.now}cm. 노트에 적었어요.`);
  // 같은 방문에 한 번 더 재면 잎은 그대로다.
  const same = doJob(first.record, plan, job, false);
  assert.equal(same.length.now, first.length.now);
  assert.equal(same.record.lengths.b2.length, 1);
  const later = doJob(doJob(same.record, plan, { kind: "c", key: "b1", x: 0, z: 0 }, true).record, plan, job, false);
  assert.equal(later.length.before, first.length.now);
  assert(later.length.now > later.length.before);
  assert.equal(words.measured(later.length), `지난번 ${later.length.before}cm → 이번 ${later.length.now}cm`);
  assert.deepEqual(later.record.lengths.b2.map(pair => pair[1]), [first.length.now, later.length.now]);
  // 전에 잰 자리가 가까이 있으면 그 자리를 다시 잰다.
  const random = randomFrom(9);
  let walk = freshForest(), again = 0;
  for (let v = 0; v < 40; v++) {
    const measured = new Set(Object.keys(walk.lengths)), out = visit(walk, random);
    again += out.plan.jobs.filter(item => item.kind === "m" && measured.has(item.key)).length;
    walk = out.record;
    for (const list of Object.values(walk.lengths)) assert(list.length <= 4);
  }
  assert(again >= 3, "다시 잰 적이 거의 없다: " + again);
});

test("도중에 나가도 한 일은 남고, 기다리게 하거나 잃게 하는 것이 없다", () => {
  const storage = memory(), store = forestStore(() => storage);
  const plan = planVisit(store.read(), randomFrom(4));
  const out = store.job(plan, plan.jobs[0], true);
  assert.equal(out.record.visits, 1);
  assert(out.grew.length > 0);
  // 한 가지만 하고 나갔다가 다시 연 쪽
  const reopened = forestStore(() => storage).read();
  assert.deepEqual(reopened, out.record);
  assert.equal(grownCount(reopened), out.grew.length);
  // 기록에는 시각이 없다: 오래 비워도 줄어드는 것이 없다.
  assert(!/time|date|at"|stamp/iu.test(storage.getItem(forestKey)));
  assert.equal(words.months, "바다에서는 여러 달이 지났어요.");
});

test("깨진 기록은 처음 상태로 읽고, 쓸 수 있는 부분만 남긴다", () => {
  const blank = freshForest();
  for (const bad of [null, undefined, 7, "x", [], [1, 2], { grown: 5 }, { visits: -3, jobs: "many" }, { guests: "all", lengths: [] }]) {
    assert.deepEqual(normalizeForest(bad), blank, JSON.stringify(bad));
  }
  const storage = memory();
  for (const text of ["", "{", "null", "[]", '"x"', '{"grown":{"a":1}}']) {
    storage.setItem(forestKey, text);
    assert.deepEqual(forestStore(() => storage).read(), blank, text);
  }
  const mixed = normalizeForest({
    visits: 3.5, jobs: 9, grown: "1?2" + "-".repeat(500),
    guests: [{ s: 0, x: 1, z: -3, shot: 1 }, { s: 7, x: 0, z: -4 }, { s: 5, x: 0, z: -4 }],
    lengths: { b1: [[1, 16], [2, 999], "x", [3, 22]], s9999: [[1, 20]], evil: [[1, 20]], b9: [[1, 20]] },
    last: { kinds: "cmpx", x: 0, z: 0 }, extra: true,
  });
  assert.equal(mixed.visits, 0);
  assert.equal(mixed.jobs, 9);
  assert.equal(mixed.grown.length, sites.length);
  assert.equal(mixed.grown.slice(0, 4), "1-2-");
  assert.deepEqual(mixed.guests, [{ s: 0, x: 1, z: -3, shot: false }], "차례에 맞지 않는 생물부터는 버린다");
  assert.deepEqual(mixed.lengths, { b1: [[1, 16], [3, 22]] });
  assert.equal(mixed.last, null);
  assert(!("extra" in mixed));
  // 한 번 고른 기록은 다시 골라도 같다.
  const walked = forestAfter(5);
  assert.deepEqual(normalizeForest(JSON.parse(JSON.stringify(walked))), walked);
  assert.deepEqual(normalizeForest(normalizeForest(mixed)), mixed);
  // 저장소가 막혀도 이 화면에서는 이어진다.
  const closed = forestStore(() => { throw new Error("no storage"); });
  const plan = planVisit(closed.read(), randomFrom(1));
  assert.equal(closed.job(plan, plan.jobs[0], true).record.jobs, 1);
  assert.equal(closed.read().jobs, 1);
  assert.equal(closed.photo(0, "data:image/jpeg;base64,AAAA"), null);
});

test("다른 탭에서 한 일을 되돌리지 않는다", () => {
  const storage = memory(), one = forestStore(() => storage), two = forestStore(() => storage);
  const random = randomFrom(6);
  one.read();
  two.read();
  const planA = planVisit(one.read(), random), a = one.job(planA, planA.jobs[0], true);
  // 두 번째 탭은 첫 탭이 한 일을 모른 채 제 일을 한다.
  const planB = planVisit(freshForest(), random), b = two.job(planB, planB.jobs[1], true);
  assert.equal(b.record.jobs, 2);
  assert.equal(b.record.visits, 2);
  for (const i of a.grew) assert(isGrown(b.record, i), "첫 탭의 감태가 사라졌다");
  assert.equal(grownCount(one.read()), a.grew.length + b.grew.length);
  assert(b.grew.every(i => !a.grew.includes(i)), "같은 자리가 두 번 올라왔다");
});

test("숲은 제 칸에만 쓰고, 다른 기록은 한 글자도 바꾸지 않는다", () => {
  const others = { [journeyKey]: '{"counts":[1,1,1],"runs":3}', [urchinKey]: '{"best":9,"total":20,"rounds":3}',
    [journeyKey + "-chapter-4"]: '{"phase":12}', [journeyKey + "-chapter-5"]: '{"stage":9}', unrelated: "1" };
  const storage = memory(others), store = forestStore(() => storage), random = randomFrom(8);
  for (let v = 0; v < 13; v++) {
    const plan = planVisit(store.read(), random);
    plan.jobs.forEach((job, i) => {
      store.job(plan, job, i === 0);
      if (job.kind === "s") assert.equal(store.photo(job.s, "data:image/jpeg;base64,AAAA"), "data:image/jpeg;base64,AAAA");
    });
  }
  for (const [key, value] of Object.entries(others)) assert.equal(storage.getItem(key), value, key);
  const mine = [...storage.map.keys()].filter(key => !Object.hasOwn(others, key));
  assert(mine.includes(forestKey));
  assert(mine.every(key => key === forestKey || /-forest-photo-\d+$/u.test(key)), mine.join());
  assert.equal(mine.length, 1 + guests.length);
  assert(forestFull(store.read()));
  // 사진이 아닌 것은 넣지 않는다.
  assert.equal(store.photo(99, "javascript:alert(1)"), null);
  assert.equal(storage.getItem(photoKey(99)), null);
  // 다 찬 숲의 기록도 작다.
  assert(storage.getItem(forestKey).length < 1200, "기록이 크다: " + storage.getItem(forestKey).length);
});

test("'처음부터 다시 하기'는 숲과 그 사진도 지운다", () => {
  const local = memory(), session = memory(), host = { localStorage: local, sessionStorage: session };
  const store = forestStore(() => local), random = randomFrom(2);
  for (let v = 0; v < 3; v++) {
    const plan = planVisit(store.read(), random);
    plan.jobs.forEach((job, i) => store.job(plan, job, i === 0));
  }
  store.photo(0, "data:image/jpeg;base64,AAAA");
  assert(local.getItem(forestKey) && local.getItem(photoKey(0)));
  clearJourney(false, host);
  assert.equal(local.getItem(forestKey), null);
  assert.equal(local.getItem(photoKey(0)), null);
  assert.deepEqual(forestStore(() => local).read(), freshForest());
  // 지우기 전에 열어 둔 화면은 새 기록에 쓰지 못한다.
  const plan = planVisit(freshForest(), random);
  store.job(plan, plan.jobs[0], true);
  assert.equal(local.getItem(forestKey), null);
  assert.equal(store.photo(0, "data:image/jpeg;base64,AAAA"), null);
});

test("무전 한 줄은 방문마다 다르고, 말하는 이는 셋 가운데 하나다", () => {
  for (const seed of seeds.slice(0, 4)) {
    const random = randomFrom(seed);
    let record = freshForest(), before = null;
    const said = new Set();
    for (let v = 0; v < 16; v++) {
      const line = radioLine(record);
      assert(["할아버지", "해녀 삼촌", "감태 박사님"].includes(line.who));
      assert(line.text.length <= 36, "한 줄에 들지 않는다: " + line.text);
      assert(!/잡|친구|식구/u.test(line.text), line.text);
      if (before) assert.notEqual(line.text, before, `seed ${seed} visit ${v}`);
      before = line.text;
      said.add(line.text);
      record = visit(record, random).record;
    }
    assert(said.size >= 9, "같은 말이 너무 잦다");
  }
  assert.equal(radioLine(freshForest()).who, "감태 박사님");
  const waiting = forestAfter(1);
  assert(radioLine(waiting).text.includes("자리돔이 찾아왔구나"));
});

test("화면의 글은 '잡기'라 하지 않고 생물을 친구나 식구라 부르지 않는다", () => {
  const texts = [...Object.values(words).map(w => typeof w === "function" ? w("돌돔") : w),
    ...Object.values(jobNames).flatMap(j => Object.values(j)), source("forest.html").replace(/<script[\s\S]*?<\/script>/gu, "")];
  for (const text of texts) assert(!/잡[기아았으는]|친구|식구|수집/u.test(String(text)), String(text).slice(0, 60));
  assert.equal(words.came("자리돔"), "자리돔이 숲에 찾아왔어요!");
  assert.equal(words.shot("벵에돔"), "벵에돔을 사진에 담았어요!");
  assert.equal(words.visits(3), "돌본 횟수 3번");
});

test("숲은 4장을 마친 뒤에 열리고, 지도에서도 그때 열린다", () => {
  assert(!forestOpen(null));
  for (let at = 0; at <= phase.done; at++) assert.equal(forestOpen({ phase: at }), at === phase.done, "phase " + at);
  const note = JSON.stringify({ asked: true, reported: true, ending: 4,
    seen: Object.fromEntries(["white", "forest", "abalone", "young", "coral", "grouper"].map(id => [id, "data:image/jpeg;base64,AAAA"])) });
  const journey = JSON.stringify({ counts: Array(13).fill(1), runs: 13, giftSeen: true });
  const restore = at => JSON.stringify({ phase: at, found: Array(5).fill(true), planted: Array(5).fill(true), work: Array(5).fill(0), grow: 36, photo: true, photoSite: 1, beforeSite: 0, visits: 0 });
  const state = save => jejuProgress(readRecords(key => save[key] ?? null)).states["c4-forest"];
  const base = { [keys.journey]: journey, [keys.notebook]: note };
  assert.equal(state({ ...base, [keys.chapter4]: restore(phase.done) }), "open");
  assert.equal(state({ ...base, [keys.chapter4]: restore(phase.promise) }), "locked");
  assert.equal(state({ ...base, [keys.chapter4]: restore(phase.plant) }), "locked");
  assert.equal(state({ [keys.chapter4]: restore(phase.done) }), "locked", "앞 장을 마치지 않았다");
  assert.equal(state({}), "locked");
});

test("지도에서 연 감태숲: 아이는 본편을, 점검용은 시험 기록을 쓴다", () => {
  const real = visitPlan("c4-forest"), check = visitPlan("c4-forest", true);
  assert.equal(real.address, "forest.html");
  assert.equal(check.address, "forest.html?try=1");
  assert(real.real && !check.real);
  const all = [forestKey, photoKey(0), photoKey(7), urchinKey, journeyKey, journeyKey + "-chapter-4", "other"];
  assert.deepEqual(all.filter(real.stale), [], "아이의 숲은 지우지 않는다");
  assert.deepEqual(all.filter(check.stale), [forestKey, photoKey(0), photoKey(7)]);
  assert.deepEqual(all.filter(visitPlan("c4-urchin", true).stale), [urchinKey]);
  const saved = readVisit(visitNote(check));
  assert.equal(saved.name, "감태숲 돌보기");
  assert(visitHere(saved, "forest.html", new URLSearchParams("try=1&visits=6")));
  assert(!visitHere(saved, "forest.html", new URLSearchParams("")));
  assert(visitHere(readVisit(visitNote(real)), "forest.html", new URLSearchParams("")));
  // 끝이 없는 놀이라 '다 했어요' 카드가 뜨지 않는다.
  const full = JSON.stringify(forestAfter(12));
  assert(!visitOver(check, key => key === forestKey ? full : null));
});

test("나중 날의 숲을 주소로 바로 볼 수 있다", () => {
  let before = -1;
  for (const n of [0, 1, 3, 6, 12]) {
    const record = forestAfter(n);
    assert.equal(record.visits, n);
    assert.deepEqual(record, forestAfter(n), "볼 때마다 같다");
    assert(grownCount(record) > before);
    before = grownCount(record);
  }
  assert.equal(grownCount(forestAfter(0)), 0);
  assert(forestFull(forestAfter(12)));
  assert.equal(forestAfter(12).guests.length, guests.length);
});

test("새 쪽들은 같은 꼬리표로 불러오고 배 위와 다른 바다에 이어져 있다", () => {
  for (const name of ["forest.mjs", "forest-view.mjs", "forest-note.mjs", "forest-rules.mjs"]) {
    const text = source(name);
    for (const [, from] of text.matchAll(/from "(\.\/[^"]+)"/gu)) assert(from.endsWith("?v=kid48"), name + ": " + from);
    assert(!text.includes("\r"), name + ": 줄 끝");
  }
  const page = source("forest.html");
  assert(page.includes('src="forest.mjs?v=kid48"') && page.includes("forest.css?v=kid48"));
  assert(page.includes("data-boat"));
  assert(!/https?:\/\//u.test(page.replace(/xmlns="[^"]+"/gu, "")), "밖으로 나가는 주소가 있다");
  const reef = source("reef-chapters.mjs");
  assert(reef.includes('tend.id = "forest-call"') && reef.includes('tend.href = "forest.html"'));
  assert(reef.includes("if (sessionOnly) return;"), "다시 하기에서는 숲을 보이지 않는다");
  assert(source("urchin.mjs").includes("kelpForest(world)"));
  assert(source("forest.mjs").includes('const boatAddress = visit?.map ?? "reef.html";'));
  assert(source("jeju-visit.css").includes("#forest-call"));
});
