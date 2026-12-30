// Writing down the colour of the corals: the thermometer goes into the water, then the colour card is slid
// along under each of three corals until its cell and the coral are the same. The glass shows the two side by
// side: on the right cell the seam between them is gone. Used again when the corals have paled.
// In the second chapter the water has been measured already (`skipDip`), and what was written before (`before`, each with
// its name and steps) is marked under the card's cells; one earlier picture alone is laid over the corals of now at the end.
// The thermometer can also be dipped by itself (`dipOnly`): then nothing else is there, and what it says is the whole result.
// A step is kept as 0 (deepest) to 5 (white); the card is numbered as divers number it, 6 deepest and 1 white.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid66";
import { LOOK, bits, closeCoral, colour, pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid66";
import { CARD, cardCell, cardMove, cardStep, carryStep, carryTake, carryTo, clamp, closeness, mix, newCard, newCarry, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid66";
import { paint } from "./palette.mjs?v=kid66";

const KINDS = ["branch", "table", "mound"];
const names = { branch: "가지 산호", table: "탁자 산호", mound: "둥근 산호" };
const words = {
  dip: "온도계를 물에 담가요.", warm: temp => `바닷물이 ${temp}℃예요.`, other: o => `${o.place}의 ${o.month}월 바다는 ${o.temp}℃쯤이에요.`,
  slide: "돋보기를 밀어 산호와 같은 색을 찾아요.", dark: "조금 더 짙은 칸이에요.", pale: "조금 더 옅은 칸이에요.",
  same: "색이 똑같아요!", tips: "가지 끝이 하얀 것은 자라는 중이라 그래요.", done: "산호 색을 다 적었어요.",
  now: "지금", paler: name => `${name}보다 색이 옅어졌어요.`, deeper: name => `${name}보다 색이 짙어졌어요.`, alike: name => `${name}과 색이 같아요.`,
};
// Corals stand this far apart; the thermometer goes in beside the first.
// Where on each coral the glass looks.
const SEEN = { branch: [0, .42], table: [-.1, .5], mound: [0, .62] };
const APART = 4.6, DEEP = -1.62, COLD = 15, HOT = 35;

export async function open(host, { reduced = false, again = false, onDone, onLeave, drawing = 1, truth = { branch: 1, table: 0, mound: 1 }, temp = 28, compare = null, audio, dipOnly = false, skipDip = false, before = [], name = "산호 색 적기" } = {}) {
  const stage = await handStage(host, { name, reduced, onLeave, audio, pitch: .16, fov: 24 });
  const { scene, over } = stage, sea = paint.okinawa, look = LOOK.under;
  if (stage.closed) return { close() {} };
  scene.background = colour(paint.sky);
  stage.light(sea.sky, sea.bounce, sea.sun, [-3, 7, 6]);
  const cellOf = value => clamp(Math.round(value) || 0, 0, CARD.cells - 1), steps = Object.fromEntries(KINDS.map(kind => [kind, cellOf(truth[kind])]));
  const past = (before ?? []).map(one => ({ name: one.name, ...Object.fromEntries(KINDS.map(kind => [kind, cellOf(one[kind])])) }));

  // ---- The sea cut open: its face going away to the weir above, the corals below ----
  const plain = (geometry, tint, matrix, z = 0) => {
    const b = pieces().add(geometry, tint, matrix), mesh = new T.Mesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true }));
    mesh.renderOrder = z;
    scene.add(mesh);
    return mesh;
  };
  const near = colour(look.near), away = colour(look.far), face = [colour(sea.depths[2][1]), colour(sea.depths[3][1]), colour(sea.depths[4][1])];
  plain(new T.PlaneGeometry(60, 3.6, 1, 8), (p, c) => c.copy(away).lerp(near, smooth((p.y + 1.9) / 2)), put(4, -1.86, -5));
  plain(new T.PlaneGeometry(90, 46, 1, 14), (p, c) => { const d = smooth(-p.z / 40); return d < .5 ? c.copy(face[0]).lerp(face[1], d * 2) : c.copy(face[1]).lerp(face[2], d * 2 - 1); }, put(4, 0, -23, -Math.PI / 2));
  plain(new T.PlaneGeometry(60, 9, 30, 5), (p, c) => c.set(look.bed).lerp(colour(look.bedFar), smooth(-p.z / 5)).multiplyScalar(.98 + .04 * seed(Math.round(p.x * 2) + Math.round(p.z * 3) * 7)), put(4, DEEP, -.6, -Math.PI / 2));
  // The front of the sand, down to the foot of the screen.
  plain(new T.PlaneGeometry(60, 6), look.bed, put(4, DEEP - 3, 3.9));
  const weir = pieces();
  // By itself the thermometer is dipped at high water, and the second drawing is made then: the wall is under the sea's face.
  if (!dipOnly && drawing !== 2) for (let i = 0; i < 60; i++) stone(weir, -9 + i * .46, .1 + .12 * seed(i), -19 - 2.5 * Math.cos((i - 30) / 18), .7 + .25 * seed(i * 3), sea.stones, i, .8);
  for (let i = 0; i < 16; i++) stone(weir, -4 + i * 1.06 + .5 * seed(i), DEEP + .06, -1.2 - 2.6 * seed(i * 2.9), .2 + .26 * seed(i * 1.7), sea.stones, i);
  // Small corals behind, so that each stands among others.
  scene.add(weir.mesh());
  // The line where the water is cut.
  const line = new T.Mesh(new T.PlaneGeometry(60, .05, 160, 1), new T.MeshBasicMaterial({ color: look.line, transparent: true, opacity: .85 })), wave = line.geometry.attributes.position, rest = Float32Array.from(wave.array);
  line.position.set(4, 0, .72);
  scene.add(line);
  const film = new T.Mesh(new T.PlaneGeometry(60, 5), new T.MeshBasicMaterial({ color: look.near, transparent: true, opacity: .05, depthWrite: false }));
  film.position.set(4, -2.5, .7);
  film.renderOrder = 3;
  scene.add(film);

  const corals = dipOnly ? [] : KINDS.map((kind, i) => {
    const mesh = closeCoral(kind, LOOK.ramps[kind][steps[kind]]);
    mesh.position.set((i + 1) * APART - 2, DEEP, -.7);
    mesh.scale.setScalar(kind === "table" ? .86 : .92);
    scene.add(mesh);
    const shade = new T.Mesh(new T.CircleGeometry(1.1, 18), new T.MeshBasicMaterial({ color: LOOK.tub.shade, transparent: true, opacity: .3, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(mesh.position.x + .18, DEEP + .015, -.72);
    scene.add(shade);
    mesh.userData.shade = shade;
    return mesh;
  });
  const sparks = bits(scene, paint.foam, 24, .045), bubbles = bits(scene, look.line, 20, .035, new T.IcosahedronGeometry(1, 0));

  // ---- The thermometer ----
  const meter = new T.Group(), m = LOOK.meter, b = pieces(), column = 1.5, low = .3, heightOf = c => low + column * clamp((c - COLD) / (HOT - COLD), 0, 1);
  b.add(new T.BoxGeometry(.46, 2.1, .06), m.back, put(0, 1.02, 0));
  b.add(new T.BoxGeometry(.52, 2.16, .04), paint.okinawaHands.ruler.edge, put(0, 1.02, -.02));
  b.add(new T.CylinderGeometry(.05, .05, 1.76, 10), m.tube, put(-.06, 1.1, .06));
  b.add(new T.SphereGeometry(.12, 14, 10), m.red, put(-.06, .14, .08));
  for (let c = COLD; c <= HOT; c += 1) b.add(new T.BoxGeometry(c % 5 ? .06 : .12, .014, .01), m.ink, put(c % 5 ? .06 : .09, heightOf(c), .04));
  if (compare) b.add(new T.ConeGeometry(.05, .1, 3), m.other, put(.2, heightOf(compare.temp), .05, 0, 0, Math.PI / 2));
  // The ring it is held by.
  b.add(new T.TorusGeometry(.12, .03, 6, 16), paint.okinawaHands.ruler.edge, put(0, 2.22, 0));
  const red = new T.Mesh(new T.CylinderGeometry(.034, .034, 1, 10).translate(0, .5, 0), new T.MeshLambertMaterial({ color: m.red }));
  red.position.set(-.06, .16, .08);
  meter.add(b.mesh(), red);
  meter.position.z = .3;
  scene.add(meter);
  const number = stage.el("output", "hands-number"), other = stage.el("span", "hands-number quiet");
  number.hidden = other.hidden = true;

  // ---- The card and the glass ----
  const card = stage.el("div", "hands-card"), glass = stage.el("div", "hands-glass"), rim = stage.el("div", "hands-rim");
  const cells = Array.from({ length: CARD.cells }, (_, i) => { const cell = stage.el("i", "", card); cell.append(Object.assign(document.createElement("b"), { textContent: CARD.cells - i })); return cell; });
  card.hidden = glass.hidden = rim.hidden = true;
  // What was written before hangs under its cell as a small tag; two on one cell hang one under the other.
  const tags = past.map(one => {
    const tag = stage.el("span", "", card);
    tag.style.cssText = "position:absolute;left:50%;top:0;transform:translateX(-50%);padding:1px 5px;border-radius:9px;border:2px solid var(--butter-edge);background:var(--paper);font-size:12px;font-weight:800;line-height:1.25;white-space:nowrap";
    const point = stage.el("i", "", tag);
    point.style.cssText = "position:absolute;left:50%;top:-8px;width:0;height:0;margin-left:-5px;border:5px solid transparent;border-top:0;border-bottom:7px solid var(--butter-edge)";
    tag.append(one.name);
    return tag;
  });
  const deepest = Math.max(0, ...KINDS.map(kind => Math.max(0, ...past.map((one, i) => past.slice(0, i + 1).filter(other => other[kind] === one[kind]).length))));
  const hang = (one, i, kind) => { const cell = cells[one[kind]]; cell.append(tags[i]); tags[i].style.top = `calc(100% + ${15 + 23 * past.slice(0, i).filter(other => other[kind] === one[kind]).length}px)`; };
  const threads = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  threads.classList.add("hands-thread");
  threads.innerHTML = "<path/><circle r='11'/>";
  over.prepend(threads);
  const polyps = `radial-gradient(circle at 50% 50%, var(--shine-soft) 0 22%, transparent 24% 34%, var(--shine-soft) 36% 42%, transparent 44%) 0 0 / 15px 15px`;
  over.style.setProperty("--polyps", polyps);
  let cell = 62, tall = 92, ring = 88, cardTop = 0;
  function sizes(width, height) {
    // All six cells stay in the picture, on the narrowest screen too; the glass goes along them.
    cell = Math.min((width - 34) / 6, 84);
    tall = clamp(height * .125, 72, 100);
    ring = clamp(cell * 1.4, 70, tall * 1.06);
    over.style.setProperty("--cell", cell + "px");
    over.style.setProperty("--tallness", tall + "px");
    over.style.setProperty("--glass", ring + "px");
    const foot = 22 + 25 * deepest;
    cardTop = height - foot - tall - 14;
    card.style.bottom = foot + "px";
    // Its flat side lies on the card's top edge: the coral above, the cell below.
    glass.style.top = rim.style.top = cardTop + 7 - ring / 2 + "px";
    stage.foot = step === "dip" || step === "warm" ? 12 : height - cardTop + ring * .42;
  }

  // ---- The work ----
  let step = "dip", turn = -1, match = null, held = false, let_ = false, age = 0, sent = false, pace = 0, warmth = 20, chosen = {}, said = 0, at = -1, shown = 0;
  const home = { x: .15, y: .62 }, goal = { x: .15, y: -1.18 }, carry = newCarry({ x: 1.05, y: .42 }, goal, .62);
  const spot = (dx = 0, dy = 1.4) => stage.project(meter.position.x + dx, meter.position.y + dy, .3);
  const along = x => (x - stage.size.width / 2) / cell + CARD.cells / 2 - .5, lens = () => ({ x: stage.size.width / 2 + (shown + .5 - CARD.cells / 2) * cell, y: cardTop + 7 });
  function next() {
    turn++;
    age = 0;
    if (turn >= KINDS.length) {
      step = "done";
      card.hidden = glass.hidden = rim.hidden = true;
      stage.foot = 12;
      if (past.length === 1) beside();
      else {
        stage.look(APART * 2 - 2, -.7, -.6, 6.4, 3.3);
        stage.say(words.done, true);
      }
      stage.cue("free", .5);
      stage.hint(null);
      return;
    }
    const kind = KINDS[turn], ramp = LOOK.ramps[kind];
    step = "match";
    match = newCard(steps[kind]);
    shown = match.at;
    rim.classList.remove("same");
    cells.forEach((node, i) => { node.style.background = ramp[i]; });
    past.forEach((one, i) => hang(one, i, kind));
    glass.style.background = ramp[steps[kind]];
    card.setAttribute("aria-label", names[kind]);
    stage.look(corals[turn].position.x, DEEP + .72, -.6, 2.42, 1.9);
    sizes(stage.size.width, stage.size.height);
    card.hidden = glass.hidden = rim.hidden = false;
    number.hidden = other.hidden = true;
    stage.say(words.slide);
    if (turn === 0) { const from = lens(), way = match.at > 2 ? -1 : 1; stage.hint(() => ({ x: from.x, y: lens().y + 34 }), () => ({ x: from.x + way * 1.5 * cell, y: lens().y + 34 })); }
    else stage.hint(null);
  }
  // The earlier picture is held up over the corals of now, each over its own, with their numbers.
  const names2 = [];
  function beside() {
    const [one] = past, middle = APART * 2 - 2, sheet = pieces(), high = .22, wide = 5.9;
    // Closer together than they stood, so that both rows fill the screen.
    corals.forEach((mesh, i) => { const x = middle + (i - 1) * 1.98; mesh.userData.shade.position.x += x - mesh.position.x; mesh.position.x = x; });
    sheet.add(new T.PlaneGeometry(wide + .14, 2.24), LOOK.ruler.edge, put(middle, high + 1.02, -1.72)).add(new T.PlaneGeometry(wide, 2.1), LOOK.meter.back, put(middle, high + 1.02, -1.7)).add(new T.PlaneGeometry(wide - .24, 1.55), look.near, put(middle, high + .86, -1.68)).add(new T.PlaneGeometry(wide - .24, .4), look.bed, put(middle, high + .28, -1.67));
    const page = new T.Mesh(sheet.geometry(), new T.MeshBasicMaterial({ vertexColors: true }));
    scene.add(page);
    let paler = 0;
    KINDS.forEach((kind, i) => {
      const twin = closeCoral(kind, LOOK.ramps[kind][one[kind]]), x = corals[i].position.x;
      // A round one is drawn whole: in the sea it stands half in the sand.
      const round = kind === "mound";
      twin.position.set(x, high + (round ? .46 : .22), -.95);
      twin.scale.setScalar(corals[i].scale.x * (round ? .8 : .88));
      twin.rotation.y = corals[i].rotation.y;
      scene.add(twin);
      paler += steps[kind] - one[kind];
      names2.push([CARD.cells - one[kind], x + .72, high + .3, -.3], [CARD.cells - steps[kind], x + .72, DEEP + .1, .1]);
    });
    names2.push([one.name, middle - 2.2, high + 1.86, -1.6], [words.now, middle - 2.2, DEEP + 1.42, -.6]);
    for (const spot of names2) { const node = stage.el("b", "hands-number quiet"); node.textContent = spot[0]; spot.node = node; }
    stage.low = .1;
    stage.look(middle - .05, .32, -.8, 6.35, 4.5);
    stage.say((paler > 0 ? words.paler : paler < 0 ? words.deeper : words.alike)(one.name), true);
  }
  const game = {
    take(hand) {
      if (step === "dip") {
        const p = stage.onto(hand.x, hand.y, "z", .3), room = Math.max(.42, 40 / stage.unit);
        if (Math.abs(p.x - meter.position.x) > room || p.y < meter.position.y - .3 || p.y > meter.position.y + 2.7) return;
        held = true;
        carryTake(carry, p);
        stage.cue("grab");
      } else if (step === "warm" && age > 1.9) age = Math.max(age, 9);
      else if (step === "match" && !match.done && hand.y > cardTop - ring / 2 - 12) {
        held = true;
        // The glass comes to a finger that lands away from it.
        if (Math.abs(hand.x - lens().x) > ring * .6) cardMove(match, along(hand.x) - match.raw);
        stage.cue("grab");
      }
      else if (step === "match" && match.done && age > 1.2) age = 9;
      else if (step === "done") { if (past.length !== 1) age = Math.max(age, 1.3); else if (age > 1.4) age = Math.max(age, 9); }
    },
    move(hand, dx) {
      if (!held) return;
      if (step === "dip") carryTo(carry, stage.onto(hand.x, hand.y, "z", .3));
      else if (step === "match") { cardMove(match, dx / cell); pace = Math.max(pace, Math.abs(dx) / cell * 60); }
    },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps };
      let_ = false;
      age += dt;
      if (!reduced) {
        for (let i = 0; i < wave.count; i++) wave.setY(i, rest[i * 3 + 1] + .025 * Math.sin(rest[i * 3] * 2.1 + time * 1.4) + .014 * Math.sin(rest[i * 3] * 4.7 - time));
        wave.needsUpdate = true;
      }
      if (step === "dip") {
        const was = carry.y;
        if (carryStep(carry, touch, dt)) {
          step = "warm";
          held = false;
          age = 0;
          stage.hint(null);
          stage.say("");
          number.hidden = false;
        }
        if (was > -.1 && carry.y <= -.1) { stage.audio.noise(.22, .12, 1200); bubbles.throw({ x: carry.x, y: -.2, z: .5 }, { n: 7, out: .3, up: .5, fall: -.4, life: .9, spread: .2 }); }
      } else if (step === "warm") {
        carryStep(carry, touch, dt);
        const before = Math.floor(warmth);
        warmth = mix(20, temp, smooth(age / 1.5));
        if (Math.floor(warmth) !== before) stage.audio.tone(300 + 20 * warmth, 320 + 20 * warmth, .05, .05);
        // The words come once the red has stopped rising, and the other sea after they have been read.
        if (age >= 1.5 && age - dt < 1.5) stage.say(words.warm(temp));
        if (age > 3.1 && compare && other.hidden) { other.hidden = false; other.textContent = compare.label ?? `${compare.place} ${compare.month}월 ${compare.temp}℃`; stage.say(compare.line ?? words.other(compare)); }
        if (age > (compare ? 5.5 : 3.3)) { if (!dipOnly) next(); else if (!sent) { sent = true; onDone?.({ temp }); } }
      } else if (step === "match") {
        // A tap on a cell brings that cell to the glass.
        const tapped = hand.tapAt && hand.tapAt.y > cardTop - 6 ? clamp(Math.round(along(hand.tapAt.x)), 0, CARD.cells - 1) : null;
        pace *= Math.exp(-dt * 9);
        const event = cardStep(match, { ...touch, pace, cell: tapped }, dt), now = cardCell(match);
        if (now !== at && !match.done) { at = now; stage.audio.tone(520 - 34 * now, 540 - 34 * now, .035, .05); }
        cells.forEach((node, i) => node.classList.toggle("now", i === now));
        if (event === "same") {
          held = false;
          age = 0;
          chosen[KINDS[turn]] = steps[KINDS[turn]];
          rim.classList.add("same");
          stage.say(words.same, true);
          stage.hint(null);
          stage.cue("free", .5);
          sparks.throw({ x: corals[turn].position.x, y: DEEP + .9, z: .2 }, { n: 14, out: 1, up: .9, fall: .6, life: .9, spread: .6 });
        } else if (event) { stage.say(words[event]); said = time; }
        else if (said && time - said > 2.4 && !match.done) { said = 0; stage.say(words.slide); }
        if (drawing === 1 && match.done && KINDS[turn] === "branch" && age > 1.2 && age - dt <= 1.2) stage.say(words.tips);
        if (match.done && age > (KINDS[turn] === "branch" ? 3.4 : 1.15)) next();
      } else if (!sent && age > (past.length === 1 ? 5.4 : 1.7)) { sent = true; onDone?.({ ...chosen, temp }); }
      if (stage.closed) return;
      meter.position.x = carry.x;
      meter.position.y = carry.y;
      meter.rotation.z = -.1 * (1 - closeness(carry));
      red.scale.y = heightOf(warmth) - .16;
      if (!number.hidden) {
        number.textContent = Math.round(warmth) + "℃";
        const p = stage.project(meter.position.x + .34, meter.position.y + heightOf(warmth), .3);
        number.style.transform = `translate(${p.x}px, ${p.y - 18}px)`;
        if (!other.hidden) { const o = stage.project(meter.position.x + .34, meter.position.y + heightOf(compare.temp), .3); other.style.transform = `translate(${o.x}px, ${Math.max(o.y - 14, p.y + 24)}px)`; }
      }
      for (const { 1: x, 2: y, 3: z, node } of names2) { const p = stage.project(x, y, z); node.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; }
      threads.style.display = card.hidden ? "none" : "";
      if (!card.hidden) {
        // Which place of the coral the glass shows.
        const c = corals[turn].position, [dx, dy] = SEEN[KINDS[turn]], a = stage.project(c.x + dx, DEEP + dy, c.z + .8), low = lens();
        threads.firstChild.setAttribute("d", `M${low.x} ${low.y - ring / 2}L${a.x} ${a.y + 11}`);
        threads.lastChild.setAttribute("transform", `translate(${a.x} ${a.y})`);
      }
      if (match && !card.hidden) { shown = mix(shown, match.at, toward(30, dt)); glass.style.left = rim.style.left = lens().x + "px"; }
      sparks.step(dt);
      bubbles.step(dt);
    },
  };
  stage.onSize = sizes;
  if (skipDip) {
    // The water is measured: straight to the first coral.
    meter.visible = false;
    stage.look(corals[0].position.x, DEEP + .72, -.6, 2.42, 1.9, true);
    stage.play(game);
    next();
  } else {
    stage.look(.55, .42, 0, 2.9, 4.7, true);
    stage.play(game);
    stage.say(words.dip);
    stage.hint(() => spot(), () => stage.project(goal.x, goal.y + 1.4, .3));
  }
  if (again) stage.hint(null);
  return { close: stage.close, stage, get state() {
    const p = lens(), way = match ? match.truth - match.at : 0;
    return { step, turn, held, carry, match, chosen, drawing, at: step === "dip" ? spot() : { x: p.x, y: p.y + 50 }, to: step === "dip" ? stage.project(goal.x, goal.y + 1.4, .3) : { x: p.x + way * cell, y: p.y + 50 } };
  } };
}
