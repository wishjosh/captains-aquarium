import test from "node:test";
import assert from "node:assert/strict";
import { NEAR, LEAVE, nearStep, faceSubject } from "../site/studies/captain-dive/reef-compare.mjs?v=kid42";
import { newSwimmer, SPEED } from "../site/studies/captain-dive/reef-motion.mjs?v=kid42";
import { normalizeFar, stage, turtleDone } from "../site/studies/captain-dive/far-gate.mjs?v=kid42";
import { dialogue } from "../site/studies/captain-dive/far-dialogue.mjs?v=kid42";
import { TURTLE, SEA, captainStart, startFor, coursePoint, breathLift, newTurtle, stepTurtle, nextPart, photosTaken, recordPhoto,
  shutter, photoView, sideOf, onScreenPlane, swimStep, turtleWords } from "../site/studies/captain-dive/far-turtle-swim.mjs?v=kid42";

const captain = (more = {}) => ({ ...newSwimmer(), ...captainStart, driveX: 0, driveZ: 0, ...more });
const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function run(turtle, player, taken, seconds, hz = 60, each) {
  const dt = 1 / hz;
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    each?.(dt);
    stepTurtle(turtle, player, taken, dt);
  }
  return turtle;
}

test("세 장은 머리, 앞발, 등딱지 순서이고 채우다 만 옛 값은 아직 찍지 않은 것이다", () => {
  const film = normalizeFar({ stage: stage.turtle, turtle: [.4, 0, 0] }, stage.turtle).turtle;
  assert.deepEqual(film, [.4, 0, 0]);
  assert.equal(nextPart(film), 0);
  assert.equal(photosTaken(film), 0);
  assert.equal(recordPhoto(film, 1), false, "the game picks the part, not the player");
  for (const [index, name] of turtleWords.parts.entries()) {
    assert.equal(nextPart(film), index, name);
    assert.equal(recordPhoto(film, index), true);
    assert.equal(film[index], 1);
    assert.equal(photosTaken(film), index + 1);
  }
  assert.equal(nextPart(film), -1);
  assert.equal(turtleDone(film), true);
  assert.deepEqual(film, [1, 1, 1]);
  // An old record with only the flipper filmed asks for the head, then the shell.
  const old = [0, 1, .7];
  assert.equal(nextPart(old), 0);
  recordPhoto(old, 0);
  assert.equal(nextPart(old), 2);
});

test("단추는 가까울 때만 나오고, 사라질 때는 까닭이 함께 나온다", () => {
  assert.deepEqual(shutter({ near: true, taken: 0 }), { button: true, reason: "" });
  assert.deepEqual(shutter({ near: false, taken: 0 }), { button: false, reason: "" });
  assert.deepEqual(shutter({ near: true, taken: 1, shy: true }), { button: false, reason: turtleWords.close });
  assert.deepEqual(shutter({ near: true, taken: 2, blocked: true }), { button: false, reason: turtleWords.blocked });
  assert.equal(shutter({ near: true, taken: 1, printing: true }).button, false);
  assert.deepEqual(shutter({ near: true, taken: 3 }), { button: false, reason: "" });
  for (const view of [{ near: true, shy: true }, { near: true, blocked: true }, { near: true, shy: true, blocked: true }]) {
    const { button, reason } = shutter({ taken: 1, ...view });
    assert.ok(!button && reason.length > 0 && reason.length <= 20, reason);
  }
});

test("비켜 가는 거리는 단추가 나오는 거리 안쪽에 넉넉히 떨어져 있다", () => {
  assert.ok(TURTLE.push < NEAR - 1.5, "the button shows well before the turtle minds");
  assert.ok(TURTLE.close < TURTLE.push && TURTLE.push < LEAVE);
  // Standing still beside it, even at the closest it allows, never hides the button.
  const turtle = newTurtle(), player = captain({ x: turtle.x - TURTLE.close - .05, z: turtle.z });
  run(turtle, player, 0, 3);
  assert.equal(turtle.shy, 0);
  assert.ok(apart(turtle, player) >= TURTLE.close - 1e-6);
  const seen = nearStep(null, [turtle], player, p => onScreenPlane(p, player.y));
  assert.equal(shutter({ near: seen.near, taken: 0, shy: turtle.shy > 0 }).button, true);
});

test("바짝 밀고 들어가면 거북이 비켜 가고, 손을 떼면 곧 다시 찍을 수 있다", () => {
  const turtle = newTurtle(), player = captain({ x: turtle.x - 3, z: turtle.z });
  let shyAt = null, time = 0;
  // Swim straight at it for a second.
  run(turtle, player, 0, 1, 60, dt => {
    time += dt;
    player.vx = 3.5;
    player.x += player.vx * dt;
    if (shyAt === null && turtle.shy > 0) shyAt = time;
  });
  assert.ok(shyAt !== null && shyAt >= TURTLE.patience, "a brief brush is forgiven: " + shyAt);
  assert.ok(apart(turtle, player) >= TURTLE.close - 1e-6, "it glides aside instead of being run into");
  assert.equal(shutter({ near: true, taken: 0, shy: turtle.shy > 0 }).reason, turtleWords.close);
  player.vx = 0;
  run(turtle, player, 0, TURTLE.shy + .3);
  assert.equal(turtle.shy, 0);
  assert.ok(away(turtle, player) < NEAR, "still within reach of the camera");
});

test("한 장을 찍으면 조금 더 가고, 선장이 천천히 따라잡을 빠르기로 간다", () => {
  const speed = SPEED.factor * SPEED.water;
  assert.ok(TURTLE.cruise < speed && TURTLE.cruise > speed * .7, "overtaken, but slowly");
  const turtle = newTurtle(), player = captain();
  run(turtle, player, 0, 6);
  assert.equal(turtle.s, 0, "it keeps to its first place until the first photograph");
  assert.ok(away(turtle, coursePoint(0)) <= 2 * TURTLE.circle + .01);
  // After the photograph it swims on, with the captain following two lengths behind.
  let fastest = 0;
  run(turtle, player, 1, 9, 60, dt => {
    player.x = turtle.x;
    player.z = turtle.z + 3.5;
    fastest = Math.max(fastest, turtle.speed);
    assert.ok(dt > 0);
  });
  assert.equal(turtle.s, TURTLE.stations[1]);
  assert.ok(fastest <= speed, "never faster than the captain: " + fastest);
  const [from, to] = SEA.grass;
  assert.ok(TURTLE.stations[1] > from && TURTLE.stations[1] < to, "the second place is in the meadow");
});

test("선장이 멀리 뒤처지면 거북이 기다린다", () => {
  const turtle = newTurtle(), player = captain();
  run(turtle, player, 1, 12);
  assert.ok(turtle.s < TURTLE.stations[1] - 3, "it has not left the captain behind: " + turtle.s);
  assert.ok(turtle.pace <= TURTLE.wait + .05);
  assert.ok(turtle.z > SEA.north && Math.abs(turtle.x) < 5);
});

test("세 번째는 숨 쉬러 오르는 장면이고, 길을 막으면 오르지 않는다", () => {
  assert.equal(breathLift(-1), 0);
  assert.equal(breathLift(TURTLE.rise + 1), 1);
  const turtle = newTurtle(2), side = captain({ x: turtle.x + 3, z: turtle.z + 1 });
  run(turtle, side, 2, TURTLE.linger + TURTLE.rise + 1);
  assert.ok(turtle.y > TURTLE.surface - .05 && turtle.up, "it reaches the surface");
  assert.equal(turtle.blocked, false);
  // Higher on the screen than its place on the sand: that is where the captain goes to meet it.
  assert.ok(onScreenPlane(turtle, side.y).z < turtle.z - 2.5);
  const waiting = newTurtle(2), ahead = captain();
  run(waiting, ahead, 2, 5, 60, () => {
    ahead.x = waiting.x + Math.cos(waiting.heading) * 2.4;
    ahead.z = waiting.z + Math.sin(waiting.heading) * 2.4;
  });
  assert.equal(waiting.blocked, true);
  assert.ok(waiting.y < TURTLE.depth + .2, "it waits below");
  assert.equal(shutter({ near: true, taken: 2, blocked: waiting.blocked }).reason, turtleWords.blocked);
  run(waiting, side, 2, TURTLE.rise + 1);
  assert.ok(waiting.y > TURTLE.surface - .1, "and goes up once the way is clear");
});

test("60Hz와 30Hz에서 거북이 같은 곳에 있다", () => {
  const places = [60, 30].map(hz => {
    const turtle = newTurtle(), player = captain();
    run(turtle, player, 0, 4, hz);
    run(turtle, player, 1, 7, hz, () => { player.x = turtle.x - 3; player.z = turtle.z + 1; });
    run(turtle, player, 2, 8, hz, () => { player.x = turtle.x - 3; player.z = turtle.z + 1; });
    return turtle;
  });
  assert.ok(Math.abs(places[0].s - places[1].s) < .15, places.map(t => t.s).join(" "));
  assert.ok(away(places[0], places[1]) < .35, String(away(places[0], places[1])));
  assert.ok(Math.abs(places[0].y - places[1].y) < .1);
});

test("손가락을 민 쪽으로 간다: 화면 기준이고 선장이 보던 쪽과 상관없다", () => {
  for (const heading of [0, Math.PI / 2, Math.PI, -2]) {
    for (const [ax, az] of [[1, 0], [-1, 0], [0, -1], [0, 1], [.7, -.7]]) {
      // Away from the corridor's sides, which slow a swimmer the way the rocks of other chapters do.
      const player = captain({ heading, x: -2.4 * Math.sign(ax) });
      const from = { x: player.x, z: player.z };
      for (let i = 0; i < 75; i++) swimStep(player, ax, az, 1 / 60);
      const dx = player.x - from.x, dz = player.z - from.z, length = Math.hypot(dx, dz);
      assert.ok(length > 1.5, "moved " + length);
      // The next half second goes where the thumb points, wherever the captain faced at first.
      const before = { x: player.x, z: player.z };
      for (let i = 0; i < 30; i++) swimStep(player, ax, az, 1 / 60);
      const stepX = player.x - before.x, stepZ = player.z - before.z, step = Math.hypot(stepX, stepZ);
      if (step > .5) assert.ok((stepX * ax + stepZ * az) / (step * Math.hypot(ax, az)) > .97, [heading, ax, az].join());
    }
  }
  const still = captain();
  for (let i = 0; i < 120; i++) swimStep(still, 0, 0, 1 / 60);
  assert.ok(Math.abs(still.y - SEA.swim) < .01 && Math.abs(still.z - captainStart.z) < .01);
});

test("누르면 선장이 알아서 거북 쪽을 본다", () => {
  const turtle = newTurtle();
  for (const heading of [0, 2, -3]) {
    const player = captain({ heading });
    for (let i = 0; i < 27; i++) player.heading = faceSubject(player.heading, player, turtle, 1 - Math.exp(-11 / 60));
    const wanted = Math.atan2(turtle.x - player.x, player.z - turtle.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(wanted - player.heading), Math.cos(wanted - player.heading))) < .05);
  }
});

test("사진은 선장이 있는 쪽에서, 그 부위가 앞에 오도록 그린다", () => {
  const turtle = { x: 2, y: -4, z: -9, heading: -Math.PI / 2 }, scale = 1.9;
  assert.equal(sideOf(turtle, { x: 5, z: -9 }), 1);
  assert.equal(sideOf(turtle, { x: -1, z: -9 }), -1);
  const head = photoView(0, turtle, 1, scale), shell = photoView(2, turtle, 1, scale);
  assert.ok(head.eye[2] < turtle.z, "the head is seen from ahead of the turtle");
  assert.ok(head.eye[0] > turtle.x && photoView(0, turtle, -1, scale).eye[0] < turtle.x);
  assert.ok(shell.eye[1] - turtle.y > 3.5, "the shell is seen from above");
  for (let i = 0; i < 3; i++) {
    const view = photoView(i, turtle, 1, scale);
    assert.ok(Math.hypot(...view.eye.map((v, k) => v - view.look[k])) < 5.5, "large in the frame");
  }
});

test("말: 영상이 아니라 사진이고, 한 줄씩 짧게 말한다", () => {
  const lines = [turtleWords.name, ...turtleWords.taken, turtleWords.close, turtleWords.blocked, turtleWords.done];
  for (const text of lines) {
    assert.ok(text.length <= 20, text);
    assert.doesNotMatch(text, /영상|잡|친구|식구/u, text);
  }
  const talk = dialogue.turtle.lines.map(line => line[2]).join(" ");
  assert.match(talk, /사진/u);
  assert.match(talk, /머리, 앞발, 등딱지/u);
  assert.doesNotMatch(talk, /따라가거나/u);
});

test("바위 쪽으로 밀려도 거북은 바위 속으로 들어가지 않고, 선장과 겹치지도 않는다", () => {
  for (const side of [-1, 1]) {
    const turtle = newTurtle(), player = captain({ x: turtle.x - side * 3, z: turtle.z });
    for (let i = 0; i < 360; i++) {
      // The captain keeps swimming straight at the turtle, toward one wall.
      const dx = turtle.x - player.x, dz = turtle.z - player.z, d = Math.hypot(dx, dz) || 1;
      swimStep(player, side * .9 + dx / d * .1, dz / d * .4, 1 / 60);
      stepTurtle(turtle, player, 0, 1 / 60);
      assert.ok(Math.abs(turtle.x) <= TURTLE.wall + 1e-9, `inside the rocks: ${turtle.x}`);
      const apart = Math.hypot(turtle.x - player.x, turtle.y - player.y, turtle.z - player.z);
      assert.ok(apart > TURTLE.close - .02, `never touched: ${apart}`);
    }
  }
});

test("사진을 찍다 만 뒤 다시 오면 선장은 거북에게서 처음만큼만 떨어져 시작한다", () => {
  assert.deepEqual(startFor(0), { ...captainStart });
  const first = Math.hypot(captainStart.x - newTurtle(0).x, captainStart.z - newTurtle(0).z);
  for (const taken of [1, 2]) {
    const turtle = newTurtle(taken), start = startFor(taken);
    const apart = Math.hypot(start.x - turtle.x, start.z - turtle.z);
    assert.ok(Math.abs(apart - first) < 1.2 && apart < TURTLE.far, `${taken}: ${apart}`);
    assert.ok(Math.abs(start.x) < 4 && start.z > turtle.z, "behind the turtle, inside the corridor");
  }
});

test("숨 쉬러 올라간 거북은 선장이 올 때까지 위에서 기다린다", () => {
  const turtle = newTurtle(2), away = captain({ x: turtle.x, z: turtle.z + 9 });
  for (let i = 0; i < 60 * 30; i++) stepTurtle(turtle, away, 2, 1 / 60);
  assert.equal(turtle.lift, 1, "still up after half a minute alone");
  const beside = captain({ x: turtle.x + 3, z: turtle.z + 1 });
  let down = 0;
  for (let i = 0; i < 60 * 12 && !down; i++) { stepTurtle(turtle, beside, 2, 1 / 60); if (turtle.lift < .05) down = i / 60; }
  assert.ok(down > TURTLE.breath && down < TURTLE.breath + TURTLE.dive + .2, `it dives again once seen: ${down}`);
});
