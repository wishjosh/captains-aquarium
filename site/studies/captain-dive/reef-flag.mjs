import { paint } from "./palette.mjs?v=kid77";
import { flagPull, flagTap } from "./reef-flag-rules.mjs?v=kid77";

export function flagGrip(hud, face, label, instruction, audio, stop) {
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "key restore-flag-grip";
  grip.setAttribute("aria-label", label);
  grip.hidden = true;
  grip.innerHTML = face;
  const tip = document.createElement("span");
  tip.className = "restore-flag-tip";
  tip.textContent = instruction;
  tip.hidden = true;
  hud.append(grip, tip);

  const depths = new Map();
  let bed, span, touch;
  const put = depth => depths.set(bed, depth);
  const depthAt = index => depths.get(index) ?? 0;
  const release = () => {
    if (!touch) return;
    const { id } = touch;
    touch = null;
    if (grip.hasPointerCapture(id)) grip.releasePointerCapture(id);
  };

  grip.addEventListener("pointerdown", event => {
    if (event.button || !event.isPrimary || touch || grip.hidden) return;
    event.preventDefault();
    stop();
    audio.unlock();
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, start: depthAt(bed),
      time: event.timeStamp, span, travel: 0 };
    grip.setPointerCapture(touch.id);
  });
  const move = event => {
    const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
    touch.travel = Math.max(touch.travel, Math.hypot(dx, dy));
    put(Math.max(depthAt(bed), flagPull(touch.start, dy, touch.span)));
  };
  grip.addEventListener("pointermove", event => {
    if (touch?.id === event.pointerId) move(event);
  });
  grip.addEventListener("pointerup", event => {
    if (touch?.id !== event.pointerId) return;
    move(event);
    put(flagTap(depthAt(bed), event.timeStamp - touch.time, touch.travel));
    release();
  });
  for (const name of ["pointercancel", "lostpointercapture"]) {
    grip.addEventListener(name, event => { if (touch?.id === event.pointerId) release(); });
  }
  grip.addEventListener("keydown", event => {
    if (!["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) grip.click();
  });
  grip.addEventListener("click", event => {
    if (!grip.hidden && event.detail === 0 && !touch) {
      audio.unlock();
      put(flagTap(depthAt(bed), 0, 0));
    }
  });
  grip.addEventListener("contextmenu", event => event.preventDefault());
  // A second finger must not start the sea's joystick while the flag is held.
  document.addEventListener("pointerdown", event => {
    if (touch && !event.isPrimary) event.stopPropagation();
  }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  window.addEventListener("blur", release);
  window.addEventListener("resize", release);
  window.addEventListener("keydown", event => { if (event.key === "Escape") release(); });

  return {
    show(index, point, ground, travel, side, hint) {
      bed = index;
      span = travel;
      if (point.x < 96) side = 1;
      if (point.x > hud.clientWidth - 96) side = -1;
      grip.hidden = false;
      tip.hidden = !!touch;
      grip.style.left = point.x + "px";
      grip.style.top = point.y + "px";
      grip.style.setProperty("--flag-guide-x", 30 * side + "px");
      grip.style.setProperty("--flag-gesture-x", 54 * side + "px");
      grip.style.setProperty("--flag-travel", travel + "px");
      grip.style.setProperty("--flag-path-top", (-24 - travel * depthAt(index)) + "px");
      grip.classList.toggle("hint", hint && !touch);
      tip.style.left = Math.max(60, Math.min(hud.clientWidth - 60, ground.x + 74 * side)) + "px";
      tip.style.top = Math.min(hud.clientHeight - 49, ground.y + 30) + "px";
    },
    hide() {
      grip.hidden = tip.hidden = true;
      release();
    },
    depthAt,
    get held() { return !!touch; },
  };
}

export function flagImpact({ scene, T }, audio) {
  const geometry = new T.TetrahedronGeometry(.066);
  const material = new T.MeshBasicMaterial({ color: paint.brace.sand, transparent: true, depthWrite: false });
  const grains = Array.from({ length: 10 }, () => new T.Mesh(geometry, material));
  for (const grain of grains) grain.visible = false;
  scene.add(...grains);
  const duration = .42;
  let rock, age = duration;
  return {
    hit(bed) {
      rock = bed;
      age = 0;
      if (!audio.enabled) return;
      audio.tone(390, 230, .10, .18);
      audio.noise(.065, .09, 1550);
      try { navigator.vibrate?.(17); } catch { /* Optional device effect. */ }
    },
    step(dt) {
      if (age >= duration) return;
      age += dt;
      const t = Math.min(1, age / duration);
      material.opacity = .9 * (1 - t);
      for (const [i, grain] of grains.entries()) {
        const turn = i * 2.4, spread = .22 + (.45 + i * .025) * t;
        grain.visible = t < 1;
        grain.position.set(rock.x + Math.cos(turn) * spread,
          rock.y + .12 + (.22 + .085 * (i % 4)) * Math.sin(Math.PI * t),
          rock.z + Math.sin(turn) * spread);
        grain.rotation.set(turn, t * 5, turn + t * 3);
      }
    },
  };
}
