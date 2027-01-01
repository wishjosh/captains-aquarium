import { PLANT_SECONDS, restoreSites } from "./reef-restore-state.mjs?v=kid76";
import { GROWTH_PER_STAGE } from "./reef-nursery-rules.mjs?v=kid76";
import { JOBS, finishJob, jobDone } from "./far-hull-swim.mjs?v=kid76";
import { finCount } from "./far-gate.mjs?v=kid76";
import { forestAfter, guests, planVisit } from "./forest-rules.mjs?v=kid76";
import { randomFrom } from "./urchin-rules.mjs?v=kid76";
import { careKey } from "./care-rules.mjs?v=kid76";
import { notes, route } from "./homecoming-rules.mjs?v=kid76";

const careStepKey = "check-care-step";

// Only the practice record is advanced. The game reads the same chapter save as on a return visit.
export function seedLateStep(options, localStorage) {
  const { late } = options;
  if (!late) return;
  if (late.forest) {
    localStorage.set("check-forest-step", JSON.stringify(late.forest));
    return;
  }
  if (late.care !== undefined) {
    localStorage.set(careStepKey, String(late.care));
    return;
  }
  const record = JSON.parse(localStorage.get(late.key));
  late.prepare(record);
  localStorage.set(late.key, JSON.stringify(record));
}

export function addLateSteps({ defs, over, keys }) {
  // Keep the first link and its notes. Each later row has its own stable link and completion test.
  function split(name, steps) {
    const index = defs.findIndex(item => item.name === name);
    if (index < 0) throw new Error("Missing check item " + name);
    const source = defs[index];
    defs.splice(index, 1, ...steps.map(({ title, late, done }, i) => ({
      ...source, name: i ? title : source.name, title, seed: { ...source.seed, late }, done: done ?? source.done,
    })));
    return source;
  }
  const step = key => (title, prepare, test) => ({
    title, late: { key, prepare }, done: test ? over(key, test) : undefined,
  });
  const restore = step(keys.chapter4), voyage = step(keys.chapter5);
  const nth = ["첫", "두 번째", "세 번째", "네 번째", "다섯 번째"];

  for (const [name, field, action] of [
    ["깃발 꽂을 자리 찾기", "found", "깃발 꽂기"], ["감태 심기", "planted", "감태 심기"],
  ]) {
    split(name, restoreSites.map((_, i) => restore(action + " · " + nth[i] + " 자리", record => {
      if (i) record.departure = record.phase;
      record[field].fill(true, 0, i);
      if (field === "planted") record.work.fill(PLANT_SECONDS, 0, i);
    }, i < restoreSites.length - 1 && (value => value[field].filter(Boolean).length > i))));
  }

  split("어린 감태 기르기", ["물을 살살 젓기", "좌우로 넓게 젓기", "물결 이어 가기"].map((action, i) =>
    restore("어린 감태 · " + action, record => { record.grow = i * GROWTH_PER_STAGE; },
      i < 2 && (value => value.grow >= (i + 1) * GROWTH_PER_STAGE))));

  // Fix the three visits only for inspection. Each visit is still planned by the forest's own rules.
  for (const [visits, label] of [[0, "첫 감태숲"], [1, "첫 물고기가 돌아온 숲"], [12, "무성해진 숲"]]) {
    const plan = planVisit(forestAfter(visits), randomFrom(74));
    const name = "감태숲 돌보기" + (visits ? " · " + label : "");
    split(name, plan.jobs.map((job, i) => {
      const action = job.kind === "s" ? guests.find(g => g.s === job.s).name + " 찍기"
        : job.kind === "m" ? "감태 길이 재기" : job.kind === "c" ? "그물 걷기"
        : i && plan.jobs[i - 1].kind === "p" ? "두 번째 감태 심기" : "어린 감태 심기";
      return {
        title: label + " · " + action, late: { forest: { plan, skip: i } },
        done: over("check-forest-job-" + i, Boolean),
      };
    }));
  }

  const repair = ["폐그물 풀기", "배 뒤쪽 따개비 떼기", "배 앞쪽 따개비 떼기", "걸린 닻 빼기", "추진기 시운전 보기"];
  split("큰 배 고치기", repair.map((action, i) => voyage(action, record => {
    for (const job of JOBS.slice(0, i)) finishJob(record.ship, job);
  }, JOBS[i] && (value => jobDone(value.ship, JOBS[i])))));

  split("바다거북 사진 찍기", ["머리", "앞발", "등딱지"].map((part, i) =>
    voyage("바다거북 " + part + " 찍기", record => { record.turtle.fill(1, 0, i); },
      i < 2 && (value => value.turtle[i] === 1))));
  const dolphin = split("돌고래 사진 찍기", [
    { title: "돌고래 무리 찾기", done: over(keys.chapter5, value => value.found) },
    ...[0, 1, 2].map(i => voyage(nth[i] + " 돌고래 등지느러미 찍기", record => {
      record.found = true;
      record.fins.fill(1, 0, i);
    }, value => finCount(value.fins) > i)),
  ]);
  const radio = defs.findIndex(item => item.name === "등지느러미 이야기");
  defs.splice(radio + 1, 0, {
    ...dolphin, name: "뛰어오른 돌고래 찍기",
    seed: { ...dolphin.seed, fins: true, late: { key: keys.chapter5, prepare(record) { record.finRadio = true; } } },
  });

  for (let day = 1; day <= 4; day++) {
    const name = "돌보기 " + day + "일";
    split(name, ["먹이 주기", "이끼 닦기", "숨을 곳 만들기"].map((action, i) => ({
      title: name + " · " + action, late: { care: i },
      done: i < 2 ? over(careStepKey, count => count > i) : undefined,
    })));
  }

  const home = step(careKey);
  split("다시 여름 · 사진을 놓아요", notes.map(({ id, name }, i) =>
    home("다시 여름 · " + name + " 사진 놓기", record => {
      record.homecoming.matched = notes.slice(0, i).map(note => note.id);
    }, value => value.homecoming.matched.includes(id))));
  split("자바리를 데리고 잠수해요", route.slice(1).map(({ name }, i) =>
    home("자바리와 이동 · " + name, record => { record.homecoming.waypoint = i + 1; },
      i < route.length - 2 && (value => value.homecoming.waypoint > i + 1))));
  split("다시 여름 · 마지막 사진", ["자바리를 보낸 뒤의 대화", "마지막 사진 보기", "노트 표지에서 세계 지도로"].map((name, i) =>
    home("다시 여름 · " + name, record => { record.homecoming.ending = i; },
      i < 2 && (value => value.homecoming.ending > i))));
}
