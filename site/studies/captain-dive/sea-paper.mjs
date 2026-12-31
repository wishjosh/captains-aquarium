// Hand scenes with paper are drawn flat, with a pen, on the stage of the others: its way out, its line, its finger and its sounds stay the same.
import { handStage } from "./yaeyama-hands-stage.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";

const LOOK = paint.palauPromise;
// The planks of a boat's deck.
function deck(pen, w, h) {
  const wide = 58;
  for (let i = 0; i * wide < h; i++) { pen.fillStyle = LOOK.deck[(i * 2 + (i >> 1)) % 3]; pen.fillRect(0, i * wide, w, wide); pen.fillStyle = LOOK.seam; pen.globalAlpha = .5; pen.fillRect(0, i * wide - 1, w, 2); pen.globalAlpha = 1; }
}
// `ground(pen, w, h)`: what the paper lies on.
export async function paperStage(host, options, name, ground = deck) {
  const stage = await handStage(host, { ...options, name, flat: true }), sheet = stage.el("canvas"), pen = sheet.getContext("2d");
  sheet.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  let ratio = 1, w = 1, h = 1;
  stage.onSize = (width, height) => {
    w = width; h = height;
    ratio = Math.min(2, devicePixelRatio || 1);
    sheet.width = Math.round(w * ratio);
    sheet.height = Math.round(h * ratio);
  };
  // A button at the foot of the picture, in the middle; `side` -1 or 1: one of two beside each other.
  function action(text, run, { side = 0, quiet = false } = {}) {
    const button = stage.el("button", "key compact" + (quiet ? " quiet-key" : ""));
    button.type = "button";
    button.textContent = text;
    button.style.cssText = `position:absolute;pointer-events:auto;left:50%;transform:translateX(${side ? side < 0 ? "calc(-100% - 5px)" : "5px" : "-50%"});bottom:max(16px,env(safe-area-inset-bottom));min-height:48px;padding-inline:20px`;
    button.addEventListener("click", () => { if (!stage.closed && !button.hidden) run(); });
    button.hidden = true;
    return button;
  }
  return { stage, pen, action, get w() { return w; }, get h() { return h; },
    // One picture: the ground, then `draw`.
    picture(draw) {
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      ground(pen, w, h);
      draw(pen);
    } };
}
// A leaf of paper with its shadow, its middle at (x, y); what is drawn on it is drawn from its corner.
export function leaf(pen, x, y, w, h, turn, draw) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.translate(-w / 2, -h / 2);
  pen.globalAlpha = .28;
  pen.fillStyle = paint.dinghy.shadow;
  pen.fillRect(5, 7, w, h);
  pen.globalAlpha = 1;
  pen.fillStyle = LOOK.leaf;
  pen.fillRect(0, 0, w, h);
  pen.strokeStyle = LOOK.leafEdge;
  pen.lineWidth = 1.5;
  pen.strokeRect(0, 0, w, h);
  draw(pen);
  pen.restore();
}
const families = new WeakMap();
export function font(stage, size, weight = 750) {
  if (!families.has(stage)) families.set(stage, getComputedStyle(stage.over).fontFamily);
  return `${weight} ${size}px ${families.get(stage)}`;
}
