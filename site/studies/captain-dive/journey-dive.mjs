import { species, clamp, sweptHit } from "./rules.mjs?v=1";
import { sprite } from "./journey-art.mjs?v=polyone1";

const DURATION = 90;
export const habitats = [
  "감태 사이의 모래 공터",
  "현무암 바위턱의 깊은 물",
  "감태숲 안쪽 물길",
];

export function background(c, w, h, t) {
  const gradient = c.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, "#408f91");
  gradient.addColorStop(1, "#154d61");
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#9ad7bb12";
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(i * 110, 0);
    c.lineTo(i * 110 + 40, 0);
    c.lineTo(i * 110 - 90, h);
    c.lineTo(i * 110 - 140, h);
    c.fill();
  }
  c.fillStyle = "#789d85";
  c.beginPath();
  c.ellipse(w / 2, h + 16, w, 55, 0, 0, 7);
  c.fill();
  for (let i = 0; i < 9; i++) {
    const x = i % 2 ? 18 : 342,
      y = h - 15 - (i % 3) * 13;
    c.strokeStyle = i % 2 ? "#6bab84" : "#39836b";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 1; j < 6; j++)
      c.lineTo(x + Math.sin(t + j + i) * 9, y - j * 21);
    c.stroke();
  }
  c.fillStyle = "#315b60";
  for (const x of [28, w - 30]) {
    c.beginPath();
    c.moveTo(x - 32, h);
    c.lineTo(x - 28, h - 40);
    c.lineTo(x + 3, h - 56);
    c.lineTo(x + 30, h - 25);
    c.lineTo(x + 34, h);
    c.fill();
  }
  c.fillStyle = "#dcebd56b";
  for (let i = 0; i < 17; i++) {
    c.beginPath();
    c.arc((i * 71 + 20) % w, (((i * 43 - t * 9) % h) + h) % h, 1.5, 0, 7);
    c.fill();
  }
}

export function setupJourneyDive({
  onCatch,
  onFinish,
  drawIdle,
  highlight,
  showAreaLabels = false,
}) {
  const $ = (id) => document.getElementById(id);
  const sea = $("sea");
  const ctx = sea.getContext("2d");
  let stage = "idle",
    elapsed = 0,
    animation = 0,
    last = 0,
    fish = [],
    shots = [],
    effects = [],
    haul = [0, 0, 0],
    pointer = null,
    aim = null,
    cooldown = 0,
    noticeUntil = 0;
  const captain = { x: 180, y: 460 };
  function feedback(message) {
    $("feedback").textContent = message;
    noticeUntil = elapsed + 3;
  }
  function start(speciesIndices, title) {
    stage = "dive";
    elapsed = 0;
    haul = [0, 0, 0];
    shots = [];
    effects = [];
    pointer = null;
    aim = null;
    cooldown = 0;
    fish = speciesIndices.flatMap((s) =>
      [0, 1].map((n) => ({
        s,
        x: 75 + n * 200,
        y: [155, 330, 245][s],
        base: [155, 330, 245][s],
        vx: (n ? -1 : 1) * [40, 29, 62][s],
        phase: n * 3 + s,
        caught: false,
        respawn: 0,
      })),
    );
    $("dive").hidden = false;
    $("paused").hidden = true;
    $("pause").disabled = false;
    $("pause").textContent = "쉬기";
    $("dive-target").textContent = title;
    feedback("물고기를 향해 끌고, 놓으면 발사!");
    hud();
    last = performance.now();
    sea.focus({ preventScroll: true });
  }
  function hud() {
    $("timer").textContent = Math.ceil(Math.max(0, DURATION - elapsed)) + "초";
    $("round-count").textContent = haul.reduce((a, b) => a + b, 0) + "마리";
  }
  function cancel() {
    stage = "idle";
    pointer = null;
    aim = null;
    $("dive").hidden = true;
  }
  function finish() {
    if (stage !== "dive" && stage !== "paused") return;
    cancel();
    onFinish(haul);
  }
  function pause() {
    if (stage !== "dive") return;
    stage = "paused";
    pointer = null;
    aim = null;
    $("paused").hidden = false;
    $("pause").disabled = true;
  }
  function resume() {
    if (stage !== "paused") return;
    stage = "dive";
    $("paused").hidden = true;
    $("pause").disabled = false;
    last = performance.now();
    sea.focus({ preventScroll: true });
  }
  function point(e) {
    const r = sea.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * 360, 0, 360),
      y: clamp(((e.clientY - r.top) / r.height) * 520, 0, 520),
    };
  }
  sea.onpointerdown = (e) => {
    if (stage !== "dive" || pointer !== null || e.button > 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    sea.setPointerCapture(pointer);
    aim = point(e);
  };
  sea.onpointermove = (e) => {
    if (e.pointerId === pointer) aim = point(e);
  };
  sea.onpointerup = (e) => {
    if (e.pointerId !== pointer) return;
    const p = point(e);
    pointer = null;
    aim = null;
    fire(p);
  };
  for (const event of ["pointercancel", "lostpointercapture"])
    sea.addEventListener(event, (e) => {
      if (e.pointerId === pointer) {
        pointer = null;
        aim = null;
      }
    });
  function fire(p) {
    if (stage !== "dive" || cooldown > 0) return;
    const dx = p.x - captain.x,
      dy = p.y - (captain.y - 22),
      length = Math.hypot(dx, dy);
    if (length < 20) return;
    cooldown = 0.32;
    shots.push({
      x: captain.x,
      y: captain.y - 22,
      vx: (dx / length) * 420,
      vy: (dy / length) * 420,
    });
  }
  sea.onkeydown = (e) => {
    if (stage !== "dive") return;
    if (e.code === "Escape") {
      pause();
      return;
    }
    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(
        e.code,
      )
    ) {
      e.preventDefault();
      aim ??= { x: 180, y: 240 };
      if (e.code === "Space") {
        fire(aim);
        return;
      }
      aim.x = clamp(
        aim.x + (e.code === "ArrowLeft" ? -16 : e.code === "ArrowRight" ? 16 : 0),
        15,
        345,
      );
      aim.y = clamp(
        aim.y + (e.code === "ArrowUp" ? -16 : e.code === "ArrowDown" ? 16 : 0),
        70,
        420,
      );
    }
  };
  function catchFish(f) {
    if (f.caught) return;
    f.caught = true;
    f.respawn = elapsed + 4;
    haul[f.s]++;
    effects.push({ x: f.x, y: f.y, s: f.s, life: 1 });
    feedback(onCatch(f.s));
    hud();
  }
  function update(dt) {
    elapsed += dt;
    cooldown = Math.max(0, cooldown - dt);
    if (elapsed >= DURATION) {
      finish();
      return;
    }
    for (const f of fish) {
      if (f.caught) {
        if (elapsed >= f.respawn) {
          f.caught = false;
          f.x = f.vx > 0 ? 30 : 330;
        }
        continue;
      }
      f.x += f.vx * dt;
      if (f.x < 30) {
        f.x = 30;
        f.vx = Math.abs(f.vx);
      }
      if (f.x > 330) {
        f.x = 330;
        f.vx = -Math.abs(f.vx);
      }
      f.y =
        f.base +
        Math.sin(elapsed * [1.1, 0.7, 1.8][f.s] + f.phase) * [8, 12, 20][f.s];
    }
    for (const shot of shots) {
      const prev = { x: shot.x, y: shot.y };
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      const hit = fish.find(
        (f) => !f.caught && sweptHit(prev, shot, f, f.s === 1 ? 23 : 20),
      );
      if (hit) {
        catchFish(hit);
        shot.dead = true;
      }
    }
    shots = shots.filter(
      (s) => !s.dead && s.x > -10 && s.x < 370 && s.y > -10 && s.y < 530,
    );
    effects.forEach((e) => (e.life -= dt));
    effects = effects.filter((e) => e.life > 0);
    if (elapsed > noticeUntil)
      $("feedback").textContent = "물고기가 갈 곳을 보고 조준해요 · 놓으면 발사";
    hud();
  }
  function draw() {
    background(ctx, 360, 520, animation);
    if (showAreaLabels) {
      ctx.font = "11px system-ui";
      ctx.textAlign = "left";
      ctx.fillStyle = "#b4d5be";
      ctx.fillText("감태숲 가운데 물길", 12, 215);
      ctx.fillText("감태 사이 공터", 12, 110);
      ctx.fillText("현무암 옆 물길", 12, 410);
    }
    for (const f of fish) {
      if (f.caught) continue;
      sprite(ctx, f.s, f.x, f.y, 2.8, f.vx < 0);
      if (highlight?.(f.s)) {
        ctx.strokeStyle = "#f5d584";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 29, 0, 7);
        ctx.stroke();
      }
    }
    for (
      let i = 0;
      i <
      Math.min(
        haul.reduce((a, b) => a + b, 0),
        5,
      );
      i++
    ) {
      const s = haul.flatMap((n, s) => Array(Math.min(n, 5)).fill(s))[i];
      sprite(ctx, s, 110 + i * 33, 492 + Math.sin(animation * 2 + i) * 4, 1.5);
    }
    sprite(ctx, 3, captain.x, captain.y + Math.sin(animation * 2) * 2, 2.3);
    if (aim) {
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = "#f4e5af";
      ctx.beginPath();
      ctx.moveTo(captain.x, captain.y - 22);
      ctx.lineTo(aim.x, aim.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 13, 0, 7);
      ctx.stroke();
    }
    for (const s of shots) {
      ctx.fillStyle = "#bfece477";
      ctx.strokeStyle = "#ebffef";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 9, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    for (const e of effects) {
      ctx.strokeStyle = "#f5dfa2";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 25 + (1 - e.life) * 28, 0, 7);
      ctx.stroke();
      ctx.fillStyle = "#fff2c8";
      ctx.font = "bold 16px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(species[e.s].name, e.x, e.y - 30 - (1 - e.life) * 18);
    }
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    animation += dt;
    if (stage === "dive") update(dt);
    if (stage === "dive" || stage === "paused") draw();
    if (stage === "idle") drawIdle?.(animation);
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("blur", pause);

  $("pause").onclick = pause;
  $("resume").onclick = resume;
  $("return").onclick = finish;
  requestAnimationFrame(frame);
  return { start, cancel };
}
