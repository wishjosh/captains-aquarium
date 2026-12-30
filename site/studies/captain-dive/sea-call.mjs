// The line in the corner of a later sea. What someone says belongs to its moment and goes by with it. A notice is about the record or the notebook:
// it waits while something lies over it, and is there again till it could be read in one go.
/** `covered()`: a talk, a sheet, the notebook or the curtain lies over the line. `free()`: nothing keeps a notice from coming now. */
export function seaCall(box, covered, free = () => true) {
  const waiting = [];
  let now = null;
  function show(one) {
    now = one ?? null;
    box.hidden = !now;
    if (!now) return;
    box.replaceChildren();
    if (now.who) { const name = document.createElement("b"); name.textContent = now.who; box.append(name); }
    box.append(now.text);
  }
  const turn = () => show(waiting.length && free() ? waiting.shift() : null), again = () => { if (now?.stays) waiting.unshift({ ...now, left: now.seconds }); };
  return {
    say(who, text, seconds = 6) { again(); show({ who, text, left: seconds }); },
    notice(text, seconds = 6) { waiting.push({ text, seconds, left: seconds, stays: true }); if (!now) turn(); },
    /** A talk begins: what was said is over, and a notice comes back after it. */
    hush() { again(); show(null); },
    step(dt) {
      if (!now) { if (waiting.length) turn(); return; }
      if (now.stays && covered()) {
        // Seen for most of its time already, it need not come back.
        if (now.left > now.seconds / 3) now.left = now.seconds; else turn();
      } else if ((now.left -= dt) <= 0) turn();
    },
  };
}
