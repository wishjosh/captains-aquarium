// The winter dive off Kume Island as it is played: over the water behind a curtain, along the great rock to the cleft where white dots
// shine, the search by hand (yaeyama5-look.mjs), and back. He may leave at any time and come again; Yaeyama is as he left it.
import { STARTS } from "./yaeyama-sea.mjs?v=kid62";
import { createKume } from "./yaeyama5-rock.mjs?v=kid62";
import { kumeFish } from "./yaeyama5-fish.mjs?v=kid62";
import { DOTS, LEVEL, LOOK_IN, NAGI, START, bottom, ease, ground } from "./yaeyama5-land.mjs?v=kid62";
import { retrySceneLoad, sceneModule } from "./yaeyama-load.mjs?v=kid62";
import * as R from "./yaeyama5-rules.mjs?v=kid62";
import { hints5, talks5, words5 } from "./yaeyama5-words.mjs?v=kid62";

const hands = { look: "./yaeyama5-look.mjs?v=kid62" };
// Where he is: here, or back in Yaeyama with this still to be done. The record does not say it, for that is shared by every page that is
// open and never goes back. The address of the page does, so that a page opened again shows the sea it showed before.
function whereabouts(again) {
  let here = again || new URLSearchParams(location.search).get("sea") === "kume";
  function address() {
    // While something lies over the sea its entry of the back key is on top; it is written once that is gone.
    if (again || history.state?.guideOver) return;
    const url = new URL(location.href);
    if (here) url.searchParams.set("sea", "kume"); else url.searchParams.delete("sea");
    if (url.href !== location.href) try { history.replaceState(history.state, "", url); } catch { /* It holds for as long as the page. */ }
  }
  addEventListener("popstate", address);
  return { get here() { return here; }, set here(value) { here = value; address(); } };
}

// A style sheet that did not arrive is taken out again, so that it can be asked for once more.
const styled = name => new Promise((done, no) => {
  const href = new URL(name, import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === href)) return done(true);
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
  link.onload = () => done(true);
  link.onerror = () => { link.remove(); no(Error(name)); };
  document.head.append(link);
});

export function bonusChapter(page) {
  const { view, cast, captain, near } = page;
  const kume = () => page.record.kume, spot = { x: LOOK_IN.x, z: LOOK_IN.z, y: .12, wide: 1.05, tall: 1.2, reach: LOOK_IN.reach };
  const place = whereabouts(R.isStep5(page.again));
  // A page opened after all is done, or with a record that was never here, starts in Yaeyama.
  if (!page.again && place.here && (!kume() || kume().step === "done")) place.here = false;
  let rock = null, fish = null, glass = false, trip = null, open = false, age = 0, glimmer = 0, seen = 0;

  // What is fetched for this dive is asked for until it is here or he has left. The scene of the glass he waits for before the cleft, and the
  // page says so; the picture on the card is made of the same. The sea can do without its fish: they join it when they have come.
  function ready() {
    rock ??= createKume();
    if (!trip) {
      trip = new AbortController();
      const { signal } = trip;
      if (!glass) page.loadScene(() => Promise.all([sceneModule(new URL(hands.look, import.meta.url)), styled("yaeyama5-look.css?v=kid62"), styled("yaeyama5.css?v=kid62")]), signal).then(got => { glass ||= !!got; });
      if (!fish) trip.fish = retrySceneLoad(() => kumeFish(cast), { signal }).then(made => { if (made && !fish) { fish = made; rock.root.add(...made.nodes); } });
    }
    return Promise.race([trip.fish, new Promise(done => setTimeout(done, 4000))]);
  }
  function show() {
    if (open) return;
    open = true;
    rock ??= createKume();
    view.scene.add(rock.root);
    page.setGround(ground);
    view.dusk = view.pale = 0;
    view.season = "kume";
    view.level = LEVEL;
    cast.shoal = null;
    cast.bowl.visible = false;
    glimmer = 0;
    post();
  }
  const post = () => cast.post(NAGI);
  const start = () => kume().step === "share" ? { x: LOOK_IN.x, z: LOOK_IN.z, heading: .3 } : START;

  // ---- There and back ----
  function go() { place.here = true; page.save(R.start5(page.record)); }
  // The doctor's words first; what was begun already goes straight on.
  function begin() {
    if (kume()) return go();
    page.tell(talks5.invite, () => page.showSheet(words5.ask, [], [[words5.go, go, ""], [words5.later, null]]));
  }
  function back() {
    return page.cut(async () => {
      place.here = false;
      page.save(page.record);
      cast.post("end");
      page.place(STARTS.end.x, STARTS.end.z, STARTS.end.heading);
      await view.ready();
    });
  }
  function over() {
    page.showSheet(words5.over, [page.paragraph(words5.overNote)], [[words5.back, back, ""]]);
  }

  const does = {
    panda(part, dt) {
      if (!part) { if (age > .5) page.tell(talks5.panda, () => page.save(R.introduced(page.record))); return; }
      // Before the cleft the dots shine out, and a moment later he looks in.
      const within = !page.left && Math.hypot(captain.x - LOOK_IN.x, captain.z - LOOK_IN.z) < LOOK_IN.reach + (seen ? .3 : 0);
      seen = within ? seen + dt : 0;
      if (within) near.hint = hints5.dots;
      if (seen > LOOK_IN.wait && glass) { seen = 0; page.openHand("look", { colonies: R.COLONIES }, () => page.save(R.looked(page.record))); }
    },
    share() {
      if (age > .5 && glass) page.tell(talks5.share, () => page.seenSheet("panda", () => page.save(R.finish5(page.record))));
    },
  };

  return {
    key: "kume", hands, stepOver: R.stepOver5, ready, post, start, begin,
    get here() { return place.here; },
    get label() { return kume() ? words5.resume : words5.invite; },
    task() { const { skip, ...task } = R.taskOf5(kume()); return page.again ? task : { ...task, skip }; },
    get waits() { return kume().step === "panda" && !!kume().part; },
    skip: back,
    enter(fresh) {
      age = seen = 0;
      if (page.again && R.stepOver5(page.record, page.again)) return;
      const { step, part } = kume(), arrives = !open;
      // Another page may have been through all of it since.
      if (step === "done") return over();
      show();
      if (arrives && !fresh) page.curtain(words5.season, words5.heat, start(), async () => { await ready(); await view.ready(); });
      else if (step === "panda" && !part) page.curtain(words5.season, words5.heat, start());
    },
    leave() {
      open = false;
      trip?.abort();
      trip = null;
      rock?.root.removeFromParent();
    },
    // The mark goes out as he looks in, so that nothing lies over the dots.
    target: () => kume().step === "panda" && kume().part && !seen ? spot : null,
    step(dt) {
      age += dt;
      const far = Math.hypot(captain.x - DOTS.x, captain.z - DOTS.z), clear = kume().step === "panda" ? .4 * ease(8.5, 5.5, far) + .6 * ease(3.3, 2.5, far) : 0;
      glimmer += (clear - glimmer) * (1 - Math.exp(-2.5 * dt));
    },
    steps(there, dt) {
      does[kume().step]?.(kume().part, dt);
      return true;
    },
    draw(time, dt) {
      if (!open) return;
      // The page hides the weir and all that lives there; of them only Nagi has come along.
      const { nagi } = cast, watch = glimmer > .5 ? DOTS : captain, to = Math.atan2(watch.x - nagi.x, nagi.z - watch.z);
      const turn = Math.atan2(Math.sin(to - nagi.heading), Math.cos(to - nagi.heading));
      nagi.heading += turn * (1 - Math.exp(-2.4 * dt));
      nagi.node.visible = true;
      nagi.node.position.set(nagi.x, bottom(nagi.x, nagi.z) + .06, nagi.z);
      nagi.node.rotation.set(0, Math.PI - nagi.heading, 0);
      nagi.node.userData.update(dt, { look: -.55 * turn, nod: glimmer > .5 ? .1 : 0 });
      rock.draw(time, glimmer);
      fish?.draw(time, dt);
    },
    subject: () => null,
    get aside() { return 0; },
    get below() { return null; },
    get rock() { return rock; }, get fish() { return fish; }, get glass() { return glass; }, get glimmer() { return glimmer; },
  };
}
