// The one from Morgan's photo, on its way out to the deep. Going along with it for a long while, under a sun that travels and over ground that falls away; knowing it by its spots;
// and, when its head goes down, letting it go. What is left at the end are its dots, like stars, and some seconds in which nothing is asked.
//   open(host, { pattern = PHOTO, reduced, again, quiet, audio, onDone, onLeave, onMoment }) -> { close(), state }
//   onDone({ seen: [ids], brightened, partings, known: "hand" | "eye", let: "hand" | "itself", own: false when in the evening he never swam himself }). Moments: "start" before he may swim, "known" once it is recognised, "gone" when the stars have had their time, with the result as its second value.
import { swimStage, T, clamp, smooth, mix, toward } from "./ningaloo-swim.mjs?v=kid71";
import { SHARK, cruisingShark, reach, needAt } from "./ningaloo-shark.mjs?v=kid71";
import { drop } from "./ningaloo-meeting.mjs?v=kid71";
import { WAY, newFarewell, stepFarewell, steerFarewell, recognise, hourAt, figureOf, stepMatch } from "./ningaloo4-farewell-rules.mjs?v=kid71";
import { put, skin } from "./ningaloo-shark-view.mjs?v=kid71";
import { createStars } from "./ningaloo-stars.mjs?v=kid71";
import { passersBy } from "./ningaloo4-far.mjs?v=kid71";
import { morganPhoto } from "./ningaloo4-photo.mjs?v=kid71";
import { waySound } from "./ningaloo4-sound.mjs?v=kid71";
import { sceneModule } from "./yaeyama-load.mjs?v=kid71";
import { PHOTO, LEFT } from "./ningaloo-cast.mjs?v=kid71";
import { words } from "./ningaloo-words.mjs?v=kid71";

const ease = (a, b, x) => smooth((x - a) / (b - a)), DROP = .956;

export async function open(host, { pattern = PHOTO, reduced = false, again = false, quiet = false, audio, onDone, onLeave, onMoment } = {}) {
  const says = quiet ? words.quiet : words.farewell, stage = await swimStage(host, { name: says.name, reduced, audio, pattern, onLeave }), { look, him, say, once, sound, sea } = stage;
  const life = new AbortController(), trip = stage.meeting = newFarewell({ quiet }), stars = createStars(stage.whale, { side: LEFT }), song = waySound(stage.audio);
  function begin() { stage.placeAt(0, 0); stage.shark = drop(trip, him); }
  // It is on its way out already, and he is beside it.
  const side = quiet ? 1 : LEFT;
  stage.shark = cruisingShark(0, 0);
  trip.company = .01;
  stage.placeAt(side * (reach(.4) + needAt(.4) + .8), (.42 - .5) * SHARK.long);
  Object.assign(look, { peeks: false });

  // ---- Morgan's photo, and where its figure is on the shark ----
  const card = quiet ? null : morganPhoto(stage.hud, { number: pattern, label: says.photo, signal: life.signal, onTake() { stage.audio.unlock(); } });
  const mark = figureOf(pattern, LEFT), [out, high] = skin(mark.u, mark.v), place = put(LEFT * out, high, mark.u), spot = new T.Vector3(), spotAt = { x: 0, y: 0 };
  if (card) card.node.hidden = true;
  let match = 0, lit = 0, joined = 0;
  // `by`: his hand laid it there, or he saw it by himself.
  async function known(by) {
    recognise(trip, by);
    song.match();
    card.set();
    say(by === "hand" ? says.matched : says.known, 5);
    await onMoment?.("known");
  }

  // ---- Who passes by, and Joey in the boat that waits at the surface ----
  let joey = null, joeyWaits = 0, boatIn = 0, others = null;
  if (!quiet) passersBy(sea.scene).then(made => { if (stage.closed) return; others = made; sea.renderer.compile(sea.scene, sea.camera); }).catch(() => { /* Then the way is a quiet one. */ });
  sceneModule(new URL("./ningaloo-people.mjs?v=kid71", import.meta.url)).then(({ makeJoey }) => {
    if (stage.closed) return;
    joey = makeJoey();
    joey.scale.multiplyScalar(1 / sea.boat.scale.x);
    joey.position.set(.1, .3, 0);
    // The boat's bow is its +X; Joey sits looking at the water where the whale shark is.
    joey.rotation.y = -Math.PI / 2 - .25;
    sea.boat.add(joey);
    sea.renderer.compile(sea.scene, sea.camera);
  }).catch(() => { /* Without Joey the boat is there all the same. */ });

  const on = {
    whale: () => { if (!others) return; others.whale(WAY.far, trip.side, him.z - sea.centre.z); song.song(); },
    sighted: () => say(says.whale, 5, true),
    krill: () => others?.krill(stage.shark),
    swallowed: () => { song.gulp(); once("krill", says.krill, 4.5, true); },
    near: () => { if (!quiet) once("near", says.near, 4, true); },
    clue: () => say(says.clue, 6, true),
    known: () => known("eye"),
    blocked: () => once("blocked", words.blocked),
    lost: stage.behind,
    boat: () => stage.byBoat(trip.side),
    gone: () => stage.nextMorning(begin),
    bow: () => { stage.told.add("close"); say(says.bow, 5); if (card) card.node.classList.add("away"); },
    let: () => leave(),
    slips: () => leave(),
    over: async () => {
      // Whoever has only let the boat bring him has not kept clear of the band himself.
      const own = !quiet || trip.swum;
      if (quiet) { stage.hush(false); say(own ? trip.brightened ? says.lit(trip.brightened) : says.dark : words.slide, 6); await stage.wait(3600); if (stage.closed) return; }
      const result = { seen: [...trip.seen], brightened: trip.brightened, partings: trip.left, known: trip.known, let: trip.let.by, ...!own && { own } };
      await onMoment?.("gone", result);
      if (!stage.closed) onDone?.(result);
    },
  };
  // From here on nothing is said and nothing can be pressed.
  function leave() { stage.covered = true; stage.hush(); song.let(); }

  // ---- Jin: he looks after it, and lifts his hand ----
  const shoulder = new T.Vector3(), hand = new T.Vector3(), elbow = new T.Vector3(), facing = new T.Quaternion();
  let wave = 0, starred = 0;
  function pose(rig, dt) {
    // Going down beside it he tips a little forward; afterwards he comes up level.
    const waving = trip.let && trip.since > 3 && trip.since < 9.5 ? 1 : 0;
    wave += (waving - wave) * toward(waving ? 2.2 : 1.6, dt);
    if (wave < .01 || !rig.body?.reach) return;
    rig.root.updateMatrixWorld(true);
    rig.tilt.getWorldQuaternion(facing);
    rig.equipment.center.getWorldPosition(shoulder);
    const swing = reduced ? 0 : Math.sin((trip.since - 3) * 3.1);
    hand.set(-.98 + .1 * swing, .42 + .1 * swing, .1 + .34 * swing).applyQuaternion(facing).add(shoulder);
    elbow.set(-1, -.2, -.1).applyQuaternion(facing);
    rig.body.reach("r", hand, elbow, wave);
  }

  stage.play({
    steer(raw) {
      if (trip.let) return steerFarewell(trip, stage.shark, him, raw);
      // With the photo in his hand he goes along by himself.
      return card?.held && !stage.held ? stage.along(1) : steerFarewell(trip, stage.shark, him, raw);
    },
    step(dt, covered) {
      if (card?.held) him.idle = 0;
      const events = stepFarewell(trip, stage.shark, him, covered && !stage.boating && !trip.let ? 0 : dt);
      if (covered && !trip.let) return;
      for (const event of events) on[event]?.();
      const { shark } = stage;
      if (shark.trouble > .5 && shark.mode === "cruise" && !shark.blocked) once("close", words.close);
      if (shark.mode === "bow" && shark.age > 5 && stage.held) once("hand", says.hand, 5, true);
    },
    pose,
    draw(dt) {
      const { shark, time } = stage, { at } = trip, k = toward(2.5, dt), after = trip.let ? trip.since : 0, now = hourAt(trip.way, quiet), { size } = sea;
      for (const key of ["sun", "warm", "fall", "slope"]) sea.mood[key].value = now[key];
      // Once it is on its way down the sea grows dark round it, and he stays in what light there is.
      const night = ease(1.5, 9, after);
      look.dark = mix(now.dark, .86, night);
      look.light = mix(now.light, .74, night);
      look.net = .8 * (1 - .75 * trip.way) * (1 - night);
      look.eye = shark.mode === "bow" ? 1 : at && Math.abs(at.u - .06) < .16 ? 1 : .45;
      look.gill = shark.mouth;
      look.fish = 0;
      look.band = quiet ? clamp((at?.close ?? 0) * 6, 0, 1) : 1;
      // The figure on its flank: a faint glimmer while nobody has known it, alight when the photo lies on it, and there again among the stars.
      const hint = quiet ? .5 : trip.known ? .28 : .3 * Math.max(0, Math.sin(time * .7)) ** 10;
      lit += ((match > .05 ? match : joined > 0 ? 1 : hint) - lit) * toward(4, dt);
      joined = Math.max(0, joined - dt);
      look.glow[0] = lit;
      look.flank += ((shark.mode === "cruise" && at ? -at.side * (match > .05 || joined > 0 ? .5 : .15) : 0) - look.flank) * toward(1.6, dt);
      // Its body goes into the deep; its dots stay.
      look.stars = trip.let ? ease(1, 5, after) : 0;
      look.fade = ease(7, 11.5, after);
      const ratio = sea.renderer.getPixelRatio(), body = SHARK.long * shark.small * size.width / (2 * size.halfX) * ratio;
      stars.draw({ shine: ease(2, 7, after), thin: ease(7.5, 17, after) * .74, joined: ease(11.5, 14.5, after), px: body, ratio, time: reduced ? 0 : time });
      const met = others?.step(dt, shark, sea, time);
      if (met) on[met]();
      song.set(trip.way, document.hidden ? 0 : trip.let ? 1 - .45 * ease(10, 20, after) : .55 + .3 * trip.way, trip.let ? ease(0, 4, after) : 0);
      if (trip.let && after > 11 && starred < 9 && after > 11 + starred * .95) song.star(starred++);
      // Joey hardly moves: some twenty times a second is enough, and only while the boat is there.
      if (joey && boatIn > 0 && (joeyWaits += dt) > .045) { const raised = trip.let ? 0 : 1; joey.userData.update(joeyWaits, { pose: "sit", camera: boatIn > .55 ? raised : 0, look: 0, nod: trip.let ? .12 : 0 }); joeyWaits = 0; }
    },
    // After the farewell the picture sinks slowly after the stars, with him and the boat above them. Whoever is far from it sees the stars all the same.
    view(at) {
      if (!trip.let) return null;
      const { shark } = stage, { size } = sea, x = mix(at.x, shark.x, size.halfX < 7 ? .62 : .5), low = shark.z - shark.y * DROP;
      return { x, z: Math.max(low - size.halfZ * .6, Math.min(low - size.halfZ * .16, at.z + size.halfZ * .58)), much: ease(1, 7, trip.since) };
    },
    // Joey's boat comes along above them when its head goes down, and stays with him.
    boat(boat, dt) {
      const coming = stage.shark.mode === "bow" || !!trip.let, { size } = sea;
      boatIn = coming ? Math.min(1, boatIn + dt / 4) : Math.max(0, boatIn - dt);
      boat.visible = boatIn > 0;
      if (!boat.visible) return;
      const t = smooth(boatIn), right = size.halfX < 7 ? size.halfX - 1.25 : size.halfX * .62;
      const x = sea.centre.x + right + (1 - t) * 3.4, z = sea.centre.z - size.halfZ * (size.halfX < 7 ? .63 : .34);
      if (!trip.let) boat.position.set(x, .1, z + (1 - t) * 6);
      else {
        // It drifts with the picture, slowly.
        const k = toward(.7, dt);
        boat.position.set(boat.position.x + (x - boat.position.x) * k, .1 + (reduced ? 0 : .04 * Math.sin(stage.time * 1.1)), boat.position.z + (z - boat.position.z) * k);
      }
    },
    after(dt) {
      if (!card) return;
      const { shark } = stage, { size } = sea;
      spot.set(...place);
      stage.whale.localToWorld(spot);
      Object.assign(spotAt, sea.project(spot));
      card.step(dt, size, SHARK.long * size.width / (2 * size.halfX), spotAt, reduced && !card.held);
      if (!trip.known) {
        const before = match;
        match = card.held && shark.mode === "cruise" ? stepMatch(match, card.off(spotAt), dt) : Math.max(0, match - dt * 3);
        if (match >= 1 && before < 1) { joined = 4; known("hand"); match = 0; }
        card.glow(match);
      } else { match = 0; card.glow(1); }
    },
    close() { life.abort(); song.close(); },
  });
  if (quiet) recognise(trip, "eye");
  (async () => {
    await onMoment?.("start");
    if (stage.closed) return;
    stage.covered = false;
    say(says.start, 5);
    if (says.then) say(says.then, 5, true);
    if (card) { card.node.hidden = false; }
  })();
  return { close: stage.close, stage, card, stars, get state() { return { scene: quiet ? "quiet" : "farewell", mode: stage.shark.mode, way: +trip.way.toFixed(3), known: trip.known, let: trip.let, brightened: trip.brightened, partings: trip.left, boats: trip.losses, nears: trip.nears, off: card ? Math.round(card.off(spotAt)) : null, spot: { ...spotAt }, time: stage.time, covered: stage.covered, done: trip.done }; } };
}
