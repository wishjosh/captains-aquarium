// The calendar on the wall of Joey's room, by hand. The child's own photograph goes up for this year; then photographs of the same whale shark are
// taken from their pegs and put into the years they come from: its spots say who it is, its marks say which is older. The visitor's five years fill.
// Then the whale shark of Morgan's photograph is looked for in the same way, by the stamp each year bears, and one year stays without a photograph.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid79";
import { smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid79";
import { cordMesh, layoutOf, leaves, LOOK, mix, noteCanvas, pairOf, pegMesh, ringMesh, seed, SHAPE, sheetOf, tapeMesh, veilMesh, wallMesh, windowMesh, yearTag, Z, clamp } from "./ningaloo3-calendar-wall.mjs?v=kid79";
import { makePrints, PRINT, stampOn } from "./ningaloo3-calendar-photo.mjs?v=kid79";
import { freeYears, helped, HELP, helpLevel, helpStep, judge, judgeNote, missing, newBoard, newHelp, ownOf, putUp, STAMPS, wallOf, YEARS, yearsOf } from "./ningaloo3-calendar-rules.mjs?v=kid79";
import { words, YEAR } from "./ningaloo3-calendar-words.mjs?v=kid79";

function sheet() {
  const href = "ningaloo3-calendar.css?v=kid79", address = new URL(href, import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === address)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = address;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}
// How far a photograph is pulled before its peg lets go, how large it is in the hand, and how near a year draws it in.
// `held`: seconds two photographs lie against each other before a touch ends it, so that what differs has been seen.
const HAND = Object.freeze({ tug: 20, give: .4, big: 1.26, near: .8, tap: 9, held: 1.6 });
const NOTE = "note";

/** The table on the wall. `room`: from wallOf() or bundleOf(). */
export async function openTable(host, room, { name, reduced = false, again = false, audio, onDone, onLeave, onMoment } = {}) {
  await sheet();
  const stage = await handStage(host, { name, flat: true, reduced, onLeave, audio });
  if (stage.closed) return { close() {}, get state() { return { step: "closed" }; } };
  const root = stage.over.parentElement, { scene } = stage, bundle = room.kind === "bundle", font = getComputedStyle(stage.over).fontFamily;
  root.classList.add("nin-calendar");
  scene.background = new T.Color(LOOK.wall);
  const light = new T.DirectionalLight("#fff", 2.1);
  light.position.set(-4, 7, 9);
  scene.add(new T.HemisphereLight(LOOK.patch, LOOK.wallLow, 1.7), light);
  const sound = stage.audio, clock = { value: 0 };
  const noise = {
    paper: () => sound.noise(.09, .075, 3000), pop: () => { sound.noise(.035, .2, 4200); sound.tone(760, 1180, .05, .09); }, clip: () => { sound.noise(.03, .17, 3200); sound.tone(620, 470, .05, .07); },
    tape: () => { sound.noise(.17, .09, 5200); sound.tone(210, 160, .07, .12, .17); }, soft: () => { sound.noise(.14, .06, 1500); sound.tone(330, 290, .13, .05); },
    right: n => { sound.tone(494 + n * 62, 494 + n * 62, .16, .08, .1); sound.tone(659 + n * 62, 659 + n * 62, .22, .07, .2); }, stamp: () => { sound.noise(.05, .22, 700); sound.tone(150, 96, .09, .2); },
    glint: n => sound.tone(523 * 1.122 ** n, 523 * 1.122 ** n, .3, .06), sea: () => { sound.noise(1.1, .05, 520); sound.tone(196, 294, 1.1, .035); sound.tone(294, 392, 1.2, .025, .5); },
  };

  // ---- The things on the wall ----
  const all = [room.mine, room.sent, ...room.cord].filter(Boolean), items = new Map(), slots = [null, null, null, null, null], waiting = [];
  let l = null, wall = null, leaf = null, step = "coming", board = newBoard(room.who, bundle ? [room.sent] : []), task = "", busy = true, flashLeft = 0, time = 0, ended = false, tries = 0, joeys = 0, looks = 0, byHand = 0, wrongs = [];
  const cord = cordMesh(), veil = veilMesh(), rings = [ringMesh(), ringMesh()], hover = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: LOOK.mine, transparent: true, opacity: 0, depthWrite: false })), tags = [], windows = new Map(), help = newHelp();
  hover.renderOrder = 5;
  scene.add(cord, veil, hover, ...rings);
  const pegs = slots.map((_, i) => { const node = pegMesh(); node.userData.gap = 0; node.userData.wag = 0; scene.add(node); return node; });
  board.stamps = bundle;
  if (bundle) board.later = false;

  function addItem(p, print) {
    const it = { id: p.id, p, print, sheet: sheetOf(print.paper, print.lines), kind: "photo", state: "away", slot: -1, ago: -1, x: 0, y: 0, w: 60, turn: 0, angle: 0, spin: 0, lift: 0, look: 0, shine: -1, dim: 0, vx: 0, vy: 0, tapes: [], z: Z.hung, shape: SHAPE, stir: 0 };
    items.set(it.id, it);
    scene.add(it.sheet.node);
    if (l) { it.x = l.landscape ? 0 : l.W; it.y = l.bottom - 80; }
    return it;
  }
  function addNote() {
    const it = addItem({ id: NOTE + items.size, turn: 0 }, { paper: noteCanvas(font), lines: null, marks: {}, stamp: null });
    it.kind = NOTE;
    it.shape = 320 / 300;
    return it;
  }
  const photoOf = p => items.get(p.id), noteOn = () => slots.find(it => it?.kind === NOTE);
  // The first peg that holds nothing takes the next one that waits.
  function hang(it, slot = slots.indexOf(null)) {
    if (slot < 0) { waiting.push(it); it.state = "away"; return; }
    slots[slot] = it;
    Object.assign(it, { state: "slot", slot, ago: -1 });
    if (l) { const c = l.cord[slot]; it.x = c.x + (l.landscape ? 0 : l.W * .7); it.y = c.y - (l.landscape ? l.H * .6 : 0); }
    it.spin += .9;
  }
  function refill() {
    while (waiting.length && slots.includes(null)) { hang(waiting.shift()); noise.clip(); }
  }

  // ---- Words ----
  const say = (text, good) => stage.say(text, good);
  function flash(text, seconds = 3, good = false) { say(text, good); flashLeft = seconds; }
  function setTask(text) { task = text; if (flashLeft <= 0) say(task); }
  const timers = [], later = seconds => new Promise(done => timers.push({ at: time + seconds, done }));
  // Where the story may speak: the scene waits until it has done so. At its last moment it also hands over what came of it.
  const moment = (id, result) => Promise.resolve(onMoment?.(id, result)).catch(() => {}), outcome = result => ({ ...result, tries, looks, joey: joeys });

  // ---- The places ----
  function relayout() {
    const size = stage.size, key = root.querySelector(".hands-top .key").getBoundingClientRect(), box = root.getBoundingClientRect(), r = stage.room;
    l = layoutOf(size, r, key.bottom - box.top + 9);
    stage.look(0, 0, 0, r.right - r.left, r.bottom - r.top, true);
    for (const old of [wall, leaf]) if (old) { scene.remove(old); old.geometry.dispose(); old.material.dispose(); }
    wall = wallMesh(l);
    leaf = leaves(l);
    scene.add(wall, leaf);
    veil.scale.set(size.width * 1.4, size.height * 1.6, 1);
    veil.position.z = Z.veil;
    hover.scale.set(l.cell.w, l.cell.h, 1);
    for (const ago of YEARS) setTag(ago);
    for (const [ago, w] of windows) putWindow(ago, w);
    for (const it of items.values()) { const g = goal(it); it.x = g.x; it.y = g.y; it.w = g.w; }
  }
  function setTag(ago) {
    if (tags[ago]) { scene.remove(tags[ago]); tags[ago].material.map.dispose(); tags[ago].material.dispose(); tags[ago].geometry.dispose(); }
    const known = board.stamps && tags.known > ago, h = !l.landscape && known ? l.tag.tall : l.tag.h;
    const tag = tags[ago] = yearTag(YEAR[ago], known ? STAMPS[ago] : null, l.tag.w, h, font, board.later && ago === 0), t = l.tags[ago];
    tag.position.set(t.x, l.landscape ? t.y : known ? t.top - h / 2 : t.y, Z.tag);
    scene.add(tag);
    // This year is not over for the whale shark of Morgan's photograph.
    if (ago) return;
    if (tags.yet) { scene.remove(tags.yet); tags.yet.material.map.dispose(); tags.yet.material.dispose(); tags.yet.geometry.dispose(); tags.yet = null; }
    if (!board.later) return;
    tags.yet = yearTag(words.later, null, 52, 26, font, true);
    tags.yet.position.set(l.cells[0].x, l.cells[0].y, Z.slot + .6);
    scene.add(tags.yet);
  }
  tags.known = bundle ? 5 : 0;
  function putWindow(ago, w) {
    const c = l.cells[ago];
    w.mesh.position.set(c.x, c.y, Z.slot + 1);
    w.mesh.scale.set(l.cell.w - 4, l.cell.h - 4, 1);
  }

  // ---- Where each thing wants to be ----
  const at = { x: 0, y: 0, w: 0, turn: 0, z: 0, rate: 10 };
  function goal(it) {
    const { p } = it;
    if (it.state === "slot") { const c = l.cord[it.slot], w = it.kind === NOTE ? l.hung.h * .92 : l.hung.w; return Object.assign(at, { x: c.x, y: c.y + (it.kind === NOTE ? (l.hung.h - w / it.shape) / 2 : 0), w, turn: p.turn * .5, z: Z.hung + it.slot * .5, rate: 9 }); }
    if (it.state === "lead") { const c = l.cord[l.landscape ? 2 : 1], w = l.hung.w * 1.1; return Object.assign(at, { x: c.x, y: c.y + 3 * Math.sin(time * 2.2), w, turn: -.03, z: Z.held - 4, rate: 9 }); }
    if (it.state === "cell") { const c = l.cells[it.ago], note = it.kind === NOTE, w = note ? l.cell.h * .56 : l.cell.w - 4; return Object.assign(at, { x: c.x + note * l.cell.w * .24, y: c.y - note * l.cell.h * .14, w, turn: it.kind === NOTE ? -.07 : p.turn * .45, z: Z.up + it.ago * .1, rate: 17 }); }
    if (it.state === "mini") { const c = l.minis[it.ago]; return Object.assign(at, { x: c.x, y: c.y, w: l.mini.w, turn: 0, z: Z.up, rate: 7 }); }
    if (it.state === "pair") { const c = pairOf(l)[it.pair]; return Object.assign(at, { x: c.x, y: c.y, w: c.w, turn: (it.pair ? .012 : -.012), z: Z.near + it.pair, rate: 11 }); }
    if (it.state === "show") { const w = Math.min(l.W * .86, l.H * .8 * SHAPE); return Object.assign(at, { x: 0, y: l.middle, w, turn: -.02, z: Z.near + 3, rate: 6 }); }
    if (it.state === "held") {
      const big = (it.kind === NOTE ? l.hung.h * 1.02 : Math.min(l.hung.w * HAND.big, l.W * .56)), cell = grab.year >= 0 ? l.cells[grab.year] : null, close = cell ? smooth(1 - Math.hypot(grab.x - cell.x, grab.y - cell.y) / (l.cell.w * HAND.near)) : 0;
      return Object.assign(at, { x: mix(grab.x, cell?.x ?? 0, close * .5), y: mix(grab.y, cell?.y ?? 0, close * .5), w: mix(big, it.kind === NOTE ? l.cell.h * .72 : l.cell.w, close * .85), turn: 0, z: Z.held, rate: 30 });
    }
    return Object.assign(at, { x: l.landscape ? 0 : l.W * 1.2, y: l.landscape ? l.bottom - l.hung.h * 1.4 : l.bottom + l.hung.h, w: l.hung.w, turn: .2, z: Z.hung, rate: 8 });
  }

  // ---- The hand ----
  let grab = null, pair = null, cancelled = false;
  const where = hand => stage.onto(hand.x, hand.y);
  const over = (it, p, more = 0) => Math.abs(p.x - it.x) <= it.w / 2 + more && Math.abs(p.y - it.y) <= it.w / it.shape / 2 + more;
  function under(p) {
    const list = [...items.values()].filter(it => ["slot", "lead", "cell", "pair"].includes(it.state));
    return list.filter(it => over(it, p)).sort((a, b) => b.z - a.z)[0] ?? list.filter(it => ["slot", "lead"].includes(it.state) && over(it, p, 9)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0] ?? null;
  }
  // The year a photograph is held over: its own middle counts, or the finger.
  function yearAt(p, finger) {
    let best = -1, least = Infinity;
    l.cells.forEach((c, ago) => {
      for (const q of [p, finger]) if (q && Math.abs(q.x - c.x) < l.cell.w * .62 && Math.abs(q.y - c.y) < l.cell.h * .62) { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < least) { least = d; best = ago; } }
    });
    return best;
  }
  function pull(it, p, loose = false) {
    const from = { state: it.state, slot: it.slot };
    grab = { it, from, start: { ...p }, off: { x: it.x - p.x, y: it.y - p.y }, x: it.x, y: it.y, year: -1, loose: false, finger: p };
    if (loose) free();
  }
  function free() {
    const { it, from } = grab;
    grab.loose = true;
    it.state = "held";
    // In the hand it lies a little above the finger, so that it is seen.
    grab.off.y = Math.max(grab.off.y, l.hung.h * .3);
    if (from.state === "slot") { const peg = pegs[from.slot]; peg.userData.gap = 1; peg.userData.wag = 5; shake(from.slot, 1.4); }
    noise.pop();
    noise.paper();
  }
  // What hangs beside it swings when the cord jumps.
  function shake(slot, much) { for (const it of slots) if (it && it.slot !== slot) it.spin += much * (1 - Math.abs(it.slot - slot) / 5) * (it.slot % 2 ? -1 : 1); }
  function back(it, from) {
    if (from.state === "slot") { it.state = "slot"; it.slot = from.slot; slots[from.slot] = it; it.spin += 1.5; noise.clip(); pegs[from.slot].userData.gap = .8; }
    else it.state = from.state;
  }

  const game = {
    take(hand) {
      const p = where(hand);
      if (!p || !l) return;
      cancelled = false;
      if (pair) { pair.press = { ...p }; const it = under(p); pair.pick = pair.look && it?.state === "pair" && it.saved?.state === "slot" ? it : null; return; }
      if (busy) return;
      const it = under(p);
      if (it) { pull(it, p); if (it.state !== "cell") noise.paper(); }
    },
    move(hand) {
      const p = where(hand);
      if (!p) return;
      if (pair) {
        // A photograph that was looked at goes straight into the hand.
        if (pair.pick && Math.hypot(p.x - pair.press.x, p.y - pair.press.y) > HAND.tug * .7) { const it = pair.pick, saved = it.saved; endPair(it); it.state = "slot"; it.slot = saved.slot; pull(it, p, true); }
        return;
      }
      if (!grab) return;
      const dx = p.x - grab.start.x, dy = p.y - grab.start.y;
      grab.finger = p;
      if (!grab.loose) {
        if (grab.from.state === "cell") return;
        // The child's own photograph goes up first; the others only give a little.
        if (step === "mine" && grab.from.state !== "lead") { const far = Math.min(1, HAND.tug / Math.hypot(dx, dy || .1)) * HAND.give; grab.tug = { x: dx * far, y: dy * far }; return; }
        if (Math.hypot(dx, dy) > (grab.from.state === "lead" ? 8 : HAND.tug)) free();
        else { grab.tug = { x: dx * HAND.give, y: dy * HAND.give }; return; }
      }
      grab.x = p.x + grab.off.x;
      grab.y = p.y + grab.off.y;
      const year = yearAt(grab, p);
      grab.year = year >= 0 && !board.at.has(year) && !board.notes.has(year) ? year : -1;
    },
    drop(hand) {
      if (pair) { if (hand.travel < HAND.tap * 2 && pair.age > (pair.look ? .45 : HAND.held)) endPair(); return; }
      if (!grab) return;
      const g = grab;
      if (!g.loose) {
        grab = null;
        if (hand.travel < HAND.tap && !cancelled && g.it.kind === "photo" && g.from.state !== "lead") lookAt(g.it);
        else g.it.spin += (g.tug?.x ?? 0) * .12;
        return;
      }
      const year = cancelled ? -1 : yearAt(g, g.finger);
      grab = null;
      lay(g.it, year, g.from);
    },
    frame, close() { document.removeEventListener("visibilitychange", hide, true); for (const it of items.values()) { it.sheet.uniforms.map.value.dispose(); it.sheet.uniforms.lines.value.dispose(); } },
  };
  root.addEventListener("pointercancel", () => { cancelled = true; }, true);
  function hide() { if (document.hidden && grab) { const g = grab; grab = null; if (g.loose) back(g.it, g.from); } }
  document.addEventListener("visibilitychange", hide, true);

  // ---- Laying it on a year ----
  function lay(it, ago, from) {
    if (ago < 0) return back(it, from);
    if (it.kind === NOTE) return layNote(it, ago, from);
    if (from.state === "lead") {
      if (ago) { it.state = "lead"; noise.soft(); return flash(words.thisYear, 2.6); }
      return put(it, 0);
    }
    const said = judge(board, it.p, ago, all);
    if (said.ok) return put(it, ago);
    if (said.why === "full") { flash(words.full, 2); return back(it, from); }
    tries++;
    help.wrong++;
    wrongs.push(said.why);
    noise.soft();
    it.slot = from.slot;
    startPair(it, said.why === "stamp" ? yearCard(ago) : photoOf(said.mate), { state: "slot", slot: from.slot }, said);
  }
  function put(it, ago, by) {
    if (it.slot >= 0) slots[it.slot] = null;
    Object.assign(it, { state: "cell", ago, slot: -1, shine: -.35 });
    if (it.kind === NOTE) board.notes.add(ago); else putUp(board, it.p, ago);
    stick(it, ago);
    helped(help);
    unpoint();
    noise.right(board.at.size);
    if (by) flash(words.joey, 2.6); else byHand++;
    next();
  }
  // Two strips of tape run over its upper corners.
  function stick(it, ago) {
    noise.tape();
    for (const side of it.kind === NOTE ? [0] : [-1, 1]) {
      const tape = tapeMesh(LOOK.tape[(ago + (side > 0 ? 2 : 0)) % LOOK.tape.length]);
      tape.userData = { side, age: side > 0 ? -.13 : 0 };
      tape.renderOrder = 240;
      it.tapes.push(tape);
      scene.add(tape);
    }
  }
  function layNote(it, ago, from) {
    const said = judgeNote(board, ago, all);
    if (board.later && ago === 0) { noise.soft(); flash(words.notYet, 2.6); return back(it, from); }
    if (said.ok) { openWindow(ago); return put(it, ago); }
    noise.soft();
    help.wrong++;
    tries++;
    wrongs.push(said.why);
    flash(said.why === "full" ? words.full : words.hasPhoto, 2.8);
    back(it, from);
  }
  function openWindow(ago) {
    if (windows.has(ago)) return;
    const w = windowMesh(clock);
    w.mesh.visible = true;
    w.age = 0;
    windows.set(ago, w);
    scene.add(w.mesh);
    putWindow(ago, w);
    noise.sea();
  }

  // ---- Two photographs held against each other ----
  const card = { ago: -1, it: null };
  // The year itself as a sheet: its name and its stamp.
  function yearCard(ago) {
    if (card.it) { scene.remove(card.it.sheet.node); card.it.sheet.uniforms.map.value.dispose(); items.delete(card.it.id); }
    const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    canvas.width = PRINT.wide; canvas.height = PRINT.tall;
    c.beginPath(); c.roundRect(2, 2, PRINT.wide - 4, PRINT.tall - 4, 26); c.fillStyle = LOOK.note; c.fill();
    c.font = `800 84px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = LOOK.ink; c.fillText(YEAR[ago], PRINT.wide / 2, 84);
    stampOn(c, STAMPS[ago], PRINT.wide / 2, 290, 138);
    card.it = addItem({ id: "year", turn: 0 }, { paper: canvas, lines: null, marks: {}, stamp: { x: .5, y: 290 / PRINT.tall, r: 138 / PRINT.wide } });
    const t = l.cells[ago];
    Object.assign(card.it, { state: "card", x: t.x, y: t.y, w: l.cell.w * .6 });
    return card.it;
  }
  function startPair(a, b, saved, said) {
    a.saved = saved;
    a.state = "pair";
    a.pair = b ? 1 : 0;
    if (b) { b.saved = { state: b.state, slot: b.slot, ago: b.ago }; b.state = "pair"; b.pair = 0; }
    pair = { a, b, age: 0, look: said.why === "look", why: said.why, rings: [] };
    const { why } = said;
    if (why === "marks") {
      const [some, few] = a.p.marks > b.p.marks ? [a, b] : [b, a], odd = some.p.order.slice(0, some.p.marks).find(m => !few.p.order.slice(0, few.p.marks).includes(m));
      pair.rings = [a.print.marks[odd], b.print.marks[odd]];
    } else if (why === "stamp") pair.rings = [a.print.stamp, b.print.stamp];
    else if (why === "other") pair.rings = [null, b.print.stamp];
    unpoint();
    say(why === "look" ? b ? words.look : words.lookOne : why === "marks" ? said.more ? words.more : words.fewer : words[why]);
    flashLeft = Infinity;
    noise.paper();
  }
  function lookAt(it) {
    const own = ownOf(board), other = own && own !== it.p ? photoOf(own) : null;
    looks++;
    startPair(it, other, { state: it.state, slot: it.slot, ago: it.ago }, { why: "look" });
  }
  function endPair(keep) {
    const { a, b, why } = pair;
    pair = null;
    for (const it of [a, b]) if (it && it !== keep) {
      const { state, slot, ago } = it.saved;
      if (it.saved.state === "slot") back(it, { state, slot }); else Object.assign(it, { state, slot, ago });
    }
    flashLeft = 0;
    say(task);
    // Said after the second mistake of one kind; the plainer words come later (see the help).
    if (why === "marks" && wrongs.filter(w => w === "marks").length === 2) flash(words.hintMarks, 4);
    if (why === "stamp" && wrongs.filter(w => w === "stamp").length === 2) flash(words.hintStamp, 4);
  }

  // ---- What comes next ----
  function glints(list, from = 0) { list.forEach((it, i) => timers.push({ at: time + from + i * .32, done: () => { it.shine = -.35; it.flare = 1; noise.glint(i); } })); }
  function next() {
    if (step === "mine") { step = "visitor"; busy = true; later(.6).then(() => { busy = false; flash(words.askVisitor, 4.2); setTask(words.find); refill(); }); return; }
    const left = missing(board, all);
    if (bundle) {
      if (!freeYears(board).length) return bundleDone();
      if (!noteOn()) later(.7).then(() => { if (!noteOn() && step === "bundle") hang(addNote(), 4); });
      later(.5).then(refill);
      return;
    }
    if (step === "visitor") { if (!left.length) visitorDone(); else later(.5).then(refill); return; }
    if (step === "photo") { if (!left.length) emptyYear(); else later(.5).then(refill); return; }
    if (step === "empty") emptyDone();
  }
  async function visitorDone() {
    step = "full";
    busy = true;
    await later(.8);
    flash(words.visitor, 5, true);
    glints([4, 3, 2, 1, 0].map(ago => photoOf(board.at.get(ago))));
    await later(3.1);
    await moment("visitor");
    const before = [...board.at.values()].map(photoOf);
    board = Object.assign(newBoard(room.next), { stamps: true, later: true, known: room.who });
    const sent = photoOf(room.sent);
    // The first whale shark's years draw together at the edge; its stamps stay with the names of the years.
    before.forEach(it => { it.state = "mini"; for (const t of it.tapes) scene.remove(t), t.geometry.dispose(), t.material.dispose(); it.tapes = []; });
    noise.paper();
    await later(.5);
    for (const n of [5, 4, 3, 2, 1]) { tags.known = Infinity; tags.shown = n; setTagUpTo(n); noise.stamp(); await later(.16); }
    sent.state = "show";
    noise.paper();
    flash(words.askPhoto, 4.6);
    await later(2.5);
    await moment("photo");
    board.at.set(room.sent.ago, room.sent);
    Object.assign(sent, { state: "cell", ago: room.sent.ago });
    await later(.35);
    stick(sent, sent.ago);
    refill();
    await later(.4);
    step = "photo";
    setTask(words.find);
    helped(help);
    busy = false;
  }
  function setTagUpTo(n) { tags.known = 0; const ago = n - 1; const keep = board.stamps; board.stamps = true; tags.known = Infinity; setTag(ago); board.stamps = keep; }
  async function emptyYear() {
    step = "empty";
    busy = true;
    const ago = room.empty[0];
    await later(.9);
    openWindow(ago);
    task = words.empty(ago);
    flash(task, .1);
    await later(.9);
    hang(addNote());
    noise.clip();
    helped(help);
    busy = false;
  }
  async function emptyDone() {
    step = "over";
    busy = true;
    const ago = room.empty[0];
    await later(.7);
    flash(words.unknown(ago), Infinity);
    await later(1.4);
    const result = outcome({ visitor: [...YEARS].reverse(), photo: { years: yearsOf(board), empty: [ago] } });
    await moment("empty", result);
    // The light goes through the years and slows where nobody knows.
    glints([4, 3].map(a => photoOf(board.at.get(a))));
    timers.push({ at: time + .85, done: () => { const w = windows.get(ago); w.flare = 1; noise.sea(); } });
    glints([photoOf(board.at.get(1))], 2);
    await later(3.2);
    await moment("end", result);
    finish(result);
  }
  async function bundleDone() {
    step = "over";
    busy = true;
    await later(.8);
    flash(words.bundleDone, Infinity, true);
    const row = [4, 3, 2, 1, 0];
    row.forEach((ago, i) => timers.push({ at: time + i * .34, done: () => { const p = board.at.get(ago); if (p) { const it = photoOf(p); it.shine = -.35; it.flare = 1; noise.glint(i); } else windows.get(ago).flare = 1; } }));
    await later(2.6);
    // `own: false`: Joey put up all of it. The scene is over all the same; what it is worth the story decides.
    const result = outcome({ number: room.number, pattern: room.who, years: yearsOf(board), empty: room.empty, ...(!byHand && { own: false }) });
    await moment("bundle", result);
    finish(result);
  }
  function finish(result) { if (ended) return; ended = true; onDone?.(result); }

  // ---- Help for someone who has searched for a while ----
  let level = 0, points = false;
  // A finger shows the way: for the very first photograph, and later for someone who has searched for long. A photograph in the hand or two held against
  // each other send it away; it comes back when they hang again, so that who only looks at photographs also sees where they go.
  function point() {
    const to = step === "mine" ? { it: photoOf(room.mine), ago: 0 } : level === 3 ? targetOf() : null;
    if (points || !to) return;
    points = true;
    stage.hint(() => stage.project(to.it.x, to.it.y, 0), () => stage.project(l.cells[to.ago].x, l.cells[to.ago].y, 0));
  }
  function unpoint() { points = false; stage.hint(null); }
  function helpNow(dt) {
    const waits = busy || pair || step === "coming" || ended;
    const now = helpStep(help, dt, { touched: stage.idle < 1.2, busy: waits || !!grab, looking: !busy && !!pair?.look });
    if (waits || grab) { if (grab) unpoint(); return; }
    // The very first photograph shows its way at once. A resting hand is helped sooner than one that is about something else.
    if (step === "mine") { if (now >= 3 || now >= 2 && help.untouched > 26) { joeys++; put(photoOf(room.mine), 0, true); } else point(); return; }
    if (now === level) return point();
    level = now;
    const target = targetOf();
    if (!target) return;
    const { it, ago } = target;
    if (now === 1) flash(hintWords(it), 5);
    if (now >= 2) it.stir = 1;
    if (now === 3) { flash(it.kind === NOTE ? words.hintNote : board.stamps ? words.hintStamp : wrongs.includes("marks") || board.at.size > 2 ? words.hintMarks2 : words.hintSpots, 5); point(); }
    if (now === 4) { joeys++; help.joey++; if (it.kind === NOTE) openWindow(ago); put(it, ago, true); level = 0; }
  }
  const hintWords = it => it.kind === NOTE ? words.hintNote : board.stamps ? wrongs.filter(w => w === "stamp").length ? words.hintStamp : words.hintSpots : wrongs.filter(w => w === "marks").length ? words.hintMarks : words.hintSpots;
  // What would be put up next, and where: a photograph that hangs there, or the note.
  function targetOf() {
    const p = missing(board, all).find(p => photoOf(p)?.state === "slot");
    if (p) return { it: photoOf(p), ago: p.ago };
    const note = noteOn(), ago = freeYears(board)[0];
    return note && ago !== undefined ? { it: note, ago } : null;
  }

  // ---- One frame ----
  function frame(dt, now) {
    time = now;
    clock.value = reduced ? now * .3 : now;
    if (!l) return;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= time) { const [t] = timers.splice(i, 1); t.done(); }
    if (flashLeft > 0 && (flashLeft -= dt) <= 0) say(task);
    helpNow(dt);
    if (leaf && !reduced) leaf.position.set(2.5 * Math.sin(now * .5), 1.8 * Math.sin(now * .37 + 1), leaf.position.z);
    if (pair) {
      pair.age += dt;
      // Held against each other for as long as it is looked at; a wrong place shows itself and goes back.
      if (!pair.look && pair.age > 4.2 || pair.look && pair.age > 25) endPair();
    }
    veil.visible = !!pair || veil.material.opacity > .01 || [...items.values()].some(it => it.state === "show");
    veil.material.opacity += ((pair || step === "full" && [...items.values()].some(it => it.state === "show") ? .42 : 0) - veil.material.opacity) * toward(9, dt);
    for (const it of items.values()) moveItem(it, dt);
    pegs.forEach((peg, i) => movePeg(peg, i, dt));
    layCord();
    moveRings();
    const c = grab?.loose && grab.year >= 0 ? l.cells[grab.year] : null;
    if (c) hover.position.set(c.x, c.y, Z.slot + .8);
    hover.material.opacity += ((c ? .6 : 0) - hover.material.opacity) * toward(14, dt);
    for (const w of windows.values()) {
      w.age += dt; w.flare = Math.max(0, (w.flare ?? 0) - dt * .5); w.uniforms.pass.value = smooth((w.age - 1) / 3);
      w.uniforms.share.value = reduced ? 1 : smooth(w.age / 1.3) * (1 + .1 * Math.sin(Math.PI * w.flare));
    }
  }
  function moveItem(it, dt) {
    if (it.state === "card") { it.state = "gone"; }
    const g = goal(it), k = reduced && it.state !== "held" ? 1 : toward(g.rate, dt), gone = it.state === "gone";
    if (gone) { it.sheet.node.visible = false; return; }
    it.sheet.node.visible = true;
    const px = it.x, py = it.y, tug = grab?.it === it && !grab.loose ? grab.tug : null;
    it.x += (g.x + (tug?.x ?? 0) - it.x) * (tug ? 1 : k);
    it.y += (g.y + (tug?.y ?? 0) - it.y) * (tug ? 1 : k);
    it.w += (g.w - it.w) * k;
    it.turn += (g.turn - it.turn) * k;
    it.z = g.z;
    const vx = (it.x - px) / Math.max(dt, .004), vy = (it.y - py) / Math.max(dt, .004);
    it.vx += (vx - it.vx) * toward(12, dt);
    it.vy += (vy - it.vy) * toward(12, dt);
    // On its peg it swings and comes to rest; a photograph that is asked for stirs.
    const hung = it.state === "slot" && !tug, breeze = reduced ? 0 : .012 * Math.sin(time * 1.1 + it.slot * 1.7) * hung;
    if (it.stir > 0) { it.stir = level >= 2 && it.state === "slot" ? 1 : 0; if (!reduced) it.spin += .55 * Math.sin(time * 6) * dt * 10 * +(time % 2.6 < 1.1); if (time % 2.6 < dt) it.shine = -.35; }
    it.spin += (-34 * it.angle - 4.2 * it.spin) * dt;
    it.angle = hung ? clamp(it.angle + it.spin * dt, -.34, .34) : it.angle * (1 - toward(14, dt));
    if (!hung) it.spin *= 1 - toward(10, dt);
    const angle = it.turn + it.angle + breeze + (it.state === "held" ? clamp(-it.vx * .00016, -.16, .16) : 0), h = it.w / it.shape;
    // It turns about its peg.
    const cx = it.state === "slot" ? it.x + Math.sin(it.angle + breeze) * h / 2 : it.x, cy = it.state === "slot" ? it.y + (1 - Math.cos(it.angle)) * h / 2 : it.y;
    const lift = it.state === "held" ? 1 : it.state === "pair" || it.state === "show" ? .9 : it.state === "lead" ? .55 : it.state === "slot" ? .22 : it.state === "mini" ? 0 : .04;
    it.lift += (lift - it.lift) * toward(12, dt);
    it.sheet.size(it.w, h);
    it.sheet.at(cx, cy, it.z, angle, it.lift);
    const u = it.sheet.uniforms, flat = it.state === "pair" || it.state === "show";
    u.bend.value.set(clamp(.05 + .1 * it.lift * !flat + it.vx * .00022, -.34, .4), clamp(it.vy * .0003 + (it.state === "held" ? .1 : 0), -.36, .4), it.state === "held" ? clamp(it.vx * it.vy * 1e-7, -.1, .1) + .05 : .02, it.state === "held" && !reduced ? .16 * Math.sin(time * 7) * Math.min(1, Math.hypot(it.vx, it.vy) / 500) : 0);
    const own = it.p === ownOf(board), plain = pair && (pair.why === "marks" || pair.why === "stamp" || pair.why === "other");
    const look = it.state === "pair" ? plain ? 0 : 1 : it.state === "show" ? 1 : it.state === "held" ? .85 : it.state === "cell" ? Math.max(own ? .62 : .24, it.flare ?? 0) : it.state === "lead" ? .4 : 0;
    it.look += (look - it.look) * toward(it.state === "pair" ? 5 : 4, dt);
    it.flare = Math.max(0, (it.flare ?? 0) - dt * .55);
    u.look.value = it.look;
    if (it.shine > -1) { it.shine += dt * 1.9; if (it.shine > 1.7) it.shine = -1; }
    u.sheen.value = reduced ? -1 : it.shine;
    for (const tape of it.tapes) moveTape(it, tape, cx, cy, h, angle, dt);
  }
  function moveTape(it, tape, x, y, h, turn, dt) {
    const d = tape.userData, long = d.side ? Math.min(34, it.w * .24) : it.w * .5, thick = Math.max(8, Math.min(13, l.cell.h * .12));
    d.age += dt;
    const grow = reduced ? 1 : clamp(d.age / .15, 0, 1), a = turn + (d.side ? d.side * -.62 : .02), dx = d.side * (it.w / 2 - 3), dy = h / 2 - (d.side ? 3 : 1);
    tape.visible = d.age > 0 && it.state !== "pair";
    tape.scale.set(Math.max(.01, grow) * long, thick, 1);
    tape.rotation.z = a;
    tape.position.set(x + dx * Math.cos(turn) - dy * Math.sin(turn) - Math.cos(a) * long / 2, y + dx * Math.sin(turn) + dy * Math.cos(turn) - Math.sin(a) * long / 2, it.z + 1);
  }
  const jumps = [0, 0, 0, 0, 0], jumpV = [0, 0, 0, 0, 0];
  function movePeg(peg, i, dt) {
    const c = l.cord[i], it = slots[i], on = it && (it.state === "slot"), size = Math.min(34, l.hung.h * .34), d = peg.userData;
    d.gap = Math.max(0, d.gap - dt * 5);
    d.wag *= 1 - toward(5, dt);
    jumpV[i] += (-190 * jumps[i] - 9 * jumpV[i]) * dt + (d.gap > .95 ? 90 : 0) * dt * 10;
    jumps[i] = clamp(jumps[i] + jumpV[i] * dt, -9, 9);
    const tug = grab?.it === it && it && !grab.loose ? grab.tug : null, noteLow = it?.kind === NOTE ? 0 : 0;
    d.open(d.gap);
    peg.scale.setScalar(size);
    peg.rotation.z = (on ? it.angle * .7 : 0) + .05 * d.wag * Math.sin(time * 22) + (tug ? clamp(-tug.x * .02, -.3, .3) : 0);
    peg.position.set(c.x + (tug?.x ?? 0) * .5, c.y + l.hung.h / 2 + (reduced ? 0 : jumps[i]) + (tug ? Math.min(0, tug.y) * .6 : 0) - noteLow, Z.peg);
  }
  function layCord() {
    const p = pegs.map(peg => ({ x: peg.position.x, y: peg.position.y + peg.scale.x * .3 }));
    if (l.landscape) cord.userData.lay([{ x: -stage.size.width / 2 - 10, y: p[0].y + 12 }, ...p, { x: stage.size.width / 2 + 10, y: p[4].y + 12 }]);
    else cord.userData.lay([{ x: p[0].x + 5, y: l.top + 70 }, ...p, { x: p[4].x - 4, y: l.bottom - 60 }]);
  }
  function moveRings() {
    rings.forEach((ring, i) => {
      const it = pair && [pair.a, pair.b][i], r = pair?.rings[i];
      ring.visible = !!(it && r) && pair.age > .42;
      if (!ring.visible) return;
      const beat = reduced ? 0 : .06 * Math.sin(time * 5.5), size = r.r * it.w * (1.25 + beat);
      ring.position.set(it.x + (r.x - .5) * it.w, it.y - (r.y - .5) * it.w / it.shape, Z.ring);
      ring.scale.setScalar(Math.max(13, size));
      ring.material.opacity = smooth((pair.age - .42) / .25);
    });
  }

  // ---- It begins ----
  stage.onSize = relayout;
  stage.play(game);
  const alive = () => !stage.closed;
  (async () => {
    // The photographs come one after another, as they are printed: the child's own first.
    const order = bundle ? [room.sent, ...room.cord] : [room.mine, ...room.cord, room.sent], near = room.cord.slice(0, bundle ? 4 : 5);
    await makePrints(order, ago => STAMPS[ago], (p, print) => {
      if (!alive()) return;
      const it = addItem(p, print);
      if (p === room.mine) { it.state = "lead"; it.x = 0; it.y = l.bottom - 90; begin(); }
      else if (p === room.sent) { if (bundle) { Object.assign(it, { state: "cell", ago: p.ago, x: l.cells[p.ago].x, y: l.cells[p.ago].y, w: l.cell.w }); stick(it, p.ago); begin(); } }
      else if (near.includes(p)) { hang(it, near.indexOf(p)); noise.clip(); }
      else waiting.push(it);
    }, { closed: () => stage.closed });
  })();
  async function begin() {
    step = bundle ? "bundle" : "mine";
    await moment("start");
    if (!alive()) return;
    if (bundle) {
      flash(words.askBundle, 4);
      task = words.find;
      later(1.2).then(() => { busy = false; hang(addNote(), 4); });
      return;
    }
    setTask(words.mine);
    busy = false;
  }

  const px = p => stage.project(p.x, p.y, 0);
  return { close: stage.close, stage, get state() {
    if (!l) return { step: "coming" };
    return { step, busy, pair: pair ? { why: pair.why, age: pair.age } : null, tries, looks, joey: joeys, byHand, level: helpLevel(help), task, ended, who: board.who, waiting: waiting.length,
      photos: [...items.values()].filter(it => it.state === "slot" || it.state === "lead").map(it => ({ id: it.id, kind: it.kind, pattern: it.p.pattern, ago: it.p.ago, marks: it.p.marks, stamp: it.p.stamp, state: it.state, ...px(it) })),
      cells: l.cells.map((c, ago) => ({ ago, ...px(c), full: board.at.has(ago), note: board.notes.has(ago) })), size: { photo: l.hung.w, cell: l.cell.w }, empty: room.empty };
  }, room, items, get board() { return board; }, get grab() { return grab; } };
}

export async function open(host, { mine, ...more } = {}) { return openTable(host, wallOf(mine), { name: words.wall, ...more }); }
