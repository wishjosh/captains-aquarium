import { bottom, DEN, routeDepth, zAt } from "./reef-sea.mjs?v=kid74";
import { schoolMember } from "./reef-motion.mjs?v=kid74";
import { seaEyeGeometry, seaEyeMaterial } from "../faceted-habitat/sea-eye.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

const spot = (x, offshore, height) => {
  const z = zAt(offshore);
  return { x, z, y: bottom(x, z) + height };
};
// Any side will do to photograph one; `opening` only tells the camera where to look in.
export const crevices = [[-4, 20.7, .2], [4.6, 21.5, .85], [-4.6, 28.6, -.3]]
  .map(([x, depth, opening]) => ({ ...spot(x, depth, .58), opening }));
// The one abalone waits in whichever crevice is looked into last.
export const abaloneIn = seen => {
  const left = crevices.filter(p => !seen.has(p));
  return left.length === 1 ? left[0] : null;
};
// A captain swimming up scatters the young fish; one who stops sees them gather again.
export const SCHOOL = Object.freeze({ near: 4.4, speed: 1, room: 1.9, scattered: 3.35, gathered: 1.35 });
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
    answer: "changed", sketch: "compare-abalone-past.png?v=kid74" },
  { id: "young", memo: "감태 사이에 어린 물고기가 바글바글하다.", line: "남은 감태숲에 어린 물고기가 모여 있다.",
    answer: "same", sketch: "compare-young-past.png?v=kid74" },
  { id: "coral", memo: "메모에 없는 것도 찾아봐요.", line: "할아버지 메모에 없는 산호다. 이름은 거품돌산호." },
  { id: "grouper", memo: "깊은 바위굴에 자바리가 숨어 산다.", line: "바위굴에 지금도 자바리가 산다.",
    answer: "same", sketch: "compare-grouper-past.png?v=kid74", species: 8 },
];

export const fieldHints = [
  "빛나는 바위틈 가까이 가서 사진을 찍어 보렴. 안이 보일 게다.",
  "흩어지면 가만히 기다려 보렴. 금방 다시 모인단다.",
  "바위턱 아래를 살펴보렴. 낮고 둥근 게 보이니?",
  "자바리는 깊은 바위굴에 있단다. 어느 쪽으로 몸을 돌리는지 잘 보렴.",
];
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// One in the middle, six round it and nine outside.
const ring = i => i < 1 ? [0, 0] : i < 7 ? [.48, i * Math.PI / 3] : [.94, i * Math.PI * 2 / 9 + .2];
const slots = Array.from({ length: 16 }, (_, i) => ring(i)).map(([r, a], i) => ({
  x: Math.cos(a) * r,
  z: Math.sin(a) * r * .73,
  y: (i % 3 - 1) * .17, phase: i * 2.34,
}));
export function newFieldState() {
  return { seen: new Set(), elapsed: 0, spread: 1, hints: 0, school: { ...meadow }, shy: { x: 0, z: 0 } };
}
// The school wanders over its meadow. `gathered`: close enough together for one picture.
export function stepSchool(state, swimmer, dt, onScreen = p => p) {
  const t = state.elapsed += dt, { school, shy } = state;
  const mark = onScreen(school), dx = mark.x - swimmer.x, dz = mark.z - swimmer.z, away = Math.hypot(dx, dz);
  const alarmed = away < SCHOOL.near && Math.hypot(swimmer.vx || 0, swimmer.vz || 0) > SCHOOL.speed;
  state.spread += ((alarmed ? SCHOOL.scattered : 1) - state.spread) * (1 - Math.exp(-dt * (alarmed ? 4 : 1.8)));
  // It gives the captain room, so that the two are never drawn on top of each other.
  const push = Math.max(0, SCHOOL.room - away);
  for (const [axis, d] of [["x", away > .01 ? dx / away : 0], ["z", away > .01 ? dz / away : -1]])
    shy[axis] += (d * push * 3 - (away > SCHOOL.room + .4 ? shy[axis] * .4 : 0)) * dt;
  // Never driven far from its kelp, however long it is pushed.
  const far = Math.hypot(shy.x, shy.z);
  if (far > 3) { shy.x *= 3 / far; shy.z *= 3 / far; }
  school.x = meadow.x + 1.06 * Math.sin(t * .38) + shy.x;
  school.z = meadow.z + .65 * Math.sin(t * .29) + shy.z;
  return { members: slots.map(slot => schoolMember(school, slot, t, state.spread)), gathered: state.spread < SCHOOL.gathered };
}
// The coral has no mark of its own: only grandpa's words, a minute apart, help to find it.
const coralHints = [fieldHints[2], "저기 바위턱 아래에 둥근 산호가 있구나. 내 메모엔 없던 거야."];
export function coralHint(state, dt) {
  state.elapsed += dt;
  return state.hints < coralHints.length && state.elapsed >= (state.hints + 1) * 60 ? coralHints[state.hints++] : null;
}

// The young fish of the shoals come in three pieces that face +Z: a body and a tail to scale to size,
// and the eyes. Flat faces like the grown fish, about a hundred triangles for the body and tail.
// The body fills -1..1 along Z and across; its back and belly fins rise a little past 1 in height.
export function youngBody(T) {
  // z, centre height, half-height, half-width, from the snout to the root of the tail
  const rings = [[1, -.08, .10, .13], [.8, -.04, .50, .60], [.46, 0, .86, .95], [.04, .03, .96, 1],
    [-.4, .03, .76, .76], [-.78, .01, .38, .36], [-1, 0, .18, .13]];
  const sides = 6, points = [];
  const at = ([z, y, h, w], j) => { const a = Math.PI / 2 + j * 2 * Math.PI / sides; return [w * Math.cos(a), y + h * Math.sin(a), z]; };
  // Each face is wound to look away from `from`.
  const face = (a, b, c, from) => {
    const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const out = [0, 1, 2].reduce((sum, i) => sum + n[i] * (a[i] + b[i] + c[i] - 3 * from[i]), 0);
    points.push(...a, ...(out < 0 ? c : b), ...(out < 0 ? b : c));
  };
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides, [a, b, c, d] = [at(rings[i - 1], j), at(rings[i - 1], k), at(rings[i], k), at(rings[i], j)];
    const axis = [0, (rings[i - 1][1] + rings[i][1]) / 2, (rings[i - 1][2] + rings[i][2]) / 2];
    face(a, b, c, axis); face(a, c, d, axis);
  }
  for (const ring of [rings[0], rings.at(-1)]) for (let j = 1; j < sides - 1; j++)
    face(at(ring, 0), at(ring, j), at(ring, j + 1), [0, 0, 0]);
  // One fin along the back and one under the tail, each a sheet seen from both sides.
  for (const fin of [[[0, .9, .5], [0, 1.4, .1], [0, 1.22, -.42], [0, .6, -.66]], [[0, -.8, -.12], [0, -1.22, -.5], [0, -.5, -.72]]])
    for (let j = 1; j < fin.length - 1; j++) for (const x of [-1, 1]) face(fin[0], fin[j], fin[j + 1], [x, fin[0][1], fin[0][2]]);
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  body.computeVertexNormals();
  return body;
}

// A forked tail: thick at the root (z = .5), where it meets the body, thin at the two tips.
export function youngTail(T) {
  const points = [], tips = [[0, 1.2, -.7], [0, 0, -.12], [0, -1.2, -.7]];
  for (const x of [-1, 1]) {
    const top = [x, .26, .5], low = [x, -.26, .5];
    const sheet = x > 0 ? [top, tips[0], tips[1], top, tips[1], low, low, tips[1], tips[2]]
      : [top, tips[1], tips[0], top, low, tips[1], low, tips[2], tips[1]];
    points.push(...sheet.flat());
  }
  points.push(1, .26, .5, -1, .26, .5, ...tips[0], -1, -.26, .5, 1, -.26, .5, ...tips[2]);
  const tail = new T.BufferGeometry();
  tail.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  tail.computeVertexNormals();
  return tail;
}

// The young have the grown fishes' eyes (sea-eye.mjs) with fewer faces: 224 triangles a fish for
// both, rims included. `at`: the right eye's place from the middle of the body; `radius`: [long,
// tall, out]. The rim takes `rim`, or the colour of each instance where the eyes are instanced.
export function youngEyes(T, at, radius, rim = "#ffffff") {
  return seaEyeGeometry(T, [-1, 1].map(side => ({ at: [side * at[0], at[1], at[2]], out: [side, .06, .06], radius, cap: 1.9, rim, rimWidth: 1.2, rimSink: .45 })),
    { segments: 16, rings: 3, rimSteps: 1 });
}
export const youngEyeMaterial = T => seaEyeMaterial(T);

export function fieldScenery({ scene, T }) {
  const roots = Array.from({ length: 3 }, () => new T.Group());
  const material = color => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true });
  const stone = material(paint.memo.stone), shadow = material(paint.memo.shadow), shell = material(paint.memo.shell);
  const rim = material(paint.memo.shellRim), pores = material(paint.memo.pores);
  const flesh = material(paint.memo.flesh), tip = material(paint.memo.fleshTip), fish = material(paint.memo.young), tail = material(paint.memo.youngTail);
  function shape(root, geometry, mat, x, y, z, sx, sy, sz) {
    const node = new T.Mesh(geometry, mat);
    node.position.set(x, y, z);
    node.scale.set(sx, sy, sz);
    root.add(node);
    return node;
  }
  const stoneGeo = new T.DodecahedronGeometry(1, 0), round = new T.SphereGeometry(1, 10, 7);
  const abalones = crevices.map(p => {
    const root = new T.Group();
    root.position.set(p.x, p.y - .58, p.z);
    root.rotation.y = p.opening;
    roots[0].add(root);
    for (const sign of [-1, 1]) {
      shape(root, stoneGeo, stone, sign * .69, .44, .04, .42, .62, .8);
    }
    shape(root, stoneGeo, shadow, 0, .47, -.56, .77, .62, .36);
    shape(root, stoneGeo, stone, 0, .99, -.04, 1.19, .39, .87).rotation.z = -.11;
    const abalone = new T.Group();
    abalone.visible = false;
    root.add(abalone);
    shape(abalone, round, rim, .07, .70, .42, .48, .13, .34).rotation.z = -.15;
    shape(abalone, round, shell, .07, .64, .44, .42, .17, .3).rotation.z = -.15;
    for (let i = 0; i < 5; i++) shape(abalone, round, pores, -.24 + .13 * i, .61, .64 + .025 * Math.sin(i), .04, .044, .041);
    return abalone;
  });
  // An empty shell lies on the sand outside the crevices.
  const emptyShell = new T.Group();
  const shellX = 1.1, shellZ = zAt(21.25);
  emptyShell.position.set(shellX, bottom(shellX, shellZ) + .2, shellZ);
  emptyShell.rotation.set(0, .84, .2);
  roots[0].add(emptyShell);
  const whorl = material(paint.memo.whorl);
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
  // The same young fish as the shoals of the sea, turned to face +X.
  const turned = g => g.rotateY(Math.PI / 2);
  const youngParts = [turned(youngBody(T)), turned(youngTail(T)), turned(youngEyes(T, [.074, .012, .135], [.05, .062, .044], paint.memo.youngRim))];
  const eyeWhite = youngEyeMaterial(T);
  const young = slots.map(() => {
    const member = new T.Group();
    shape(member, youngParts[0], fish, 0, 0, 0, .25, .115, .096);
    shape(member, youngParts[1], tail, -.295, 0, 0, .12, .1, .03);
    shape(member, youngParts[2], eyeWhite, 0, 0, 0, 1, 1, 1);
    roots[1].add(member);
    return member;
  });
  for (const root of roots) { root.visible = false; scene.add(root); }
  return {
    show(index) { roots.forEach((root, i) => { root.visible = i === index; }); },
    abalone(spot) { abalones.forEach((node, i) => { node.visible = crevices[i] === spot; }); },
    school(members, center, previous) {
      const heading = previous ? Math.atan2(center.z - previous.z, center.x - previous.x) : 0;
      young.forEach((member, i) => {
        member.position.copy(members[i]);
        member.rotation.y = -heading;
      });
    },
  };
}
