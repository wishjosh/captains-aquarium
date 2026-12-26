import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { NEAR, nearStep } from "../site/studies/captain-dive/reef-compare.mjs?v=kid49";
import { newSwimmer, SPEED } from "../site/studies/captain-dive/reef-motion.mjs?v=kid49";
import { SwimCamera } from "../site/studies/captain-dive/kid-camera.mjs?v=kid49";
import { normalizeFar, shipDone, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid49";
import { VIEW, SEA, SHIP, JOBS, LAST, REACH, captainStart, jobDone, finishJob, openJobs, shipFill, reachStep, viewOf, viewTall, screenPoint,
  levelImage, standFor, steer, pushFor, swimStep, followStep, SHADE, shadeFor, hullWords } from "../site/studies/captain-dive/far-hull-swim.mjs?v=kid49";

const W = 390, H = 844, REST = .56 * Math.abs(Math.sin(VIEW.pitch)) * H / viewTall(W, H);
const captain = (more = {}) => ({ ...newSwimmer(), ...captainStart, z: 0, driveX: 0, driveZ: 0, ...more });
const degrees = r => r * 180 / Math.PI;
const between = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// The page's own order: the thumb moves the swimmer, the stroke is smoothed, and the picture eases after it.
function watch(seconds, hz, thumb, player = captain()) {
  const dt = 1 / hz, camera = new SwimCamera(), centre = { x: 0, z: 0 }, speeds = [], offs = [];
  let placed = false, before = null;
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    swimStep(player, ...thumb(i * dt), dt);
    const aim = camera.follow(player, dt, !placed), goal = { x: aim.x, z: aim.z };
    if (placed) followStep(centre, goal, dt);
    else Object.assign(centre, goal);
    placed = true;
    // How far the still sea slides across the screen in this frame, in pixels a second.
    const still = screenPoint({ x: 0, y: SEA.swim, z: 0 }, centre, W, H);
    if (before) speeds.push(Math.hypot(still.x - before.x, still.y - before.y) * hz);
    before = still;
    const me = screenPoint(player, centre, W, H);
    // He rests a little under the middle of the screen, as in the earlier chapters.
    offs.push(Math.hypot(me.x - W / 2, me.y - H / 2 - REST));
  }
  // `push` is the most the picture's speed changes from one frame to the next, as pixels a second each second.
  return { player, centre, speeds, offs, top: Math.max(...speeds), push: Math.max(...speeds.slice(1).map((v, i) => Math.abs(v - speeds[i]))) * hz };
}

test("화면은 한 방향만 본다: 방향과 크기는 정해진 값이고, 따라가는 것은 자리뿐이다", () => {
  assert.ok(Object.isFrozen(VIEW));
  // The slant of the look down of chapters one to four (the view sits 13.6 up and 13 back).
  assert.ok(Math.abs(VIEW.pitch + Math.atan2(13.6, 13)) < 1e-12 && VIEW.yaw === 0);
  assert.ok(Math.abs(VIEW.back - Math.hypot(13.6, 13)) < 1e-12);
  const v = viewOf(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const a of [v.right, v.up, v.forward]) assert.ok(Math.abs(dot(a, a) - 1) < 1e-12);
  assert.ok(Math.abs(dot(v.right, v.up)) < 1e-12 && Math.abs(dot(v.right, v.forward)) < 1e-12 && Math.abs(dot(v.up, v.forward)) < 1e-12);
  assert.ok(v.forward[1] < 0 && v.forward[2] < 0, "북쪽 아래를 본다");
  // Up on the screen is the far side, as on the sea floor: a push up swims away from the view.
  const [ax, az] = steer(0, -1);
  assert.ok(ax * v.forward[0] + az * v.forward[2] > .5 && Math.abs(ax) < 1e-12);
  // followStep touches the followed point and nothing else.
  const centre = { x: 1, z: 2 }, before = JSON.stringify(VIEW);
  assert.equal(followStep(centre, { x: 4, z: -3 }, 1 / 60), centre);
  assert.deepEqual(Object.keys(centre), ["x", "z"]);
  assert.equal(JSON.stringify(VIEW), before);
  // The drawing module turns the view once and never again, and has no lens to change.
  const sea = fs.readFileSync(new URL("../site/studies/captain-dive/far-hull-sea.mjs", import.meta.url), "utf8");
  assert.equal(sea.match(/eye\.lookAt\(/g).length, 1);
  assert.equal(/eye\.(rotation|quaternion|rotate\w*|fov|zoom)\b/.test(sea), false);
  assert.match(sea, /OrthographicCamera/);
  // The same size of sea on the screen as the look down of the earlier chapters.
  assert.ok(Math.abs(H / viewTall(W, H) - 844 / 20.884) < .05);
  assert.equal(viewTall(320, 640), 9.65 * 2);
});

test("손가락을 작게 흔들거나 홱 뒤집어도 화면은 튀지 않는다 (60Hz와 30Hz)", () => {
  const swim = SPEED.water * SPEED.factor * H / viewTall(W, H);
  for (const hz of [60, 30]) {
    // A thumb that wobbles 20 degrees each way round straight up, several times a second.
    const wobble = watch(6, hz, t => { const a = 20 * Math.PI / 180 * Math.sin(t * 9); return [Math.sin(a), -Math.cos(a)]; });
    // A thumb thrown from full left to full right and back, twice a second.
    const flick = watch(6, hz, t => [Math.floor(t * 2) % 2 ? 1 : -1, 0]);
    // A thumb thrown between up and down: the turn round that used to swing the old view.
    const turn = watch(6, hz, t => [0, Math.floor(t / .75) % 2 ? 1 : -1]);
    // Small touches: a short push once a second.
    const tap = watch(6, hz, t => t % 1 < .15 ? [1, 0] : [0, 0]);
    assert.ok(tap.top < swim * .6, `${hz}Hz 짧게 밀기: ${tap.top.toFixed(0)}px/s`);
    assert.ok(wobble.push <= swim * 3, `${hz}Hz 흔들기: ${wobble.push.toFixed(0)}px/s²`);
    for (const [name, run] of Object.entries({ wobble, flick, turn, tap })) {
      // The picture never goes faster than the captain swims, however the thumb is thrown about.
      assert.ok(run.top <= swim * 1.02, `${hz}Hz ${name}: 화면 빠르기 ${run.top.toFixed(0)}px/s`);
      // It takes a tenth of a second or more to change by a full swim: a flick cannot whip it round.
      assert.ok(run.push <= swim * 13, `${hz}Hz ${name}: ${run.push.toFixed(0)}px/s²`);
      assert.ok(Math.max(...run.offs) < 30, `${hz}Hz ${name}: 선장이 가운데에서 ${Math.max(...run.offs).toFixed(0)}px`);
    }
  }
  // The two rates draw the same swim.
  const a = watch(4, 60, () => [.7, -.7]), b = watch(4, 30, () => [.7, -.7]);
  assert.ok(Math.hypot(a.player.x - b.player.x, a.player.z - b.player.z) < .35);
  assert.ok(Math.abs(a.top - b.top) < 6);
});

test("민 방향과 선장이 화면에서 움직인 방향은 여덟 방향 모두 25도 안쪽이다", () => {
  const worst = [];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, push = [Math.sin(a), -Math.cos(a)], player = captain({ x: 0 }), centre = { x: 0, z: 0 };
    // Once he has come round to the push: the second after the first.
    for (let i = 0; i < 60; i++) swimStep(player, ...push, 1 / 60);
    const from = screenPoint(player, centre, W, H);
    for (let i = 0; i < 36; i++) swimStep(player, ...push, 1 / 60);
    const to = screenPoint(player, centre, W, H), moved = [to.x - from.x, to.y - from.y];
    assert.ok(Math.hypot(...moved) > 40, "움직였다");
    const off = degrees(between(Math.atan2(moved[0], -moved[1]), a));
    worst.push(off);
    assert.ok(off <= 25, `${k * 45}도로 밀면 ${off.toFixed(1)}도 어긋남`);
  }
  // Straight pushes are exact; a diagonal leans toward level because depth shows shorter.
  for (const k of [0, 2, 6]) assert.ok(worst[k] < 1);
  assert.ok(worst[4] < 15, `돌아서는 중: ${worst[4].toFixed(1)}도`);
  for (const k of [1, 3, 5, 7]) assert.ok(worst[k] > 4 && worst[k] < 14, `대각선 ${worst[k].toFixed(1)}도`);
  // The thumb's push and the swim it makes are each other's inverse.
  for (const [x, z] of [[1, 0], [0, -1], [.6, .8], [-.3, .2]]) {
    const [bx, bz] = pushFor(...steer(x, z));
    assert.ok(Math.abs(bx - x) < 1e-12 && Math.abs(bz - z) < 1e-12);
  }
  // Up on the thumb is up on the screen whichever way a view looks.
  for (const yaw of [0, 90, 180, -90]) for (const pitch of [36, -36]) {
    const view = { ...VIEW, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180 }, [dx, dz] = steer(0, -1, view);
    const a = screenPoint({ x: 0, y: SEA.swim, z: 0 }, { x: 0, z: 0 }, W, H, view), b = screenPoint({ x: dx, y: SEA.swim, z: dz }, { x: 0, z: 0 }, W, H, view);
    assert.ok(b.y < a.y - 1 && Math.abs(b.x - a.x) < 1e-6, `yaw ${yaw} pitch ${pitch}`);
  }
});

test("헤엄 빠르기와 헤엄칠 수 있는 바다는 앞 장들과 같고 배 둘레를 다 돈다", () => {
  const run = watch(3, 60, () => [0, -1]);
  const speed = Math.hypot(run.player.vx, run.player.vz);
  const top = Math.max(...watch(3, 60, () => [0, -1]).speeds) * viewTall(W, H) / H / Math.abs(Math.sin(VIEW.pitch));
  assert.ok(Math.abs(top - SPEED.water * SPEED.factor) < .05, `빠르기 ${top.toFixed(2)}`);
  assert.ok(speed <= SPEED.water * SPEED.factor + .01);
  assert.equal(run.player.y, SEA.swim, "높이는 바뀌지 않는다");
  // Either way, the swimmer stops at the ends of this sea and is not pulled anywhere.
  const north = watch(14, 60, () => [0, -1]).player, south = watch(14, 60, () => [0, 1]).player;
  assert.ok(Math.abs(north.z) <= Math.abs(SEA.north) + .01 && Math.abs(south.z) <= Math.abs(SEA.south) + .01);
  assert.ok(north.z * south.z < 0 && Math.abs(north.z - south.z) > 30);
});

test("일할 곳은 보이는 자리로 가까움을 재고, 선장은 그 아래 옆에서 일한다", () => {
  const centre = { x: 2, z: -3 };
  for (const spot of [{ x: 2.2, y: -7.6, z: 5.6 }, { x: -7, y: -6.5, z: -12.5 }, { x: -.5, y: -6, z: 12.7 }]) {
    // The boat's bottom lies under the swimmer, so its work shows lower on the screen than its place.
    assert.ok(levelImage(spot).z > spot.z && levelImage(spot).x === spot.x);
    const place = levelImage(spot), seen = screenPoint(spot, centre, W, H), level = screenPoint({ ...place, y: SEA.swim }, centre, W, H);
    assert.ok(Math.hypot(seen.x - level.x, seen.y - level.y) < 1e-6, "같은 화면 자리");
    const stand = standFor(place, 1.4, -1), at = screenPoint({ ...stand, y: SEA.swim }, centre, W, H), scale = H / viewTall(W, H);
    assert.ok(Math.abs((at.y - seen.y) / scale - 1.4) < 1e-9, "아래로 1.4");
    assert.ok(Math.abs((at.x - seen.x) / scale + 1) < 1e-9, "옆으로 1");
    // A swimmer on the work's image is as near as can be, though the work itself hangs overhead.
    const meet = nearStep(null, [{ ...place, spot }], { x: place.x, z: place.z });
    assert.equal(meet.near, true);
    assert.equal(meet.away, 0);
    assert.ok(Math.hypot(stand.x - place.x, stand.z - place.z) < NEAR, "서는 자리는 단추가 뜨는 거리 안");
  }
});

test("단추 한 번에 선장이 스스로 다가가고, 어느 쪽에서 눌러도 제때 닿는다", () => {
  for (const hz of [60, 30]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, stand = { x: 1, z: 2 }, player = captain({ x: 1 + NEAR * Math.sin(a), z: 2 + NEAR * Math.cos(a), vx: 2, vz: -2 });
    let time = 0, there = false, last = Infinity;
    while (!there && time < REACH.limit) {
      there = reachStep(player, stand, 1 / hz);
      time += 1 / hz;
      const left = Math.hypot(stand.x - player.x, stand.z - player.z);
      assert.ok(left <= last + 1e-9, "지나치지 않는다");
      last = left;
    }
    assert.ok(there && time < 1.6, `${hz}Hz ${k * 45}도: ${time.toFixed(2)}초`);
    assert.ok(last <= REACH.close + .1);
    assert.equal(player.vx, 0);
    assert.equal(player.y, SEA.swim);
  }
  // He is not rushed: at most a quarter faster than a swim, even from the far side of the work.
  assert.ok(REACH.speed <= SPEED.water * SPEED.factor * 1.26);
  const far = captain({ x: 7, z: 0 }), stand = { x: 0, z: 0 };
  let time = 0, most = 0;
  for (let before = 7; !reachStep(far, stand, 1 / 60); time += 1 / 60) {
    const left = Math.hypot(far.x, far.z);
    most = Math.max(most, (before - left) * 60);
    before = left;
  }
  assert.ok(most <= REACH.speed + 1e-9 && time < REACH.limit, `${time.toFixed(2)}초, ${most.toFixed(2)}`);
});

test("일은 네 곳이고 저장 꼴은 그대로다: 그물 셋, 따개비 다섯 줄, 닻. 추진기는 기록에 칸이 없다", () => {
  const work = normalizeFar(null).ship;
  assert.deepEqual(work, { knots: [0, 0, 0], barnacles: Array.from({ length: 5 }, () => [0, 0, 0]), anchor: 0 });
  assert.deepEqual(JOBS.map(job => job.kind), ["net", "barnacles", "barnacles", "anchor"]);
  // Each kind of work asks for a different movement of the hand.
  assert.deepEqual(JOBS.map(job => job.work), ["tug", "scrub", "scrub", "haul"]);
  assert.equal(LAST.work, "spin");
  assert.equal(new Set([...JOBS, LAST].map(job => job.work)).size, 4);
  assert.deepEqual(JOBS.flatMap(job => job.rows ?? []).sort(), [0, 1, 2, 3, 4], "따개비 줄은 빠짐없이 한 번씩");
  assert.deepEqual(shipFill(work), [0, 0, 0]);
  assert.equal(openJobs(work).length, 4);
  // Any order; a job once done never has to be repeated.
  const fills = [];
  for (const id of ["anchor", "shellsFore", "net", "shellsAft"]) {
    const job = JOBS.find(j => j.id === id);
    assert.equal(shipDone(work), false);
    assert.equal(finishJob(work, job), true);
    assert.equal(jobDone(work, job), true);
    assert.equal(finishJob(work, job), false, "같은 일을 다시 하지 않는다");
    fills.push(shipFill(work));
  }
  assert.deepEqual(fills, [[0, 0, 1], [0, .4, 1], [1, .4, 1], [1, 1, 1]]);
  assert.equal(shipDone(work), true);
  assert.equal(openJobs(work).length, 0);
  assert.deepEqual(work, { knots: [1, 1, 1], barnacles: Array.from({ length: 5 }, () => [1, 1, 1]), anchor: 1 });
  // The words differ from job to job and stay short: a name, a press, one line of how, one line when done.
  assert.deepEqual([...JOBS, LAST].map(job => job.press), ["풀기", "떼기", "떼기", "빼기", "돌리기"]);
  for (const job of [...JOBS, LAST]) {
    assert.ok(job.name.length <= 4 && job.press.length <= 3 && job.how.length <= 12 && job.said.length <= 13, job.id);
    assert.ok(/요\.$/.test(job.how) && /요!$/.test(job.said), job.id);
  }
  assert.equal(new Set(JOBS.map(job => job.said)).size, 3);
  assert.ok(/요\.$/.test(hullWords.next) && hullWords.next.length <= 12 && hullWords.leave.length <= 2);
  // The propeller keeps no box: the record's shape is what it was.
  assert.deepEqual(Object.keys(work), ["knots", "barnacles", "anchor"]);
  assert.equal(JSON.stringify(Object.keys(normalizeFar(null))), JSON.stringify(["stage", "ship", "turtle", "fins", "found", "leap", "finale", "finRadio"]));
});

test("하다 만 옛 기록도 막히지 않는다: 덜 채운 칸은 아직 안 한 일이고 배지는 한 만큼 찬다", () => {
  const old = normalizeFar({ stage: stage.ship, ship: { knots: [0, .4, 1], barnacles: [[1, 1, 1], [1, .4, 0], [0, 0, 0], [1, 1, 1], [1, 1, .6]], anchor: .4 } }, stage.ship).ship;
  assert.deepEqual(old.knots, [0, .4, 1]);
  assert.equal(old.anchor, .4);
  assert.deepEqual(openJobs(old).map(job => job.id), ["net", "shellsAft", "shellsFore", "anchor"]);
  const fill = shipFill(old);
  assert.ok(Math.abs(fill[0] - 1.4 / 3) < 1e-9 && Math.abs(fill[1] - 10 / 15) < 1e-9 && fill[2] === .4);
  for (const job of JOBS) assert.equal(finishJob(old, job), true);
  assert.equal(shipDone(old), true);
  // A record with only the anchor left asks for the anchor alone.
  const nearly = normalizeFar({ stage: stage.ship, ship: { knots: [1, 1, 1], barnacles: Array.from({ length: 5 }, () => [1, 1, 1]), anchor: 0 } }, stage.ship).ship;
  assert.deepEqual(openJobs(nearly).map(job => job.id), ["anchor"]);
  assert.deepEqual(shipFill(nearly), [1, 1, 0]);
  // With every box full the stage is still the boat's until the propeller has been turned.
  assert.equal(normalizeFar({ stage: stage.ship, ship: { knots: [1, 1, 1], barnacles: Array.from({ length: 5 }, () => [1, 1, 1]), anchor: 1 } }, stage.ship).stage, stage.ship);
});

test("그림자는 배 밑 위에서 앞 장들과 같은 세기이고, 배 밖으로 나가면 옅어지다 사라진다", () => {
  // Chapters one to four: a disc of .18 under the swimmer, .51 long and .31 wide of his size.
  assert.deepEqual([SHADE.dark, SHADE.length, SHADE.width], [.18, .51, .31]);
  const keel = SEA.swim - SEA.bed;
  assert.ok(keel < SHADE.full, "배 밑 한가운데 위에서는 온 세기");
  assert.equal(shadeFor(keel), SHADE.dark);
  assert.equal(shadeFor(SHADE.full), SHADE.dark);
  let last = SHADE.dark;
  for (let gap = SHADE.full; gap <= SHADE.none + .01; gap += .1) {
    const dark = shadeFor(gap);
    assert.ok(dark <= last + 1e-12 && dark >= 0 && last - dark < .03, `틈 ${gap.toFixed(1)}에서 튀지 않는다`);
    last = dark;
  }
  // The sea's surface the boat floats in lies further off than any shadow reaches.
  assert.ok(SEA.swim - SHIP.water > SHADE.none);
  assert.equal(shadeFor(SEA.swim - SHIP.water), 0);
  assert.equal(shadeFor(null), 0);
  assert.equal(shadeFor(-1), 0);
});

test("들어갈 때 할아버지가 한 번 말해 준다: 짧은 두 마디, 한 줄씩", () => {
  assert.equal(hullWords.speaker, "할아버지");
  const lines = hullWords.start.split("\n");
  assert.equal(lines.length, 2);
  for (const line of lines) assert.ok(line.length <= 14 && /[.!]$/.test(line), line);
  assert.match(hullWords.start, /배 밑/);
});
