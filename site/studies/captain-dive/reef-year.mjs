import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid78";
import { chapter5Key, normalizeFar, stage } from "./far-gate.mjs?v=kid78";
import { HORSE_MACKEREL_ID, YELLOWTAIL_ID } from "./reef-species.mjs?v=kid78";
import { careKey, normalizeCare } from "./care-rules.mjs?v=kid78";

export const yearKey = journeyKey + "-year";
export const yearSeasons = Object.freeze([
  { id: "summer", name: "여름", day: 1, note: "여름 바다에서 다섯 장의 이야기를 마쳤어요." },
  { id: "autumn", name: "가을", day: 2, task: "전갱이 떼와 나란히 헤엄치기",
    line: "가을이구나. 전갱이 떼가 왔단다. 곁에서 나란히 헤엄쳐 보렴.",
    note: "전갱이 떼가 선장을 둘러싸고 헤엄쳤어요.", done: "전갱이 떼와 나란히 헤엄쳤어요!" },
  { id: "winter", name: "겨울", day: 3, task: "길목에서 방어 기다리기",
    line: "겨울 바다는 조용하단다. 그래도 방어가 오지. 길목에서 기다려 보렴.",
    note: "길목에 나타난 방어가 선장 곁을 한 바퀴 돌았어요.", done: "길목에서 방어를 만났어요!" },
  { id: "spring", name: "봄", day: 4, task: "멜 떼를 원담에 들여요",
    line: "제주에선 멸치를 멜이라고 한단다. 저 돌담이 원담이야. 멜 떼 뒤로 돌아가 원담 쪽으로 살살 몰아 보렴.",
    note: "멜 떼가 돌담 안으로 들어왔어요.", done: "멜 떼가 원담에 들어갔어요!" },
  { id: "homecoming", name: "다시 여름",
    line: "다시 여름이구나. 우리 노트를 펴 보자. 그 녀석들도 보내 줄 때가 됐지." },
]);
const seas = yearSeasons.slice(0, 4);
export const yearSeason = id => yearSeasons.find(season => season.id === id);
export const summerLines = [
  ["grandpa", "여름이 저물어 가는구나. 철이 바뀌면 바다의 주인공도 바뀐단다."],
  ["doctor", "어린 자바리 세 마리를 부탁해요. 튼튼해지면 바다로 보내 줘요."],
];
export const reunionLine = "바다로 보낸 자바리들, 잘 지내는지 바위틈에 가 보렴.";
export const isYearPhoto = text => typeof text === "string" && text.length <= 220000 &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(text);

export function normalizeYear(value) {
  const sea = {}, heard = {};
  for (const { id } of seas) {
    const entry = value?.sea?.[id];
    if (entry?.done === true) sea[id] = { done: true, ...(isYearPhoto(entry.photo) ? { photo: entry.photo } : {}) };
  }
  for (const { id } of yearSeasons) if (value?.heard?.[id] === true) heard[id] = true;
  if (value?.heard?.reunion === true) heard.reunion = true;
  return { sea, heard, selected: yearSeason(value?.selected)?.id ?? null,
    ...(value?.reunionDived === true ? { reunionDived: true } : {}) };
}

export const seasonAddress = (id, trial = false) => id === "homecoming"
  ? "homecoming.html" + (trial ? "?try=1" : "")
  : "reef.html?season=" + id + (trial ? "&seasonTrial=1" : "");

export function yearProgress(farDone, value, careValue, picked) {
  const year = normalizeYear(value), care = normalizeCare(careValue);
  const finished = farDone && care.released === true && care.homecoming?.finished === true;
  if (finished) {
    const selected = seas.find(({ id }) => id === picked)?.id ??
      (year.heard.reunion && seas.some(({ id }) => id === year.selected) ? year.selected : "summer");
    return { finished, open: yearSeasons.map(({ id }) => id), frontier: null, selected,
      next: { kind: "dive", id: selected, label: "잠수 시작", href: seasonAddress(selected) } };
  }
  const open = [];
  let frontier = null;
  if (farDone) {
    for (const season of yearSeasons) {
      open.push(season.id);
      frontier = season;
      if (!season.day || !(season.day === 1 || year.sea[season.id]?.done) || !care.cared[season.day - 1]) break;
    }
  }
  const selected = yearSeason(open.includes(picked) ? picked : open.includes(year.selected) ? year.selected : frontier?.id);
  const current = selected?.day && (!(selected.day === 1 || year.sea[selected.id]?.done) || !care.cared[selected.day - 1])
    ? selected : frontier;
  let next = null;
  if (current) {
    if (!current.day) next = { kind: "homecoming", id: current.id, label: care.released ? "노트 마저 펴기" : "자바리 바다로 보내기", href: seasonAddress(current.id) };
    else if (current.day > 1 && !year.sea[current.id]?.done) next = {
      kind: "dive", id: current.id, label: current.name + " 바다로 잠수", href: seasonAddress(current.id),
    };
    else next = { kind: "care", id: current.id, label: "어린 자바리 돌보기", href: "care.html?day=" + current.day };
  }
  return { open, frontier: frontier?.id ?? null, selected: selected?.id ?? "summer", next };
}

export function readYearRecords(store) {
  const text = key => {
    try { return store.getItem(key); } catch { return null; }
  };
  const get = key => {
    try { return JSON.parse(text(key)); } catch { return null; }
  };
  const dolphin = text(chapter5Key + "-dolphin");
  return {
    year: normalizeYear(get(yearKey)), care: normalizeCare(get(careKey)),
    farDone: normalizeFar(get(chapter5Key)).stage === stage.done,
    summerPhoto: isYearPhoto(dolphin) ? dolphin : null,
  };
}

export function yearStore(storage) {
  let memory = normalizeYear(null), generation, fault = false;
  function read() {
    try {
      const store = storage(), live = journeyGeneration(store);
      generation ??= { mark: live };
      if (!fault && generation.mark === live) memory = normalizeYear(JSON.parse(store.getItem(yearKey)));
    } catch { /* This page can continue while storage is unavailable. */ }
    return memory;
  }
  read();
  return {
    read,
    update(change) {
      const latest = read();
      memory = normalizeYear(change(latest));
      try {
        const store = storage();
        if (generation && generation.mark === journeyGeneration(store)) {
          store.setItem(yearKey, JSON.stringify(memory));
          rememberGame(store);
        }
      } catch { fault = true; }
      return memory;
    },
  };
}

export function seasonVisit(query, records) {
  const request = yearSeason(query.get("season"));
  const progress = yearProgress(records.farDone, records.year, records.care, request?.id);
  const trial = query.get("seasonTrial") === "1" || (!!request && !progress.open.includes(request.id));
  const ordinary = [...query.keys()].every(key => ["season", "deck", "target"].includes(key));
  return {
    trial,
    ordinary,
    progress,
    id: request?.id === "homecoming" ? "summer" : request?.id ?? (ordinary ? progress.selected : "summer"),
  };
}

export function openedCareDay(records, requested) {
  const { open, selected } = yearProgress(records.farDone, records.year, records.care);
  if (!open.length) return null;
  const day = Number(requested), last = Math.min(4, open.length);
  return Number.isInteger(day) && day >= 1 && day <= last ? day : Math.min(last, open.indexOf(selected) + 1);
}

export function careExhibit(records) {
  const { care, year } = records;
  if (!records.farDone || (!year.heard.summer && !care.cared.some(Boolean) && !care.released)) return null;
  const progress = yearProgress(true, year, care);
  const day = Math.min(4, progress.open.length);
  const grown = care.cared.filter(Boolean).length;
  return {
    day, grown, released: !!care.released,
    season: care.released ? "다시 여름" : yearSeasons[day - 1].name,
    title: care.released ? "바다로 간 자바리" : "어린 자바리",
    status: care.released ? "세 마리가 바다로 갔어요" :
      ["처음 만나요", "첫 돌봄을 마쳤어요", "조금 자랐어요", "많이 자랐어요", "바다로 갈 준비가 됐어요"][grown],
  };
}

export function withYearCollection(record, year) {
  const slots = [
    [HORSE_MACKEREL_ID, year?.sea?.autumn?.done],
    [YELLOWTAIL_ID, year?.sea?.winter?.done],
  ].filter(([id, done]) => done && !record.counts[id]);
  if (!slots.length) return record;
  const counts = [...record.counts];
  for (const [id] of slots) counts[id] = 1;
  return { ...record, counts };
}

export function yearPages(records) {
  const { open } = yearProgress(records.farDone, records.year, records.care);
  return seas.map(({ id, name, note }) => ({
    id, name,
    note: (id === "summer" ? records.farDone : open.includes(id) && records.year.sea[id]?.done) ? note : "",
    photo: id === "summer" && records.farDone ? (records.summerPhoto ?? "home-note-young.webp?v=kid78") : open.includes(id) ? records.year.sea[id]?.photo : null,
  }));
}
