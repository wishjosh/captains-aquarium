// The hand laid on the lamp: a round key that lies over the lamp in the picture. It is held down; how far the lamp is covered is
// told by the rule (`coverLamp`), and the ring about the key fills with it. A tap counts for a part, and so does a press of Enter.
const face = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="44" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>
  <g stroke="var(--text)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-13 -20a13 13 0 0 1 26 0" fill="none"/><path d="M-17 -20h34l-4 8h-26z" fill="var(--mint)"/>
    <rect x="-13" y="-12" width="26" height="27" rx="5" fill="var(--butter)"/><path d="M-17 15h34v7h-34z" fill="var(--mint)"/>
    <path d="M-24 6c5-7 12-9 19-8l17 2c4 1 4 6 0 6h-9l15 1c4 1 4 6 0 6H6l10 1c4 1 3 6-1 6H-4c-9 0-14-4-20-8z" fill="var(--paper)"/>
  </g></svg>`;
// How far it is covered. A line, not a mask: a phone would stand still while it makes that for the first time.
const rim = `<svg viewBox="-52 -52 104 104" aria-hidden="true" style="position:absolute;inset:0;overflow:visible;pointer-events:none;filter:none"><g fill="none" stroke-width="9" transform="rotate(-90)"><circle r="54.5" stroke="var(--cloud)"/><circle r="54.5" pathLength="100" stroke="var(--butter)"/></g></svg>`;

export function lampKey(hud, label, tapped) {
  const key = document.createElement("button");
  key.id = "lamp-key";
  key.type = "button";
  key.className = "key art-key hand";
  key.setAttribute("aria-label", label);
  key.innerHTML = face + rim;
  key.hidden = true;
  key.style.cssText = "position:absolute;z-index:3;left:0;top:0;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;touch-action:none";
  key.firstElementChild.style.cssText = "display:block;width:100%;height:100%";
  const ring = key.lastElementChild.querySelector("circle:last-child");
  hud.append(key);
  let touch = null, down = 0, pressed = false;
  const free = e => {
    if (touch !== e.pointerId) return;
    touch = null;
    if (e.type === "pointerup" && performance.now() - down < 260) tapped();
  };
  key.addEventListener("pointerdown", e => {
    if (e.button !== 0 || touch !== null) return;
    e.preventDefault();
    touch = e.pointerId;
    down = performance.now();
    key.setPointerCapture(e.pointerId);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) key.addEventListener(type, free);
  key.addEventListener("keydown", e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); pressed = true; } });
  key.addEventListener("keyup", () => { pressed = false; });
  key.addEventListener("blur", () => { pressed = false; });
  key.addEventListener("contextmenu", e => e.preventDefault());
  return {
    key,
    get held() { return !key.hidden && (touch !== null || pressed); },
    show(at, share) {
      if (key.hidden !== !at) key.hidden = !at;
      if (!at) { touch = null; pressed = false; return; }
      key.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
      ring.style.strokeDasharray = `${(share * 100).toFixed(1)} 100`;
    },
  };
}
