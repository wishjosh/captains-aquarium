import { measureLine, pullNet, readLeaf } from "./forest-hand-rules.mjs?v=kid52";

const svgNS = "http://www.w3.org/2000/svg";
const empty = () => ({ x: 0, y: 0, amount: 0 });
export function forestHands(hud, start, finish) {
  const work = document.createElement("button"), guide = document.createElementNS(svgNS, "svg"), tip = document.createElement("span");
  const hand = document.createElementNS(svgNS, "path"), road = document.createElementNS(svgNS, "path"), read = document.createElementNS(svgNS, "path");
  const ticks = document.createElementNS(svgNS, "path"), length = document.createElement("output");
  work.className = "forest-grasp";
  work.type = "button";
  work.innerHTML = '<span aria-hidden="true"></span>';
  guide.classList.add("forest-hand-guide");
  guide.setAttribute("aria-hidden", "true");
  road.classList.add("forest-hand-road");
  read.classList.add("forest-hand-read");
  ticks.classList.add("forest-hand-ticks");
  hand.classList.add("forest-hand-icon");
  hand.setAttribute("d", "M-7 17V1l-3 2c-2 1-4-1-2-3l5-6v-9c0-4 6-4 6 0v8l7 2c3 1 4 4 3 7l-3 15z");
  guide.append(road, read, ticks, hand);
  tip.className = "hand-photo-tip forest-hand-tip";
  length.className = "forest-hand-length";
  length.hidden = true;
  hud.append(guide, work, tip, length);
  let job = null, pointer, last, geometry, state = empty(), tried = false, helped = false;
  const bound = (n, low, high) => Math.max(low, Math.min(high, n));
  function end() {
    if (pointer == null) return;
    const id = pointer;
    pointer = null;
    if (work.hasPointerCapture(id)) work.releasePointerCapture(id);
  }
  function move(e) {
    if (e.pointerId !== pointer || !geometry) return;
    const rect = hud.getBoundingClientRect(), next = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (next.x < 0 || next.y < 0 || next.x >= rect.width || next.y >= rect.height) { end(); return; }
    if (job.kind === "c") state = pullNet(state, next.x - last.x, next.y - last.y);
    else state.amount = readLeaf(state.amount, geometry.from, geometry.to, next, helped ? 58 : 32);
    last = next;
    if (state.amount >= 1) { end(); finish(job); }
  }
  work.addEventListener("pointerdown", e => {
    if (!job || e.button || !e.isPrimary || pointer != null || !start(job)) return;
    e.preventDefault();
    tried = true;
    pointer = e.pointerId;
    const rect = hud.getBoundingClientRect();
    last = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    work.setPointerCapture(e.pointerId);
  });
  work.addEventListener("pointermove", move);
  work.addEventListener("pointerup", e => {
    if (e.pointerId !== pointer) return;
    move(e);
    helped ||= state.amount < .25;
    end();
  });
  for (const type of ["pointercancel", "lostpointercapture"]) work.addEventListener(type, e => { if (e.pointerId === pointer) end(); });
  work.addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("blur", end);
  function ruler(from, to, amount) {
    road.setAttribute("d", `M${from.x} ${from.y}L${to.x} ${to.y}`);
    read.setAttribute("d", amount > 0 ? `M${from.x} ${from.y}V${from.y + (to.y - from.y) * amount}` : "");
    const marks = [];
    for (let i = 1; i <= 11 * amount; i++) {
      const y = from.y + (to.y - from.y) * i / 11;
      marks.push(`M${from.x - 9} ${y}h${i % 5 ? 7 : 15}`);
    }
    ticks.setAttribute("d", marks.join(""));
  }
  length.addEventListener("animationend", () => {
    length.hidden = true;
    if (!job) guide.style.display = "none";
  });
  function draw(next, from, to, top) {
    if (next !== job) { end(); state = empty(); tried = false; helped = false; job = next; }
    work.hidden = !job;
    guide.style.display = job || !length.hidden ? "" : "none";
    tip.hidden = !job;
    if (!job) return;
    const w = hud.clientWidth, h = hud.clientHeight;
    const inBox = (p, minY) => ({ x: bound(p.x, 28, w - 28), y: bound(p.y, minY, h - 40) });
    if (job.kind === "m") ({ from, to } = pointer != null && geometry ? geometry : measureLine(from, w, h, top));
    else from = inBox(from, Math.min(h * .66, top + 84));
    const x = job.kind === "c" ? from.x + state.x : from.x + (to.x - from.x) * state.amount;
    const y = job.kind === "c" ? from.y + state.y : from.y + (to.y - from.y) * state.amount;
    const at = inBox({ x, y }, Math.min(h * .4, top + 26));
    const label = job.kind === "c" ? "그물을 잡아당겨요" : "감태 밑동에서 끝까지 올려요";
    tip.textContent = label;
    work.setAttribute("aria-label", label);
    work.dataset.kind = job.kind;
    work.style.left = at.x + "px";
    work.style.top = at.y + "px";
    work.style.setProperty("--done", state.amount);
    if (job.kind === "m") ruler(from, to, state.amount);
    else for (const path of [road, read, ticks]) path.setAttribute("d", "");
    hand.style.display = tried ? "none" : "";
    hand.style.setProperty("--motion-x", `${job.kind === "c" ? (at.x > w / 2 ? -36 : 36) : to.x - from.x}px`);
    hand.style.setProperty("--motion-y", `${job.kind === "c" ? -28 : to.y - from.y}px`);
    hand.setAttribute("transform", `translate(${bound(at.x + 14, 23, w - 23)} ${bound(at.y + 17, 23, h - 23)})`);
    geometry = { from, to };
  }
  draw(null);
  return {
    draw, end,
    measured(value, label) {
      if (!geometry) return;
      ruler(geometry.from, geometry.to, 1);
      length.value = value + "cm";
      length.setAttribute("aria-label", label);
      length.style.left = geometry.to.x + "px";
      length.style.top = (geometry.to.y - 8) + "px";
      length.hidden = true;
      void length.offsetWidth;
      length.hidden = false;
    },
    get state() { return state; },
  };
}
