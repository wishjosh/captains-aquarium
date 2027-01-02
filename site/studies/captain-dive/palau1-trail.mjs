// A choice of ways, with no compass pointing out the answer. Look for
// the short stems, cross two gaps and stop where the floor falls away.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid79";
import { LandCaptain } from "./harbor-captain.mjs?v=kid79";
import { drawn, newWalker, walk, walkIntent } from "./harbor-rules.mjs?v=kid79";
import { stickAxes, stickCenter, STICK_RANGE } from "./reef-controls.mjs?v=kid79";
import { handStage } from "./yaeyama-hands-stage.mjs?v=kid79";
import { action } from "./palau1-hands.mjs?v=kid79";
import { edge, end, follow, gap, nextPrint } from "./palau1-grass-rules.mjs?v=kid79";
import { shallows, shadow } from "./palau1-meadow.mjs?v=kid79";

export async function open(host, { onDone, ...options } = {}) {
  const file = new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid79", import.meta.url);
  const asset = await new GLTFLoader().loadAsync(file.href);
  const stage = await handStage(host, { ...options, name: "듀공의 길", pitch: .91, flat: true });
  const sea = shallows(stage, { trail: true });
  const walker = newWalker(0, .68), hero = new LandCaptain(asset, stage.scene);
  const shade = shadow(stage.scene, .49, .43);
  const done = action(stage, "다음으로", () => onDone?.({ trail: true }));
  done.hidden = true;
  const pad = stage.el("div"), grip = stage.el("i", "", pad);
  const art = new URL("./reef-stick.svg?v=kid79", import.meta.url);
  pad.style.cssText = "position:absolute;width:140px;height:140px;transform:translate(-50%,-50%);background:center/contain no-repeat url(" + art + ")";
  grip.style.cssText = "position:absolute;left:46px;top:46px;width:48px;height:48px;border-radius:50%;box-sizing:border-box;border:2px solid var(--text);background:radial-gradient(circle at 35% 25%,var(--paper),var(--cloud) 62%,var(--cloud-edge))";
  pad.hidden = true;
  let step = 1, last = 0, began = false, help = 0, shut = null;
  const goal = () => nextPrint(Math.min(step, end));
  const guide = () => {
    const { width, height } = stage.size;
    const from = { x: width * .42, y: height * .79 };
    stage.hint(() => from, () => {
      const p = goal(), d = gap(p, walker) || 1;
      return { x: from.x + 61 * (p.x - walker.x) / d, y: from.y + 61 * (p.z - walker.z) / d };
    });
  };
  function take(h) {
    if (step > end) return;
    const { width, height } = stage.size;
    const c = stickCenter(h.x, h.y, width, height);
    pad.style.left = c.x + "px";
    pad.style.top = c.y + "px";
    pad.hidden = false;
  }
  // `shut`: since when he has stood at the end of a wrong way.
  const clear = p => { const held = edge(p, step); if (held) shut ??= stage.time; return held; };
  function frame(dt, t) {
    const h = stage.hand;
    const dx = !pad.hidden ? h.x - h.px : 0, dy = !pad.hidden ? h.y - h.py : 0;
    const { x, z } = stickAxes(dx, dy);
    grip.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
    walk(walker, walkIntent(dx, dy, walker.walking), dt, { clear, run: 3.02 });
    const at = drawn(walker);
    hero.draw({ ...at, phase: walker.phase, moving: walker.moving, jog: walker.jog, snap: t < .12 }, stage.reduced ? 0 : t);
    shade.position.set(at.x + .08, .018, at.z + .06);
    stage.look(at.x, 0, at.z - 1.26, 11.2, 8.6, true);
    sea(t, .36);
    if (!began) { guide(); began = true; }
    const next = follow(step, walker);
    if (step !== next) {
      last = t;
      help = 0;
      shut = null;
      stage.hint(null);
      step = next;
      if (step > end) {
        pad.hidden = true;
        done.hidden = false;
        stage.cue("signal");
      }
    }
    if (step > end) stage.say("길이 깊은 물로 사라져요", true);
    else {
      // First he may go and see for himself. He is asked once a way has ended before him, and told only when he stays there.
      const late = Math.max(t - last - 10, shut === null ? -1 : t - shut - 4);
      if (late > 12 && help < 2) { guide(); help = 2; }
      else if (late > 0 && help < 1) help = 1;
      stage.say(help === 2 ? "짧은 풀 쪽으로 손을 밀어요" : help === 1 ? "어느 쪽 풀이 짧을까요?" : "듀공이 지나간 길을 따라가요");
    }
  }
  stage.play({ frame, take, drop() { pad.hidden = true; } });
  return { close: stage.close, get state() { return { step, end, x: walker.x, z: walker.z, finished: step > end }; } };
}
