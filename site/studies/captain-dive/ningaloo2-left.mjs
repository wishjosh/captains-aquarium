// Its left flank, for the calendar on Joey's wall. He is on the right side; before its head he would be in its way, so he has to find the way round. Beside it a camera
// can be lifted: press and hold, and the flank passes slowly in the finder; let go, and that is the picture. When and where is his choice, and so is the one he gives away.
//   open(host, { pattern = VISITOR, reduced, again, audio, onDone, onLeave, onMoment }) -> { close(), state }
//   onDone({ photos: [{ pattern, side, straight, whole, from }], chosen: one of them, picture: that one as a data address, brightened, partings }).
//   Moments: "start" before he may swim, "first-photo" after the first picture of the left side, "given" when he has chosen, with the result as its second value.
import { swimStage, T, toward, smooth } from "./ningaloo-swim.mjs?v=kid66";
import { SHARK, cruisingShark, reach, needAt } from "./ningaloo-shark.mjs?v=kid66";
import { drop, steer } from "./ningaloo-meeting.mjs?v=kid66";
import { LENS, newLeft, stepLeft, canLift, goodFor, boatSide, sight, photograph } from "./ningaloo2-left-rules.mjs?v=kid66";
import { VISITOR, LEFT, RIGHT } from "./ningaloo-cast.mjs?v=kid66";
import { handPhoto } from "./hand-photo.mjs?v=kid66";
import { cameraGesture } from "./hand-gestures.mjs?v=kid66";
import { camera as cameraFace } from "./far-turtle-view.mjs?v=kid66";
import { words } from "./ningaloo-words.mjs?v=kid66";

// With the camera up he drifts on at this part of its pace, and its body passes him slowly from the head to the tail.
const DRIFT = .5, SHOWN = 1.9;

export async function open(host, { pattern = VISITOR, reduced = false, again = false, audio, onDone, onLeave, onMoment } = {}) {
  const says = words.left, stage = await swimStage(host, { name: says.name, reduced, audio, pattern, onLeave }), { el, look, him, say, once, sound, sea } = stage;
  const left = stage.meeting = newLeft(), prints = [];
  function begin() { stage.placeAt(0, 0); stage.shark = drop(left, him); }
  // It is on its way already, and he is on its right.
  stage.shark = cruisingShark(0, 0);
  left.company = 1;
  stage.placeAt(reach(.2) + needAt(.2) + .7, (.2 - .5) * SHARK.long);

  // ---- The camera ----
  const key = el("button", "key art-key hand shark-camera"), finder = el("div", "shark-finder"), print = el("figure", "shark-print"), stack = el("div", "shark-stack"), choose = el("button", "key sky shark-choose-key");
  key.type = choose.type = "button";
  key.innerHTML = cameraFace;
  key.setAttribute("aria-label", says.camera);
  choose.textContent = says.choose;
  print.setAttribute("role", "status");
  for (const node of [key, finder, print, stack, choose]) node.hidden = true;
  const photo = handPhoto(stage.hud, key, { start() { stage.release(); return !stage.covered; }, guide: () => false });
  // When it is taken is for him to say: letting go is the picture, also before the frame has drawn itself together. A mere touch only lifts the camera a little.
  let heldFor = 0, lifted = false;
  key.addEventListener("pointerup", () => { lifted = photo.held || heldFor > 0; });
  // With one thumb on the water the other hand takes the camera: that press counts as the first one, and the thumb is let go.
  key.addEventListener("pointerdown", e => {
    if (e.isPrimary) return;
    const { pointerId, pointerType, clientX, clientY } = e;
    key.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, clientX, clientY, button: 0, buttons: 1, isPrimary: true, bubbles: true, cancelable: true }));
  });
  const lens = new T.PerspectiveCamera(30, 5 / 3, .5, 80), box = { x: 0, y: 0, w: 1, h: 1 };
  function setLens() {
    const { eye, look: at, half } = sight(stage.shark, him);
    lens.fov = 2 * Math.atan(half / LENS.back * 3 / 5) * 180 / Math.PI;
    lens.position.set(eye.x, stage.shark.y + LENS.up, eye.z);
    lens.lookAt(at.x, stage.shark.y + .1, at.z);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
  }
  let up = 0, showing = 0, picked = null, choosing = false;
  const caption = p => p.side === RIGHT ? says.right : says.from[p.whole < .8 && p.from !== "far" && p.from !== "side" ? "half" : p.from];
  function take() {
    const p = photograph(stage.shark, him, pattern), picture = document.createElement("canvas"), line = document.createElement("figcaption");
    picture.width = 480;
    picture.height = 288;
    setLens();
    sea.still(picture, lens, stage.swimmer);
    line.textContent = caption(p);
    print.replaceChildren(picture, line);
    print.classList.remove("away");
    print.hidden = false;
    prints.push({ p, picture });
    left.photos.push(p);
    showing = SHOWN;
    sound.shutter();
    if (p.side === LEFT && p.from === "side") sound.chime(4);
  }
  // The print goes to the others in the corner.
  function lay() {
    const { picture, p } = prints.at(-1), small = document.createElement("canvas");
    small.width = 160;
    small.height = 96;
    small.getContext("2d").drawImage(picture, 0, 0, 160, 96);
    small.style.setProperty("--turn", ((prints.length * 47) % 13 - 6) + "deg");
    stack.append(small);
    while (stack.children.length > 4) stack.firstElementChild.remove();
    print.hidden = true;
    stack.hidden = false;
    const first = p.side === LEFT && left.photos.filter(q => q.side === LEFT).length === 1;
    if (first) held("first-photo", () => { choose.hidden = false; say(says.more, 5); });
  }
  async function held(moment, then) {
    stage.covered = true;
    await onMoment?.(moment);
    if (stage.closed) return;
    stage.covered = false;
    then?.();
  }

  // ---- Which one he gives away ----
  const desk = el("section", "shark-desk", stage.root);
  desk.hidden = true;
  function openDesk() {
    choosing = stage.covered = true;
    picked = null;
    desk.replaceChildren();
    el("h2", "", desk).textContent = says.which;
    const list = el("div", "shark-prints may-scroll", desk), keys = el("div", "shark-desk-keys", desk), give = el("button", "key", keys), back = el("button", "key quiet-key", keys);
    for (const one of prints) {
      const card = el("button", "shark-card", list), line = document.createElement("span");
      card.type = "button";
      line.textContent = caption(one.p);
      card.append(one.picture, line);
      card.onclick = () => { for (const c of list.children) c.classList.toggle("on", c === card); picked = one; give.disabled = false; sound.paper(); };
    }
    list.dataset.many = prints.length;
    give.type = back.type = "button";
    give.textContent = says.give;
    back.textContent = says.back;
    give.disabled = true;
    give.onclick = async () => {
      if (!picked) return;
      if (picked.p.side !== LEFT) { desk.firstElementChild.textContent = says.wrongSide; return; }
      give.onclick = null;
      back.disabled = give.disabled = true;
      sound.chime(5);
      const result = { photos: left.photos.map(p => ({ ...p })), chosen: { ...picked.p }, picture: picked.picture.toDataURL("image/jpeg", .86), brightened: left.brightened, partings: left.left };
      await onMoment?.("given", result);
      if (!stage.closed) onDone?.(result);
    };
    back.onclick = () => { desk.hidden = true; choosing = stage.covered = false; };
    desk.hidden = false;
    list.scrollTop = list.scrollHeight;
  }
  choose.onclick = () => { if (!stage.covered && !showing && !photo.held) openDesk(); };

  const on = {
    blocked: () => once("blocked", words.blocked),
    lost: stage.behind,
    boat: () => stage.byBoat(boatSide(left)),
    gone: () => stage.nextMorning(begin, prints.length ? says.keptPhotos : ""),
    arrived: () => { sound.chime(1); say(says.arrived, 4); },
    clue: () => say(says.clue, 6),
    way: () => say(says.way, left.told > 2 ? 5 : 7),
    rest: () => say(words.restBoat, 6, true),
    lift: () => say(says.how, 5),
  };
  stage.play({
    // He turns to its flank and holds the camera before his face.
    pose(rig) {
      if (up < .01 && !rig.root.userData.camera) return;
      rig.root.userData.camera = up >= .01;
      rig.root.rotation.y += -(left.at?.side ?? 1) * -Math.PI / 2 * smooth(up);
      rig.root.updateMatrixWorld(true);
      cameraGesture(T, rig, up);
    },
    // With the camera up, or a print before him, he only goes along.
    steer: raw => photo.held ? stage.along(DRIFT) : showing ? stage.along(.96) : steer(left, stage.shark, raw),
    step(dt, covered) {
      const events = stepLeft(left, stage.shark, him, covered && !stage.boating ? 0 : dt);
      if (covered) return;
      for (const event of events) on[event]?.();
      if (stage.shark.trouble > .5 && stage.shark.mode !== "leave" && !stage.shark.blocked) once("close", words.close);
    },
    draw(dt) {
      const { shark } = stage, { at } = left;
      look.eye = Math.max(.4, at && Math.abs(at.u - .06) < .12 ? 1 : 0);
      look.fish = at && at.u < .04 && shark.mode === "cruise" ? Math.min(1, look.fish + dt) : Math.max(0, look.fish - dt * .6);
      const can = !stage.covered && !showing && canLift(left, shark, photo.held);
      if (can && key.hidden && !left.photos.length && !again) once("how", says.how, 6, true);
      key.hidden = !can;
      // The flank that is being looked at turns up to the light.
      look.flank += ((photo.held && at ? -at.side : 0) - look.flank) * toward(1.8, dt);
    },
    after(dt) {
      up += ((photo.held ? 1 : 0) - up) * toward(reduced ? 60 : 14, dt);
      if (showing && (showing -= dt) <= 0) { showing = 0; lay(); }
      else if (showing && showing < .35) print.classList.add("away");
      finder.hidden = !photo.held;
      if (!finder.hidden) {
        const r = finder.getBoundingClientRect(), o = stage.root.getBoundingClientRect(), edge = finder.clientLeft;
        Object.assign(box, { x: r.left - o.left + edge, y: r.top - o.top + edge, w: r.width - edge * 2, h: r.height - edge * 2 });
        lens.aspect = box.w / box.h;
        setLens();
        sea.glimpse(box, lens, stage.swimmer);
      }
      const width = Math.min(stage.root.clientWidth - 24, 340), centre = finder.hidden ? { x: stage.root.clientWidth / 2, y: stage.root.clientHeight * .7 } : { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      if (photo.step(dt, centre, { enabled: !key.hidden, valid: true, width: width * .72, height: width * .4, wide: true }) || lifted && heldFor > .22) take();
      lifted = false;
      heldFor = photo.held ? heldFor + dt : 0;
    },
    close() { photo.dispose(); },
  });
  (async () => {
    say(says.start, 5);
    await onMoment?.("start");
    if (stage.closed) return;
    stage.covered = false;
  })();
  return { close: stage.close, stage, photo, get state() { return { scene: "left", mode: stage.shark.mode, photos: left.photos.map(p => ({ ...p })), left, choosing, held: photo.held, can: !key.hidden, time: stage.time, covered: stage.covered, brightened: left.brightened, partings: left.left }; } };
}
