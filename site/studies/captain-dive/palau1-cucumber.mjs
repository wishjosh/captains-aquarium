import { T } from "./yaeyama-hands-stage.mjs?v=kid68";
import { smooth, mix, seed } from "./yaeyama-hands-rules.mjs?v=kid68";
import { bits } from "./yaeyama-hands-shapes.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";
import { closeView, basket, action, tally, juveniles } from "./palau1-hands.mjs?v=kid68";
import { bed, gap, hide, place } from "./palau1-grass-rules.mjs?v=kid68";

export async function open(host, { count = 8, onDone, ...options } = {}) {
  const make = await juveniles();
  const { stage, sea, group } = await closeView(host, options);
  basket(group);
  const spots = [], animals = Array.from({ length: count }, (_, i) => {
    const a = make(stage);
    const x = (i % 4 - 1.5) * .76, z = (Math.floor(i / 4) - .5) * .69;
    return { ...a, x, z, angle: 1.12 + seed(i) * .94, i };
  });
  const sand = bits(stage.scene, paint.tank.sandShade, 70, .039);
  const num = tally(stage);
  const done = action(stage, "다음으로", () => onDone?.({ placed: spots.length, spots }));
  done.hidden = true;
  let held, last = 0, sunrise = null, finished = false, cancelled = false;
  const show = () => { num.textContent = "놓은 수 " + spots.length + " / " + count; };
  const home = a => ({ x: group.position.x + a.x, z: group.position.z + a.z, y: .675 });
  const screen = p => stage.project(p.x, p.y ?? 0, p.z);
  const free = () => animals.filter(a => !a.path);
  const point = (p, height = 0) => stage.onto(p.x, p.y, "y", height);
  function guide() {
    const a = free()[0], patch = place({ x: -.4, z: -.4 }, spots).to;
    stage.hint(() => screen(home(a)), () => screen(patch));
  }
  const ring = new T.Mesh(new T.RingGeometry(.44, .475, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.okinawa.net, transparent: true, depthWrite: false }));
  stage.scene.add(ring);
  ring.visible = false;
  const ripple = ring.clone();
  ripple.material = ring.material.clone();
  stage.scene.add(ripple);
  let contact = -1;
  function take(hand) {
    cancelled = false;
    if (sunrise !== null || spots.length === count) return;
    const p = point(hand, .675);
    if (Math.hypot((p.x - group.position.x) / 2.35, (p.z - group.position.z) / 1.43) > 1) return;
    held = free().sort((a, b) => gap(p, home(a)) - gap(p, home(b)))[0];
    stage.cue("grab");
    last = stage.time;
  }
  // The finger carries one animal. Slowing down lowers it and its shadow
  // comes up to meet it. A flick never imparts its velocity to the animal.
  const overBed = h => {
    const p = point(h);
    return gap(p, bed(p)) <= .83 && gap(point(h, .675), group.position) >= 1.46;
  };
  function move() { last = stage.time; }
  function drop(hand) {
    if (!held) return;
    const a = held;
    held = null;
    ring.visible = false;
    const p = point(hand);
    if (cancelled || hand.travel < 16 || !overBed(hand)) {
      stage.say("바구니에서 모래로 끌어 봐요");
      guide();
      return;
    }
    a.path = place(p, spots);
    spots.push(a.path.to);
    a.began = stage.time;
    const gentle = stage.time - last >= .14;
    a.lower = stage.reduced ? .1 : gentle ? .18 : .46;
    a.high = Math.max(a.body.position.y, a.path.terrain === "stone" ? .46 : .2);
    contact = stage.time + a.lower * .46;
    ripple.position.set(a.path.from.x, .53, a.path.from.z + .27);
    a.crawl = a.path.distance > .01 ? .58 + a.path.distance * (stage.reduced ? .36 : .96) : 0;
    a.rest = a.began + a.lower + a.crawl;
    stage.cue(gentle ? [480, 645, .15, .055] : [420, 505, .08, .04]);
    show();
    if (spots.length === count) {
      stage.hint(null);
      sunrise = Math.max(...animals.map(a => a.rest)) + .33;
    } else guide();
    stage.say(a.crawl ? "해삼이 모래로 기어가요" : "고운 모래에 살며시 놓아요", !a.crawl);
    last = stage.time;
  }
  const cancel = e => { if (stage.hand.id === e.pointerId) cancelled = true; };
  for (const name of ["pointercancel", "lostpointercapture"]) stage.over.parentNode.addEventListener(name, cancel, true);
  function draw(a, dt, time, elapsed) {
    const { body, shade, i, path } = a;
    let yaw = a.angle, p, crawl = 0, bury = 0;
    if (path) {
      const { from, to, terrain } = path, age = time - a.began;
      const u = a.crawl ? smooth((age - a.lower) / a.crawl) : 1;
      const arc = stage.reduced ? 0 : Math.sin(u * 3.14) * .075 * Math.sin(age * 13);
      const over = (terrain === "stone" ? .34 : terrain === "grass" ? .23 : 0) * (1 - smooth(u / .68));
      p = { x: mix(from.x, to.x, u) + arc, z: mix(from.z, to.z, u), y: mix(a.high, over, smooth(age / a.lower)) };
      if (a.crawl) yaw = Math.atan2(to.x - from.x, to.z - from.z) + arc * 2;
      crawl = u < 1 ? 1 : .13;
      bury = hide(i, elapsed);
      // Small grains well up at the nose, then slide back over the tail.
      if (!stage.reduced && bury > 0 && bury < 1 && (a.dust ?? 0) < bury) {
        const along = .32 - .65 * bury;
        sand.throw({ x: to.x + along * Math.sin(yaw), y: .03, z: to.z + along * Math.cos(yaw), floor: 0 },
          { n: 4, spread: .12, up: .58, out: .36, fall: 1.8, life: .64 });
        a.dust = bury + .14;
      }
      if (bury === 1) { body.visible = shade.visible = false; return; }
    } else if (held === a && stage.hand.travel >= 10) {
      const ready = overBed(stage.hand);
      p = ready ? bed(point(stage.hand)) : point(stage.hand);
      const settled = ready ? smooth((time - last) / .22) : 0;
      p.y = stage.reduced ? .64 : mix(1.08, .26, settled);
      ring.visible = ready;
      ring.position.set(p.x, .03, p.z);
      ring.scale.setScalar(1.18 - .26 * settled);
      ring.material.opacity = .57 + .4 * settled;
    } else p = home(a);
    a.update(dt, crawl, bury);
    body.position.set(p.x, p.y, p.z);
    body.rotation.y = shade.rotation.y = yaw;
    shade.position.set(p.x + p.y * .09, path || a === held && stage.hand.travel >= 10 ? .017 : .66, p.z + .03);
    shade.material.opacity = (.29 - p.y * .15) * (1 - bury);
  }
  function frame(dt, t) {
    const elapsed = sunrise === null ? 0 : t - sunrise;
    sea(t, smooth(elapsed / 3.6));
    for (const a of animals) draw(a, dt, t, elapsed);
    sand.step(dt);
    const lap = (t - contact) / .63;
    ripple.visible = !stage.reduced && lap >= 0 && lap < 1;
    if (ripple.visible) {
      ripple.scale.setScalar(.77 + 1.14 * lap);
      ripple.material.opacity = .7 * (1 - smooth(lap));
    }
    if (sunrise !== null && elapsed >= 0) {
      if (!finished && animals.every(a => !a.body.visible)) {
        finished = true;
        done.hidden = false;
        stage.cue("signal");
      }
      stage.say(finished ? "해삼이 어디로 갔을까요?" : "해가 떠요. 해삼을 살펴봐요", finished);
    } else if (!held && t - last > 6 && spots.length < count) stage.say("바구니에서 모래로 끌어 봐요");
  }
  show();
  guide();
  stage.say("해삼이 살기 좋은 자리를 찾아요");
  stage.play({ take, move, drop, frame, close() { for (const a of animals) a.dispose?.(); } });
  return { close: stage.close, get state() { return { placed: spots.length, spots, finished, sunrise, held: !!held }; } };
}
