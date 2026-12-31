// Five branches, then five living clams on the same rock as in the summer.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid72";
import { clamp, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid72";
import { crossing, distance, HOLES, LIVING } from "./yaeyama3-hands-rules.mjs?v=kid72";
import { bottom, clamRock, garden, night } from "./yaeyama3-bloom-art.mjs?v=kid72";
import { loadLife } from "./yaeyama-life.mjs?v=kid72";

const words = {
  coral: n => "산호를 살짝 비춰요. " + n + " / 5",
  eating: "촉수로 먹이를 먹어요.",
  rock: n => "등불을 끌어 살빛이 보이는 조개를 찾아요. " + n + " / 5",
  done: "조개 다섯이 살아 있어요!",
};

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave } = {}) {
  const stage = await handStage(host, { name: "한밤의 산호와 조개", flat: true, reduced, onLeave, audio });
  const make = await loadLife(["clam"]);
  if (stage.closed) return { close: stage.close, stage, get state() { return { step: "closed" }; } };
  const { scene } = stage;
  bottom(scene);
  const gardens = [garden(scene, false), garden(scene, true)], rock = clamRock(scene, make);
  const shine = night(stage);
  const aim = new T.Vector2(), light = aim.clone(), lamp = aim.clone();
  const labels = LIVING.map(() => {
    const label = stage.el("span", "hands-number quiet");
    label.hidden = true;
    return label;
  });
  let wide, scale, tips, order, queue, phase, step, age, since, held = false, sent = false;
  const px = p => p && stage.project(p.x, p.y, 0);
  const next = () => tips.find((_, i) => !order.includes(i) && !queue.includes(i));
  function hint() {
    if (!again && next()) stage.hint(() => px(lamp), () => px(next()));
    else stage.hint(null);
  }
  function layout(width, height) {
    wide = width >= height;
    stage.look(0, 0, 0, wide ? 7.92 : 4.28, wide ? 3.93 : 6.15, true);
    gardens.forEach((g, i) => g.group.visible = phase === "coral" && i === +wide);
    rock.group.visible = phase === "rock";
    rock.group.scale.setScalar(wide ? 1.43 : 1.22);
    scale = wide ? .92 : 1;
    tips = phase === "rock" ? rock.tips.map(v => v.clone().multiplyScalar(rock.group.scale.x)) : gardens[+wide].tips;
    aim.set(wide ? -2.95 : -.14, wide ? -.6 : -1.97);
    light.copy(aim);
    lamp.copy(aim);
    lamp.y -= .71 * scale;
  }
  function begin(name) {
    age = 0;
    since = 1;
    held = false;
    step = phase = name;
    for (const label of labels) label.hidden = true;
    order = [];
    queue = [];
    const { width, height } = stage.size;
    layout(width, height);
    stage.say(words[name](0));
    hint();
  }
  // A fingertip can take either the lantern itself or its pool. Only count the swept part
  // of a stroke, never the jump from the last resting place to the next touch.
  function move(p, first) {
    const a = aim.clone(), h = stage.onto(p.x, p.y);
    const r = stage.room, low = stage.onto(r.left, r.bottom), high = stage.onto(r.right, r.top);
    aim.set(clamp(h.x, low.x + .24, high.x - .24), clamp(h.y, low.y + .84 * scale, high.y - .22));
    if (first && distance(h, lamp) < .5) { aim.copy(a); return; }
    if (first || p.travel < 6) return;
    const radius = (phase === "rock" ? .44 : .59) * scale;
    const hits = tips.map((v, i) => ({ i, t: crossing(a, aim, v, radius) }));
    hits.sort((a, b) => a.t - b.t);
    for (const { i, t } of hits) if (t < Infinity && !order.includes(i) && !queue.includes(i)) queue.push(i);
  }
  function count() {
    const i = queue.shift();
    order.push(i);
    const label = labels[i];
    since = 0;
    const n = order.length, clam = phase === "rock";
    stage.say(words[phase](n));
    stage.cue([clam ? 420 : 320, 490 + n * 53, .14, .06], .2);
    label.textContent = n;
    label.hidden = false;
    if (n === tips.length) {
      held = false;
      // Keep the last subject in the light even after a fast sweep has travelled beyond it.
      aim.copy(tips[i]);
      age = 0;
      step = clam ? "done" : "feed";
      stage.say(clam ? words.done : words.eating, true);
    }
    hint();
  }
  stage.onSize = layout;
  begin("coral");
  stage.play({
    take(p) {
      if (step !== phase) return;
      held = true;
      move(p, true);
    },
    move(p) { if (held) move(p, false); },
    drop() { held = false; },
    frame(dt, time) {
      age += dt;
      since += dt;
      if (queue.length && since >= .28) count();
      if (step === "feed" && age > 2.67) begin("rock");

      const fade = step === "feed" ? 1 - smooth((age - 2.16) / .51) : phase === "rock" ? smooth(age / .42) : 1;
      // Give even a quick sweep a visible pass over each shell, in the order visited.
      const subject = since < .18 && order.length ? tips[order.at(-1)] : aim;
      light.lerp(subject, reduced ? 1 : toward(31, dt));
      lamp.copy(light);
      lamp.y -= .71 * scale;
      shine(light, fade, scale);
      const coral = phase === "coral";
      if (coral) gardens[+wide].draw(time, reduced);
      for (const i of order) {
        const v = px(tips[i]), above = (coral ? .51 : .34) * stage.unit;
        labels[i].style.opacity = coral ? .81 * fade : 1;
        labels[i].style.transform = "translate(" + v.x + "px," + (v.y - above) + "px) translate(-50%,-50%)";
      }
      if (!sent && step === "done" && age > 2.15) { sent = true; onDone?.({ clams: LIVING.length }); }
    },
  });
  hint();
  return { close: stage.close, stage, get state() {
    return { step, age, held, count: order.length, order: order.slice(), moving: queue.length > 0 || step === "feed",
      at: px(lamp), to: next() ? px(next()) : null, sites: tips.map(px), empty: phase === "rock" ?
        HOLES.flatMap(([x, z], i) => LIVING.includes(i) ? [] : [px({ x: x * rock.group.scale.x, y: -z * rock.group.scale.x })]) : [] };
  } };
}
