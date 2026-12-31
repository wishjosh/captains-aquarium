// The winter sea off Kume: a magnifying glass is drawn along a rock all grown over in rose and red. Somewhere on it stand skeleton pandas no
// larger than a small finger's nail; the first one shows at the edge of the glass from the start. Held still, the glass comes into focus; brought up in haste, it makes them draw in, and they come out again
// when it waits. Each time some are found the glass opens over the whole screen. When all seven are found, the four are photographed: the finger
// turns the ring of the camera until they are sharp. What the glass shows is the same rock set down a second time, larger, and each of the two
// is painted only on its own side of the glass's round: no second picture is taken.
//   open(host, { colonies: [1, 2, 4] }) -> { seen: 7, photo: true }
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid71";
import { bits, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid71";
import { clamp, mix, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid71";
import { GLASS, RING, TALL, blurOf, huntStep, huntTake, huntTo, newHunt, newRing, nextSpot, ringStep, seen } from "./yaeyama5-panda-rules.mjs?v=kid71";
import { COAT, LAY, halfWide, pandaColony } from "./yaeyama5-panda.mjs?v=kid71";
import { LEDGE, kumeRock, rockMaterial } from "./yaeyama5-panda-wall.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";
const NEAR = paint.okinawaKume.near;

const words = {
  look: "하얀 점을 찾아 돋보기로 살펴요.", still: "가만히 멈추면 또렷해져요.", drag: "돋보기를 하얀 점으로 끌어요.", shy: "놀라서 움츠렸어요. 가만히 기다려요.",
  found: { 1: "해골 판다 멍게예요!", 2: "두 마리가 나란히 있어요!", 3: "세 마리가 모여 있어요!", 4: "네 마리가 모여 있어요!" },
  ring: "옆으로 끌어 사진을 또렷하게 맞춰요.", sharp: "또렷해요! 손을 떼요.", name: "해골 판다 멍게", done: n => `${["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][n] ?? n} 마리를 만났어요!`,
};
const PITCH = .3, WOW = { open: .95, stay: 3.1, close: .7 };

function sheet() {
  const href = new URL("yaeyama5-look.css?v=kid71", import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === href)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}

export async function open(host, { reduced = false, again = false, colonies = [1, 2, 4], onDone, onLeave, audio } = {}) {
  await sheet();
  const stage = await handStage(host, { name: "돋보기로 해골 판다 멍게 찾기", reduced, onLeave, audio, pitch: PITCH, flat: true });
  const { scene } = stage, look = paint.okinawaHands4.lens, calm = reduced ? 0 : 1;
  if (stage.closed) return { close() {} };
  scene.background = new T.Color(NEAR.deep);
  stage.light(NEAR.sky, NEAR.bounce, NEAR.sun, [-4, 5, 6]);
  const lying = () => stage.size.width >= stage.size.height, cp = Math.cos(PITCH), sp = Math.sin(PITCH), toUs = new T.Vector3(0, sp, cp);

  // ---- Inside the glass and outside of it ----
  const round = { value: new T.Vector3(0, 0, 0) }, clock = { value: 0 }, blur = { value: 0 };
  const cut = inside => material => {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey?.() ?? "";
    material.onBeforeCompile = (s, renderer) => {
      before?.call(material, s, renderer);
      s.uniforms.glassRound = round;
      s.fragmentShader = `uniform vec3 glassRound;\n${s.fragmentShader.replace("#include <clipping_planes_fragment>", `if (distance(gl_FragCoord.xy, glassRound.xy) ${inside ? ">" : "<"} glassRound.z) discard;`)}`;
    };
    material.customProgramCacheKey = () => `kume ${inside} ${material.type} ${key.length}`;
    if (inside && material.uniforms?.soft) material.uniforms.soft = blur;
    return material;
  };
  const outside = cut(false), within = cut(true);

  // ---- The rock and those who stand on it, once for the eye and once for the glass ----
  const hunt = newHunt(colonies), { geometry } = kumeRock(hunt.spots), all = new T.Group(), near = new T.Group();
  const wall = new T.Mesh(geometry, outside(rockMaterial(clock))), wallNear = new T.Mesh(geometry, within(rockMaterial(clock, blur)));
  wall.frustumCulled = wallNear.frustumCulled = false;
  all.add(wall);
  near.add(wallNear);
  const pandas = hunt.spots.map((s, i) => {
    const colony = pandaColony(s.count, { seed: i + 1, small: true, dress: outside }), twin = colony.userData.twin(within);
    for (const [node, home] of [[colony, all], [twin, near]]) { node.position.set(s.x, s.y - .01, LEDGE.z); node.scale.setScalar(TALL); home.add(node); }
    return Object.assign(colony.userData, { twin, open_: 1 });
  });
  scene.add(all, near);

  // ---- The glass itself ----
  const glass = new T.Group(), R = GLASS.size, wood = pieces().add(new T.TorusGeometry(R + .035, .06, 10, 60), look.rim).add(new T.TorusGeometry(R + .01, .022, 6, 60), look.rimLight, put(0, 0, .055));
  const handle = pieces().add(new T.CylinderGeometry(.055, .05, .2, 10).rotateZ(-Math.PI / 2), look.rimLight, put(R + .16, 0, 0)).add(new T.CapsuleGeometry(.1, .62, 5, 12).rotateZ(-Math.PI / 2), look.grip, put(R + .62, 0, 0)).add(new T.CapsuleGeometry(.03, .5, 4, 8).rotateZ(-Math.PI / 2), look.gripLight, put(R + .6, .045, .08)).mesh({ transparent: true });
  const shine = new T.Shape();
  shine.absarc(0, 0, R * .87, 2, 2.7, false);
  shine.absarc(0, 0, R * .78, 2.65, 2.06, true);
  const gleam = new T.Mesh(new T.ShapeGeometry(shine, 16), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .4, depthWrite: false }));
  gleam.position.z = .02;
  glass.add(wood.mesh({ transparent: true }), handle, gleam);
  glass.children.forEach(m => { m.renderOrder = 5; m.frustumCulled = false; });
  glass.rotation.x = -PITCH;
  scene.add(glass);
  const turned = () => lying() ? -.42 : -.98, gripAt = () => ({ x: Math.cos(handle.rotation.z) * (R + .62), y: Math.sin(handle.rotation.z) * (R + .62) });

  // ---- Marks: a white glint where some stand, a soft halo over the next ones when the search takes long ----
  const star = new T.Shape();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .022 : .1; star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
  const flat = (g, hex, order) => { const m = new T.Mesh(g, outside(new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, depthTest: false }))); m.rotation.x = -PITCH; m.renderOrder = order; scene.add(m); return m; };
  const glints = hunt.spots.map(s => { const m = flat(new T.ShapeGeometry(star), paint.foam, 3); m.position.set(s.x + .02, s.y + TALL * .84, .3); return m; }), halo = flat(new T.RingGeometry(.2, .27, 40), look.halo, 2);
  const sparks = bits(scene, paint.foam, 40, .026), motes = bits(scene, paint.foam, 26, .014, new T.IcosahedronGeometry(1, 0));
  sparks.mesh.renderOrder = 9;

  // ---- The notebook: one, two and four of them in pencil, and in their colours once they are found ----
  const book = new T.Group(), leaf = pieces(), pencil = new T.Color(look.pencil).lerp(new T.Color(look.page), .25).getHex(), slots = [];
  let lift = 0;
  const over_ = order => .054 + .008 * order, rule = (x0, y0, x1, y1, w = .012) => leaf.add(new T.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0) + w * .6, w), pencil, put((x0 + x1) / 2, (y0 + y1) / 2, .05 + lift, 0, 0, Math.atan2(y1 - y0, x1 - x0)));
  const PAGE = { wide: 3.5, tall: 1.34 }, SMALL = .62;
  leaf.add(new T.BoxGeometry(PAGE.wide + .12, PAGE.tall + .12, .03), look.cover, put(0, 0, -.02)).add(new T.PlaneGeometry(PAGE.wide, PAGE.tall), look.page, put(0, 0, .02)).add(new T.PlaneGeometry(PAGE.wide, .04), look.leaf, put(0, -PAGE.tall / 2 + .02, .03));
  let from = -PAGE.wide / 2;
  const wides = hunt.spots.map(s => ({ 1: .82, 2: 1.12, 3: 1.4, 4: 1.56 })[s.count]), sum = wides.reduce((a, b) => a + b, 0);
  hunt.spots.forEach((s, i) => {
    const w = wides[i] / sum * PAGE.wide, x = from + w / 2, y = -.47, k = SMALL * (s.count > 2 ? .86 : 1);
    from += w;
    if (i) rule(from - w, -.5, from - w, .5, .01);
    LAY[s.count].forEach((p, order) => {
      lift = over_(order) - .05;
      const flip = (i + 1) % 2 ? 1 : -1, px = x + p.x * flip * k, py = y - p.z * .3 * k + .04, t = p.tall * k, lean = -p.lean * flip, at = (u, v) => [px + (u * Math.cos(lean) - v * Math.sin(lean)) * t, py + (u * Math.sin(lean) + v * Math.cos(lean)) * t * .97];
      for (const side of [-1, 1]) for (let j = 1; j < COAT.length; j++) rule(...at(COAT[j - 1][1] * side, COAT[j - 1][0]), ...at(COAT[j][1] * side, COAT[j][0]));
      for (const side of [-1, 1]) rule(...at(.21 * side, .74), ...at(.12 * side, .7), .034 * t / SMALL);
      for (let j = 0; j < 4; j++) for (const side of [-1, 1]) rule(...at(.2 * side, .53 - j * .1), ...at(0, .49 - j * .1), .009);
      const sheet_ = new T.Shape(), edge = [...COAT.map(([h, r]) => at(r, h)), ...COAT.slice(0, -1).reverse().map(([h, r]) => at(-r, h))];
      edge.forEach(([u, v], j) => sheet_[j ? "lineTo" : "moveTo"](u, v));
      leaf.add(new T.ShapeGeometry(sheet_), look.page, put(0, 0, over_(order) - .003));
      lift = 0;
    });
    const mini = pandaColony(s.count, { seed: i + 1, small: true, dress: outside }), back = new T.Mesh(new T.PlaneGeometry(w - .06, PAGE.tall - .1), outside(new T.MeshBasicMaterial({ color: NEAR.niche, transparent: true, opacity: 0, depthWrite: false })));
    back.position.set(x, 0, .12);
    mini.position.set(x, y, .5);
    mini.rotation.x = PITCH;
    mini.visible = back.visible = false;
    book.add(back, mini);
    slots.push({ mini, back, size: k, x, on: 0 });
  });
  const page = leaf.mesh();
  outside(page.material);
  book.add(page);
  scene.add(book);

  // ---- The camera's frame and its ring ----
  const finder = stage.el("div", "kume-finder"), ringEl = stage.el("div", "kume-ring"), ring = newRing();
  finder.innerHTML = "<i></i><i></i><i></i><i></i>";
  finder.hidden = ringEl.hidden = true;

  // ---- The work ----
  let step = "look", age = 0, held = false, let_ = false, wait = null, on = false, sent = false, open_ = 0, which = -1, foundAt = -9, lean = 0, said = 0, told = 0, shown = false, moteAt = 0, by = GLASS.low, drawn = 0, print = null;
  const from_ = { x: 0, y: 0, by: 1 }, place = (x, y) => stage.onto(x, y, "z", 0), onScreen = () => stage.project(hunt.x, hunt.y, 0);
  // The part of the screen the picture of the four lies in.
  const frame = () => { const { width, height } = stage.size, r = stage.room, wide = Math.min(width - 28, lying() ? (r.bottom - r.top - 92) * 1.5 : 460), tall = lying() ? r.bottom - r.top - 92 : Math.min(wide * .92, r.bottom - r.top - 120); return { wide, tall, top: lying() ? r.top + 2 : r.top + Math.max(0, (r.bottom - r.top - 110 - tall) * .42), x: width / 2 }; };
  // How large, and where on the screen, the found ones are shown when the glass opens.
  const wide_ = s => halfWide(s.count) * TALL * 2, full = s => {
    const { width } = stage.size, r = stage.room, f = step === "ring" || step === "print" ? frame() : null, w = (f?.wide ?? width) / stage.unit, h = (f?.tall ?? r.bottom - r.top) / stage.unit;
    return { by: Math.min(w * (f ? .9 : .84) / wide_(s), h * (f ? .74 : .62) / (TALL * 1.12), 15), x: width / 2, y: f ? f.top + f.tall * .54 : (r.top + r.bottom) / 2 + 10 };
  };
  const step_ = next => { step = next; age = 0; };
  const game = {
    take(hand) {
      if (step === "wow") { if (age > WOW.open + .9) age = Math.max(age, WOW.open + WOW.stay); return; }
      if (step === "print") { if (age > 1.6) age = Math.max(age, 9); return; }
      held = true;
      stage.cue("grab");
      if (step === "ring") return;
      const p = place(hand.x, hand.y), c = onScreen(), g = gripAt(), hx = c.x + g.x * stage.unit, hy = c.y - g.y * stage.unit;
      // Taken by the glass or by its grip it keeps its place under the finger; from elsewhere it comes to the finger.
      on = Math.hypot(hand.x - c.x, hand.y - c.y) < (R + .1) * stage.unit || Math.hypot(hand.x - hx, hand.y - hy) < Math.max(44, .5 * stage.unit);
      if (on) huntTake(hunt, p); else { hunt.off.x = -g.x * .8; hunt.off.y = -g.y * .8 / cp; wait = { x: hand.x, y: hand.y, age: 0 }; }
    },
    move(hand, dx = 0) {
      if (step === "ring") { drawn += dx / 40; return; }
      if (!held || step !== "look") return;
      if (wait && Math.hypot(hand.x - wait.x, hand.y - wait.y) < 8) return;
      wait = null;
      huntTo(hunt, place(hand.x, hand.y));
    },
    drop() { if (held) { held = false; let_ = true; wait = null; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, by: drawn, moved: hand.moved, taps: hand.taps, to: hand.tapAt && !on ? place(hand.tapAt.x, hand.tapAt.y) : null }, x0 = hunt.x;
      let_ = false;
      drawn = 0;
      age += dt;
      clock.value = time * calm;
      if (step === "look") {
        if (wait && hand.held && (wait.age += dt) > .16) { wait = null; huntTo(hunt, place(hand.x, hand.y)); }
        const wasOn = hunt.on, { found, scared } = huntStep(hunt, touch, dt, pandas[nextSpot(hunt)]?.open ?? 1);
        if (scared) { stage.say(words.shy); said = time + 2.4; stage.audio.tone(420, 260, .16, .05); }
        else if (hunt.on >= 0 && wasOn < 0) { stage.cue("taut"); stage.audio.tone(520, 640, .16, .05); }
        if (found >= 0) {
          which = found;
          foundAt = time;
          held = false;
          stage.hint(null);
          shown = false;
          step_("wow");
          Object.assign(from_, { x: hunt.x, y: hunt.y, by });
          for (const [i, f] of [392, 494, 587, 784].entries()) stage.audio.tone(f * 1.122 ** (hunt.found.length * 2 - 2), f * 1.122 ** (hunt.found.length * 2 - 2), .36, .09, i * .1);
          stage.cue([90, 60, .01, .001], .7);
          stage.say(words.found[hunt.spots[found].count], true);
          said = 0;
        } else {
          if (said && time > said) { said = 0; stage.say(words.look); }
          if (!said && !told && hunt.quiet > GLASS.quiet) { told = 1; said = time + 4; stage.say(hunt.on < 0 ? words.drag : words.still); }
          if (!shown && hunt.quiet > GLASS.hand) { shown = true; stage.hint(grip, toGoal); }
          if (hunt.quiet < 1) told = 0;
        }
      } else if (step === "wow") {
        // One of them draws in for a moment and comes out again.
        if (age - dt < 1.7 && age >= 1.7) pandas[which].nudge(hunt.spots[which].count - 1);
        if (age > WOW.open + WOW.stay + WOW.close) {
          if (hunt.found.length >= hunt.spots.length) begin();
          else { step_("look"); stage.say(words.look); held = false; }
        }
      } else if (step === "ring") {
        const was = ring.sharp, taken = age > .5 && ringStep(ring, { ...touch, by: touch.by }, dt);
        if (ring.sharp !== was) { finder.classList.toggle("sharp", ring.sharp); ringEl.classList.toggle("sharp", ring.sharp); stage.say(ring.sharp ? words.sharp : words.ring, ring.sharp); if (ring.sharp) { stage.audio.tone(660, 880, .12, .07); stage.cue([90, 60, .01, .001], .4); stage.hint(null); } }
        if (taken) { shoot(); return; }
      } else if (age > 3.4 && !sent) { sent = true; onDone?.({ seen: seen(hunt), photo: true }); }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      const s = hunt.spots[which], showing = step === "wow" || step === "ring" || step === "print";
      const last = hunt.found.length >= hunt.spots.length;
      open_ = step === "look" ? 0 : step === "wow" ? smooth(age / WOW.open) * (last ? 1 : 1 - smooth((age - WOW.open - WOW.stay) / WOW.close)) : 1;
      if (reduced && step === "wow") open_ = last || age < WOW.open + WOW.stay ? 1 : 0;
      const wantFocus = step === "ring" ? blurOf(ring) : showing ? 0 : .72 * (1 - smooth(hunt.focus));
      blur.value = mix(blur.value, wantFocus, toward(step === "ring" ? 18 : showing ? 7 : 12, dt));
      const over = step === "look" && hunt.on >= 0;
      if (!showing) by = mix(by, over ? Math.min(6.4, 1.72 * R / wide_(hunt.spots[hunt.on])) : GLASS.low, toward(over ? 4.5 : 6, dt));
      const c = onScreen(), size = { x: hunt.x, y: hunt.y, z: 0, by, r: R, cx: c.x, cy: c.y };
      if (showing) {
        const f = full(s), k = open_, { width, height } = stage.size;
        size.by = Math.exp(mix(Math.log(from_.by), Math.log(f.by), k));
        size.x = mix(from_.x, s.x, smooth(k * 1.4));
        size.y = mix(from_.y, s.y + TALL * .52, smooth(k * 1.4));
        size.cx = mix(c.x, f.x, k);
        size.cy = mix(c.y, f.y, k);
        size.r = mix(R, Math.hypot(width, height) * .62 / stage.unit + .3, k ** 1.5);
      }
      const pr = stage.renderer.getPixelRatio(), mid = stage.onto(size.cx, size.cy, "z", 0);
      round.value.set(size.cx * pr, (stage.size.height - size.cy) * pr, size.r * stage.unit * pr);
      near.scale.setScalar(size.by);
      near.position.set(mid.x - size.x * size.by, mid.y - size.y * size.by, -LEDGE.z * size.by);
      all.visible = book.visible = open_ < .999;
      glass.position.set(mid.x, mid.y, 0).addScaledVector(toUs, 24);
      const pop = clamp((time - foundAt) / .5, 0, 1);
      glass.scale.setScalar(size.r / R * (1 + (showing ? 0 : .05 * Math.sin(Math.PI * pop) * calm)));
      glass.visible = open_ < .999;
      lean = mix(lean, clamp((hunt.x - x0) / Math.max(dt, .004) * .03, -.1, .1), toward(8, dt));
      handle.rotation.z = turned() + lean * calm;
      pandas.forEach((p, i) => {
        const spot = hunt.spots[i], shy = spot.shy > 0 && !hunt.found.includes(i);
        p.update(dt, { open: shy ? 0 : 1, calm });
        p.twin.visible = Math.hypot(spot.x - size.x, spot.y - size.y) < (showing ? 1.4 : size.r / size.by + .35);
        // The glint: short, now here and now there.
        const beat = (time + i * 1.37) % 3.4, there = !hunt.found.includes(i) && step === "look", g = glints[i];
        g.material.opacity = there ? .95 * Math.sin(Math.PI * clamp(beat / .8, 0, 1)) : 0;
        g.scale.setScalar(.5 + .6 * Math.sin(Math.PI * clamp(beat / .8, 0, 1)));
        const slot = slots[i], found = hunt.found.includes(i) && (step !== "wow" || i !== which || age > WOW.open);
        slot.on = mix(slot.on, found ? 1 : 0, toward(6, dt));
        slot.mini.visible = slot.back.visible = slot.on > .01;
        slot.mini.scale.setScalar(slot.size * mix(.7, 1, slot.on));
        slot.back.material.opacity = .96 * slot.on;
        if (slot.mini.visible) slot.mini.userData.update(dt, { open: slot.on, calm });
      });
      const next = nextSpot(hunt), late = step === "look" && next >= 0 ? smooth((hunt.quiet - GLASS.quiet) / 2) : 0;
      if (next >= 0) halo.position.set(hunt.spots[next].x, hunt.spots[next].y + TALL * .5, .3);
      halo.material.opacity = late * (.5 + .3 * Math.sin(time * 2.2));
      halo.scale.setScalar(1 + .16 * Math.sin(time * 2.2) * calm);
      ringEl.style.setProperty("--by", `${(ring.turn * RING.long * 40).toFixed(1)}px`);
      moteAt -= dt;
      if (moteAt < 0 && calm) { moteAt = .55; motes.throw({ x: (Math.random() - .5) * 5, y: (Math.random() - .5) * 6, z: .9 }, { n: 1, out: .12, up: .1, fall: -.012, life: 4, spread: .1 }); }
      motes.mesh.visible = sparks.mesh.visible = !showing;
      sparks.step(dt);
      motes.step(dt);
    },
  };
  // The four of them in the frame of the camera, out of focus. Without four, the ones found last.
  function begin() {
    step_("ring");
    which = hunt.spots.reduce((best, s, i) => s.count > hunt.spots[best].count ? i : best, 0);
    Object.assign(from_, { x: hunt.spots[which].x, y: hunt.spots[which].y + TALL * .5, by });
    held = false;
    finder.hidden = ringEl.hidden = false;
    layFrame();
    requestAnimationFrame(() => { finder.classList.add("on"); ringEl.classList.add("on"); });
    stage.say(words.ring);
    const ringAt = () => { const f = frame(); return { x: f.x - 70, y: stage.size.height - (lying() ? 66 : 72) }; };
    stage.hint(ringAt, () => { const a = ringAt(); return { x: a.x + 150, y: a.y }; });
  }
  function layFrame() {
    const f = frame(), low = lying() ? 10 : 30;
    Object.assign(finder.style, { width: `${f.wide}px`, height: `${f.tall}px`, top: `${f.top}px` });
    Object.assign(ringEl.style, { width: `${Math.min(f.wide, 380)}px`, bottom: `${low}px` });
    if (print) Object.assign(print.style, { width: `${Math.min(f.wide, 360)}px`, top: `${f.top}px` });
  }
  // What stood in the frame, as a print: taken from the very picture on the screen, once.
  function shoot() {
    const f = frame(), pr = stage.renderer.getPixelRatio(), picture = document.createElement("canvas"), says = document.createElement("figcaption");
    blur.value = 0;
    stage.renderer.render(scene, stage.camera);
    picture.width = 480;
    picture.height = Math.round(480 * f.tall / f.wide);
    picture.getContext("2d").drawImage(stage.renderer.domElement, (f.x - f.wide / 2) * pr, f.top * pr, f.wide * pr, f.tall * pr, 0, 0, picture.width, picture.height);
    says.textContent = words.name;
    print = stage.el("figure", "kume-print");
    print.append(picture, says);
    finder.hidden = ringEl.hidden = true;
    stage.hint(null);
    // The shutter: two short soft clicks, then a small rise.
    stage.audio.noise(.05, .1, 2200); stage.audio.tone(300, 240, .05, .05, .08); stage.audio.tone(587, 784, .22, .07, .2);
    stage.say(words.done(seen(hunt)), true);
    step_("print");
    layFrame();
  }
  stage.onSize = (width, height) => {
    const lies = width >= height;
    // The notebook lies where there is room: below the search, or to its right.
    book.position.set(lies ? 3.75 : 0, lies ? .1 : -3.18, 0).addScaledVector(toUs, 2);
    book.rotation.set(-PITCH, 0, 0);
    book.scale.setScalar(lies ? .92 : 1.12);
    lies ? stage.look(1.2, 0, 0, 7.6, 4.3, true) : stage.look(0, -.72, 0, 4.3, 7.1, true);
    if (step === "ring" || step === "print") requestAnimationFrame(layFrame);
  };
  const grip = () => { const c = onScreen(), g = gripAt(); return { x: c.x + g.x * stage.unit, y: c.y - g.y * stage.unit }; };
  // From the grip as far as the glass still has to go.
  const toGoal = () => { const a = grip(), c = onScreen(), next = nextSpot(hunt), s = hunt.spots[next]; if (!s) return a; const g = stage.project(s.x, s.y + TALL / 2, 0); return { x: a.x + g.x - c.x, y: a.y + g.y - c.y }; };
  handle.rotation.z = turned();
  stage.play(game);
  stage.say(words.look);
  if (!again) stage.hint(grip, toGoal);
  return { close: stage.close, stage, get state() {
    const c = onScreen(), a = grip(), next = nextSpot(hunt), goal = next >= 0 ? stage.project(hunt.spots[next].x, hunt.spots[next].y + TALL / 2, 0) : c, base = { step, age, held, turn: hunt.found.length, found: hunt.found.map(i => hunt.spots[i].count), on: hunt.on, focus: hunt.focus, shy: hunt.spots.map(s => s.scared), open: pandas.map(p => +p.open.toFixed(2)), lens: c, goal };
    if (step === "ring") { const f = frame(), at = { x: f.x - 60, y: stage.size.height - (lying() ? 46 : 66) }; return { ...base, ring: ring.turn, sharp: ring.sharp, blur: blur.value, moving: age < .7, at, to: { x: at.x + (RING.at - ring.raw) * RING.long * 40, y: at.y } }; }
    return { ...base, moving: step !== "look", at: a, to: { x: a.x + goal.x - c.x, y: a.y + goal.y - c.y } };
  } };
}
