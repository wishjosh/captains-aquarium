import test from "node:test";
import assert from "node:assert/strict";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs?v=kid72";
import { needsOpening } from "../site/studies/captain-dive/reef-talk.mjs?v=kid72";
import { bindSettings, clearJourney, journeyKey as key, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid72";

function storage() {
  const data = new Map([
    [key, JSON.stringify({ runs: 1, counts: [1,1,1], tutorial: { opening: true }, target: 2 })],
    [key + "-turn-tip", "1"],
    [key + "-extra", "1"],
    ["old-game", "untouched"],
    ["other-" + key, "not a prefix"],
  ]);
  return {
    get length() { return data.size; },
    key: i => [...data.keys()][i],
    getItem: k => data.get(k) ?? null,
    removeItem: k => data.delete(k),
    setItem: (k, v) => data.set(k, v),
  };
}
const record = store => initialRecord(JSON.parse(store.getItem(key)));

test("처음부터 다시 하면 두 저장소의 도감과 표시가 비고 첫 대화가 돌아온다", () => {
  const host = { localStorage: storage(), sessionStorage: storage() };
  assert.equal(key, "captain-dive-jeju-journey-v1");
  assert(!needsOpening(record(host.localStorage)));
  clearJourney(false, host);
  for (const store of Object.values(host)) {
    assert.deepEqual(record(store), initialRecord(null));
    assert(needsOpening(record(store)));
    assert.equal(store.length, 3);
    assert.equal(store.getItem(journeyResetKey), "1");
    assert.equal(store.getItem("old-game"), "untouched");
    assert.equal(store.getItem("other-" + key), "not a prefix");
  }
});

test("시험판에서 다시 하면 탭 기록만 지우고 실제 저장소는 열지도 않는다", () => {
  const sessionStorage = storage();
  clearJourney(true, { sessionStorage, get localStorage() { assert.fail("tried to read localStorage"); } });
  assert.equal(sessionStorage.length, 3);
  assert.equal(sessionStorage.getItem(journeyResetKey), "1");
  assert(needsOpening(record(sessionStorage)));
});

test("설정에서 처음부터 다시 하기를 눌러도 그만두기에 초점이 가고 취소하면 기록이 유지된다", () => {
  const store = storage(), before = store.getItem(key);
  let focused;
  const elements = new Map();
  const dialog = {
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector(id) {
      if (!elements.has(id)) elements.set(id, { focus() { focused = id; } });
      return elements.get(id);
    },
  };
  const button = {};
  bindSettings(button, dialog, () => clearJourney(true, { sessionStorage: store }));
  button.onclick();
  const main = dialog.querySelector("#settings-menu"), records = dialog.querySelector("#settings-records");
  const warning = dialog.querySelector("#reset-check");
  assert(!main.hidden && records.hidden && warning.hidden);
  dialog.querySelector("#open-records").onclick();
  assert(main.hidden && !records.hidden && warning.hidden);
  dialog.querySelector("#request-reset").onclick();
  assert(dialog.open && records.hidden && !warning.hidden);
  assert.equal(focused, "#cancel-reset");
  dialog.querySelector(focused).onclick();
  assert(dialog.open && !records.hidden && warning.hidden);
  assert.equal(store.getItem(key), before);
  dialog.querySelector("#records-back").onclick();
  assert(!main.hidden && records.hidden);
  assert.equal(focused, "#open-records");
  dialog.querySelector("#close-settings").onclick();
  assert(!dialog.open);
});
