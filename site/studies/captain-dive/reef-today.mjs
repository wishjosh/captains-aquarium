// Today's sea: one small request from grandpa a day, for a captain whose story is told.
// The rules only: which request comes, what is kept, when a press takes the picture.
// Plain values in and out; the page is in reef-today-view.mjs.
import { journeyKey, journeyGeneration } from "./reef-settings.mjs?v=kid46";
import { reefSpecies as species, LIONFISH_ID, storyCollected, asObject } from "./reef-species.mjs?v=kid46";
import { LION, lionfishResidents, lionfishClear } from "./reef-lionfish.mjs?v=kid46";
import { phase } from "./reef-restore-state.mjs?v=kid46";
import { HIDE } from "./reef-motion.mjs?v=kid46";
import { routeDepth, rocks, bottom } from "./reef-sea.mjs?v=kid46";

export const todayKey = journeyKey + "-today";
export const GROUPER = 8, PUFFER = 1;
// One page for each subject, so the notebook never holds more than these pictures.
export const RIDDLES = 5;
export const subjects = Object.freeze(["lionfish", "grouper", ...Array.from({ length: RIDDLES }, (_, n) => "riddle-" + n)]);
export const MAX_PHOTOS = subjects.length;
export const todayPhotoKey = subject => todayKey + "-photo-" + subject;
export const ORDER = Object.freeze(["lionfish", "grouper", "riddle"]);

// ---- The day ----
// The phone's own date. Every reader of "today" goes through here, so a test can hand in its own.
const two = n => String(n).padStart(2, "0");
export const dayOf = (now = new Date()) => `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
const isDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value);
export function dayWords(day) {
  if (!isDay(day)) return "";
  const [, month, date] = day.split("-").map(Number);
  return month + "월 " + date + "일";
}

// ---- The riddles ----
// Grandpa does not say the name. Every clue is a sentence the notebook already holds for that fish
// (reef-species.mjs: `memo` is grandpa's own note, `trait` the page of the animal); `from` names it.
// Each first clue fits one species only; `more` comes after two wrong pictures.
export const riddles = Object.freeze([
  { s: PUFFER, clue: "가시가 있고, 놀라면 몸을 둥글게 부풀리는 녀석", again: "몸을 둥글게 부풀리는 녀석을 찾아 다오.",
    more: "큰 바위 틈에 산단다.", from: ["memo", "why", "memo"] },
  { s: 3, clue: "검은 세로 띠가 일곱 줄인 녀석", again: "검은 띠가 일곱 줄인 녀석을 찾아 다오.",
    more: "섬 바위턱에 산단다.", from: ["memo", "memo", "memo"] },
  { s: 5, clue: "작고 파란데 꼬리만 노란 녀석", again: "꼬리만 노란 녀석을 찾아 다오.",
    more: "자갈과 돌 가장자리에 산단다.", from: ["memo", "memo", "memo"] },
  { s: 10, clue: "걷는 것처럼 바닥을 짚고 다니는 녀석", again: "바닥을 짚고 다니는 녀석을 찾아 다오.",
    more: "깊은 모래 바닥에 산단다.", from: ["memo", "memo", "memo"] },
  { s: 11, clue: "작지만 상어인 녀석", again: "작은 상어를 찾아 다오.",
    more: "깊은 바위 둘레를 천천히 돈단다.", from: ["memo", "memo", "memo"] },
]);

// ---- Words ----
export const todayWords = {
  title: "오늘의 바다", door: "오늘의 바다", more: "오늘의 바다 · 하나 더", resume: "오늘의 바다 · 다시 듣기", fresh: "새로",
  hear: "오늘의 바다 듣기",
  why: "할아버지의 오늘 부탁이에요.", next: "노트의 ‘오늘의 바다’에 사진이 붙어요.",
  lines: {
    lionfish: "쏠배감펭 지느러미 찍기", grouper: "굴 속 자바리 얼굴 찍기", riddle: "수수께끼 물고기 찍기",
  },
  tips: {
    lionfish: "빠르게 다가가 놀라게 하고, 멈춰서 찰칵 찍어요.",
    grouper: "굴에서 떨어져 가만히 기다리다가, 얼굴을 내밀면 찰칵 찍어요.",
    riddle: "누구인지 맞혀서 찾아가, 곁에 멈춰 찰칵 찍어요.",
  },
  // What the line under the strip says while the camera is up or nearly so.
  lion: { far: "멀리서 빠르게 다가가요.", calm: "지느러미를 접고 있어요. 멀리서 빠르게 다가가요.", stop: "멈추면 사진기를 들어요.",
    open: "활짝 폈어요! 지금 찰칵!", half: "반쯤 폈어요. 더 멀리서 빠르게 다가가요.", folded: "지느러미를 접었어요. 물러났다가 다시 다가가요.",
    hide: "너무 가까워요. 바위 그늘로 숨었어요.", back: "조금 물러나서 기다려요." },
  den: { far: "굴 앞에서 조금 떨어져 멈춰요.", close: "너무 가까워요. 조금 물러나요.", still: "멈춰서 가만히 기다려요.", wait: "가만히 기다려요…",
    out: "얼굴을 내밀었어요! 지금 찰칵!", nose: "코만 내밀었어요. 조금 더 기다려요.", early: "아직 굴 속에 있어요. 다시 기다려요.",
    gone: "굴로 들어갔어요. 다시 기다려요." },
  riddle: { stop: "곁에 멈추면 사진기를 들어요.", aim: "이 물고기일까요? 찰칵!" },
  pasted: "노트의 ‘오늘의 바다’에 붙였어요.",
  swap: { ask: "새 사진으로 바꿔 붙일까요?", old: "붙여 둔 사진", fresh: "새 사진", yes: "새 사진으로", no: "그대로 두기", kept: "붙여 둔 사진을 그대로 뒀어요." },
  empty: "아직 붙인 사진이 없어요.",
  mystery: "?",
};
// A name that ends in a closed syllable takes 이란다, an open one 란다.
const endsClosed = word => { const code = word.charCodeAt(word.length - 1) - 0xac00; return code >= 0 && code <= 11171 && code % 28 !== 0; };
// What grandpa says over the radio: the request, and one glad line when the picture is in.
export const todayTalk = {
  lionfish: [
    ["right", "smile", "꼬마 선장, 오늘의 바다 부탁이다. 쏠배감펭이 지느러미를 활짝 편 모습을 찍어 다오."],
    ["left", "curious", "언제 활짝 펴요?"],
    ["right", "smile", "놀라면 편단다. 빠르게 다가갔다가, 멈춰서 찰칵 찍으렴."],
  ],
  grouper: [
    ["right", "smile", "꼬마 선장, 오늘의 바다 부탁이다. 자바리가 굴에서 내다보는 얼굴을 보고 싶구나."],
    ["left", "curious", "굴 앞에 가면 나와요?"],
    ["right", "smile", "너무 가까우면 나오지 않는단다. 조금 떨어져서 가만히 기다려 보렴."],
  ],
  riddle: riddle => [
    ["right", "smile", "꼬마 선장, 오늘은 이름을 안 알려 주마. " + riddle.clue + "을 찍어 다오."],
    ["left", "smile", "누구인지 알 것 같아요! 찾아볼게요."],
  ],
};
export const todayGlad = {
  lionfish: "지느러미가 부채 같구나. 잘 찍었다!",
  grouper: "허허, 굴에서 내다보는 얼굴이구나. 잘 기다렸다!",
  riddle: name => "맞았다, " + name + (endsClosed(name) ? "이란다" : "란다") + ". 잘 찾았구나!",
  half: "조금만 더 펴지면 좋겠구나.",
  wrong: (riddle, wrong) => "그 녀석도 멋지구나. " + riddle.again + (wrong >= 2 ? " " + riddle.more : ""),
};
export const captionOf = subject => subject === "lionfish" ? "지느러미를 활짝 편 쏠배감펭"
  : subject === "grouper" ? "굴에서 내다보는 자바리"
    : species[riddles[riddleOf(subject)]?.s]?.name ?? "";
export const riddleOf = subject => subject?.startsWith("riddle-") ? Number(subject.slice(7)) : -1;
export const kindOf = subject => subject?.startsWith("riddle-") ? "riddle" : subject;
// The species a request is about.
export const fishOf = subject => subject === "lionfish" ? LIONFISH_ID : subject === "grouper" ? GROUPER : riddles[riddleOf(subject)]?.s ?? null;

// ---- What is kept ----
// `open`: the request in hand. It stays until it is done, whatever the date becomes.
//   heard: grandpa has said it. away: put aside with the strip's ×. misses: presses that came too soon or too late.
//   wrong: other fish photographed for a riddle. turn: which place and which timing this time.
// `day`: the date the request in hand was given. `doneDay`: the date whose request is done.
// `count`: requests done so far. `pages`: one for each subject photographed, newest last.
const whole = value => Number.isInteger(value) && value >= 0;
export function normalizeToday(value) {
  const open = value?.open, known = subjects.includes(open?.subject);
  const pages = [];
  for (const page of Array.isArray(value?.pages) ? value.pages : []) {
    if (!subjects.includes(page?.subject) || !isDay(page.day) || pages.some(p => p.subject === page.subject)) continue;
    pages.push({ subject: page.subject, day: page.day, times: whole(page.times) && page.times > 0 ? Math.min(page.times, 999) : 1 });
  }
  return {
    day: isDay(value?.day) ? value.day : null,
    doneDay: isDay(value?.doneDay) ? value.doneDay : null,
    count: whole(value?.count) ? Math.min(value.count, 99999) : 0,
    open: known ? { subject: open.subject, heard: open.heard === true, away: open.away === true,
      misses: whole(open.misses) ? Math.min(open.misses, 99) : 0, wrong: whole(open.wrong) ? Math.min(open.wrong, 99) : 0,
      turn: whole(open.turn) ? open.turn % 1000 : 0 } : null,
    pages,
  };
}
// Kept beside the journey record, under a key and picture keys of its own. Nothing is written until
// a request is heard, so a record that never had one stays as it was.
export function todayStore(storage) {
  let generation, memory = normalizeToday(null);
  const belongs = store => {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  };
  return {
    read() {
      try {
        const store = storage();
        if (belongs(store)) memory = normalizeToday(JSON.parse(store.getItem(todayKey)));
      } catch { /* Keep this page's value. */ }
      return structuredClone(memory);
    },
    save(value) {
      memory = normalizeToday(value);
      try {
        const store = storage();
        if (belongs(store)) store.setItem(todayKey, JSON.stringify(memory));
      } catch { /* The request still lasts for this page. */ }
      return structuredClone(memory);
    },
    // With `value` the picture is written and true comes back if it was kept; without, it is read.
    photo(subject, value) {
      if (!subjects.includes(subject)) return null;
      try {
        const store = storage();
        if (value === undefined) return store.getItem(todayPhotoKey(subject));
        if (!belongs(store)) return false;
        store.setItem(todayPhotoKey(subject), value);
        return store.getItem(todayPhotoKey(subject)) === value;
      } catch { return value === undefined ? null : false; }
    },
  };
}

// ---- Which request ----
// Requests are for a captain who has finished the work of chapters three and four, and only about
// fish already brought home. `s`: the journey record, the notebook of chapter three, chapter four's record.
export function todayOpen(s = {}) {
  return storyCollected(s.record?.counts) && s.note?.ending === 4 && (s.restore?.phase ?? 0) >= phase.done;
}
const met = (record, id) => record?.counts?.[id] > 0;
export const canAsk = (record, subject) => met(record, fishOf(subject));
// The request that follows `count` finished ones: the three kinds in turn, each riddle once round.
export function nextSubject(count, record) {
  for (let k = 0; k < ORDER.length; k++) {
    const turn = count + k, kind = ORDER[turn % ORDER.length];
    const subject = kind === "riddle" ? "riddle-" + Math.floor(turn / ORDER.length) % RIDDLES : kind;
    if (canAsk(record, subject)) return subject;
  }
  // The riddle of this round is about a fish not met yet: any other riddle will do.
  for (let n = 0; n < RIDDLES; n++) if (canAsk(record, "riddle-" + n)) return "riddle-" + n;
  return null;
}
// What the deck offers: "resume" a request in hand, a "new" one for a day that has none, or one "more".
export function offer(state, day, record) {
  if (state.open) return canAsk(record, state.open.subject) ? { kind: "resume", subject: state.open.subject, heard: state.open.heard } : null;
  const subject = nextSubject(state.count, record);
  if (!subject) return null;
  return { kind: state.doneDay === day ? "more" : "new", subject };
}
// Grandpa has said it. `turn` changes the place and the timing from one telling to the next.
export function hear(state, day, record) {
  const next = structuredClone(state), given = offer(state, day, record);
  if (!given) return next;
  if (next.open) Object.assign(next.open, { heard: true, away: false });
  else {
    next.open = { subject: given.subject, heard: true, away: false, misses: 0, wrong: 0, turn: state.count };
    next.day = day;
  }
  return next;
}
export const putAway = state => state.open ? { ...state, open: { ...state.open, away: true } } : state;
export const missed = state => state.open ? { ...state, open: { ...state.open, misses: Math.min(99, state.open.misses + 1) } } : state;
export const guessedWrong = state => state.open ? { ...state, open: { ...state.open, wrong: Math.min(99, state.open.wrong + 1) } } : state;
// The picture is in and the request is done. `kept`: the page already had a picture and the captain
// kept that one, so the page keeps its date too.
export function finish(state, day, kept = false) {
  if (!state.open) return state;
  const subject = state.open.subject, old = state.pages.find(p => p.subject === subject);
  const pages = [...state.pages.filter(p => p.subject !== subject), { subject, day: kept && old ? old.day : day, times: (old?.times ?? 0) + 1 }];
  return { ...state, open: null, doneDay: day, count: state.count + 1, pages };
}
// The request the dive works on now, or null: heard, not put aside.
export const working = state => state.open?.heard && !state.open.away ? state.open : null;

// What the task strip is given (reef-guide.mjs makes the item): to hear a request, or to do it.
export function todayGuide(state, day, s) {
  if (!todayOpen(s)) return null;
  const now = working(state);
  if (now) {
    const kind = kindOf(now.subject), riddle = riddles[riddleOf(now.subject)];
    return { subject: now.subject, kind, line: todayWords.lines[kind], fish: kind === "riddle" ? null : fishOf(now.subject),
      why: todayWords.why, next: todayWords.next, tip: todayWords.tips[kind],
      memo: riddle ? riddle.clue + (now.wrong >= 2 ? " · " + riddle.more : "") : null };
  }
  const given = offer(state, day, s.record);
  return given && given.kind === "new" ? { hear: true, line: todayWords.hear } : null;
}

// ---- The lionfish: fans wide open ----
// While grandpa waits for this picture the fish is not collected; it plays to the captain instead.
// Its fans open as far as the captain's approach earns: every metre swum toward it inside `seen`
// counts whole at a full push of the stick (`fast`) and for `part` at a gentle one, and `full` metres
// open them all the way. A gentle hand that keeps missing is met part of the way: every miss makes a
// gentle metre worth `kinder` more, up to `kindest`. They stay as they are while he swims and for `hold` seconds once he has
// stopped (longer after every miss, up to `most`), then fold. Nearer than `tight` it backs into the
// shade of its rock, folded, and comes out again `hide` seconds after he has drawn off.
// A press takes the picture with the fans `wide` open. Half open costs nothing: grandpa says why.
export const LION_SHOW = Object.freeze({
  seen: 7, tight: 1.7, full: 2.2, fast: .75, slow: .35, part: .3, kinder: .09, kindest: .7,
  open: .3, fold: 1.1, hold: 2.2, more: .8, most: 5,
  wide: .85, half: .4,
  shade: 1.7, hide: 2.4, back: 1.2, clear: .9, turn: 1.9, front: .45, drift: .9,
  near: 5.2, leave: 6.4, stand: [3.05, 3.3], frame: 2.4,
});
export const lionGentle = (misses = 0) => Math.min(LION_SHOW.kindest, LION_SHOW.part + LION_SHOW.kinder * Math.max(0, misses));
export const lionHold = (misses = 0) => Math.min(LION_SHOW.most, LION_SHOW.hold + LION_SHOW.more * Math.max(0, misses));
// Where the fish waits, from one telling to the next: before the dark boulder or out on the open bed,
// each in two spots. All are bare ground beside the two fish's own places (a test keeps them clear).
const [first, second] = lionfishResidents;
export const lionPlaces = Object.freeze([
  { x: first.x, z: first.z, heading: first.heading, of: 0 },
  { x: second.x, z: second.z, heading: second.heading, of: 1 },
  { x: first.x - 2.5, z: first.z + 1, heading: -first.heading, of: 0 },
  { x: second.x - 1.5, z: second.z + 2.5, heading: -second.heading, of: 1 },
]);
export const lionPlace = turn => lionPlaces[turn % lionPlaces.length];
// The shade it backs into: toward the nearest rock, as far as the water stays clear.
export function lionShade(place) {
  const [rx, rz] = rocks.reduce((best, rock) => Math.hypot(rock[0] - place.x, rock[1] - place.z) < Math.hypot(best[0] - place.x, best[1] - place.z) ? rock : best);
  const gap = Math.hypot(rx - place.x, rz - place.z) || 1, ux = (rx - place.x) / gap, uz = (rz - place.z) / gap;
  let far = 0;
  while (far + .1 <= LION_SHOW.shade && lionfishClear(place.x + ux * (far + .1), place.z + uz * (far + .1))) far += .1;
  return { x: place.x + ux * far, z: place.z + uz * far };
}
const ease = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// mode: "rest" at its place, "show" with the fans opening or open, "hide" in the shade, "back" on its way out.
// `earned`: how far the fans are to open, 0 to 1. `amount`: how far they are open now.
// `shows`: times they opened at least half and folded again before a captain who had stopped to watch.
export function newShow(turn = 0, from = null) {
  const place = lionPlace(turn), shade = lionShade(place);
  return { place, shade, x: from?.x ?? place.x, z: from?.z ?? place.z, heading: from?.heading ?? place.heading,
    mode: "rest", age: 0, run: 0, earned: 0, amount: 0, held: 0, last: Infinity, shows: 0, shown: false, clock: 0, moving: 0, turn: 0 };
}
// `captain`: { x, z, pace, settled } in the same water, or null. `pace` is the share of full thrust
// the stick asks for; `settled` false while he is being moved to where he takes the picture from.
export function stepShow(show, captain, dt, misses = 0) {
  const s = { ...show, clock: show.clock + dt, age: show.age + dt };
  const d = captain ? Math.hypot(captain.x - s.x, captain.z - s.z) : Infinity;
  const closing = Number.isFinite(s.last) && d < s.last ? s.last - d : 0;
  s.last = d;
  const pace = captain?.pace ?? 0;
  let goal = s.place, speed = LION_SHOW.drift, face = s.place.heading;
  // Folded before a captain who stood and watched, the show is one he missed; swum past, it is not.
  const fold = watched => { if (s.shown && watched) s.shows++; Object.assign(s, { earned: 0, run: 0, held: 0, shown: false }); };
  if (s.mode === "hide") {
    goal = s.shade;
    speed = LION_SHOW.back;
    s.earned = s.run = 0;
    if (d < LION_SHOW.tight + LION_SHOW.clear) s.age = 0;
    else if (s.age >= LION_SHOW.hide) Object.assign(s, { mode: "back", age: 0 });
  } else if (s.mode === "back") {
    if (d < LION_SHOW.tight) Object.assign(s, { mode: "hide", age: 0 });
    else if (Math.hypot(s.x - s.place.x, s.z - s.place.z) < .05) Object.assign(s, { mode: "rest", age: 0 });
  } else if (d < LION_SHOW.tight) {
    s.shown = false;
    Object.assign(s, { mode: "hide", age: 0, earned: 0, run: 0, held: 0 });
  } else if (d < LION_SHOW.seen) {
    const worth = pace >= LION_SHOW.fast ? 1 : pace >= LION_SHOW.slow ? lionGentle(misses) : 0;
    s.run = Math.min(LION_SHOW.full, s.run + closing * worth);
    s.earned = Math.max(s.earned, s.run / LION_SHOW.full);
    s.held = pace > 0 || captain.settled === false ? 0 : s.held + dt;
    if (s.earned > 0 && s.held >= lionHold(misses)) fold(true);
    // Open, it turns its face to the shore side and to the captain.
    if (s.earned > .2) face = Math.max(-LION_SHOW.front, Math.min(LION_SHOW.front, Math.atan2(captain.x - s.x, captain.z - s.z)));
  } else if (s.earned > 0) fold(false);
  if (s.mode === "rest" || s.mode === "show") s.mode = s.earned > 0 || s.amount > .02 ? "show" : "rest";
  s.amount = Math.max(0, Math.min(1, s.amount < s.earned ? Math.min(s.earned, s.amount + dt / LION_SHOW.open)
    : Math.max(s.earned, s.amount - dt / (s.mode === "hide" ? LION_SHOW.open : LION_SHOW.fold))));
  if (s.amount >= LION_SHOW.half) s.shown = s.mode === "show";
  const gx = goal.x - s.x, gz = goal.z - s.z, gap = Math.hypot(gx, gz), step = Math.min(gap, speed * dt);
  if (gap > 1e-4) { s.x += gx / gap * step; s.z += gz / gap * step; }
  s.moving += (Math.min(1, step / dt / LION_SHOW.back) - s.moving) * Math.min(1, dt * 5);
  const swing = turnTo(s.heading, face);
  s.heading += Math.sign(swing) * Math.min(Math.abs(swing), LION_SHOW.turn * dt);
  s.turn += (Math.max(-1, Math.min(1, swing * 1.4)) - s.turn) * Math.min(1, dt * 6);
  return s;
}
// What a press takes: "hit" wide open, "half" not open enough yet, "folded" otherwise.
export const showShot = amount => amount >= LION_SHOW.wide ? "hit" : amount >= LION_SHOW.half ? "half" : "folded";
// What the fish's own record is given so that it is drawn as the show has it (reef-lionfish.mjs:
// lionfishSpread and lionfishLean read `alarm`): its fans between their resting width and full.
export function showDrawn(show) {
  const deep = show.mode === "hide" ? .22 * ease(show.age / .6) : 0;
  return { clock: show.clock, alarm: show.amount, fill: 0, turn: show.turn, moving: show.moving, startled: false, hold: 0, caught: false,
    position: { x: show.x, z: show.z, y: bottom(show.x, show.z) + LION.hover + .07 * Math.sin(show.clock * .9) - deep, heading: show.heading } };
}

// ---- The grouper: a face at the mouth of its den ----
// The grouper is in its den. The captain waits, still, between `close` and `far` from the mouth; after
// a wait the face comes out for `peek` seconds and goes in again. Coming nearer than `close` or
// swimming sends it in at once. Every other telling it first shows only its nose (`tease`), which is
// too soon for the picture. The wait, the side of the mouth and the tease change from one telling to
// the next; every face that went in unphotographed makes the next one stay `more` longer, up to `most`.
export const DEN_SHOT = Object.freeze({ close: 3.6, far: 8.5, waits: Object.freeze([3.2, 4.6, 2.6, 5.4]), again: 2.4,
  peek: 1.6, more: .5, most: 3.6, out: .45, back: .35, shown: .7, nose: .38, tease: .8, frame: 2.8, sides: Object.freeze([0, -.42, .42]) });
export const denMouth = Object.freeze({ x: HIDE.x, z: HIDE.z });
export const denWait = (turn, peeks = 0) => peeks ? DEN_SHOT.again + .6 * ((turn + peeks) % 3) : DEN_SHOT.waits[turn % DEN_SHOT.waits.length];
export const denPeek = (misses = 0) => Math.min(DEN_SHOT.most, DEN_SHOT.peek + DEN_SHOT.more * Math.max(0, misses));
export const denTeases = turn => turn % 2 === 1;
// mode: "in" the den, "nose" only, "out" with its whole face. `out` runs 0 (inside) to 1 (the face at the mouth).
// `peeks`: faces shown so far. `lost`: faces that went in unphotographed. `teased`: the nose has been shown.
export const newDen = () => ({ mode: "in", age: 0, out: 0, peeks: 0, lost: 0, teased: false, heard: false });
// `distance`: the captain from the mouth, or Infinity when he is not there. `still`: he is not swimming.
export function stepDen(den, distance, still, dt, turn = 0, misses = 0) {
  const next = { ...den, age: den.age + dt };
  const waiting = still && distance >= DEN_SHOT.close && distance <= DEN_SHOT.far;
  // Startled it goes in at once.
  const scared = distance < DEN_SHOT.close || (!still && distance <= DEN_SHOT.far);
  if (next.mode === "in") {
    next.out = Math.max(0, next.out - dt / DEN_SHOT.back);
    if (!waiting) next.age = 0;
    else if (next.age >= denWait(turn, next.peeks + (next.teased ? 1 : 0))) {
      Object.assign(next, { mode: denTeases(turn) && !next.teased ? "nose" : "out", age: 0, teased: true, heard: false });
    }
  } else if (next.mode === "nose") {
    next.out = Math.min(DEN_SHOT.nose, next.out + dt / DEN_SHOT.out);
    if (scared || next.age >= DEN_SHOT.tease) Object.assign(next, { mode: "in", age: 0 });
  } else {
    next.out = Math.min(1, next.out + dt / DEN_SHOT.out);
    if (scared || next.age >= DEN_SHOT.out + denPeek(misses)) {
      Object.assign(next, { mode: "in", age: 0, peeks: next.peeks + 1, lost: next.lost + (scared ? 0 : 1) });
    }
  }
  return next;
}
export const denShot = den => den.out >= DEN_SHOT.shown ? "hit" : den.mode === "nose" ? "nose" : "early";
// A press that came too soon is heard in the den: the wait begins again, and a nose goes back in. Only the
// first press of a wait costs anything, and a face already on its way out keeps coming, so a small hand
// that keeps pressing still sees it.
export const denHeard = den => den.mode === "out" || den.mode === "in" && den.heard ? den : { ...den, mode: "in", age: 0, heard: true };
// Where the fish is drawn: under the roof, or its face at the mouth, on the side this telling has.
// The same places the grouper's own hiding and looking out use (reef-grouper.mjs).
export function denFace(out, clock = 0, turn = 0) {
  const side = DEN_SHOT.sides[turn % DEN_SHOT.sides.length], u = Math.max(0, Math.min(1, out));
  return {
    x: HIDE.x + side * u + .1 * u * Math.sin(clock * 1.7), z: HIDE.z - .42 + .62 * u,
    y: -routeDepth(HIDE.z + 1.3, HIDE.x) + .52 - .65 + .2 * u, heading: .5 * side * u + .18 * u * Math.sin(clock * 1.3),
  };
}

// ---- The riddle ----
// The frame goes to the fish the captain is turned to: the one nearest the water `ahead` of him, within `near`.
export const RIDDLE_SHOT = Object.freeze({ near: 4.6, leave: 5.6, frame: 2.4, ahead: 2.2 });
// Where the picture is taken from, best first: past either cheek, then flatter, then nearly head on
// (sides as in reef-world.mjs: 0 looks north from the south; a fish at heading 0 faces north and
// turns west as its heading grows, the way its model is drawn).
export const faceSides = heading => [.95, -.95, 1.35, -1.35, .5, -.5].map(aside => Math.PI + heading + aside);
export const riddleShot = (subject, s) => riddles[riddleOf(subject)]?.s === s ? "hit" : "other";
// Until its picture is taken the answer wears no name in the sea.
export const tagFor = (state, s) => {
  const now = working(state);
  return now && riddleOf(now.subject) >= 0 && fishOf(now.subject) === s ? todayWords.mystery : null;
};
export const doneLine = subject => asObject(captionOf(subject)) + " 사진에 담았어요!";
