import { bottom, DEN, routeDepth, zAt } from "./reef-sea.mjs?v=kid37";
import { DUEL_REACH, inTrackRange, rockBlocksTrack, schoolMember } from "./reef-motion.mjs?v=kid37";

const spot = (x, offshore, height) => {
  const z = zAt(offshore);
  return { x, z, y: bottom(x, z) + height };
};
export const crevices = [
  [-4, 20.7, .2], [-.8, 23.3, -.95], [4.6, 21.5, .85],
  [7, 27.4, 2.05], [-4.6, 28.6, -.3],
].map(([x, depth, opening], i) => ({ ...spot(x, depth, .58), opening, abalone: i === 3 }));
export const SCHOOL_ANGLE = Math.PI * 28 / 180;
export const meadow = spot(-7, 46, 2.85);
export const coralSite = spot(8.3, 87.4, .53);
export const denSite = {
  x: DEN[0], z: DEN[1] + DEN[3] + 1.17,
  y: -routeDepth(DEN[1] + DEN[3] + 1.17, DEN[0]) + 1.68,
};
export const trialStarts = [
  [crevices[0].x, crevices[0].z + 4.6], [meadow.x, meadow.z + 4.6],
  [coralSite.x, coralSite.z + 6], [denSite.x, denSite.z + 5.3],
];
export const fieldMemos = [
  { id: "abalone", memo: "바위틈마다 전복과 소라가 붙어 있다.", line: "바위틈이 많이 비었다. 전복 하나가 바위 밑에 붙어 있었다.",
    answer: "changed", sketch: "compare-abalone-past.png?v=kid37" },
  { id: "young", memo: "감태 사이에 어린 물고기가 바글바글하다.", line: "남은 감태숲에 어린 물고기가 모여 있다.",
    answer: "same", sketch: "compare-young-past.png?v=kid37" },
  { id: "coral", memo: "메모에 없는 것도 찾아봐요.", line: "할아버지 메모에 없는 산호다. 이름은 거품돌산호." },
  { id: "grouper", memo: "깊은 바위굴에 자바리가 숨어 산다.", line: "바위굴에 지금도 자바리가 산다.",
    answer: "same", sketch: "compare-grouper-past.png?v=kid37", species: 8 },
];

export const fieldHints = [
  "틈은 한쪽만 열려 있단다. 돌아가서 열린 쪽을 비춰 보렴.",
  "너무 다가가면 놀란단다. 조금 떨어져서 함께 헤엄쳐 보렴.",
  "섬 바위턱 둘레를 잘 살펴보렴.",
  "바위턱 아래, 낮고 둥근 덩이를 찾아보렴.",
];
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const direction = angle => ({ x: Math.sin(angle), z: Math.cos(angle) });
function beam(p, swimmer, angle, onScreen, reach = DUEL_REACH) {
  const mark = onScreen(p);
  return inTrackRange("duel", mark.x - swimmer.x, mark.z - swimmer.z, swimmer.heading, reach, angle) &&
    !rockBlocksTrack(swimmer, p);
}
const slots = Array.from({ length: 7 }, (_, i) => ({
  x: i ? Math.cos(i * Math.PI / 3) * .48 : 0,
  z: i ? Math.sin(i * Math.PI / 3) * .35 : 0,
  y: (i % 3 - 1) * .17, phase: i * 2.34,
}));
export function newFieldState() {
  return { seen: new Set(), held: 0, misses: 0, elapsed: 0, wait: 0, spread: 1, hints: 0 };
}
function hint(state, index) {
  return { radio: fieldHints[index] };
}
export function stepField(index, state, swimmer, dt, angle, onScreen = p => p) {
  if (index === 0) {
    const current = state.target;
    const target = current && !state.seen.has(current) && range(current, swimmer) < 12 ? current :
      crevices.filter(p => !state.seen.has(p)).sort((a,b) => range(a, swimmer) - range(b, swimmer))[0];
    if (!target) return {};
    if (target !== state.target) Object.assign(state, { target, held: 0, wait: 0 });
    const opening = direction(target.opening);
    const side = (swimmer.x - target.x) * opening.x + (swimmer.z - target.z) * opening.z;
    const aim = beam(target, swimmer, angle, onScreen);
    const lit = aim && side > .45;
    state.held = lit ? state.held + dt : 0;
    if (!aim || lit) state.wait = 0;
    else if (state.wait < 2.2) {
      state.wait += dt;
      if (state.wait >= 2.2) {
        state.misses++;
        if (state.misses === 3) return { mark: target, ...hint(state, 0) };
      }
    }
    if (state.held >= 1.0) {
      state.seen.add(target);
      if (state.seen.size === crevices.length) return { capture: crevices.find(p => p.abalone), lit };
      return { lit, observed: target };
    }
    return { mark: range(target, swimmer) < 15 ? target : null, lit, fill: state.held };
  }
  state.elapsed += dt;
  if (index === 1) {
    const t = state.elapsed;
    const center = { ...meadow, x: meadow.x + 1.06 * Math.sin(t * .38), z: meadow.z + .65 * Math.sin(t * .29) };
    const close = range(swimmer, center) < 1.4;
    state.spread += ((close ? 3.35 : 1) - state.spread) * Math.min(1, dt * 3);
    const members = slots.map(slot => schoolMember(center, slot, t, state.spread));
    const lit = !close && state.spread < 1.8 && members.every(p => beam(p, swimmer, angle, onScreen));
    const lost = state.held > .2 && !lit;
    state.held = lit ? state.held + dt : 0;
    return { members, center, lit, mark: range(center, swimmer) < 18 ? center : null, fill: state.held / 5,
      ...(state.held >= 5 ? { capture: center } : {}),
      ...(lost && ++state.misses === 3 ? hint(state, 1) : {}) };
  }
  const lit = beam(coralSite, swimmer, angle, onScreen) || (range(swimmer, coralSite) < 1.65 && !rockBlocksTrack(swimmer, coralSite));
  state.held = lit ? state.held + dt : 0;
  if (state.held >= 1.2) return { capture: coralSite, lit };
  const radio = state.hints < 2 && state.elapsed >= (state.hints + 1) * 60 ? hint(state, 2 + state.hints++) : {};
  return { lit, ...radio };
}

export function fieldScenery({ scene, T }) {
  const roots = Array.from({ length: 3 }, () => new T.Group());
  const material = color => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true });
  const stone = material("#738081"), shadow = material("#243b40"), shell = material("#447762");
  const rim = material("#c89765"), pores = material("#242f29");
  const flesh = material("#a39c64"), tip = material("#eee0b0"), fish = material("#e4ca83"), tail = material("#adb768");
  function shape(root, geometry, mat, x, y, z, sx, sy, sz) {
    const node = new T.Mesh(geometry, mat);
    node.position.set(x, y, z);
    node.scale.set(sx, sy, sz);
    root.add(node);
    return node;
  }
  const stoneGeo = new T.DodecahedronGeometry(1, 0), round = new T.SphereGeometry(1, 10, 7);
  for (const p of crevices) {
    const root = new T.Group();
    root.position.set(p.x, p.y - .58, p.z);
    root.rotation.y = p.opening;
    roots[0].add(root);
    for (const sign of [-1, 1]) {
      shape(root, stoneGeo, stone, sign * .69, .44, .04, .42, .62, .8);
    }
    shape(root, stoneGeo, shadow, 0, .47, -.56, .77, .62, .36);
    shape(root, stoneGeo, stone, 0, .99, -.04, 1.19, .39, .87).rotation.z = -.11;
    if (p.abalone) {
      shape(root, round, rim, .07, .70, .42, .48, .13, .34).rotation.z = -.15;
      shape(root, round, shell, .07, .64, .44, .42, .17, .3).rotation.z = -.15;
      for (let i = 0; i < 5; i++) shape(root, round, pores, -.24 + .13 * i, .61, .64 + .025 * Math.sin(i), .04, .044, .041);
    }
  }
  // An empty shell lies on the sand outside the five crevices.
  const emptyShell = new T.Group();
  const shellX = 1.1, shellZ = zAt(21.25);
  emptyShell.position.set(shellX, bottom(shellX, shellZ) + .2, shellZ);
  emptyShell.rotation.set(0, .84, .2);
  roots[0].add(emptyShell);
  const whorl = material("#78805c");
  shape(emptyShell, round, whorl, -.12, .1, 0, .37, .28, .26);
  shape(emptyShell, round, whorl, .16, .11, 0, .25, .21, .2);
  shape(emptyShell, round, whorl, .35, .12, 0, .17, .14, .14);
  shape(emptyShell, round, rim, -.28, .07, .19, .24, .17, .1);
  shape(emptyShell, round, shadow, -.29, .06, .25, .18, .09, .06);
  const horn = new T.ConeGeometry(.087, .23, 5);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    shape(emptyShell, horn, whorl, -.06, .12 + .22 * Math.cos(angle), .22 * Math.sin(angle),
      1, 1, 1).rotation.x = angle;
  }

  const colony = roots[2];
  colony.position.set(coralSite.x, coralSite.y - .52, coralSite.z);
  shape(colony, stoneGeo, stone, 0, .24, 0, 1.35, .44, .91);
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 19);
    const x = Math.cos(a) * r * 1.04, z = Math.sin(a) * r * .7;
    const y = .62 - r * .23;
    shape(colony, round, flesh, x, y, z, .29, .25, .29);
    for (let j = 0; j < 3; j++) {
      const angle = a + j * 2.1;
      shape(colony, round, tip, x + .13 * Math.cos(angle), y + .21, z + .13 * Math.sin(angle), .053, .065, .053);
    }
  }
  const young = slots.map(() => {
    const member = new T.Group();
    shape(member, round, fish, 0, 0, 0, .25, .115, .096);
    const fin = shape(member, new T.ConeGeometry(.12, .21, 3), tail, -.25, 0, 0, 1, 1, .45);
    fin.rotation.z = -Math.PI / 2;
    shape(member, round, pores, .13, .032, .07, .035, .034, .027);
    shape(member, round, pores, .13, .032, -.07, .035, .034, .027);
    roots[1].add(member);
    return member;
  });
  for (const root of roots) { root.visible = false; scene.add(root); }
  return {
    show(index) { roots.forEach((root, i) => { root.visible = i === index; }); },
    school(members, center, previous) {
      const heading = previous ? Math.atan2(center.z - previous.z, center.x - previous.x) : 0;
      young.forEach((member, i) => {
        member.position.copy(members[i]);
        member.rotation.y = -heading;
      });
    },
  };
}
