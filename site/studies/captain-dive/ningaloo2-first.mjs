// The first meeting with the whale shark: looking round a body too big for one look. No list and no arrow; the small pictures at the foot of the screen come only once a thing has been seen.
//   open(host, { pattern = VISITOR, reduced, again, audio, onDone, onLeave, onMoment }) -> { close(), state }
//   onDone({ seen: [ids], brightened, partings }). Moments: "drop" before he may swim, "onward" once it has gone ahead, with the result as its second value.
import { swimStage, smooth, toward } from "./ningaloo-swim.mjs?v=kid71";
import { newOuting, drop, stepOuting, steer, boatSide } from "./ningaloo-outing.mjs?v=kid71";
import { iconOf } from "./ningaloo-icons.mjs?v=kid71";
import { VISITOR } from "./ningaloo-cast.mjs?v=kid71";
import { words } from "./ningaloo-words.mjs?v=kid71";

export async function open(host, { pattern = VISITOR, reduced = false, again = false, audio, onDone, onLeave, onMoment } = {}) {
  const says = words.first, stage = await swimStage(host, { name: says.name, reduced, audio, pattern, onLeave }), { look, him, say, once, sound } = stage;
  const outing = stage.meeting = newOuting(), seen = stage.el("ul", "shark-seen");
  seen.setAttribute("aria-label", says.kept);
  const token = id => { const li = document.createElement("li"); li.dataset.id = id; li.setAttribute("aria-label", says.names[id]); li.innerHTML = iconOf(id, pattern, outing.first || 1); return li; };
  let shone = -9;
  function begin() { stage.placeAt(0, 0); stage.shark = drop(outing, him); }
  const on = {
    "seen": id => { sound.chime(outing.seen.length - 1); say(says.seen[id]); seen.append(token(id)); },
    // The first time it lights up he is told what the band says; what it is to the whale shark comes after that.
    "bright": () => { if (once("band", words.band, 4)) shone = stage.time; },
    "blocked": () => once("blocked", words.blocked),
    "ask": id => say(says[{ tail: "lookTail", other: "lookOther", head: "lookHead" }[id]], 5),
    "lost": stage.behind,
    "boat": () => stage.byBoat(boatSide(outing)),
    "gone": () => stage.nextMorning(begin, outing.seen.length ? words.kept : ""),
    "onward": () => say(says.onward, 5),
    "over": async () => {
      const result = { seen: [...outing.seen], brightened: outing.brightened, partings: outing.left };
      await onMoment?.("onward", result);
      if (!stage.closed) onDone?.(result);
    },
  };
  begin();
  stage.play({
    steer: raw => steer(outing, stage.shark, raw),
    step(dt, covered) {
      const events = stepOuting(outing, stage.shark, him, covered && !stage.boating ? 0 : dt);
      if (covered) return;
      for (const event of events) { const [name, id] = event.split(":"); on[name]?.(id); }
      if (stage.shark.trouble > .5 && stage.shark.mode !== "leave" && !stage.shark.blocked && stage.time > shone + 4) once("close", words.close);
    },
    draw(dt) {
      const { wake, at } = outing, { shark, time } = stage, k = toward(3, dt), first = outing.first || at?.side || 1;
      const spots = { [first]: wake.spots, [-first]: wake.other };
      // A figure not yet seen glimmers now and then, on both sides at first and then on the one that is left.
      const hint = side => outing.seen.includes(outing.first ? side === outing.first ? "spots" : "other" : "") ? 0 : .34 * Math.max(0, Math.sin(time * .8 + side)) ** 10;
      look.glow[0] = Math.max(smooth(spots[-1] ?? 0), hint(-1));
      look.glow[1] = Math.max(smooth(spots[1] ?? 0), hint(1));
      look.gill = smooth(wake.gill);
      look.scar += (smooth(wake.scar) - look.scar) * k;
      look.eye = Math.max(smooth(wake.eye), .4); // it always knows a little where he is
      look.fish = smooth(wake.fish);
      // The flank that is being looked at turns up to the light.
      look.flank += ((shark.mode === "cruise" ? -(at?.side ?? 1) * smooth(Math.max(wake.spots, wake.other, wake.gill)) : 0) - look.flank) * toward(1.8, dt);
    },
  });
  (async () => {
    await onMoment?.("drop");
    if (stage.closed) return;
    stage.covered = false;
    if (!again) stage.wait(500).then(() => { if (!stage.closed) once("start", says.start, 5); });
  })();
  return { close: stage.close, stage, get state() { return { scene: "first", mode: stage.shark.mode, seen: [...outing.seen], brightened: outing.brightened, partings: outing.left, boats: outing.losses, time: stage.time, covered: stage.covered, done: outing.done }; } };
}
