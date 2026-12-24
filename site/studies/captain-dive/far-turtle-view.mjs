// What the turtle's sea puts on the page: the name, the one button, the print and the
// arrow at the edge, with the same shapes and places as the camera of chapter three.
import { NEAR, LEAVE, TAG, SHOT_TIME, cameraWords, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid42";
import { newSwimmer } from "./reef-motion.mjs?v=kid42";
import { TURTLE_SIZE } from "./far-turtle-sea.mjs?v=kid42";
import { newTurtle, nextPart, photosTaken, recordPhoto, shutter, sideOf, startFor, stepTurtle, swimStep,
  turtleWords as words } from "./far-turtle-swim.mjs?v=kid42";

export { NEAR, LEAVE };
const PRINT_TIME = 2.2, FAREWELL = 1.7;
const camera = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="46" fill="#0b3a66" stroke="#fff5cf" stroke-width="4"/>
  <g transform="scale(1.25)" stroke="#092f40" stroke-width="1.6" stroke-linejoin="round">
    <rect x="-9" y="-19" width="18" height="10" rx="3" fill="#ffac72"/>
    <rect x="-22" y="-12" width="44" height="30" rx="7" fill="#fff1cf"/>
    <rect x="-22" y="-3" width="44" height="12" fill="#30a19e" stroke="none" opacity=".35"/>
    <circle cy="3" r="11.5" fill="#ffe49c"/>
    <circle cy="3" r="7.2" fill="#104558"/>
    <circle cx="-2.6" cy=".4" r="2.3" fill="#8df7f0" stroke="none"/>
    <rect x="12" y="-8.5" width="6" height="4" rx="1.5" fill="#ff956d"/>
    <circle cx="-17" cy="-21" r="4.5" fill="#ebfff2" fill-opacity="0.22" stroke="#ebfff2"/>
  </g></svg>`;

export function turtleView({ sea, hud, state, player, fresh, axis, line, badges, point, stop, flash, save, keep, top }) {
  const el = (tag, id, name) => {
    const node = document.createElement(tag);
    node.id = id;
    if (name) node.className = name;
    node.hidden = true;
    hud.append(node);
    return node;
  };
  const button = el("button", "photo-button"), tag = el("div", "photo-subject", "tag");
  const print = el("figure", "photo-print"), signal = el("div", "compare-signal"), light = el("div", "photo-flash");
  button.type = "button";
  button.innerHTML = camera + "<b>" + cameraWords.shoot + "</b>";
  tag.textContent = words.name;
  const printed = new Image(), says = document.createElement("figcaption");
  printed.alt = "";
  print.setAttribute("role", "status");
  print.append(printed, says);
  signal.setAttribute("aria-hidden", "true");
  light.setAttribute("aria-hidden", "true");
  light.hidden = false;

  const film = state.turtle, turtle = newTurtle(photosTaken(film)), spot = { x: 0, y: 0, z: 0 };
  if (fresh) Object.assign(player, newSwimmer(), startFor(photosTaken(film)), { driveX: 0, driveZ: 0, aimBase: undefined });
  let encounter = null, shot = null, asked = false, printLeft = 0, doneAge = 0;
  // The first picture would otherwise wait for its shaders at the very moment of the flash.
  sea.place(turtle, 0, 0);
  sea.photo(0, turtle, 1);
  button.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    asked = true;
  });
  button.addEventListener("click", () => { asked = true; });
  button.addEventListener("contextmenu", event => event.preventDefault());

  function showEdge(at) {
    const width = hud.clientWidth, height = hud.clientHeight;
    const away = at.x < 0 || at.x > width || at.y < 0 || at.y > height;
    signal.hidden = !away;
    if (!away) return;
    const mark = edgeMark(at, width, height, top() + 22);
    signal.style.left = mark.x + "px";
    signal.style.top = mark.y + "px";
    signal.style.setProperty("--turn", (mark.turn ?? 0) + "rad");
    signal.classList.add("away");
  }
  function take() {
    const index = nextPart(film), picture = sea.photo(index, turtle, sideOf(turtle, player));
    flash();
    light.classList.remove("on");
    void light.offsetWidth;
    light.classList.add("on");
    recordPhoto(film, index);
    if (picture) keep(picture);
    save();
    printed.hidden = !picture;
    if (picture) printed.src = picture;
    says.textContent = words.taken[index];
    print.hidden = false;
    printLeft = PRINT_TIME;
  }

  function frame(dt, playable, time) {
    const taken = photosTaken(film), done = taken === 3;
    // With the thumb off, the stroke still ends in its glide, as it does while the shutter falls.
    if (dt > 0) swimStep(player, ...(playable && !shot && !done ? axis() : [0, 0]), dt);
    stepTurtle(turtle, player, taken, dt);
    if (printLeft > 0 && (printLeft -= dt) <= 0) print.hidden = true;
    Object.assign(spot, { x: turtle.x, y: turtle.y, z: turtle.z });
    const onScreen = p => sea.onScreen(p, player.y);
    encounter = playable && !done ? nearStep(encounter, [spot], player, onScreen) : null;
    const { near = false, away = Infinity } = encounter ?? {};
    const camera = shutter({ near, taken, shy: turtle.shy > 0, blocked: turtle.blocked, printing: printLeft > 0 });
    if (asked && camera.button && !shot) {
      shot = { left: SHOT_TIME };
      stop();
    }
    asked = false;
    if (shot) {
      // The captain turns to the turtle by itself, whichever way it faced.
      shot.left -= dt;
      player.heading = faceSubject(player.heading, player, onScreen(spot), 1 - Math.exp(-dt * 11));
      if (shot.left <= 0) {
        shot = null;
        encounter = null;
        take();
      }
    }
    sea.place(turtle, time, dt);
    sea.follow(player, time, dt, !!shot);

    const shown = !!encounter && (away < TAG || !!shot);
    tag.hidden = !shown;
    button.hidden = !camera.button || !!shot;
    if (shown) {
      const at = sea.project({ x: spot.x, y: spot.y + TURTLE_SIZE * .45, z: spot.z });
      tag.classList.toggle("near", near);
      tag.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${Math.max(at.y - 26, top() + 34)}px)`;
      sea.lightOn(spot, TURTLE_SIZE * 2,
        Math.min(1, (TAG - away) / 3) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * .3);
    } else sea.lightOn(spot, 0, 0);
    const at = sea.project(spot);
    if (playable && !done) showEdge(at);
    else signal.hidden = true;
    // The strip's arrow points to the turtle until the camera is ready.
    const self = sea.project(player);
    point(playable && !done && !near ? Math.atan2(at.x - self.x, self.y - at.y) : null,
      playable && !done && !near ? Math.hypot(player.x - spot.x, player.z - spot.z) : null);
    badges(["head", "flipper", "shell"], film.map(value => Number(value === 1)), done ? -1 : nextPart(film));
    if (done) {
      // One line at a time: the last print first, then the words for all three.
      line(printLeft > 0 ? "" : words.done);
      if (printLeft <= 0) doneAge += dt;
      return playable && doneAge > FAREWELL;
    }
    line(camera.reason, true);
    return false;
  }
  return {
    frame, turtle,
    get shutter() { return button.hidden ? null : button; },
    press() { if (!button.hidden) asked = true; return !button.hidden; },
    dispose() {
      for (const node of [button, tag, print, signal, light]) node.remove();
      point(null);
    },
  };
}
