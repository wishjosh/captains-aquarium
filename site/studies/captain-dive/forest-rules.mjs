// Looking after the kelp on the white rock: three small jobs a visit, and the forest
// is wider every time. Nothing is lost by staying away and nothing can go wrong.
// Pure rules. The page draws them; the reef and the urchin game read the same record.
import { journeyGeneration, journeyKey } from "./reef-settings.mjs?v=kid57";
import { bottom, rocks, zAt } from "./reef-sea.mjs?v=kid57";
import { outcrops, phase, restoreSites } from "./reef-restore-state.mjs?v=kid57";
import { bareRocks } from "./reef-compare.mjs?v=kid57";
import { reefSpecies } from "./reef-species.mjs?v=kid57";
import { patches, randomFrom } from "./urchin-rules.mjs?v=kid57";

export const forestKey = journeyKey + "-forest";
export const photoKey = id => forestKey + "-photo-" + id;
// The white rock, a little inside its rim.
export const FIELD = { x: 7.7, near: zAt(17), far: zAt(34.4) };
export const JOBS = 3, GROW = 4, SPACING = 1.26;
// A visit is laid out round one place at the edge of the forest; the next one is elsewhere.
export const APART = 4.2, RANGE = 6.5, ROOM = 1.7, LINK = 2.05, NEARBY = 3.4;
// How long each job takes once the button is pressed.
export const SECONDS = { p: 1.7, c: 1.5, m: 1.6, s: .45 };
export const jobNames = {
  p: { label: "심기", name: "심을 자리", press: "심기", said: "어린 감태를 심었어요!" },
  c: { label: "그물", name: "걸린 그물", press: "걷어 내기", said: "그물을 걷어 냈어요!" },
  m: { label: "길이", name: "자란 감태", press: "재어 보기" },
  s: { label: "사진", press: "사진 찍기" },
};

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const solid = [...outcrops, ...rocks, ...bareRocks.map(([x, d, w, , r]) => [x, zAt(d), w, r])];
// The stones that stand up from the rock, as [x, z, half width, half depth], and what the
// look-down picture hides behind one: the strip just north of it.
export const stones = Object.freeze([...outcrops, ...rocks].map(([x, z, rx, rz]) => Object.freeze([x, z, rx, rz])));
export const behindStone = p => stones.some(([x, z, rx, rz]) => Math.abs(p.x - x) < rx + .15 && p.z < z && p.z > z - rz - 1.4);
const onRock = (p, room) => solid.some(([x, z, rx, rz]) => ((p.x - x) / (rx + room)) ** 2 + ((p.z - z) / (rz + room)) ** 2 < 1);

// Where kelp can come up: a loose honeycomb over the rock, clear of the stones, of the five
// planted beds and of the patches that grow from gathering urchins.
function layout() {
  const random = randomFrom(20261225), list = [];
  const step = SPACING * Math.sqrt(3) / 2;
  for (let row = 0, z = FIELD.near; z >= FIELD.far; row++, z -= step) {
    for (let x = -FIELD.x + (row % 2 ? SPACING / 2 : 0); x <= FIELD.x; x += SPACING) {
      const p = { x: x + (random() - .5) * .44, z: z + (random() - .5) * .44 };
      const size = .82 + random() * .3, turn = random() * Math.PI * 2;
      if (Math.abs(p.x) > FIELD.x || onRock(p, .3) || restoreSites.some(s => gap(s, p) < 1.1) || patches.some(s => gap(s, p) < .78)) continue;
      list.push(Object.freeze({ i: list.length, x: p.x, z: p.z, y: bottom(p.x, p.z), size, turn }));
    }
  }
  return Object.freeze(list);
}
export const sites = layout();
export const beds = Object.freeze(restoreSites.map((s, i) => Object.freeze({ key: "b" + i, x: s.x, z: s.z, y: s.y - .21 })));

// Who comes as the forest widens, and at how many grown places. Only animals the game already
// has, whose own notes say that they live among seaweed or on shallow rock.
export const guests = Object.freeze([{ s: 0, at: 12 }, { s: 5, at: 48 }, { s: 7, at: 84 }, { s: 3, at: 120 }]
  .map(g => Object.freeze({ ...g, name: reefSpecies[g.s].name })));

// ---- The record ----
// grown: one mark for each place, "-" or the visit in which it came up (0-9, a-z).
const NONE = "-", marks = "0123456789abcdefghijklmnopqrstuvwxyz";
const blank = NONE.repeat(sites.length);
const whole = value => Number.isInteger(value) && value > 0 ? value : 0;
export const freshForest = () => ({ visits: 0, jobs: 0, grown: blank, guests: [], lengths: {}, last: null });
const inField = (x, z) => Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) <= FIELD.x + 1 && z <= FIELD.near + 1 && z >= FIELD.far - 1;
const measureKey = key => typeof key === "string" && (/^b[0-4]$/u.test(key) || (/^s\d{1,3}$/u.test(key) && Number(key.slice(1)) < sites.length));
export function normalizeForest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return freshForest();
  const text = typeof value.grown === "string" ? value.grown : "";
  const grown = Array.from(blank, (_, i) => marks.includes(text[i]) ? text[i] : NONE).join("");
  const seen = new Set(), arrived = [];
  for (const g of Array.isArray(value.guests) ? value.guests : []) {
    // They come in their order: a list with a gap in it is cut at the gap.
    if (g?.s !== guests[arrived.length]?.s || seen.has(g.s) || !inField(g.x, g.z)) break;
    seen.add(g.s);
    arrived.push({ s: g.s, x: g.x, z: g.z, shot: g.shot === true });
  }
  const lengths = {};
  if (value.lengths && typeof value.lengths === "object") for (const [key, list] of Object.entries(value.lengths)) {
    if (!measureKey(key) || !Array.isArray(list)) continue;
    const kept = list.filter(pair => Array.isArray(pair) && whole(pair[0]) === pair[0] && Number.isInteger(pair[1]) && pair[1] >= 1 && pair[1] <= GROWN_CM).slice(-4);
    if (kept.length) lengths[key] = kept.map(([visit, cm]) => [visit, cm]);
  }
  const last = value.last && typeof value.last.kinds === "string" && /^[cmps]{3}$/u.test(value.last.kinds) && inField(value.last.x, value.last.z)
    ? { kinds: value.last.kinds, x: value.last.x, z: value.last.z } : null;
  return { visits: whole(value.visits), jobs: whole(value.jobs), grown, guests: arrived, lengths, last };
}
export const isGrown = (record, i) => record.grown[i] !== NONE;
export const grownCount = record => { let n = 0; for (const mark of record.grown) n += mark !== NONE; return n; };
export const forestFull = record => !record.grown.includes(NONE);
// 0 to 1, for the picture of the rock and for the words.
export const forestShare = record => grownCount(record) / sites.length;
// Open once chapter four is over.
export const forestOpen = restore => !!restore && restore.phase >= phase.done;

// ---- Leaf lengths ----
// A leaf is as long as the kelp is old. The first and the last length stay within the two
// figures of the Oedo transplant in the research note (about 15 cm, about 48 cm). They are
// the game's own numbers, not measurements.
export const YOUNG_CM = 15, GROWN_CM = 48, GROWN_VISITS = 6;
const shortBy = key => { let n = 7; for (const c of key) n = (n * 31 + c.charCodeAt(0)) % 997; return n % 4; };
export function ageOf(record, key) {
  if (key[0] === "b") return record.visits;
  const mark = record.grown[Number(key.slice(1))];
  return mark === NONE || mark === undefined ? -1 : Math.max(0, record.visits - marks.indexOf(mark));
}
export function leafLength(record, key) {
  const age = ageOf(record, key);
  return age < 0 ? 0 : Math.round(YOUNG_CM + (GROWN_CM - YOUNG_CM) * Math.min(1, age / GROWN_VISITS)) - shortBy(key);
}
export const spotOf = key => key[0] === "b" ? beds[Number(key[1])] : sites[Number(key.slice(1))];

// ---- Laying out a visit ----
const nearestFirst = (list, from) => list.map(p => [gap(p, from), p]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
// Bare rock beside standing kelp: the forest widens from its own edge.
const beside = (s, standing) => standing.some(g => gap(g, s) < (g.key ? LINK + .45 : LINK));
export function frontier(record) {
  const standing = [...beds, ...sites.filter(s => isGrown(record, s.i))], open = sites.filter(s => !isGrown(record, s.i));
  const edge = open.filter(s => beside(s, standing));
  return edge.length ? edge : open;
}
const combos = { growing: ["cpp", "mpp", "cmp"], calling: ["cps", "mps"], full: ["cms", "ccm", "cmm", "ccs", "mms"], fullNoGuest: ["ccm", "cmm"] };
const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
// Three jobs of at least two kinds round one place. Neither the place nor the mix of jobs
// repeats the visit before.
export function planVisit(record, random = Math.random) {
  const full = forestFull(record), last = record.last;
  const waiting = record.guests.find(g => !g.shot);
  let mixes = full ? (record.guests.length ? combos.full : combos.fullNoGuest) : waiting ? combos.calling : combos.growing;
  if (full && waiting) mixes = mixes.filter(mix => mix.includes("s"));
  const fresh = mixes.filter(mix => mix !== last?.kinds);
  const wanted = [...pick(fresh.length ? fresh : mixes, random)];
  // Whose picture it is, if one is taken: the newcomer, or any of those who live here.
  const sitter = wanted.includes("s") ? waiting ?? pick(record.guests, random) : null;

  const empty = sites.filter(s => !isGrown(record, s.i));
  const edge = full ? sites : frontier(record);
  const far = last ? edge.filter(s => gap(s, last) >= APART) : edge;
  let pool = far.length ? far : nearestFirst(edge, last).slice(-1);
  if (!full) {
    // Where there is bare rock enough for all that this visit brings up, so that it comes up close by.
    const room = new Map(pool.map(s => [s, empty.filter(o => gap(o, s) <= NEARBY).length]));
    const most = Math.min(JOBS * GROW, Math.max(...room.values()));
    pool = pool.filter(s => room.get(s) >= most);
  }
  // A visit with a picture in it is laid out near the one to be pictured.
  if (sitter) pool = nearestFirst(pool, sitter).slice(0, 5);
  const center = pick(pool, random);

  const open = nearestFirst(empty, center);
  const standing = nearestFirst([...beds, ...sites.filter(s => isGrown(record, s.i)).map(s => ({ key: "s" + s.i, x: s.x, z: s.z, y: s.y }))], center)
    .filter(t => gap(t, center) <= RANGE);
  // A place measured before is worth a longer swim, unless a stone hides it.
  const known = t => record.lengths[t.key] && !behindStone(t);
  const jobs = [], clear = p => jobs.every(job => job.kind === "s" || gap(job, p) >= ROOM);
  let planted = 0;
  const plant = () => {
    // The first goes in at the centre; the next beyond what the first one brings up.
    const free = open.slice(planted * GROW), site = free.find(s => clear(s) && !behindStone(s)) ?? free.find(clear);
    if (!site) return false;
    planted++;
    jobs.push({ kind: "p", key: "s" + site.i, x: site.x, z: site.z, y: site.y });
    return true;
  };
  const tend = kind => {
    // A place measured before is measured again, so the two lengths stand side by side.
    const again = kind === "m" && standing.find(t => known(t) && clear(t));
    const target = again || standing.find(t => clear(t) && !behindStone(t)) || standing.find(clear);
    if (!target) return false;
    jobs.push({ kind, key: target.key, x: target.x, z: target.z, y: target.y });
    return true;
  };
  for (const kind of wanted) {
    if (kind === "s") {
      if (sitter) { jobs.push({ kind, key: "g" + sitter.s, s: sitter.s, x: sitter.x, z: sitter.z }); continue; }
    }
    if (kind === "p" ? plant() || tend("c") : tend(kind === "s" ? "c" : kind) || plant()) continue;
  }
  // A crowded corner can leave a job without a place: any clear kelp or empty rock will do.
  for (const kind of ["c", "m", "c"]) if (jobs.length < JOBS) tend(kind) || plant();
  if (jobs.length === JOBS && new Set(jobs.map(job => job.kind)).size === 1) {
    const job = jobs.at(-1);
    if (job.kind === "p") { jobs.pop(); planted--; tend("c") || tend("m") || plant(); }
    else job.kind = job.kind === "c" ? "m" : "c";
  }
  return { center: { x: center.x, z: center.z }, jobs, kinds: jobs.map(job => job.kind).sort().join("") };
}

// ---- Doing a job ----
// The places that come up round a spot: the nearest empty ones that stand beside kelp, each one
// counting for the next. `first`: the place just planted, which comes up wherever it is.
export function comesUp(record, spot, count = GROW, first = null) {
  const standing = [...beds, ...sites.filter(s => isGrown(record, s.i))];
  const open = nearestFirst(sites.filter(s => !isGrown(record, s.i)), spot), out = [];
  while (out.length < count && open.length) {
    let k = !out.length && first != null ? open.findIndex(s => s.i === first) : open.findIndex(s => beside(s, standing));
    if (k < 0) k = 0;
    const [site] = open.splice(k, 1);
    standing.push(site);
    out.push(site.i);
  }
  return out;
}
// A newcomer settles beside the place just looked after, clear of the rim and of the others.
export function homeFor(center, others) {
  const home = { x: Math.max(-FIELD.x + 2, Math.min(FIELD.x - 2, center.x)), z: Math.max(FIELD.far + 1.6, Math.min(FIELD.near - 1.6, center.z)) };
  for (let turn = 0; turn < 8 && others.some(o => gap(o, home) < 3.2); turn++) {
    const a = turn * 2.4, x = home.x + Math.cos(a) * 3.2, z = home.z + Math.sin(a) * 3.2;
    home.x = Math.max(-FIELD.x + 2, Math.min(FIELD.x - 2, x));
    home.z = Math.max(FIELD.far + 1.6, Math.min(FIELD.near - 1.6, z));
  }
  return home;
}
// `first`: the first job of this visit, which is when the visit counts and the sea's time moves on.
// Returns the new record and what the page shows: the places that came up, a newcomer, the length.
export function doJob(record, plan, job, first) {
  const next = normalizeForest(record);
  if (first) next.visits++;
  next.jobs++;
  const out = { record: next, grew: [], arrived: null, length: null };
  if (job.kind === "m") {
    const cm = leafLength(next, job.key), list = next.lengths[job.key] ?? [];
    // Measured twice in one visit, the leaf has not grown: the later reading replaces the first.
    const before = list.filter(pair => pair[0] !== next.visits);
    out.length = { now: cm, before: before.at(-1)?.[1] ?? null };
    next.lengths[job.key] = [...before, [next.visits, cm]].slice(-4);
  }
  if (job.kind === "s") {
    const guest = next.guests.find(g => g.s === job.s);
    if (guest) guest.shot = true;
  }
  out.grew = job.kind === "p" ? comesUp(next, job, GROW, Number(job.key.slice(1))) : comesUp(next, plan.center);
  const mark = marks[Math.min(marks.length - 1, next.visits)];
  const grown = [...next.grown];
  for (const i of out.grew) grown[i] = mark;
  next.grown = grown.join("");
  const due = guests[next.guests.length];
  if (due && grownCount(next) >= due.at) {
    out.arrived = { s: due.s, ...homeFor(plan.center, next.guests), shot: false };
    next.guests.push(out.arrived);
  }
  next.last = { kinds: plan.kinds, x: plan.center.x, z: plan.center.z };
  return out;
}
// A forest as it stands after so many whole visits, for looking at its later days.
export function forestAfter(visits, random = randomFrom(7)) {
  let record = freshForest();
  for (let v = 0; v < visits; v++) {
    const plan = planVisit(record, random);
    plan.jobs.forEach((job, i) => { record = doJob(record, plan, job, i === 0).record; });
  }
  return record;
}

// ---- Words ----
// One line on the radio as the captain comes in. The lines that tell a fact say only what
// the research note and the game's earlier talks already say.
const speakers = { grandpa: "할아버지", haenyeo: "해녀 삼촌", morgan: "감태 박사님" };
const calls = [
  ["morgan", "숲이 되려면 오래 걸려요. 자주 살펴봐야 해요."],
  ["haenyeo", "우리도 물질 갈 때마다 들여다본단다."],
  ["grandpa", "내가 어릴 땐 그 바위가 가장 무성했단다."],
  ["morgan", "감태는 단단한 바위에 붙어 살아요. 빈 바위에 심어 봐요."],
  ["haenyeo", "성게가 많으면 어린 감태를 많이 먹어 버린단다."],
  ["grandpa", "버려진 그물은 바다거북도 다치게 한단다. 보이면 걷어 다오."],
  ["morgan", "잎 길이를 재어 두면 얼마나 자랐는지 알 수 있어요."],
];
export function radioLine(record) {
  const waiting = record.guests.find(g => !g.shot);
  const [who, text] = !record.jobs ? ["morgan", "꼬마 선장님, 감태숲을 돌보러 왔군요. 부이가 도와줄 거예요."]
    : waiting ? ["grandpa", `숲에 ${reefSpecies[waiting.s].name}${lastSound(reefSpecies[waiting.s].name) ? "이" : "가"} 찾아왔구나. 사진으로 남겨 다오.`]
    : forestFull(record) && record.visits % 3 === 0 ? ["grandpa", "하얀 바위가 다시 숲이 되었구나. 또 보러 가 주렴."]
    : calls[record.visits % calls.length];
  return { who: speakers[who], text };
}
const lastSound = word => (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;
export const words = {
  start: "그물은 당기고, 잎은 올리고, 모종은 꾹 눌러요.",
  months: "바다에서는 여러 달이 지났어요.",
  done: "다 했어요!",
  wider: "숲이 넓어졌어요!",
  full: "하얀 바위가 숲이 되었어요!",
  lush: "숲이 무성해요.",
  again: "한 번 더",
  boat: "배로 돌아가기",
  kept: "한 일은 그대로 남아요.",
  came: name => `${name}${lastSound(name) ? "이" : "가"} 숲에 찾아왔어요!`,
  shot: name => `${name}${lastSound(name) ? "을" : "를"} 사진에 담았어요!`,
  measured: ({ now, before }) => before == null ? `잎 길이 ${now}cm. 노트에 적었어요.` : `지난번 ${before}cm → 이번 ${now}cm`,
  visits: n => `돌본 횟수 ${n}번`,
  title: "감태숲 돌보기",
  note: "하얀 바위의 감태숲을 돌본다. 심고, 그물을 걷고, 잎 길이를 잰다.",
};

// ---- The store ----
// Every change is made to what is saved now, so that another tab's work is never undone.
export function forestStore(storage) {
  let generation, memory = freshForest();
  const belongs = store => {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  };
  const read = () => {
    try {
      const store = storage();
      if (belongs(store)) memory = normalizeForest(JSON.parse(store.getItem(forestKey)));
    } catch { /* Keep this page's value. */ }
    return normalizeForest(memory);
  };
  const write = record => {
    memory = record;
    try {
      const store = storage();
      if (belongs(store)) store.setItem(forestKey, JSON.stringify(record));
    } catch { /* The job still counts for this page. */ }
  };
  return {
    read,
    job(plan, job, first) {
      const out = doJob(read(), plan, job, first);
      write(out.record);
      return out;
    },
    // A record made elsewhere, for looking at later days of the forest. Trials only.
    put(record) { write(normalizeForest(record)); },
    photo(id, value) {
      try {
        const store = storage();
        if (!belongs(store)) return null;
        const jpeg = text => typeof text === "string" && text.startsWith("data:image/jpeg;base64,");
        if (jpeg(value)) { try { store.setItem(photoKey(id), value); } catch { /* The older picture stays. */ } }
        const saved = store.getItem(photoKey(id));
        return jpeg(saved) ? saved : null;
      } catch { return null; }
    },
  };
}
