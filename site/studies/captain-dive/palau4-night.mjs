// The night at the outer reef. The light goes, the fish of the day slip into the corals, and the big-eyed red ones come out. He goes along the
// edge with the lamp and touches one; its picture is laid beside the three that were taken at noon, and by the corals he finds which place
// this is: who was here by day, and who has come instead.
import { T, reefStage, swimmer } from "./palau2-swim.mjs?v=kid66";
import { reefFish } from "./palau2-fish.mjs?v=kid66";
import { loadLife2 } from "./yaeyama2-life.mjs?v=kid66";
import { ease, placeOf, spot } from "./palau2-land.mjs?v=kid66";
import { NIGHT, PLACES, choose, complete, darkAt, dayOut, lit, newMatch, newNight, show, stepNight, warmAt } from "./palau4-night-rules.mjs?v=kid66";
import { reefWords } from "./palau2-words.mjs?v=kid66";

const words = reefWords.night, START = { ...spot(4.4, -.6), heading: .43 };

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave } = {}) {
  let swim = null, fish = null;
  const release = () => { swim?.close(); fish?.close(); };
  const stage = await reefStage(host, { name: words.name, reduced, audio, onLeave: () => { release(); onLeave?.(); } });
  let day;
  [swim, fish, day] = await Promise.all([swimmer(stage, { start: START, onTap: tap, lit: true }), reefFish(stage.reef, stage.scene, ["soldier", "wrasse"]), loadLife2(["butterfly", "idol"])]);
  const { el, project, reef, scene } = stage, { him, water } = swim, night = newNight(), match = newMatch();

  // ---- The fish of the day at their places, and those of the night ----
  const byDay = PLACES.flatMap((p, k) => {
    const make = () => p.day === "wrasse" ? fish.make("wrasse", { length: 2.3 }) : day(p.day, { length: p.day === "idol" ? 1.15 : 1 });
    return Array.from({ length: p.day === "wrasse" ? 1 : 2 }, (_, i) => {
      const node = fish.enter(make()), stand = { x: p.x + .75 - 1.5 * i, y: p.y + 1.15 - .25 * i, z: p.z + .75 + .35 * i }, gap = { x: p.x + .3 - .5 * i, y: p.y - .1, z: p.z + .05 };
      return { node, k, i, stand, gap, heading: i ? 1.9 : -1.25 };
    });
  });
  const byNight = night.fish.map(f => fish.enter(fish.make("soldier", { length: f.size })));
  function layDay(dt, t) {
    for (const d of byDay) {
      const out = dayOut(t, d.i), k = ease(0, 1, out), turn = ease(1, .8, out);
      d.node.visible = out > .02;
      if (!d.node.visible) continue;
      const into = Math.atan2(d.gap.x - d.stand.x, d.gap.z - d.stand.z);
      fish.put(d.node, { x: d.gap.x + (d.stand.x - d.gap.x) * k + .08 * Math.sin(t * .9 + d.k), y: d.gap.y + (d.stand.y - d.gap.y) * k, z: d.gap.z + (d.stand.z - d.gap.z) * k, heading: d.heading + Math.atan2(Math.sin(into - d.heading), Math.cos(into - d.heading)) * turn }, dt, "swim");
    }
  }
  const layNight = dt => night.fish.forEach((f, i) => { byNight[i].visible = f.out > .02; fish.put(byNight[i], f, dt, { speed: .8 }); });

  // ---- Pictures ----
  const lens = new T.PerspectiveCamera(25, 5 / 3, .1, 90);
  function picture(p) {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 240;
    lens.position.set(p.x + 1, p.y + 7.4, p.z + 7);
    lens.lookAt(p.x + .35, p.y + .25, p.z + .15);
    lens.updateMatrixWorld();
    const mine = [swim.rig.root, swim.shade, ...scene.children.filter(o => o.name === "hand-lantern")].filter(o => o.visible);
    for (const o of mine) o.visible = false;
    stage.still(canvas, lens);
    for (const o of mine) o.visible = true;
    return canvas;
  }
  const copy = canvas => { const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; c.getContext("2d").drawImage(canvas, 0, 0); return c; };

  // ---- The three pictures of the day, always in sight ----
  const foot = el("div", "reef-foot reef-cards", stage.box);
  let noon = [], sheet = null, over = false, sent = false, told = null, until = 0, idle = 0, hid = 0, saidHid = false, pointed = false;
  const tell = (line, long = 3.6) => { told = line; until = stage.time + long; };
  function layCards() {
    foot.replaceChildren(...PLACES.slice(0, noon.length).map((p, i) => {
      const card = document.createElement("figure");
      card.className = "reef-card" + (match.found.includes(p.id) ? " done" : "");
      card.append(copy(noon[i]));
      card.setAttribute("aria-label", words.picture(i + 1));
      return card;
    }));
  }

  // ---- A touch ----
  function tap(x, y) {
    if (sheet || over || night.time < NIGHT.dusk) return;
    const f = stage.pick(x, y, night.fish.filter(f => lit(f, swim.at)), 36);
    stage.pulse(x, y, f ? "new" : "none");
    if (!f) return;
    pointed = true;
    stage.hint(null);
    if (show(match, f) === "again") { tell(words.again, 2.6); return; }
    ask(PLACES[f.k]);
  }
  function ask(p) {
    swim.still = true;
    const { x, z } = swim.at, was = { lamp: reef.shared.lampAt.value.clone(), warm: reef.shared.warm.value };
    reef.lamp(p.x + .6, 1.3, p.z + 1, 5.2, 1);
    const now = picture(p);
    reef.shared.lampAt.value.copy(was.lamp);
    reef.shared.warm.value = was.warm;
    stage.audio.cue("secured");
    sheet = stage.sheet(words.name, "reef-match");
    const { page } = sheet, title = el("h2", "", page), shown = el("figure", "reef-print", page), days = el("div", "reef-days", page), line = el("p", "", page);
    title.textContent = words.which;
    shown.append(now);
    line.setAttribute("role", "status");
    // Always all three of them: were the found ones gone, the last question would have but one answer.
    PLACES.forEach((q, i) => {
      const key = el("button", "key card reef-day", days);
      key.type = "button";
      key.setAttribute("aria-label", words.picture(i + 1));
      key.append(copy(noon[i]));
      key.addEventListener("click", () => {
        if (match.shown !== p.id) return;
        if (!choose(match, q.id)) {
          line.textContent = match.found.includes(q.id) ? words.other : words.wrong;
          key.classList.remove("no");
          void key.offsetWidth;
          key.classList.add("no");
          stage.audio.tone(230, 200, .16, .06);
          return;
        }
        right(p, page, noon[i], now);
      });
    });
  }
  // The two pictures side by side: who was here, and who has come.
  function right(p, page, before, now) {
    stage.audio.tone(523, 526, .3, .1);
    stage.audio.tone(659, 662, .4, .09, .14);
    const title = document.createElement("h2"), pair = document.createElement("div"), keys = document.createElement("div"), key = document.createElement("button");
    title.textContent = words.right;
    pair.className = "reef-pair reef-both";
    keys.className = "reef-keys";
    for (const [when, who, canvas] of [[words.day, words.went[p.day], before], [words.night, words.came, now]]) {
      const side = document.createElement("div"), name = document.createElement("span"), what = document.createElement("small");
      name.textContent = when;
      what.textContent = who;
      side.append(name, copy(canvas), what);
      pair.append(side);
    }
    key.type = "button";
    key.className = "key";
    key.textContent = complete(match) ? words.keep : words.more;
    key.addEventListener("click", () => {
      if (sent) return;
      if (complete(match)) { sent = over = true; onDone?.({ met: match.found.slice() }); return; }
      sheet.remove();
      sheet = null;
      swim.still = false;
      idle = 0;
    });
    keys.append(key);
    page.replaceChildren(title, pair, keys);
    layCards();
  }

  // ---- One frame ----
  const see = (dt, now) => { const out = placeOf(swim.at.x, swim.at.z).out; stage.gaze(swim.at.x + 1.6 * ease(2.4, -1, out), swim.at.z - 2.2, dt, now); };
  // The three pictures are taken in the light of noon before the evening begins, one in each of the first frames.
  reef.light(0);
  layDay(.016, 0);
  layNight(.016);
  see(0, true);
  stage.play({
    ...swim.touch,
    frame(dt, time) {
      if (noon.length < PLACES.length) { reef.draw(3, him, 0); noon.push(picture(PLACES[noon.length])); layCards(); }
      const go = sheet || over ? 0 : dt, t = night.time;
      if (go) { swim.step(go); stepNight(night, go, water); }
      const dark = darkAt(t), warm = warmAt(t), close = night.fish.filter(f => lit(f, swim.at) && !match.found.includes(f.place));
      reef.light(dark, 0, .5 * ease(0, .5, dark) * ease(1, .5, dark));
      layDay(dt, t);
      layNight(dt);
      see(dt);
      swim.draw(dt, time, warm);
      if (go && t > NIGHT.dusk) {
        idle = close.length ? 0 : idle + go;
        if (idle > 26) { idle = -20; tell(words.along, 5); }
        const away = night.fish.some(f => f.hide > .2 && Math.hypot(f.stand.x - him.x, f.stand.z - him.z) < NIGHT.near);
        hid = away ? hid + go : hid;
        if (!saidHid && hid > 9) { saidHid = true; tell(words.churned, 5); }
        if (!pointed && !again && close.length) {
          pointed = true;
          const at = () => { const f = night.fish.find(f => lit(f, swim.at) && !match.found.includes(f.place)); return f && !sheet ? project(f.x, f.y, f.z) : null; };
          stage.hint(at, at, true);
          tell(words.touch, 5);
        }
      }
      stage.say(told && time < until ? told : words.task);
    },
    close: release,
  });
  return {
    close() { stage.close(); },
    get state() { return { me: project(swim.at.x, .1, swim.at.z), time: night.time, found: match.found.slice(), shown: match.shown, sheet: !!sheet, level: water.level, him: { x: him.x, z: him.z, ...placeOf(him.x, him.z) }, info: stage.renderer.info.render,
      fish: night.fish.map(f => ({ place: f.place, out: f.out, lit: lit(f, swim.at), ...project(f.x, f.y, f.z) })) }; },
  };
}
