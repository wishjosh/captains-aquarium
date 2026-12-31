// The fourth chapter of Yaeyama as it is played: the spring day the village comes down to the sea, the plates for the young
// corals, the full moon of May, and early summer again. The captain, the talk, the task line, the camera and the hand scenes are
// the page's (yaeyama-play.mjs); how the creatures, the eggs and the water behave is in yaeyama4-habits.mjs.
import { CORALS, PLACES, STARTS, TIDE, WALL, bottom, setBreach } from "./yaeyama-sea.mjs?v=kid72";
import { CORALS_AUTUMN, CORALS_LATE, CORALS_SUMMER, MENDED, PUFFER2, RUBBLE } from "./yaeyama2-sea.mjs?v=kid72";
import * as R2 from "./yaeyama2-rules.mjs?v=kid72";
import { words2 } from "./yaeyama2-words.mjs?v=kid72";
import { newWay } from "./yaeyama2-way.mjs?v=kid72";
import { CORALS_SPRING, GROUNDS, PLACES4, POSTS4, STARTS4 } from "./yaeyama4-sea.mjs?v=kid72";
import * as R from "./yaeyama4-rules.mjs?v=kid72";
import * as H from "./yaeyama4-habits.mjs?v=kid72";
import { createCast4 } from "./yaeyama4-cast.mjs?v=kid72";
import { carryLamp } from "./yaeyama3-lantern.mjs?v=kid72";
import { lampKey } from "./yaeyama4-cover.mjs?v=kid72";
import { remembersJeju } from "./yaeyama-rules.mjs?v=kid72";
import { hints4, plateTalk, talks4, words4 } from "./yaeyama4-words.mjs?v=kid72";
import { words5 } from "./yaeyama5-words.mjs?v=kid72";

// The hand scenes there are. One that is not here yet is passed over, and what it would have kept is kept.
export const hands4 = { wash: "./yaeyama4-wash.mjs?v=kid72", coral: "./yaeyama-coral.mjs?v=kid72", plates: "./yaeyama4-plates.mjs?v=kid72", lens: "./yaeyama4-lens.mjs?v=kid72", sheet: "./yaeyama2-sheet.mjs?v=kid72", clam: "./yaeyama-measure.mjs?v=kid72", swap: "./yaeyama4-swap.mjs?v=kid72" };
const SPRING = { season: "spring", level: TIDE.low }, HIGH = { ...SPRING, level: TIDE.full }, MORNING = { ...HIGH, season: "morning" }, NIGHT = { season: "moon", level: TIDE.full }, SUMMER = { season: "first", level: TIDE.low };
const times = { village: SPRING, measure: SPRING, plates: HIGH, gather: MORNING, moon: NIGHT, drift: NIGHT, summer: SUMMER, done: SUMMER };
const curtains = { village: [words4.season, words4.heat], plates: [words4.plates, words4.platesHeat], gather: [words4.gather, words4.gatherHeat], moon: [words4.moon, words4.moonHeat], summer: [words4.summer, words4.summerHeat] };
// The seasons to be chosen once all is done.
const visits = {
  first: { ...SUMMER, corals: CORALS_SPRING, at: STARTS.end, post: "end" }, summer: { season: "summer", level: TIDE.full, corals: CORALS_SUMMER, at: STARTS4.plates, post: POSTS4.plates },
  autumn: { season: "autumn", level: TIDE.low, corals: CORALS_AUTUMN, at: STARTS.end, post: "end" }, night: { season: "night", level: TIDE.low, corals: CORALS_LATE, at: STARTS.end, post: "end" },
  moon: { ...NIGHT, corals: CORALS_SPRING, at: STARTS4.moon, post: POSTS4.moon },
};
// Five notes that never clash, for the bushes as they let go.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880];

export function fourthChapter(page) {
  const { view, cast, captain, audio, near } = page;
  view.moonWalkers(page.rig.root, cast.nagi.node);
  const four = () => page.record.four, is = (step, part) => four().step === step && (part === undefined || four().part === part);
  const has = id => !!four().met?.[id], gap = p => Math.hypot(captain.x - p.x, captain.z - p.z), spot = { x: 0, z: 0 }, ways = newWay();
  let life = null, cover = null, age = 0, called = false, visiting = null, night = H.newSpawn(), drift = null, notes = 0, noteAt = 0, late = 0;

  let preparation, scene, ahead;
  const ready = () => {
    if (!life) {
      life = createCast4(view, cast);
      cover = lampKey(document.getElementById("hud"), hints4.cover, () => H.tapLamp(night));
    }
    cast.more = (shade, time, dt) => life.draw(shade, time, dt, captain, page.rig.root.position);
    return fetch4();
  };
  // What this step needs is fetched first, and what the next one needs a little later.
  const needs = { village: "village", measure: "village", plates: "parrots", gather: "parrots", moon: "eggs" };
  const soon = { measure: "parrots", plates: "eggs", gather: "eggs" };
  function fetch4() {
    const { step } = four();
    if (scene?.step !== step) {
      scene?.controller.abort();
      clearTimeout(ahead);
      scene = { step, controller: new AbortController() };
      const now = needs[step], next = soon[step];
      if (next) ahead = setTimeout(() => life.need[next]().catch(() => {}), 3000);
      preparation = now && page.loadScene(life.need[now], scene.controller.signal);
    }
    return preparation;
  }

  // ---- Where everyone is, and the sea of each step ----
  function postOf() {
    const { step, part } = four();
    return step === "measure" ? part ? POSTS4.coral : POSTS4.clam : step === "drift" ? POSTS4.moon : step === "done" ? "end" : POSTS4[step];
  }
  const post = () => cast.post(visiting?.post ?? postOf());
  function move() {
    const to = postOf();
    if (to === "end" || Math.hypot(cast.nagi.x - to.x, cast.nagi.z - to.z) < .1) return;
    if (cast.onScreen(cast.nagi) || cast.onScreen(to)) page.cut(post); else post();
  }
  function sea(now = times[four().step]) {
    const step = visiting ? "done" : four().step;
    view.pale = 0;
    view.dusk = 0;
    view.season = now.season;
    if (view.dark) carried ??= carryLamp(view, page.rig);
    view.level = now.level;
    view.corals = now.corals ?? CORALS_SPRING;
    setBreach(false, RUBBLE);
    view.stones = MENDED;
    const home = now.level > WALL.over ? PUFFER2 : PLACES.puffer;
    if (cast.puffer.home !== home) Object.assign(cast.puffer, { home, x: home.x, z: home.z });
    cast.shoal = null;
    cast.bowl.visible = false;
    const { shown } = life, moon = now.season === "moon";
    // Changing streams is still the same night. Don't start the fade again for each crossing.
    if (step !== "drift") view.dayShare = shown.adjusted = 0;
    Object.assign(shown, { village: ["village", "measure"].includes(step), heap: true, frame: !!four().plates && (!visiting || moon || now.season === "first"), parrots: step === "gather", circle: false,
      eggs: moon && step !== "drift", drift: step === "drift", rise: 0, eggDrift: 0, seen: 0, night: moon || now.season === "night" });
    life.settle();
    if (step !== "drift") { drift = null; life.drift = null; }
  }
  // The lamp in his hand, by night only: the one place where it is called. `glow` is how brightly it burns.
  let carried = null, glow = 0;
  function carry(time, dt) {
    if (!carried) return;
    carried.lamp.visible = view.dark;
    if (view.dark) carried.draw(time, dt, page.swims, glow);
    else view.lamp = 0;
  }

  // ---- Working by hand ----
  // `keep` writes what was done, `then` follows when the scene is gone.
  function work(kind, input, keep, then) {
    if (!hands4[kind]) { keep({}); then?.(); return Promise.resolve(false); }
    if (then) page.afterHand(then);
    return page.openHand(kind, input, keep);
  }
  const drawing = number => ({ name: number < 4 ? words2.times[number] : words4.spring, ...(R2.DRAWINGS[number] ?? R.SPRING), ...page.record.corals[number] });

  // ---- The village: two that are met in two ways ----
  let after = null;
  const places = { sergeant: () => PLACES4.children, boxfish: () => H.boxExit(life.box) };
  function nearest(ids) {
    const far = id => gap(id === "boxfish" ? life.box : places[id]()) - (id === after ? 1.6 : 0);
    return after = ids.length ? ids.reduce((a, b) => far(b) < far(a) ? b : a) : null;
  }
  const keep = id => () => page.save(R.meet4(page.record, id));
  function meeting(dt) {
    if (!life.ready.village) return;
    const who = near.who = nearest(R.speciesIds4.filter(id => !has(id)));
    let at = null, seconds;
    if (who === "sergeant") {
      const { sergeants } = life, beside = H.sergeantsNear(sergeants, captain);
      near.hint = beside || H.sergeantsComing(sergeants, captain) ? hints4.sergeantStay : sergeants.shy ? hints4.sergeantShy : gap(PLACES4.children) < H.SERGEANTS.reach ? hints4.sergeantStill : hints4.sergeantGo;
      if (beside) { at = sergeants; seconds = H.SERGEANTS.seconds; }
    } else if (who === "boxfish") {
      const { box } = life, beside = H.boxNear(box, captain), d = gap(H.boxExit(box));
      near.hint = beside ? hints4.boxLook : box.shy ? hints4.boxShy : d < .8 ? hints4.boxWait : hints4.boxGo;
      if (beside) { at = box; seconds = H.BOX.seconds; }
    }
    page.fillRing(at && who, at && { x: at.x, z: at.z, heading: at.heading, y: cast.nodes[who].position.y }, dt, seconds, (id, from) => {
      // The boxfish is looked at where it is; one of the sergeants is shown to the children and let go again.
      if (id === "boxfish") return page.seenSheet(id, keep(id));
      page.wrapUp(id, { ...from, y: view.level - .15 }, {}, () => page.seenSheet(id, () => page.letBe(id, keep(id))));
    });
  }

  // ---- The parrotfish ----
  const shot = {
    name: words4.rise, at: { x: GROUNDS.x, y: 0, z: GROUNDS.z }, over: true, hide: [],
    // From where he is, low over the sand: they go up through the middle of the picture into the light.
    shot() {
      const to = Math.atan2(captain.x - GROUNDS.x, captain.z - GROUNDS.z), floor = bottom(GROUNDS.x, GROUNDS.z), mid = (floor + view.level) / 2;
      return { eye: [GROUNDS.x + Math.sin(to) * 6.2, floor + .9, GROUNDS.z + Math.cos(to) * 6.2], look: [GROUNDS.x, mid + .3, GROUNDS.z], fov: 34 };
    },
    taken() { page.rest(); page.showSheet(words4.rose, [page.paragraph(words4.roseNote)], [[page.words.write, () => page.save(R.gathered(page.record)), ""]]); },
  };
  function subject() {
    if (!is("gather", 1) || !life.ready.parrots) return null;
    const { parrots } = life, on = page.playable;
    if (on) near.hint = parrots.blocked ? hints4.parrotAway : parrots.up >= 0 ? hints4.parrotNow : gap(GROUNDS) > H.PARROTS.see ? null : parrots.gathered < 1 ? hints4.parrotWait : hints4.parrotSoon;
    shot.at.y = (bottom(GROUNDS.x, GROUNDS.z) + view.level) / 2;
    shot.hide = [life.nodes[4], cast.turtleNode];
    return Object.assign(shot, { on, ready: on && H.parrotsReady(parrots, captain) });
  }

  // ---- The night ----
  // The key lies by him, under his feet or, on a phone lying down, at his side: he, his lamp and its light stay in sight.
  function keyAt() {
    // Under him, just above the line of guidance if need be; where that would cover him, at his left.
    const at = view.project({ x: captain.x, y: view.level - 1, z: captain.z }), low = Math.min(at.y + 128, innerHeight - 138);
    return low > at.y + 96 ? { x: at.x, y: low } : { x: Math.max(66, at.x - 132), y: Math.min(at.y + 10, innerHeight - 130) };
  }
  function moonlight(dt) {
    const loop = visiting?.season === "moon", moon = is("moon") && !visiting;
    const { shown } = life;
    if (shown.drift || loop) {
      shown.adjusted = Math.min(1, shown.adjusted + dt / 1.2);
      view.dayShare = .56 * view.T.MathUtils.smoothstep(shown.adjusted, 0, 1);
    }
    const waits = moon && life.ready.eggs && four().part === 1 && !night.out && page.playable;
    if ((moon || loop) && life.ready.eggs) {
      if (waits && H.coverLamp(night, cover.held, dt)) { audio.tone(330, 262, 1.4, .05); notes = 0; noteAt = H.SPAWN.first + .4; }
      if (!page.covered || night.out) H.stepSpawn(night, dt);
      life.shown.rise = H.risen(night);
      life.shown.seen = H.eggsShown(night);
      life.shown.eggDrift = Math.max(0, night.t - 20) * .05;
      if (night.out && notes < 14 && night.t > noteAt) { audio.tone(NOTES[(notes * 3) % 5] / (notes % 4 ? 1 : 2), NOTES[(notes * 3) % 5] / (notes % 4 ? 1 : 2), 1.9, .035); notes++; noteAt += 1.05 + .25 * (notes % 3); }
      if (loop && night.t > 44) Object.assign(night, { t: 0 });
    }
    glow = moon || loop ? H.lampLight(night) : visiting?.season === "night" ? 1 : 0;
    cover.show(waits ? keyAt() : null, night.cover);
    // While they look on nothing lies over the picture, not even the keys of the corner.
    const calm = moon && night.out && !H.watched(night);
    for (const bar of document.querySelectorAll(".sea-header")) { bar.style.transition = "opacity 1.2s"; bar.style.opacity = calm ? 0 : 1; bar.style.pointerEvents = calm ? "none" : ""; }
  }

  // ---- The band of eggs ----
  function flow(dt) {
    if (!is("drift")) return;
    if (!drift) life.drift = drift = H.newDrift("front", Math.random(), captain);
    late = Math.max(0, late - dt);
    if (page.covered) return;
    if (H.stepDrift(drift, captain, dt) === "past") { life.drift = drift; if (drift.tries) late = 3; }
  }
  function following(dt) {
    const beside = H.driftNear(drift, captain);
    near.hint = beside ? hints4.driftStay : late > 0 ? hints4.driftLate : H.driftHelp(drift) ? hints4.driftHelp : drift.mode === "gather" ? hints4.driftLook : hints4.driftGo;
    page.fillRing(beside && !drift.met && "drift", { x: captain.x, z: captain.z, y: view.level - .4 }, dt, H.DRIFT.seconds, () => {
      drift.met = true;
      audio.cue("recovered");
      if (four().part < R.steps4.find(s => s.id === "drift").parts - 1) {
        page.save(R.passed(page.record));
        if (!drift) return;
        page.say("", words4.passed(four().part), 3.4);
        H.nextStream(drift, Math.random(), false, captain);
        life.drift = drift;
      }
      else page.tell(talks4.driftDone, () => page.save(R.passed(page.record)));
    });
  }

  // ---- The end ----
  function overview() {
    work("sheet", { drawings: [1, 2, 3, 4].map(drawing), tens: [] }, () => new Promise(done => setTimeout(done, 320)), exchange);
  }
  function exchange() {
    // They offer, the pages go over, and then they thank each other.
    page.tell(talks4.end.slice(0, 2), () => work("swap", {}, () => {}, () => page.tell(talks4.end.slice(2), () => { page.save(R.finish4(page.record)); if (!page.again) theEnd(); })));
  }
  function theEnd() {
    audio.cue("recovered");
    const next = page.nextChapter();
    page.showSheet(words4.over, [page.paragraph(words4.overNote)], [[words4.palau, () => page.goTo("palau.html"), ""], [page.words.around, null], ...(next ? [[next.label, next.begin, ""]] : []), [words4.seasons, () => setTimeout(page.openSeasons, 0)], [page.words.scenes, () => page.openNote("scenes")]]);
  }

  const does = {
    village(there, part, dt) {
      if (part) {
        if (!called && age > 1) { called = true; page.say(words4.kids, words4.children); }
        return meeting(dt);
      }
      if (there) page.tell(talks4.village, () => work("wash", {}, () => {}, () => page.tell(talks4.washed, () => page.save(R.introduced(page.record, "village")))));
    },
    measure(there, part) {
      if (!there) return;
      if (!part) return page.tell(talks4.measure, () => work("clam", { species: "clam", cm: R.CLAM_CM }, () => page.save(R.measured(page.record)), () => page.tell(talks4.spring, move)));
      work("coral", { drawing: 4, truth: R.SPRING, temp: R.SPRING.temp, skipDip: true, before: [1, 2, 3].map(drawing) }, sheet => page.save(R.drawSpring(page.record, sheet)));
    },
    plates(there) {
      if (there) page.tell(plateTalk(remembersJeju("plates")), () => work("plates", {}, () => page.save(R.placed(page.record))));
    },
    gather(there, part) { if (!part && age > .5) page.tell(talks4.gather, () => page.save(R.introduced(page.record, "gather"))); },
    moon(there, part) {
      if (!part) { if (there) page.tell(talks4.moon, () => { night = H.newSpawn(); page.save(R.introduced(page.record, "moon")); }); return; }
      if (!night.out) near.hint = hints4.cover;
      else if (H.watched(night)) page.tell(talks4.moonDone, () => page.save(R.rose(page.record)));
    },
    drift(there, part, dt) {
      if (!part && !called) { called = true; return page.tell(talks4.drift, () => {}); }
      following(dt);
    },
    summer(there, part) {
      if (part < 2) { if (there) page.tell(talks4.summer, () => work("lens", { polyps: R.POLYPS }, () => page.save(R.found(page.record)), () => page.tell(talks4.summerDone, overview))); }
      else if (!page.left && age > .6) overview();
    },
  };

  return {
    key: "four", hands: hands4, stepOver: R.stepOver4,
    ready, post,
    leave() { scene?.controller.abort(); scene = null; clearTimeout(ahead); life?.leave(); cast.more = null; carried?.release(); if (carried) carried.lamp.visible = false; view.lamp = view.dayShare = 0; cover?.show(null); visiting = null; },
    task() {
      const task = R.taskOf4(four());
      // While the invitation has not been taken up, the strip says that it has come.
      return is("done") && !page.record.kume && page.nextChapter() ? { ...task, line: words5.invited, why: words5.invitedWhy } : task;
    },
    start() { const { step, part } = four(); return step === "village" && part ? STARTS4.children : step === "measure" && part ? STARTS4.coral : step === "drift" ? STARTS4.moon : step === "done" ? STARTS.end : STARTS4[step]; },
    // A place where a hand scene was left unfinished waits there.
    get waits() { return is("village", 0) || is("measure") || is("plates") || is("summer"); },
    // Nothing is asked of him while the eggs rise.
    get quiet() { return is("moon", 1) && night.out && !visiting; },
    skip() { page.save(R.skipDrift(page.record)); },
    enter(fresh) {
      const prepared = ready();
      age = 0;
      called = false;
      visiting = null;
      if (page.again && R.stepOver4(page.record, page.again)) return;
      const { step, part } = four(), words = part === 0 && curtains[step];
      if (step !== "drift") night = H.newSpawn();
      // A night falls, or ends, behind its curtain, so that the picture before it does not stand still.
      if (words && !fresh && (view.dark || step === "moon")) {
        const at = STARTS4[step];
        const { signal } = scene.controller;
        page.curtain(...words, at, async () => {
          await prepared;
          if (signal.aborted) return;
          sea();
          post();
          page.place(at.x, at.z, at.heading);
          await view.ready();
        });
        return;
      }
      sea();
      if (words) { post(); page.curtain(...words, STARTS4[step]); }
      else if (fresh) post();
      else move();
    },
    // Once all is done: the same sea in the season he chooses.
    visit(name) {
      const now = visits[name];
      if (!now || !is("done")) return;
      page.cut(async () => {
        const { signal } = scene.controller;
        await page.loadScene(life.need[name === "moon" ? "eggs" : "parrots"], signal);
        if (signal.aborted) return;
        visiting = now;
        night = { ...H.newSpawn(), out: true };
        sea(now);
        post();
        page.place(now.at.x, now.at.z, now.at.heading);
        await view.ready();
      });
    },
    target() {
      const { step, part } = four();
      if (step === "village" && part) {
        const open = R.speciesIds4.filter(id => !has(id)), id = near.who && open.includes(near.who) ? near.who : open[0];
        return id && life.ready.village ? Object.assign(spot, { ...places[id](), y: undefined, wide: id === "boxfish" ? .7 : .9, tall: 1.5, reach: 0 }) : null;
      }
      if (step === "summer" && part < 2) return Object.assign(spot, { x: cast.nagi.x, z: cast.nagi.z, y: undefined, wide: 1, tall: 2.1, reach: 2.3 });
      if (step === "gather") return part && gap(PLACES4.watch) > 2.2 && !(gap(GROUNDS) < H.PARROTS.see - 1 && !life.parrots.blocked) ? Object.assign(spot, PLACES4.watch, { y: undefined, wide: 1, tall: 1.2 }) : null;
      if (step === "drift") { const help = drift && H.driftHelp(drift); return help ? Object.assign(spot, { x: help.x, z: help.z, y: undefined, wide: 1.1, tall: 1.3, reach: 0 }) : null; }
      const at = { village: PLACES4.wash, measure: part ? PLACES4.coral : PLACES4.clam, plates: PLACES4.plates, moon: part ? null : PLACES4.bush }[step];
      return at ? Object.assign(spot, at, { y: undefined, wide: 1, tall: 1.2 }) : null;
    },
    way: goal => ways.find(captain, goal, view.level, four().step),
    beforeMove() { carried?.release(); },
    step(dt) {
      age += dt;
      if (!life) return;
      life.step(captain, dt);
      life.shown.circle = is("gather", 1) && life.ready.parrots;
      moonlight(dt);
      flow(dt);
    },
    draw: carry,
    steps(there, dt) {
      if (visiting || is("done")) return false;
      does[four().step]?.(there, four().part, dt);
      return true;
    },
    subject,
    get aside() { return is("gather", 1) && gap(GROUNDS) < H.PARROTS.see ? (GROUNDS.x - captain.x) * .5 : 0; },
    get below() { return null; },
    get life() { return life; }, get night() { return night; }, get drift() { return drift; }, get cover() { return cover; },
  };
}
