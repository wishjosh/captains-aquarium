import { paint } from "./palette.mjs?v=kid73";
import { kelpFeedback } from "./reef-restore-feedback.mjs?v=kid73";
// What the captain's own work at a bed adds to the picture: the roots that take hold of the
// rock, the waves of the current, the bubbles when a kelp is planted, the camera in his hands,
// the button that is held down and the frame the camera lays over the sea.
// The rules are in reef-restore-hands.mjs.

const ROOTS = 7, LINES = 4, BUBBLES = 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// The captain's camera, small and plain: a pale body, its button, and the lens looking along -z.
export function cameraModel(T) {
  const model = new T.Group();
  const part = (shape, colour, x, y, z) => {
    const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color: colour, flatShading: true, roughness: .82 }));
    mesh.position.set(x, y, z);
    model.add(mesh);
  };
  part(new T.BoxGeometry(.4, .27, .17), paint.care.camera, 0, 0, 0);
  part(new T.BoxGeometry(.16, .08, .13), paint.care.cameraButton, -.07, .17, 0);
  part(new T.CylinderGeometry(.1, .1, .1, 8).rotateX(Math.PI / 2), paint.care.lens, 0, -.01, -.13);
  return model;
}

export function handWork({ scene, T }, hud, beds, pressFace) {
  // The forest has its own sound and scene. Share the reef page's sound setting for chapter four.
  const restoration = hud.id === "hud";
  let audio;
  const flat = color => new T.MeshStandardMaterial({ color, flatShading: true, roughness: .82 });
  // ---- Roots: broad dark fingers that spread over the pale rock from the foot of the young kelp ----
  const strandShape = new T.BoxGeometry(1, .06, .17).translate(.5, 0, 0);
  const strandMaterial = flat(paint.care.root), shooting = flat(paint.care.root);
  const rooted = new T.Color(paint.care.root), bright = new T.Color(paint.care.shoot);
  const roots = beds.map((bed, i) => {
    const ring = new T.Group();
    ring.position.y = .3;
    bed.add(ring);
    return Array.from({ length: ROOTS }, (_, k) => {
      const strand = new T.Mesh(strandShape, strandMaterial), turn = k * 2 * Math.PI / ROOTS + i * .5;
      strand.rotation.set(0, turn, -.36);
      strand.position.set(Math.cos(turn) * .13, 0, -Math.sin(turn) * .13);
      strand.visible = false;
      ring.add(strand);
      return strand;
    });
  });
  // ---- The current: the lines of a wave run up to the bed, over it and away ----
  const lineMaterial = new T.MeshBasicMaterial({ color: paint.care.guide, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
  const lineShape = new T.PlaneGeometry(.085, 1.05).rotateX(-Math.PI / 2).translate(0, 0, -.5);
  const lines = Array.from({ length: LINES }, () => {
    // Two halves bent back from the middle, like the front of a ripple.
    const front = new T.Group();
    for (const way of [-1, 1]) {
      const half = new T.Mesh(lineShape, lineMaterial);
      half.rotation.y = way > 0 ? 0 : Math.PI;
      half.userData.way = way;
      front.add(half);
    }
    front.visible = false;
    scene.add(front);
    return front;
  });
  const grains = restoration ? seaSand(scene, T) : null;
  let lastWave = null;
  const rootTips = beds.map(() => 0);
  // ---- Planted: a ring of light opens over the rock and bubbles go up ----
  const glad = new T.Mesh(new T.RingGeometry(.52, .66, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.care.halo, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: T.DoubleSide }));
  glad.visible = false;
  scene.add(glad);
  const bubbleMaterial = new T.MeshBasicMaterial({ color: paint.care.bubble, transparent: true, opacity: .85, depthWrite: false });
  const bubbleShape = new T.IcosahedronGeometry(.075, 1);
  const bubbles = Array.from({ length: BUBBLES }, () => {
    const bubble = new T.Mesh(bubbleShape, bubbleMaterial);
    bubble.visible = false;
    scene.add(bubble);
    return bubble;
  });
  let joy = null;
  // ---- The camera in the captain's hands ----
  const lensEnd = cameraModel(T);
  lensEnd.visible = false;
  scene.add(lensEnd);

  // ---- The button that is held ----
  const press = document.createElement("button");
  press.type = "button";
  press.id = "restore-press";
  press.className = "key art-key hand";
  press.hidden = true;
  press.innerHTML = pressFace + `<i class="restore-finger" aria-hidden="true"><svg viewBox="0 0 48 60">
    <path d="M15 58V29l-6 5c-3 2-6-1-4-4l9-13V7c0-7 10-7 10 0v15l11 3c4 1 6 4 5 8l-3 17c-1 4-3 8-8 8z" fill="var(--paper)" stroke="var(--text)" stroke-width="3" stroke-linejoin="round"/></svg></i>`;
  hud.append(press);
  let held = false, taps = 0, pointer;
  const release = () => {
    const id = pointer;
    pointer = undefined;
    held = false;
    press.classList.remove("held");
    if (id !== undefined && press.hasPointerCapture(id)) press.releasePointerCapture(id);
  };
  press.addEventListener("pointerdown", event => {
    if (event.button || press.hidden || held || event.isPrimary === false) return;
    event.preventDefault();
    pointer = event.pointerId;
    try { press.setPointerCapture(event.pointerId); } catch { /* The press still counts. */ }
    taps++;
    held = true;
    press.classList.add("held");
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    press.addEventListener(name, event => { if (event.pointerId === pointer) release(); });
  }
  press.addEventListener("blur", release);
  if (restoration) {
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  }
  press.addEventListener("contextmenu", event => event.preventDefault());
  press.addEventListener("keydown", event => {
    if (![" ", "Enter"].includes(event.key) || press.hidden || pointer !== undefined) return;
    event.preventDefault();
    if (!held && !event.repeat) taps++;
    held = true;
    press.classList.add("held");
  });
  press.addEventListener("keyup", event => {
    if (pointer === undefined && [" ", "Enter"].includes(event.key)) { event.preventDefault(); release(); }
  });
  // ---- The camera's frame, as on the deck of chapter five ----
  const finder = document.createElement("div");
  finder.className = "restore-finder";
  finder.hidden = true;
  finder.setAttribute("aria-hidden", "true");
  hud.append(finder);

  return {
    // `amount` 0 to 1: one finger after another reaches out, and the last is whole at 1.
    // `glow` 0 to 1: they light up while they shoot out.
    roots(i, amount, glow = 0) {
      const tip = Math.floor(amount * ROOTS);
      if (restoration && held && !press.hidden && tip > rootTips[i] && tip < ROOTS) kelpFeedback(audio, "root", tip);
      rootTips[i] = tip;
      if (glow > .02) shooting.color.copy(rooted).lerp(bright, glow);
      for (const [k, strand] of roots[i].entries()) {
        const reach = clamp(amount * (ROOTS + 1.5) / 2.5 - k / 2.5, 0, 1);
        strand.visible = reach > .02;
        strand.scale.set((k % 2 ? .46 : .58) * reach, 1, 1);
        strand.material = glow > .02 ? shooting : strandMaterial;
      }
    },
    // `site` null: still water. The lines are before the bed as the wave comes and beyond it as it goes.
    wave(site, wave) {
      const shown = !!site && (wave.push > 0 || wave.coming > .02);
      if (grains && site && wave.push > .24 && (lastWave?.site !== site || lastWave.count !== wave.count)) {
        lastWave = { site, count: wave.count };
        grains.kick(site, wave.side, held);
      }
      if (!site) lastWave = null;
      // Along the way the wave runs: from 2.7 short of the bed, over it, to 2.7 beyond.
      const lead = wave.push > 0 || wave.u > 0 ? -.2 + 2.9 * wave.u : -2.7 + 2.5 * wave.coming;
      lineMaterial.opacity = shown ? .9 * Math.min(1, wave.coming * 2.5) * (1 - clamp((wave.u - .7) / .3, 0, 1)) : 0;
      for (const [k, front] of lines.entries()) {
        front.visible = shown;
        if (!shown) continue;
        front.position.set(site.x + wave.side * (lead - k * .42), site.y + .38, site.z + .1);
        for (const half of front.children) half.rotation.y = (half.userData.way > 0 ? 0 : Math.PI) - wave.side * half.userData.way * .32;
      }
    },
    // A kelp is planted here.
    cheer(site) {
      if (restoration && held) kelpFeedback(audio, "root", ROOTS);
      joy = { site, age: 0 };
    },
    step(dt) {
      grains?.step(dt);
      glad.visible = !!joy;
      if (!joy) { for (const bubble of bubbles) bubble.visible = false; return; }
      joy.age += dt;
      const u = joy.age / 1.2, { site } = joy;
      glad.position.set(site.x, site.y + .2, site.z);
      glad.scale.setScalar(.5 + 3.4 * Math.sqrt(Math.min(1, u * 1.5)));
      glad.material.opacity = .9 * clamp(1 - u * 1.4, 0, 1);
      for (const [k, bubble] of bubbles.entries()) {
        const t = clamp((joy.age - k * .03) / 1.1, 0, 1), turn = k * 2.4, wide = .25 + .9 * Math.sqrt(t) * (.6 + .4 * (k % 3) / 2);
        bubble.visible = t > 0 && t < 1;
        bubble.position.set(site.x + Math.cos(turn) * wide, site.y + .3 + 2.4 * t + .15 * (k % 2), site.z + Math.sin(turn) * wide * .6);
        bubble.scale.setScalar((.7 + .5 * (k % 3)) * Math.min(1, t * 8, (1 - t) * 4));
      }
      if (u >= 1.1) joy = null;
    },
    // `at`: where the palms are; the lens looks the way the captain does.
    camera(at, heading) {
      lensEnd.visible = !!at;
      if (!at) return;
      lensEnd.position.set(at.x, at.y + .06, at.z);
      lensEnd.rotation.y = -heading;
    },
    press: {
      // `amount`: how far the ring round the button has come. `hint`: the finger shows how.
      // `wave`: one is on the bed, and the button says so.
      show(amount, hint, wave = false) {
        if (restoration && !audio && press.hidden) {
          import("./reef-page.mjs?v=kid73").then(page => { audio = page.audio; });
        }
        press.hidden = false;
        press.style.setProperty("--part", amount.toFixed(3));
        press.classList.toggle("hint", hint && !held);
        press.classList.toggle("wave", wave);
      },
      hide() {
        if (press.hidden) return;
        press.hidden = true;
        release();
        taps = 0;
      },
      get held() { return held && !press.hidden; },
      // Presses begun since this was last asked.
      taps() { const count = taps; taps = 0; return count; },
      get node() { return press.hidden ? null : press; },
    },
    // `point`: where on the page the small fish are, or null to put the camera down.
    // Whether a frame of that half width there on the screen would lie under a button, the chart
    // or any other part of the page that is laid over the sea, or off the screen.
    covers(x, y, half) {
      const wide = hud.clientWidth, tall = hud.clientHeight;
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        const px = x + dx * half, py = y + dy * half;
        if (px < 4 || py < 4 || px > wide - 4 || py > tall - 4) return true;
        const stack = document.elementsFromPoint(px, py), sea = stack.findIndex(node => node.tagName === "CANVAS");
        if (stack.slice(0, Math.max(sea, 0)).some(node => node !== finder)) return true;
      }
      return false;
    },
    finder(point, together = false, size = 0) {
      finder.hidden = !point;
      if (!point) return;
      finder.classList.toggle("ready", together);
      finder.style.width = finder.style.height = size + "px";
      finder.style.transform = `translate(-50%, -50%) translate(${point.x}px, ${point.y}px)`;
    },
  };
}

function seaSand(scene, T) {
  const shape = new T.TetrahedronGeometry(.066);
  const material = new T.MeshBasicMaterial({ color: paint.brace.sand, transparent: true, opacity: 0, depthWrite: false });
  const chips = Array.from({ length: 11 }, () => {
    const chip = new T.Mesh(shape, material);
    chip.visible = false;
    scene.add(chip);
    return chip;
  });
  let cloud;
  return {
    kick(site, side, held) { cloud = { site, side, spread: held ? .83 : 1, age: 0 }; },
    step(dt) {
      if (!cloud) return;
      const { site, side, spread } = cloud;
      cloud.age += dt;
      const t = cloud.age / .7;
      material.opacity = .92 * Math.max(0, 1 - t);
      for (const [i, chip] of chips.entries()) {
        chip.visible = t < 1;
        const turn = i * 2.39, drift = t * (.68 + i * .035) * spread;
        chip.position.set(site.x + side * drift + Math.cos(turn) * (.31 + t * .32),
          site.y + .34 + (.15 + (i % 5) * .06) * Math.sin(Math.PI * t),
          site.z + Math.sin(turn) * (.32 + t * .32));
        chip.rotation.set(turn + t * 4, turn, t * 6);
      }
      if (t >= 1) cloud = null;
    },
  };
}
