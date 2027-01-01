// The second chapter of Yaeyama as it is played: what the sea is like at each step and what happens there. The captain, the
// talk, the task line, the camera and the hand scenes are the first chapter's; yaeyama-play.mjs lends them as `page` and asks
// this file wherever the two chapters differ.
import { CORALS, PLACES, TIDE, WALL, WEIR, setBreach, weirAt } from "./yaeyama-sea.mjs?v=kid75";
import { ANEMONES, CORALS_AUTUMN, CORALS_LATE, CORALS_SUMMER, FALLEN, LOST_ONE, MENDED, PLACES2, PUFFER2, POSTS2, RUBBLE, PECKS, STARTS2, STATION } from "./yaeyama2-sea.mjs?v=kid75";
import * as R from "./yaeyama2-rules.mjs?v=kid75";
import * as H from "./yaeyama2-habits.mjs?v=kid75";
import { createCast2 } from "./yaeyama2-cast.mjs?v=kid75";
import { talks2, calls2, hints2, words2 } from "./yaeyama2-words.mjs?v=kid75";
import { newWay } from "./yaeyama2-way.mjs?v=kid75";
import { portraits } from "./reef-lines.mjs?v=kid75";

export const hands2 = { coral: "./yaeyama-coral.mjs?v=kid75", net: "./yaeyama2-net.mjs?v=kid75", storm: "./yaeyama2-storm.mjs?v=kid75", wall: "./yaeyama2-wall.mjs?v=kid75", sheet: "./yaeyama2-sheet.mjs?v=kid75" };
// The water, the light and the corals of each time.
const SPOKEN = Object.freeze({ x: CORALS[LOST_ONE].x, z: CORALS[LOST_ONE].z, wide: 1.1, tall: 1.5 });
const SUMMER = { season: "summer", level: TIDE.full, corals: CORALS_SUMMER }, STORM = { ...SUMMER, season: "storm" };
const AUTUMN = { season: "autumn", level: TIDE.low, corals: CORALS_AUTUMN }, LATE = { season: "late", level: TIDE.low, corals: CORALS_LATE };
const times = { storm: STORM, wall: AUTUMN, again: LATE, done: LATE };
// The words before a new time.
const curtains = { over: [words2.season, words2.heat], storm: [words2.stormName, words2.stormHeat], wall: [words2.autumn, words2.autumnHeat], again: [words2.late, words2.lateHeat] };

// `page.record` is the whole record as it is now; `page.save` keeps a new one.
export function secondChapter(page) {
  const { view, cast, captain, audio, near } = page;
  const two = () => page.record.two, is = (step, part) => two().step === step && (part === undefined || two().part === part);
  const spot = { x: 0, z: 0 }, gap = p => Math.hypot(captain.x - p.x, captain.z - p.z);
  let life = null, making = null, age = 0, stay = null, time = 0;
  const nodes = [];
  const stage = { get level() { return view.level; }, scene: { add(node) { nodes.push(node); view.scene.add(node); } } };
  let asking = null;
  function ready() {
    if (!making) {
      asking = new AbortController();
      const { signal } = asking;
      making = page.loadScene(async () => {
        const made = await createCast2(stage, cast);
        // An answer that comes after the chapter was left is not put into the sea.
        if (signal.aborted) return;
        life = made;
        cast.more = (shade, now, dt) => life.draw(shade, now, dt);
      }, signal);
    }
    return making;
  }
  // The steps of the wall and the corals as they are drawn at each time, for the sheet at the end.
  const drawing = number => ({ name: words2.times[number], ...R.DRAWINGS[number], ...page.record.corals[number] });

  // ---- Where everyone is ----
  function postName() {
    const { step, part } = two();
    if (stay) return stay;
    if (step === "over") return part <= R.OVER.dip ? "shore" : "corals";
    if (step === "again") return part === R.AGAIN.lost ? "lost" : "white";
    return step === "done" ? "end" : step;
  }
  const post = () => cast.post(POSTS2[postName()]);
  // Nagi goes to her next place behind a leaf of paper, unless nobody sees it.
  function move() {
    const to = POSTS2[postName()];
    if (Math.hypot(cast.nagi.x - to.x, cast.nagi.z - to.z) < .1) return;
    if (cast.onScreen(cast.nagi) || cast.onScreen(to)) page.cut(post); else post();
  }
  function sea() {
    const { step } = two(), now = times[step] ?? SUMMER, open = step === "wall" && !two().wall;
    view.dusk = view.pale = 0;
    view.season = now.season;
    view.level = now.level;
    view.corals = now.corals;
    setBreach(open, RUBBLE);
    if (open) view.stones = FALLEN; else if (two().wall) view.stones = MENDED;
    const home = now.level > WALL.over ? PUFFER2 : PLACES.puffer;
    if (cast.puffer.home !== home) Object.assign(cast.puffer, { home, x: home.x, z: home.z });
    cast.shoal = null;
  }

  // ---- Over the wall ----
  // Which side of the wall he was on, and whether he is over it now.
  let side = 0, above = false;
  function passing() {
    const { along, off } = weirAt(captain.x, captain.z), low = Math.abs(along - WEIR.gap.at) < WEIR.gap.half, now = Math.abs(off) < WEIR.half + .2 && captain.z < WEIR.z && !low;
    if (now && !above && view.level > WALL.over) {
      // The stones go by under him: the water he pushes over them is heard, and the first time he says so.
      audio.noise(.34, .07, 900);
      audio.tone(420, 700, .3, .05);
      if (is("over", R.OVER.cross)) page.say(portraits.kid.name, calls2.above, 3.2);
    }
    above = now;
    side = off;
  }
  const dip = () => {
    const early = page.record.corals["1"]?.temp;
    page.openHand("coral", { dipOnly: true, name: words2.dip, temp: R.DRAWINGS[2].temp, compare: early ? { temp: early, label: `${words2.early} ${early}℃`, line: words2.than(early) } : null }, ({ temp }) => {
      page.afterHand(() => page.say("나기", calls2.ahead));
      page.save(R.dipped(page.record, temp));
    });
  };

  const ways = newWay();
  // ---- The fish of the thicket ----
  const has = id => R.met2(page.record, id);
  const keep = id => () => { page.save(R.meet2(page.record, id)); };
  // The one he is nearest to is the one spoken of.
  const places = { idol: () => life.idols, butterfly: () => H.butterflySpot(life.butterfly, captain), cleaner: () => STATION };
  function meeting(dt) {
    if (!life) return;
    const open = R.thicketFish.filter(id => !has(id)), who = near.who = nearest(open);
    let at = null, hint = null, seconds;
    if (who === "idol") {
      const beside = H.idolsNear(life.idols, captain), d = gap(life.idols);
      hint = beside ? hints2.idolBeside : life.idols.shy > 0 ? hints2.idolShy : d < 4.5 ? hints2.idolGo : hints2.idolFar;
      if (beside) { at = life.idols; seconds = H.IDOL.seconds; }
    } else if (who === "butterfly") {
      const fish = life.butterfly, beside = H.butterflyNear(fish, captain);
      hint = beside ? hints2.peckNear : gap(PECKS[H.nextPeck(fish)]) < 1.1 ? hints2.peckWait : hints2.peckNext;
      if (beside) { at = fish; seconds = H.PECK.seconds; }
    } else if (who === "cleaner") {
      const fish = life.cleaner, beside = H.cleanerNear(fish, captain), d = gap(STATION);
      hint = beside ? hints2.cleanNear : fish.hidden && d < 3 ? hints2.cleanHid : H.guestThere(fish) ? hints2.cleanGuest : hints2.cleanSpot;
      if (beside) { at = fish; seconds = H.CLEAN.seconds; }
    }
    near.hint = hint;
    const node = at && cast.nodes[who];
    page.fillRing(at && who, at && { x: at.x, z: at.z, heading: at.heading, y: node.position.y }, dt, seconds, (id, from) =>
      page.wrapUp(id, from, {}, () => page.seenSheet(id, () => page.letBe(id, keep(id)))));
  }
  // The nearest of those left. The one he is after is kept while another is only a little nearer.
  let after = null;
  function nearest(ids, at = id => places[id]()) {
    const far = id => gap(at(id)) - (id === after ? 1.6 : 0);
    return after = ids.length ? ids.reduce((a, b) => far(b) < far(a) ? b : a) : null;
  }

  // ---- The anemones ----
  const shots = Object.fromEntries(Object.keys(ANEMONES).map(id => [id, {
    name: R.species2[id].name, at: { x: 0, y: 0, z: 0 }, over: true, hide: [],
    // From where he is, low over the sand, with the anemone filling the picture.
    shot() {
      const { rule, node } = life.hosts[id], { x, y, z } = node.position, to = Math.atan2(captain.x - rule.home.x, captain.z - rule.home.z) + .75;
      return { eye: [rule.home.x + Math.sin(to) * 3.1, y + 1.15, rule.home.z + Math.cos(to) * 3.1], look: [x * .6 + rule.home.x * .4, y - .06, z * .6 + rule.home.z * .4], fov: 24 };
    },
    taken() { page.seenPhoto(id, keep(id)); },
  }]));
  const watched = () => { const at = looking() && ANEMONES[near.who]; return at && gap(at) < 6.5 ? at : null; };
  const looking = () => (is("anemone", R.MEET) || is("done")) && life;
  function subject() {
    if (!looking()) return null;
    const open = R.anemoneFish.filter(id => !has(id)), id = nearest(open, id => ANEMONES[id]);
    if (!id) return null;
    const { rule, node } = life.hosts[id], on = page.playable && (page.swims || is("done")), d = gap(rule.home), shot = shots[id];
    near.who = id;
    // Once the chapter is done the water is low, and an anemone left for later is photographed from where he stands.
    if (d < 6 && page.playable) near.hint = rule.mode === "bar" ? id === "clarkii" ? hints2.bars : hints2.hides : rule.mode === "look" ? hints2.hostLook : d > 3.4 && captain.speed > H.HOST.calm ? hints2.hostGo : hints2.hostWait;
    else if (!is("done")) near.hint = null;
    Object.assign(shot.at, { x: node.position.x, y: node.position.y, z: node.position.z });
    shot.hide = [life.circle, cast.turtleNode]; // the turtle's way leads over the anemone
    return Object.assign(shot, { on, ready: on && H.hostReady(rule, captain) });
  }

  // ---- The hand scenes of the corals ----
  const draw = (number, before, done) => page.openHand("coral", { drawing: number, truth: R.DRAWINGS[number], temp: R.DRAWINGS[number].temp, skipDip: true, before: before.map(drawing) }, done);
  function storm() {
    page.openHand("storm", {}, () => {
      // Kept at once; the words are said over the tank, and the autumn is behind it when it goes.
      page.save(R.stirred(page.record));
      return new Promise(done => page.tell(talks2.stormDone, done));
    }).then(open => { if (open) page.tell(talks2.storm); });
  }
  function overview() {
    page.openHand("sheet", { drawings: [1, 2, 3].map(drawing), tens: [2, 3].map(number => ({ name: words2.times[number], ...R.TENS[number] })) }, () => {
      page.afterHand(() => page.tell(talks2.end, () => { page.save(R.finish2(page.record)); if (!page.again) theEnd(); }));
      // The press that puts the sheets away must not also turn the first page of the talk.
      return new Promise(done => setTimeout(done, 320));
    });
  }
  function theEnd() {
    audio.cue("recovered");
    const next = page.nextChapter();
    page.showSheet(words2.over, [page.paragraph(next ? R.taskOf2(two()).why : words2.next)], [
      ...(next ? [[next.label, next.begin, ""]] : []),
      [page.words.around, null, next ? "sky" : ""], [page.words.scenes, () => page.openNote("scenes")],
    ]);
  }

  // What happens at each step. `there`: he is at the place of the task.
  const does = {
    over(there, part) {
      if (part === R.OVER.talk && there) return page.tell(talks2.over, () => { page.save(R.heard(page.record)); dip(); });
      if (part === R.OVER.dip && there) return dip();
      if (part === R.OVER.cross && side > WEIR.half + .35) return page.save(R.crossed(page.record));
      if (part === R.OVER.corals && there) return page.tell(talks2.sawWhite, () => page.save(R.sawWhite(page.record)));
    },
    net(there) {
      if (there) page.tell(talks2.net, () => page.openHand("net", { alive: R.ALIVE }, ({ alive }) => {
        // Nagi stays by the rock until she has said what she sees there.
        stay = "net";
        page.afterHand(() => page.tell(talks2.netDone, () => { stay = null; move(); }));
        page.save(R.uncovered(page.record, alive));
      }));
    },
    thicket(there, part, dt) {
      if (part === R.MEET) return meeting(dt);
      if (there) page.tell(talks2.thicket, () => page.save(R.introduced(page.record, "thicket")));
    },
    anemone(there, part) {
      if (part === R.TALK && age > .7) page.tell(talks2.anemone, () => page.save(R.introduced(page.record, "anemone")));
    },
    white(there, part) {
      if (part === R.WHITE.radio) return page.tell(talks2.radio, () => page.save(R.explained(page.record)));
      if (there) page.tell(talks2.white, () => draw(2, [1], sheet => page.save(R.drawWhite(page.record, sheet))));
    },
    storm() { if (!page.left) storm(); },
    wall(there, part, dt) {
      if (part === R.WALLS2.fish) {
        if (!life) return;
        if (life.wallFish === null) life.wallFish = 0;
        if (life.wallFish > 4) page.tell(talks2.wallDone, () => page.save(R.cameIn(page.record)));
        return;
      }
      if (there) page.tell(talks2.wall, () => page.openHand("wall", {}, () => { page.save(R.built(page.record)); sea(); }));
    },
    again(there, part) {
      if (part === R.AGAIN.lost && there) return page.tell(talks2.lost, () => { page.save(R.sawLost(page.record)); move(); });
      if (part === R.AGAIN.draw && there) return draw(3, [1, 2], sheet => page.save(R.drawAgain(page.record, sheet)));
      if (part === R.AGAIN.sheet && !page.left) return overview();
    },
  };
  return {
    key: "two", hands: hands2, stepOver: R.stepOver2,
    ready,
    leave() {
      asking?.abort();
      making = null;
      cast.more = null;
      for (const node of nodes) node.visible = false;
      setBreach(false);
    },
    task: () => R.taskOf2(two()),
    get spoken() { return is("again", R.AGAIN.lost) ? SPOKEN : null; },
    // Opened again beyond a place, he starts there.
    start() {
      const { step, part } = two();
      return STARTS2[step === "over" ? part <= R.OVER.cross ? "shore" : "corals" : step === "again" ? part === R.AGAIN.lost ? "again" : "white" : step === "wall" && part ? "wall" : step === "done" ? "end" : step];
    },
    // A place where a hand scene was left unfinished waits there.
    get holdLeft() { return is("again", R.AGAIN.sheet); },
    get waits() { return is("over", R.OVER.dip) || is("net") || is("white", R.WHITE.draw) || is("storm") || is("wall", R.WALLS2.build) || is("again") && two().part !== R.AGAIN.lost; },
    post,
    skip() { page.save(R.skipAnemone(page.record)); },
    // The sea of the step. `fresh`: the page was opened at it.
    enter(fresh) {
      ready();
      age = 0;
      // A scene done again ends in the sea it was played in.
      if (page.again && R.stepOver2(page.record, page.again)) return;
      const { step, part } = two(), words = part === 0 && curtains[step];
      sea();
      if (words) { post(); page.curtain(...words, STARTS2[step === "over" ? "shore" : step]); }
      else if (fresh) post();
      else if (!stay) move();
    },
    target() {
      const { place, who } = this.task();
      if (place === "nagi") return Object.assign(spot, { x: cast.nagi.x, z: cast.nagi.z, y: undefined, wide: 1, tall: view.level > TIDE.evening ? 1.5 : 2.1, reach: 2.3 });
      if (who) {
        if (!life) return null;
        const open = who.filter(id => !has(id)), id = near.who && open.includes(near.who) ? near.who : open[0];
        if (!id) return null;
        const at = places[id]?.() ?? ANEMONES[id];
        return Object.assign(spot, { x: at.x, z: at.z, y: id === "idol" ? cast.nodes.idol.position.y - .5 : id === "cleaner" ? view.level - 1.6 : id === "butterfly" ? view.level - 2 : undefined, wide: id === "idol" ? 1.4 : ANEMONES[id] ? 1.2 : .8, tall: 1.2, reach: 0 });
      }
      const at = PLACES2[place];
      return at ? Object.assign(spot, { x: at.x, z: at.z, y: undefined, wide: 1, tall: 1, reach: at.reach }) : null;
    },
    // Round the corals and the wall to `goal`: what the mark and the arrow show.
    way: goal => ways.find(captain, goal, view.level, two().step + !!two().wall),
    // Every frame, also while someone talks: the animals go on.
    step(dt) {
      time += dt;
      age += dt;
      if (!life) return;
      // Opened anew after the wall was built, the small fish are in it already.
      if (two().wall && !is("wall") && life.wallFish === null) life.wallFish = 99;
      life.step(captain, dt, page.aiming ? near.who ?? after : null);
      life.shown.glitter = is("thicket", R.MEET) && !has("butterfly") && !H.butterflyBeside(life.butterfly, captain);
      life.shown.circle = is("anemone", R.MEET);
    },
    // `there`: he is at the place of the task and nothing else is going on. False when there is nothing left to do here.
    steps(there, dt) {
      passing();
      does[two().step]?.(there, two().part, dt);
      return !is("done");
    },
    subject,
    // What he waits for should be well in the picture: it moves half of the way to the side (`aside`), and up when that lies
    // toward the lower edge, where the keys are (`below`, by how much more).
    get aside() { const at = watched(); return at ? (at.x - captain.x) * .5 : 0; },
    get below() { const at = watched(), d = at ? at.z - captain.z : -9; return d > -1 ? Math.max(0, d - .6) : null; },
    get life() { return life; },
  };
}
