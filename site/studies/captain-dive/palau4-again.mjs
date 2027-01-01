import { T } from "./yaeyama-hands-stage.mjs?v=kid75";
import { lantern } from "./yaeyama3-lantern.mjs?v=kid75";
import { clamp, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";
import { closeView, action, tally, juveniles } from "./palau1-hands.mjs?v=kid75";
import { afterDark, shine, gap } from "./palau1-grass-rules.mjs?v=kid75";

export async function open(host, { spots, seen = 5, onDone, ...options } = {}) {
  const make = await juveniles();
  const { stage, sea } = await closeView(host, options, true);
  const list = afterDark(spots, seen), lamp = lantern(), light = { x: 0, z: 4.1 };
  const items = list.map(p => {
    const a = make(stage);
    a.body.rotation.y = a.shade.rotation.y = seed(p.i) * 6.28;
    a.body.position.set(p.x, .01, p.z);
    a.shade.position.set(p.x, .008, p.z);
    a.shade.material.opacity = .41;
    const mark = new T.Mesh(new T.RingGeometry(.53, .57, 30).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: paint.glow.core, transparent: true, depthWrite: false }));
    stage.scene.add(mark);
    mark.position.set(p.x, .03, p.z);
    return { ...a, mark };
  });
  stage.scene.add(lamp);
  const num = tally(stage);
  let total = 0, searching = false, since = 0;
  const done = action(stage, "여기까지 적기", () => onDone?.({ seen: total }));
  done.hidden = true;
  const show = () => { num.textContent = "오늘 보인 수 " + total; };
  const scr = p => stage.project(p.x, 0, p.z);
  const aim = { ...light };
  function move(h) {
    if (!searching && h.travel < 7) return;
    searching = true;
    const at = stage.onto(h.x, h.y - 19, "y", 0);
    aim.x = clamp(at.x, -3.4, 3.4);
    aim.z = clamp(at.z, -3.64, 3.76);
  }
  function frame(dt, t) {
    if (searching) {
      const k = stage.reduced ? 1 : toward(17, dt);
      light.x += (aim.x - light.x) * k;
      light.z += (aim.z - light.z) * k;
    }
    sea(t, 0, light);
    lamp.position.set(light.x + .24, .94, light.z + .85);
    lamp.rotation.x = -.54;
    lamp.userData.update(dt, .86);
    const found = searching ? shine(list, light, dt) : 0;
    if (found !== total) {
      total = found;
      show();
      stage.cue("notch");
      since = t;
      stage.hint(null);
    }
    for (const [i, p] of list.entries()) {
      const a = items[i], d = gap(p, light), inLight = searching && d < 1.52;
      a.body.visible = a.shade.visible = inLight;
      a.mark.visible = p.found;
      a.mark.material.opacity = .32 + .58 * (1 - smooth(d - .8));
      if (inLight) a.update(dt, .24, 0);
    }
    // That he may stop comes only after one has shown, or a while of looking.
    const enough = total > 0 || t > 20;
    done.hidden = !enough;
    if (total && t - since < 2.2) stage.say("한 마리씩 헤아려요", true);
    else if (searching && t - since > 13 && total < list.length) stage.say("놓았던 자리 둘레를 비춰 봐요");
    else stage.say(searching && enough ? "보인 만큼만 적어도 돼요" : "새벽에 놓은 해삼을 찾아요");
    if (t - since > 20 && total < list.length) {
      since = t;
      stage.hint(() => scr(light), () => scr(list.find(p => !p.found)?.from ?? light));
    }
  }
  stage.hint(() => scr(light), () => scr({ x: -.62, z: .72 }));
  show();
  stage.play({ move, frame, close() { for (const a of items) a.dispose?.(); } });
  return { close: stage.close, get state() { return { seen: total, light: { ...light }, searching }; } };
}
