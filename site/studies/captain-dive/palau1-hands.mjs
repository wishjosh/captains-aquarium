import { T, handStage } from "./yaeyama-hands-stage.mjs?v=kid79";
import { paint } from "./palette.mjs?v=kid79";
import { pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid79";
import { loadPalauLife } from "./palau-life.mjs?v=kid79";
import { shadow, shallows } from "./palau1-meadow.mjs?v=kid79";

export function action(stage, text, run) {
  const button = stage.el("button", "key compact");
  button.type = "button";
  button.textContent = text;
  button.style.cssText = "position:absolute;pointer-events:auto;bottom:max(14px,env(safe-area-inset-bottom));right:14px";
  button.addEventListener("click", () => {
    if (stage.closed || stage.hand.held || button.disabled) return;
    button.disabled = true;
    run();
  });
  return button;
}

export function tally(stage) {
  const count = stage.el("div", "hands-number");
  count.style.cssText = "top:16px;left:auto;right:12px;font-size:16px";
  count.setAttribute("role", "status");
  return count;
}

export async function closeView(host, options, night = false) {
  const stage = await handStage(host, { ...options, name: night ? "밤에 다시 찾기" : "어린 해삼 놓기", pitch: 1.03, flat: true });
  const sea = shallows(stage, { night, lantern: night });
  const group = new T.Group();
  stage.scene.add(group);
  stage.onSize = (w, h) => {
    const wide = w > h;
    group.position.set(wide ? -5.85 : 0, .15, wide ? 1.4 : 5.14);
    if (wide) stage.look(night ? 0 : -.9, 0, 0, night ? 10 : 14.9, 7.33, true);
    else stage.look(0, 0, night ? .04 : .97, 7.63, night ? 6.96 : 9.08, true);
  };
  if (night) stage.foot = 72;
  return { stage, sea, group };
}

export function basket(group) {
  const b = pieces(), straw = paint.okinawaHands.rock.basket, wood = paint.ship.oak;
  b.add(new T.CylinderGeometry(1.01, .88, .48, 24), wood, put(0, .24, 0, 0, 0, 0, 1.89, 1, 1));
  for (let i = 0; i < 4; i++) {
    b.add(new T.TorusGeometry(.91 + .038 * i, .059, 6, 32), i % 2 ? straw : paint.urchinWork.crate,
      put(0, .12 + .13 * i, 0, Math.PI / 2, 0, 0, 1.88, 1, 1));
  }
  for (let i = 0; i < 34; i++) {
    const a = i * Math.PI / 17;
    b.add(new T.TorusGeometry(.085, .027, 4, 9), i % 2 ? wood : straw,
      put(1.92 * Math.sin(a), .51, 1.024 * Math.cos(a), 0, a + Math.PI / 2));
  }
  for (const s of [-1, 1]) b.add(new T.TorusGeometry(.33, .06, 5, 16), straw, put(1.91 * s, .5, 0, Math.PI / 2, 0, 0, .8, 1, 1));
  b.add(new T.CircleGeometry(.977, 32), paint.okinawa.depths[3][1], put(0, .49, 0, -Math.PI / 2, 0, 0, 1.88, 1, 1));
  for (const [a, length] of [[.6,.73], [2.36,.45], [3.17,.27]]) {
    b.add(new T.TorusGeometry(.837, .018, 4, 14, length), paint.okinawa.foam, put(0, .51, 0, -Math.PI / 2, 0, a, 1.67, 1, 1));
  }
  group.add(b.mesh({ side: T.DoubleSide }));
}

export async function juveniles() {
  const make = await loadPalauLife(["cucumber"]);
  let phase = 0;
  return stage => {
    phase += 2.4;
    const body = make("cucumber", { length: .88, phase });
    stage.scene.add(body);
    return {
      body, shade: shadow(stage.scene, .19, .42),
      update(dt, crawl, bury) { body.userData.update(stage.reduced ? 0 : dt, { crawl, bury }); },
      dispose: body.userData.dispose,
    };
  };
}
