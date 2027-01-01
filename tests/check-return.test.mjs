import assert from "node:assert/strict";
import test from "node:test";
import { byName, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid76";
import { returnChoices } from "../site/studies/captain-dive/check-return.mjs?v=kid76";
import { journeyResetKey, rememberGame, lastGame } from "../site/studies/captain-dive/reef-settings.mjs?v=kid76";
import { marianaKey } from "../site/studies/captain-dive/mariana-record.mjs?v=kid76";
import { ningalooKey } from "../site/studies/captain-dive/ningaloo-rules.mjs?v=kid76";

function player(...names) {
  const data = new Map(names.flatMap(name => [...makeRecords(byName(name)).localStorage]));
  return { localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } };
}
const pages = host => returnChoices(host).map(choice => choice.page);

test("return to the opening without a readable save, and to the saved chapter otherwise", () => {
  assert.deepEqual(pages({ get localStorage() { throw Error(); } }), ["reef.html"]);
  assert.deepEqual(pages(player()), ["reef.html"]);
  for (const [name, page] of [
    ["감태숲 너머", "reef.html?deck=1"], ["포구의 큰 배", "far.html"], ["돌보기 1일", "care.html?day=1"],
    ["겨울 · 방어 기다리기", "reef.html?season=winter"], ["자바리 바다로 돌려보내기", "homecoming.html"],
    ["물에 잠긴 돌담", "yaeyama.html"], ["해골 판다 멍게 찾기", "yaeyama.html?sea=kume"],
    ["큰 놀래기 세기", "palau.html"], ["마리아나 해구 · 빛이 사라지는 곳", "mariana.html"],
    ["거북 자국 읽기", "ningaloo.html"],
  ]) assert.deepEqual(pages(player(name)), [page], name);
});

test("choose between old parallel saves until a real game saves, never follow a practice or stale hint", () => {
  const host = player("마리아나 해구 · 빛이 사라지는 곳", "거북 자국 읽기");
  const store = host.localStorage;
  const both = ["mariana.html", "ningaloo.html"];
  assert.deepEqual(pages(host), both);
  rememberGame(store, marianaKey, host);
  rememberGame(store, ningalooKey, { ...host, captainPractice: true });
  rememberGame(store, ningalooKey, { sessionStorage: store, get localStorage() { assert.fail(); } });
  assert.deepEqual(pages(host), ["mariana.html"]);
  rememberGame(store, ningalooKey, host);
  assert.deepEqual(pages(host), ["ningaloo.html"]);
  store.setItem(journeyResetKey, "1");
  assert.equal(lastGame(store), null);
  assert.deepEqual(pages(host), both);
  rememberGame(store, "https://invalid.example", host);
  assert.deepEqual(pages(host), both);
  store.setItem(ningalooKey, "{");
  assert.deepEqual(pages(host), ["mariana.html"]);
});
