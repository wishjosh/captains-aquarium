// The four photographs Morgan sends and the captain's own print, all seen belly up.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid72";
import { pieces, put, colour } from "./yaeyama-hands-shapes.mjs?v=kid72";
import { mix, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid72";
import { PATTERNS } from "./yaeyama3-patterns.mjs?v=kid72";
import { differentSpot, distance } from "./yaeyama3-hands-rules.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const words = {
  find: "같은 무늬를 끌어 겹쳐요.", here: "여기 점이 달라요.", done: "점이 다 맞아요!",
};
const desk = paint.okinawaHands.storm, sheet = paint.okinawaHands.sheet, sea = paint.okinawa;
const ink = paint.okinawaLife.cleaner.ink;
const WIDTH = 1.12, CENTRE = .017, HALF = .438;
const xy = (x, y) => new T.Vector2(x, y);
const spot = p => xy(p.x / WIDTH, p.z / WIDTH - CENTRE);

// A close crop: both gills and the white between them, the ends of the wings outside the frame.
// The coordinates and radii are the model's own, not a second set of fingerprints.
function picture(id, mine, index) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  canvas.width = canvas.height = 512;
  c.setTransform(512, 0, 0, -512, 256, 256);
  const box = (x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dot = (x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); };
  const fill = (path, color) => { c.fillStyle = color; c.fill(new Path2D(path)); };
  box(-.496, -.496, .992, .992, .036, mine ? paint.butter : sheet.paper);
  box(-.463, -.463, .926, .926, .016, sheet.paper);
  box(-HALF, -HALF, 2 * HALF, 2 * HALF, .014, sea.water);
  c.clip();
  c.translate(0, -CENTRE);
  c.scale(1 / WIDTH, 1 / WIDTH);
  const blue = c.createLinearGradient(0, -.47, 0, .51);
  blue.addColorStop(0, paint.abyss);
  blue.addColorStop(.6, sea.sea);
  blue.addColorStop(1, sea.mist);
  c.fillStyle = blue;
  c.fillRect(-.6, -.6, 1.2, 1.2);
  c.globalAlpha = .19;
  for (let i = 0; i < 28; i++) dot(seed(i * 9 + index) - .5, seed(i * 3 + index) - .5, .006 + seed(i) * .022, paint.foam);
  c.globalAlpha = 1;
  fill("M-.014 -.3 L.016 -.3 L.01 -.56 L-.009 -.56Z", ink);
  for (let side = 0; side < 2; side++) {
    c.save();
    c.scale(side ? -1 : 1, 1);
    fill("M-.01 .379 L.17 .38 Q.28 .356 .32 .295 L.68 .18 L.68 -.04 Q.37 -.18 .24 -.305 L.16 -.34 L.09 -.43 L-.01 -.38Z", paint.den.hollow);
    fill("M.115 .345 Q.102 .43 .20 .517 Q.181 .442 .275 .327Z", ink);
    fill("M.12 .353 Q.126 .43 .192 .497 Q.155 .425 .218 .34Z", sea.sky);
    dot(.261, .32, .039, ink);
    dot(.278, .328, .01, paint.daylight);
    fill("M-.01 .356 L.17 .353 L.3 .273 L.69 .132 L.69 .036 Q.4 -.10 .24 -.29 L.145 -.323 L.09 -.408 L-.01 -.358Z", paint.cloud);
    fill("M-.01 .354 L.165 .35 L.286 .25 L.35 -.02 L.265 -.232 L.105 -.362 L-.01 -.343Z", sheet.paper);
    fill("M.308 .268 L.621 .135 L.419 .157 L.361 -.044Z", paint.bounce);
    c.lineWidth = .011;
    c.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const y = .26 - .043 * i;
      c.beginPath();
      c.moveTo(.1 + .01 * i, y);
      c.quadraticCurveTo(.17, y - .022, .23 + .006 * i, y + .004);
      c.strokeStyle = paint.den.jamb;
      c.stroke();
    }
    c.restore();
  }
  // The mouth has a white surround, even when the inside is in shade.
  box(-.164, .315, .328, .067, .032, paint.foam);
  box(-.13, .344, .26, .011, .005, paint.bounce);
  for (const p of PATTERNS[id]) dot(p.x, p.z, p.r, ink);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const paper = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map, alphaTest: .5 }));
  const shadow = new T.Mesh(new T.PlaneGeometry(.99, .99), new T.MeshBasicMaterial({ color: desk.frame, opacity: .52, transparent: true }));
  shadow.position.set(.014, -.032, -.008);
  paper.add(shadow);
  return { id, paper, home: xy(0, 0), at: xy(0, 0), turn: mine ? 0 : [-.112, .085, .062, -.08][index] };
}

export async function open(host, { reduced = false, again = false, mine = 0, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "만타의 배 무늬 맞추기", flat: true, reduced, onLeave, audio });
  const { scene } = stage;
  const table = pieces();
  for (let i = -8; i <= 8; i++) {
    table.add(new T.PlaneGeometry(28, 1.43), i % 2 ? desk.table : desk.tableEdge, put(0, i * 1.45, -2));
    for (let j = 0; j < 12; j++) table.add(new T.CircleGeometry(1, 10), desk.grain,
      put(seed(21 * i + j) * 16 - 8, i * 1.45 + seed(8 * i + j) - .5, -1.99, 0, 0, 0, .12 + seed(i + j * 32) * .6, .013));
  }
  scene.background = colour(desk.frameLight);
  scene.add(new T.Mesh(table.geometry(), new T.MeshBasicMaterial({ vertexColors: true })));
  const photos = [2, 0, 3, 1].map((id, i) => picture(id, false, i));
  const own = picture(Number.isInteger(mine) && PATTERNS[mine] ? mine : 0, true, 4);
  const label = stage.el("span", "hands-number quiet");
  label.textContent = "내 사진";
  for (const q of [own, ...photos]) scene.add(q.paper);
  const marks = [0, 1].map(() => {
    const m = new T.Mesh(new T.RingGeometry(.76, 1, 32), new T.MeshBasicMaterial({ color: paint.lampRim, transparent: true, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  const lights = PATTERNS[own.id].map(p => {
    const m = new T.Mesh(new T.CircleGeometry(p.r / WIDTH, 24), new T.MeshBasicMaterial({ color: paint.lamp, transparent: true, opacity: 0, depthWrite: false }));
    const at = spot(p);
    m.position.set(at.x, at.y, .016);
    m.visible = false;
    own.paper.add(m);
    return m;
  });
  const px = p => stage.project(p.x, p.y, 0);
  let step = "find", age = 0, active = null, offset, raw, held = false, different, sent = false, notes = 0, tries = 0;
  let previousWidth, previousHeight;
  function layout(width, height) {
    if (previousWidth === width && previousHeight === height) return;
    previousWidth = width;
    previousHeight = height;
    const wide = width >= height;
    stage.look(0, 0, 0, wide ? 4.12 : 2.37, wide ? 2.32 : 3.82, true);
    own.home.set(wide ? -1.23 : 0, wide ? 0 : 1.13);
    own.size = wide ? 1.44 : 1.32;
    photos.forEach((q, i) => {
      q.home.set((i % 2 ? .565 : -.565) + (wide ? .89 : 0), (i < 2 ? .563 : -.563) - (wide ? 0 : .71));
      q.size = 1;
    });
    if (held) { held = false; active = null; }
    for (const q of [own, ...photos]) {
      q.at.copy(q.home);
      q.paper.position.set(q.at.x, q.at.y, 0);
      q.paper.scale.setScalar(q.size);
      q.paper.rotation.z = q.turn;
    }
    const labelAt = px(own.home);
    label.style.transform = "translate(" + labelAt.x + "px," + (labelAt.y + own.size * .456 * stage.unit) + "px) translate(-50%,-50%)";
  }
  stage.onSize = layout;
  function mark(i, q, p, opacity) {
    const m = marks[i], v = spot(p).multiplyScalar(q.paper.scale.x).rotateAround(xy(0, 0), q.paper.rotation.z).add(q.at);
    m.position.set(v.x, v.y, 1);
    m.scale.setScalar((Math.max(.054, p.r / WIDTH + .021) + .01) * q.paper.scale.x);
    m.material.opacity = opacity;
    m.visible = opacity > .001;
  }
  function compare() {
    held = false;
    age = 0;
    stage.hint(null);
    if (active.id === own.id) {
      step = "done";
      active.paper.add(...lights);
      stage.say(words.done, true);
      stage.cue("notch", .5);
    } else {
      different = differentSpot(PATTERNS[own.id], PATTERNS[active.id]);
      step = "compare";
      tries++;
      stage.say(words.here);
      stage.cue("off");
    }
  }
  stage.say(words.find);
  stage.play({
    take(p) {
      if (step === "done") return;
      const h = stage.onto(p.x, p.y);
      const q = photos.find(q => {
        const v = xy(h.x, h.y).sub(q.home).rotateAround(xy(0, 0), -q.turn);
        return Math.max(Math.abs(v.x), Math.abs(v.y)) <= .54;
      });
      if (!q) return;
      step = "find";
      held = true;
      age = 0;
      active = q;
      q.at.copy(q.home);
      raw = q.at.clone();
      offset = q.at.clone().sub(h);
      stage.say(words.find);
      stage.cue("grab");
      if (!again) stage.hint(() => px(q.home), () => px(own.home));
    },
    move(p) {
      if (!held) return;
      const h = stage.onto(p.x, p.y);
      raw.set(h.x, h.y).add(offset);
      if (distance(h, own.home) < distance(raw, own.home)) raw.set(h.x, h.y);
      if (distance(raw, own.home) <= .35) compare();
    },
    drop() {
      if (!held) return;
      if (distance(raw, own.home) <= .73) compare();
      else { held = false; active = null; }
    },
    frame(dt) {
      age += dt;
      const k = reduced ? 1 : toward(23, dt);
      for (const q of photos) {
        const lifted = active === q;
        let at = q.home, fit = 0;
        if (lifted) {
          if (held) {
            const near = smooth(1 - distance(raw, own.home) / .92);
            at = raw.clone().lerp(own.home, near * .54);
            fit = .13 + near * .87;
          } else {
            fit = step === "done" ? 1 : 1 - smooth((age - .36) / .37);
            at = q.home.clone().lerp(own.home, fit);
          }
        }
        q.at.lerp(at, k);
        q.paper.position.set(q.at.x, q.at.y, lifted ? .4 : 0);
        q.paper.scale.setScalar(mix(q.paper.scale.x, mix(1, own.size, fit), k));
        q.paper.rotation.z = mix(q.paper.rotation.z, q.turn * (1 - fit), k);
      }
      marks.forEach(m => m.visible = false);
      if (step === "compare") {
        const fade = smooth(age * 5) * (1 - smooth((age - 2.1) / .35));
        mark(0, active, different, fade);
        mark(1, own, different, fade * smooth((age - .42) / .18));
        if (age > 2.46) { active = null; step = "find"; stage.say(words.find); }
      } else if (step === "done") {
        lights.forEach((m, i) => {
          const fade = smooth((age - .17 - i * .13) / .27);
          m.visible = fade > 0;
          m.material.opacity = .95 * fade;
          if (fade && i >= notes) { stage.cue([435 + i * 36, 490 + i * 36, .1, .04]); notes++; }
        });
        if (!sent && age > 2.45) { sent = true; onDone?.({ same: true }); }
      }
    },
  });
  return { close: stage.close, stage, get state() {
    return { step, age, held, tries, mine: own.id, notes, at: px(photos.find(q => q.id === own.id).at), to: px(own.at),
      cards: photos.map(q => ({ id: q.id, ...px(q.home) })), moving: step === "compare" && age < .8 };
  } };
}
