import assert from "node:assert/strict";
import test from "node:test";
import { byName, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid76";
import { keys } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid76";

test("제주 3장 바위틈 세 곳은 한 번씩 따로 찍는다", () => {
  const rows = ["바위틈 사진 찍기", "두 번째 바위틈 찍기", "바위틈 사진 찍기 · 마지막 바위틈 찍기"].map(byName);
  for (const [i, row] of rows.entries()) {
    const records = makeRecords(row);
    assert.equal(row.order, rows[0].order + i);
    assert.equal(!!records.secondCrevice, i === 1);
    assert.equal(!!records.lastCrevice, i === 2);
    assert.ok(!row.done(records));
    records.sessionStorage.set("captain-check-shot-" + ["crevice-1", "crevice-2", "abalone"][i], "1");
    assert.deepEqual(rows.map(other => other.done(records)), rows.map(other => other === row));
  }
});

test("제주 3장 촬영과 비교와 노트 닫기는 각각 다른 행동으로 끝난다", () => {
  for (const [label, id, memo] of [
    ["하얀 바위", "white"], ["감태숲", "forest"], ["바위틈", "abalone", 1],
    ["어린 물고기", "young", 2], ["산호", "coral", 3], ["자바리", "grouper", 4],
  ]) {
    const camera = byName(label + " 사진 찍기" + (memo === 1 ? " · 마지막 바위틈 찍기" : ""));
    const prefix = label + (id === "forest" ? " 사진 찍기 · " : " ");
    const compare = byName(prefix + "옛 그림과 비교하기"), note = byName(prefix + "노트 확인하기");
    const shot = makeRecords(camera);
    assert.ok(!camera.done(shot));
    shot.sessionStorage.set("captain-check-shot-" + id, "1");
    assert.ok(camera.done(shot));
    assert.equal(note.order, camera.order + (id === "coral" ? 1 : 2));
    const book = makeRecords(note);
    assert.equal(book.photoCheck?.mode ?? book.forestCheck, "note");
    assert.ok(!note.done(book));
    book.sessionStorage.set("captain-check-" + id + "-note-closed", "1");
    assert.ok(note.done(book));
    if (id === "coral") {
      assert.equal(compare, undefined);
      continue;
    }
    const records = makeRecords(compare, { "home-note-grouper.webp": "data:image/jpeg;base64,AAAA" });
    assert.equal(compare.order, camera.order + 1);
    assert.equal(records.photoCheck?.mode ?? records.forestCheck, "compare");
    if (id === "grouper") assert.ok(records.photoCheck.image);
    assert.ok(!compare.done(records));
    const store = memo ? records.sessionStorage : records.localStorage;
    const key = keys.notebook + (memo ? "-memo-" + memo : "");
    const entry = JSON.parse(store.get(key));
    entry.seen[id] = true;
    store.set(key, JSON.stringify(entry));
    assert.ok(compare.done(records));
    assert.ok(!camera.done(records) && !note.done(records));
  }
});
