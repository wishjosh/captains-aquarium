// Counting at the outer reef, at noon. He swims over the edge with a short stroke and a long glide; great wrasses go slowly to and fro behind
// a dense school of red snappers. A touch counts one, and a faint mark stays on it. He says himself when he has them all, and lays his
// number beside the fisherman's. `whole`: the challenge, all of them without once breaking up the school.
import { reefStage, swimmer } from "./palau2-swim.mjs?v=kid75";
import { reefFish } from "./palau2-fish.mjs?v=kid75";
import { START, ease, placeOf } from "./palau2-land.mjs?v=kid75";
import { COUNT, SCHOOL, clear, compare, free, mark, newCount, newSchool, newWrasses, open as openTo, stepSchool, stepWrasses } from "./palau2-rules.mjs?v=kid75";
import { reefWords } from "./palau2-words.mjs?v=kid75";

const words = reefWords.count;
export const wrasseIcon = `<svg viewBox="0 0 46 28" aria-hidden="true"><path d="M43 15c-1 5-8 9-17 9-7 0-12-2-16-6l-7 5c-1-3-1-5 1-8-2-3-2-6-1-8l7 5c3-3 7-5 12-6 1-3 4-5 9-5 6 0 8 4 9 8 2 2 3 4 3 6z" fill="var(--sea-soft, #4fa79c)"/><path d="M22 6c1-3 4-5 9-5 6 0 8 4 9 8-6-3-12-4-18-3z" fill="#2f8f8a"/><circle cx="34" cy="13" r="2.8" fill="#fff"/><circle cx="34.7" cy="13" r="1.5" fill="#20303a"/><path d="M42 17c-2 1-4 1-6 0" fill="none" stroke="#ffd98a" stroke-width="2" stroke-linecap="round"/></svg>`;

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, whole = false, fisher = COUNT.fisher } = {}) {
  const stage = await reefStage(host, { name: words.name, reduced, audio, onLeave: () => { life.close(); onLeave?.(); } });
  const life = { close() { fish?.close(); swim?.close(); } };
  let fish = null, swim = null;
  [swim, fish] = await Promise.all([swimmer(stage, { start: START, onTap: tap }), reefFish(stage.reef, stage.scene)]);
  const { el, project, reef } = stage, { him, water } = swim;
  const school = newSchool(), list = newWrasses(), drawSchool = fish.school(school), drawWrasses = fish.wrasses(list);
  let count = newCount(), told = null, until = 0, over = false, sheet = null, churned = 0, saidChurned = false, asked = 0, fresh = false, sent = false, since = 0, shown = false, visited = START.s ?? 1.4, scattered = 0;

  // ---- The number so far, and the key that ends it ----
  const foot = el("div", "reef-foot", stage.box), tally = el("div", "reef-tally", foot), end = el("button", "key compact", foot);
  tally.innerHTML = wrasseIcon + "<span>0</span>";
  tally.setAttribute("role", "status");
  end.type = "button";
  end.textContent = words.end;
  end.hidden = true;
  end.addEventListener("click", () => finish());
  function number() {
    const n = count.marked.size;
    tally.lastElementChild.textContent = n;
    tally.setAttribute("aria-label", words.tally(n));
    tally.classList.remove("up");
    if (n) { void tally.offsetWidth; tally.classList.add("up"); }
    end.hidden = !n || whole;
  }
  const task = whole ? words.whole : words.task;
  const tell = (line, long = 3.4) => { told = line; until = stage.time + long; };
  number();

  // ---- A touch ----
  const under = (x, y) => stage.pick(x, y, list.filter(w => { w.last = w.counted ? 12 : 0; return openTo(w) && free(w, school.fish) > .15; }), COUNT.tap);
  function tap(x, y) {
    if (sheet || over) return;
    const w = under(x, y), what = mark(count, w, swim.at);
    stage.pulse(x, y, what);
    if (what === "new") {
      number();
      since = 0;
      const n = count.marked.size;
      stage.audio.tone(392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)] / 12), 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)] / 12) * 1.01, .3, .12);
      if (n === 1) tell(words.marked);
      if (whole && n === list.length) { over = true; stage.after = .9; }
    } else if (what === "again") stage.audio.tone(330, 320, .12, .05);
    else if (what === "far") tell(words.far, 2.6);
    else if (count.misses === 3) { tell(words.which, 4.5); point(); }
  }
  // The finger shows on the nearest wrasse that lies open.
  function point() {
    const to = () => { const w = list.filter(w => !w.counted && openTo(w) && clear(w, swim.at) > .5 && free(w, school.fish) > .5).sort((a, b) => Math.hypot(a.x - him.x, a.z - him.z) - Math.hypot(b.x - him.x, b.z - him.z))[0]; return w && !count.marked.size ? project(w.x, w.y, w.z) : null; };
    stage.hint(to, to, true);
  }

  // ---- The two numbers side by side ----
  function finish() {
    if (sheet || over) return;
    const own = count.marked.size, what = whole ? "whole" : compare(own, fisher);
    swim.still = true;
    asked++;
    stage.hint(null);
    sheet = stage.sheet(words.name);
    const { page } = sheet, title = el("h2", "", page), pair = el("div", "reef-pair", page), keys = el("div", "reef-keys", page);
    title.textContent = what === "whole" ? words.unbroken : what === "same" ? words.same : words.other;
    for (const [label, n] of [[words.own, own], [words.fisher, fisher]]) {
      const side = el("div", "", pair), name = el("span", "", side), marks = el("div", "reef-marks", side), b = el("b", "", side);
      name.textContent = label;
      marks.innerHTML = wrasseIcon.repeat(n);
      b.textContent = n;
    }
    const key = (label, quiet, run) => { const k = el("button", "key" + (quiet ? " quiet-key" : ""), keys); k.type = "button"; k.textContent = label; k.addEventListener("click", run); return k; };
    if (what === "other") {
      key(words.more, false, () => { shut(); where(); });
      key(words.write, true, write);
    } else key(words.note, false, write);
    stage.audio.noise(.12, .06, 2600);
  }
  function shut() { sheet?.remove(); sheet = null; swim.still = false; }
  // Looking once more, or for long in vain, he is told no more than on which side he has not been.
  function where() {
    const left = list.filter(w => !w.counted).map(w => w.way.reduce((sum, p) => sum + p[0], 0) / w.way.length);
    if (!left.length) return;
    if (left.some(s => s > 23) && visited < 23) tell(words.along, 5);
    else if (left.some(s => Math.abs(s - SCHOOL.s) < 7)) tell(words.behind, 5);
    else tell(left[0] > placeOf(him.x, him.z).s ? words.along : words.start, 5);
  }
  function write() {
    if (sent) return;
    sent = true;
    const result = { counted: count.marked.size, scattered };
    if (whole) result.whole = true;
    onDone?.(result);
  }

  // ---- One frame ----
  // Over the flat the picture leans toward the deep, where there is something to see.
  const see = (dt, now) => { const out = placeOf(swim.at.x, swim.at.z).out; stage.gaze(swim.at.x + 2.3 * ease(2.6, -1, out) - .5 * ease(3.5, 6, out), swim.at.z - 2.2, dt, now); };
  see(0, true);
  stage.play({
    ...swim.touch,
    frame(dt, time) {
      const go = sheet ? 0 : dt;
      if (go) {
        swim.step(go);
        if (stepSchool(school, go, water)) { scattered++; rush(); if (whole) { fresh = true; tell(words.afresh, 5); } }
        stepWrasses(list, go, water, school.broken);
        visited = Math.max(visited, placeOf(him.x, him.z).s);
        // No new one for a long while: he is told on which side he has not been, and no more.
        if ((since += go) > 25) { since = 0; where(); }
        // In the challenge the count begins afresh once they are together again.
        if (fresh && !school.broken) { fresh = false; scattered = 0; count = newCount(); for (const w of list) w.counted = false; since = 0; number(); }
        // One hint, after a long churning.
        churned = school.broken ? churned + go : churned;
        if (!saidChurned && churned > 16) { saidChurned = true; tell(words.churned, 5); }
        // The first touch is shown once a wrasse lies open near him.
        if (!shown && !again && time > 2.5) { shown = true; point(); }
        if (over && (stage.after -= go) < 0) { over = false; finish(); }
      }
      stage.say(told && time < until ? told : task);
      see(dt);
      drawSchool(go);
      drawWrasses(go, swim.at);
      swim.draw(dt, time);
    },
    close: life.close,
  });
  function rush() { stage.audio.noise(.5, .2, 1500); stage.audio.noise(.8, .1, 700); }
  return {
    close() { stage.close(); },
    get state() { return { counted: count.marked.size, scattered, share: school.share, broken: school.broken, level: water.level, whole, asked, sheet: !!sheet, him: { x: him.x, z: him.z, ...placeOf(him.x, him.z) }, info: stage.renderer.info.render, project,
      wrasses: list.map(w => ({ id: w.id, counted: w.counted, open: openTo(w), free: free(w, school.fish), clear: clear(w, swim.at), ...project(w.x, w.y, w.z) })) }; },
  };
}
