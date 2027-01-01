import assert from "node:assert/strict";
import test from "node:test";
import { byName, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid76";
import { keys } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid76";
import { normalizeRestore } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid76";
import { normalizeFar } from "../site/studies/captain-dive/far-gate.mjs?v=kid76";
import { careKey, normalizeCare } from "../site/studies/captain-dive/care-rules.mjs?v=kid76";
import { doJob, normalizeForest } from "../site/studies/captain-dive/forest-rules.mjs?v=kid76";

function run(name, length) {
  const first = items.indexOf(byName(name));
  assert.ok(first >= 0, name);
  return items.slice(first, first + length);
}

test("제주 후반은 이전 동작을 마친 상태에서 열리고 해당 동작은 아직 남는다", () => {
  for (const [name, count, key, read] of [
    ["깃발 꽂을 자리 찾기", 5, keys.chapter4, normalizeRestore],
    ["감태 심기", 5, keys.chapter4, normalizeRestore],
    ["어린 감태 기르기", 3, keys.chapter4, normalizeRestore],
    ["큰 배 고치기", 5, keys.chapter5, normalizeFar],
    ["바다거북 사진 찍기", 3, keys.chapter5, normalizeFar],
    ["돌고래 사진 찍기", 6, keys.chapter5, normalizeFar],
    ["다시 여름 · 사진을 놓아요", 4, careKey, normalizeCare],
    ["자바리를 데리고 잠수해요", 3, careKey, normalizeCare],
    ["다시 여름 · 마지막 사진", 3, careKey, normalizeCare],
  ]) {
    const rows = run(name, count);
    for (const [i, row] of rows.entries()) {
      const records = makeRecords(row);
      const raw = JSON.parse(records.localStorage.get(key));
      assert.deepEqual(read(raw), raw, row.name);
      assert.ok(!row.done(records), row.name);
      if (i) assert.ok(rows[i - 1].done(records), row.name);
    }
  }
});

test("사계절 돌보기에서 먹이와 이끼는 하루를 마치지 않아도 따로 확인한다", () => {
  for (let day = 1; day <= 4; day++) {
    const rows = run("돌보기 " + day + "일", 3);
    for (const [i, row] of rows.entries()) {
      const records = makeRecords(row);
      assert.equal(records.localStorage.get("check-care-step"), String(i));
      assert.ok(!row.done(records));
      if (i) assert.ok(rows[i - 1].done(records));
    }
  }
});

test("감태숲 방문마다 배치가 같고 다른 일을 마쳐도 선택한 일은 남는다", () => {
  for (const name of ["감태숲 돌보기", "감태숲 돌보기 · 첫 물고기가 돌아온 숲", "감태숲 돌보기 · 무성해진 숲"]) {
    const rows = run(name, 3);
    for (const [i, row] of rows.entries()) {
      const records = makeRecords(row);
      const { plan, skip } = JSON.parse(records.localStorage.get("check-forest-step"));
      assert.equal(skip, i);
      assert.deepEqual(plan, rows[0].seed.late.forest.plan);
      let forest = normalizeForest(JSON.parse(records.sessionStorage.get(keys.forest) ?? "null"));
      const before = forest.jobs;
      for (const [j, job] of plan.jobs.entries()) {
        forest = doJob(forest, plan, job, j === 0).record;
        records.localStorage.set("check-forest-job-" + j, "1");
        assert.equal(row.done(records), j >= i);
      }
      assert.equal(forest.jobs, before + 3);
    }
  }
});
