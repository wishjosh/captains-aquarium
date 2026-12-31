import { TIDE, ease, solids } from "./yaeyama-sea.mjs?v=kid73";
import { CORALS_LATE, MENDED } from "./yaeyama2-sea.mjs?v=kid73";
import * as R from "./yaeyama3-rules.mjs?v=kid73";
import * as H from "./yaeyama3-habits.mjs?v=kid73";
import { talks3, words3 } from "./yaeyama3-words.mjs?v=kid73";
import { START, NAGI, LEVEL, ground } from "./yaeyama3-land.mjs?v=kid73";
import { mantaRock } from "./yaeyama3-manta-play.mjs?v=kid73";
import { carryLamp } from "./yaeyama3-lantern.mjs?v=kid73";
import { winterCast } from "./yaeyama3-cast.mjs?v=kid73";
import { newWay } from "./yaeyama2-way.mjs?v=kid73";

const hands = {
  moor: "./yaeyama3-moor.mjs?v=kid73", spots: "./yaeyama3-spots.mjs?v=kid73", bloom: "./yaeyama3-bloom.mjs?v=kid73",
};
const ankle = .16;
const bank = { x: .79, z: 13.24, heading: -1.45 };
const mark = (p, wide = .84) => ({ x: p.x, z: p.z, wide, tall: .9, reach: 0 });

export function thirdChapter(page) {
  const { cast, view, captain, audio, near } = page;
  const three = () => page.record.three;
  const night = () => R.orderOf3(three().step) >= R.orderOf3("lamp");
  const start = () => !night() ? START : three().step === "octopus" ? H.SEARCH_START : H.NIGHT_START;
  const gap = p => H.distance(p, captain);
  const post = () => cast.post(night() ? bank : NAGI);
  const ways = newWay();
  let lantern, lowered = 0;
  let life, rock, preparation, scene, age = 0, spoken = false, returning = false, observing = null, warned = false;
  // A picture taken before a reload still has to match the same belly.
  function meetManta() {
    const next = R.meet3(page.record, "manta");
    page.save({ ...next, three: { ...next.three, pattern: rock.mine } });
  }
  function ready() {
    const dark = night();
    if (scene?.dark !== dark) {
      scene?.controller.abort();
      scene = { dark, controller: new AbortController() };
      const { signal } = scene.controller;
      preparation = page.loadScene(async () => {
        if (dark) {
          life = await winterCast(view, cast, signal);
        } else {
          const made = await mantaRock(page, meetManta);
          if (!signal.aborted) rock = made;
        }
      }, signal);
    }
    return preparation;
  }
  function enter(fresh) {
    if (page.again && R.stepOver3(page.record, page.again)) return;
    const { step, part } = three();
    age = 0;
    spoken = !!part;
    observing = null;
    view.dusk = view.pale = 0;
    // The night falls behind its curtain, so that the picture before it does not stand still.
    const falls = step === "lamp" && !part && !fresh;
    if (!falls) view.season = night() ? "night" : "rock";
    view.level = !night() ? LEVEL : step === "done" ? ankle : TIDE.low;
    view.corals = CORALS_LATE;
    view.stones = MENDED;
    cast.shoal = null;
    post();
    if (!night()) {
      // On a new chapter the swimmer must already be on this sand when the curtain opens.
      const show = () => {
        if (!rock || night() || three().step !== step) return;
        rock.open();
        if (step === "manta") rock.begin();
      };
      if (rock) show();
      else { page.setGround(ground); ready().then(show); }
      if (step === "moor" && !part) page.curtain(words3.season, words3.heat, start());
      return;
    }
    rock?.close();
    const prepared = ready();
    lantern ??= carryLamp(view, page.rig);
    cast.more = (shade, time, dt) => life?.draw(shade, time, dt, three().step);
    if (step === "lamp" && !part) {
      const { signal } = scene.controller;
      page.curtain(words3.night, words3.nightHeat, start(), falls && (async () => {
        await prepared;
        if (signal.aborted) return;
        view.season = "night";
        await view.ready();
      }));
    }
    if (step === "octopus" && !fresh) page.cut(() => page.place(H.SEARCH_START.x, H.SEARCH_START.z, 0));
    if (step === "bloom" && !fresh) page.cut(() => page.place(H.NIGHT_START.x, H.NIGHT_START.z, .6));
  }
  function finish() {
    page.save(R.finish3(page.record));
    if (page.again) return;
    audio.cue("recovered");
    const next = page.nextChapter();
    const actions = [[page.words.around, null], [page.words.scenes, () => page.openNote("scenes")]];
    if (next) actions.unshift([next.label, next.begin, ""]);
    page.showSheet(words3.over, [page.paragraph(words3.next)], actions);
  }
  function meet(id) {
    page.seenSheet(id, () => page.save(R.meet3(page.record, id)));
  }
  function fish() {
    const met = three().met;
    if (met?.parrot) return "lionfish";
    if (met?.lionfish) return "parrot";
    if (H.beside(captain)) return "lionfish";
    if (life.parrot.slide || life.parrot.rest > 0 || H.bySleeper(life.parrot, captain)) return "parrot";
    const bias = observing === "lionfish" ? -.85 : .85;
    return gap(life.parrot) <= gap(H.DEEP) + bias ? "parrot" : "lionfish";
  }
  function target() {
    const { step, part } = three();
    if (step === "manta" && part) return rock?.target();
    if (!life || !spoken) return null;
    if (step === "lamp" && part) {
      if (fish() === "parrot") return life.parrot.watch ? null : mark(life.parrot, .96);
      return life.lionfish.watch ? null : mark(H.bank(captain));
    }
    // Guide back to the whole patch if he strays, never point at the answer.
    if (step === "octopus" && gap(H.CENTRE) > 4.6) return mark(H.CENTRE, 1.6);
    return null;
  }
  function lamp(dt) {
    const { parrot: p, lionfish: f } = life;
    const id = observing = near.who = fish();
    const a = !three().met?.parrot && H.stepParrot(p, captain, dt), b = H.stepLionfish(f, captain, dt);
    const watching = id === "parrot" ? a : b;
    if (id === "parrot") {
      near.hint = p.slide ? "깼어요. 천천히 따라가요" : p.watch ? "등불이 낮아졌어요. 가만히 지켜봐요" :
        H.bySleeper(p, captain) ? "손을 떼고 가만히 있어요" : "깨우지 않게 살살 걸어요";
    } else {
      if (!warned && gap(f) < 1.82) { page.say("나기", "가시에 독이 있어. 떨어져서 보자.", 3.6); warned = true; }
      near.hint = f.watch ? "점쏠배감펭이 다가와요" : H.beside(captain) ? "손을 떼고 기다려요" : gap(H.DEEP) < 2.2 ? "너무 가까워요. 물러나요" : "깊은 물 옆에 서요";
    }
    const at = life[id];
    page.fillRing(watching && id, { x: at.x, z: at.z, y: .35 }, dt, 1.15, meet);
  }
  function search(dt) {
    const o = life.octopus, watching = H.stepOctopus(o, captain, dt);
    if (o.slide) near.hint = o.again ? "작은 문어였어요! 또 찾아봐요" : three().part ? "문어를 따라가요" : "저 돌이 움직여요!";
    else if (o.watch) near.hint = three().part ? "문어가 깨어났어요!" : "가만히 비춰 봐요";
    else if (gap(H.CENTRE) < 4.6) near.hint = age % 10 < 5 ? "부푸는 돌을 찾아봐요" : "색이 짙어지는 돌을 봐요";
    page.fillRing(watching && "octopus", { x: o.x + o.peek, z: o.z, y: 1.05 }, dt, 1.05, () => {
      if (three().part) return meet("octopus");
      audio.cue("recovered");
      H.hideAgain(o, captain);
      page.save(R.introduced(page.record, "octopus"));
    });
  }
  function steps(there, dt) {
    const { step } = three();
    if (step === "done" || age < .4 || page.left || !(night() ? life : rock)) return true;
    if (!spoken) {
      spoken = true;
      page.tell(talks3[step], () => {
        if (step !== "octopus") page.save(R.introduced(page.record, step));
      });
    } else if (step === "moor") {
      page.openHand(step, {}, () => page.save(R.moored(page.record)));
    } else if (step === "manta") {
      near.hint = rock.hint();
    } else if (step === "spots") {
      const mine = [0, 1, 2, 3].includes(three().pattern) ? three().pattern : rock.mine;
      page.openHand(step, { mine }, () => {
        page.afterHand(() => page.tell(talks3.spotsDone, () => page.save(R.matched(page.record))));
      });
    } else if (step === "bloom") {
      page.openHand(step, { clams: R.ALIVE }, () => {
        page.afterHand(() => { returning = true; page.tell(talks3.bloomDone, finish); });
      });
    } else if (step === "lamp") lamp(dt);
    else if (step === "octopus") search(dt);
    return true;
  }
  return {
    key: "three", hands, stepOver: R.stepOver3, ready, post, start, enter, steps, target,
    task: () => R.taskOf3(three()),
    get waits() { return three().step in hands; },
    // Round the great rocks of the hollows and the octopus's stones: what the mark and the arrow show at night. The stones come and go.
    way: goal => night() ? ways.find(captain, goal, view.level, solids.length) : undefined,
    skip() { page.save(R.skipOctopus(page.record)); },
    beforeMove() { lantern?.release(); },
    step(dt) {
      age += dt;
      rock?.step(dt, three().step === "manta" && !!three().part);
      if (three().step === "bloom") page.fillRing(null, null, dt);
      if (returning) view.level = Math.min(ankle, view.level + .05 * dt);
    },
    draw(time, dt) {
      if (!lantern) return rock?.draw(time, dt);
      const low = observing === "parrot" ? life.parrot.lit : 0;
      lowered += (low - lowered) * (1 - Math.exp(-6 * dt));
      lantern.draw(time, dt, page.swims, 1, lowered);
      // From the far bank the lamp can be on the outside hand. Aim the
      // pool of light across the water as the fins open, from either side.
      if (observing === "lionfish") {
        const f = life.lionfish, beam = view.lamp;
        beam.x += (f.x - beam.x) * .6 * f.spread;
        beam.z += (f.z - beam.z) * .6 * f.spread;
      }
    },
    get aside() {
      if (three().step !== "octopus") return rock?.aside ?? 0;
      return (H.CENTRE.x - captain.x) * .73 * ease(6, 4, gap(H.CENTRE));
    },
    get below() {
      if (three().step === "octopus" && gap(H.CENTRE) <= 5) return Math.max(-2, (H.CENTRE.z - captain.z) * .74);
      return night() ? 0 : rock?.below ?? null;
    },
    subject() { return three().step === "manta" && three().part ? rock?.subject(page.playable) : null; },
    get rock() { return rock; },
    leave() {
      scene?.controller.abort();
      cast.more = null;
      rock?.close();
      life?.close();
      if (lantern) {
        lantern.release();
        lantern.lamp.removeFromParent();
        lantern.lamp.userData.dispose();
        view.lamp = 0;
      }
    },
    get life() { return life; },
  };
}
