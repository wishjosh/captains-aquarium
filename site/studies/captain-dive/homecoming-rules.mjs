export const homeParts = ["note", "sea", "release", "cover"];
export const route = [
  { x: .8, z: 4, name: "심은 감태숲" },
  { x: -1.5, z: -4.4, name: "심은 감태숲" },
  { x: -.5, z: -13, name: "감태숲 너머" },
  { x: 1.23, z: -23.35, name: "자바리를 보낼 바위틈" },
];
export const cove = { x: 3.5, z: -26 };
export const approach = route.at(-1);
export const notes = [
  { id: "white", name: "하얀 바위", past: "compare-white-past.png", line: "노트에 적었어요." },
  { id: "abalone", name: "오분자기", past: "compare-abalone-past.png", line: "바위틈을 들여다봤어요." },
  { id: "young", name: "어린 물고기", past: "compare-young-past.png", line: "남은 감태숲에 어린 물고기가 모여 있다." },
  { id: "grouper", name: "자바리", past: "compare-grouper-past.png", line: "바위굴에 지금도 자바리가 산다." },
];
const ids = notes.map(n => n.id);

export const safePhoto = value => typeof value === "string" && value.length < 750000 &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(value) ? value : null;

export function homeRecord(value) {
  return {
    part: homeParts.includes(value?.part) ? value.part : "note",
    matched: ids.filter(id => Array.isArray(value?.matched) && value.matched.includes(id)),
    waypoint: Number.isInteger(value?.waypoint) ? Math.max(1, Math.min(route.length - 1, value.waypoint)) : 1,
    ending: Number.isInteger(value?.ending) ? Math.max(0, Math.min(3, value.ending)) : 0,
    speech: Number.isInteger(value?.speech) ? Math.max(0, Math.min(2, value.speech)) : 0,
    photo: safePhoto(value?.photo),
    finished: value?.finished === true,
  };
}

export function matchNote(record, picture, slot) {
  if (picture !== slot || !ids.includes(slot) || record.matched.includes(slot)) return record;
  return { ...record, matched: [...record.matched, slot] };
}

// The pictured gesture returns when there has been no progress for six seconds.
export const gestureHint = (now, lastAction) => now - lastAction >= 6000;

export function releaseState() { return { wear: 0, age: 0, wait: 0, done: false }; }

export function rubBubble(state, distance) {
  if (state.wear < 1) state.wear = Math.min(1, state.wear + Math.max(0, distance) / 430);
  if (!state.done) state.wait = 0;
}

// The shy one comes out while the finger is off. A touch sends it back a little and never starts the wait over.
export const WAIT = Object.freeze({ pace: 1.25, back: 1.5, done: 8.1 });
export function waitForFish(state, dt, held) {
  if (state.wear < 1 || state.done) return;
  state.age += dt;
  state.wait = held ? Math.max(0, state.wait - dt * WAIT.back) : state.wait + dt * WAIT.pace;
  state.done = state.wait >= WAIT.done;
}
