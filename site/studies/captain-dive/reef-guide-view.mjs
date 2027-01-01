// The strip, its opened card, the two round-trip buttons and the notebook.
// All of them draw what reef-guide.mjs decided; none of them decides anything.
import { faces, words } from "./reef-guide.mjs?v=kid75";

const svg = {
  tank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 8h15v9.5a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5Z" fill="var(--cloud)" stroke="var(--text)" stroke-width="1.6"/><path d="M3 7.6h18" stroke="var(--text)" stroke-width="1.6" stroke-linecap="round"/><path d="M8.6 14c1.9-2.3 4.4-2.3 6.3 0-1.9 2.3-4.4 2.3-6.3 0Zm6.3 0 2.1-1.7v3.4Z" fill="var(--coral)" stroke="var(--text)" stroke-width=".8" stroke-linejoin="round"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2" fill="var(--paper)" stroke="var(--text)" stroke-width="1.6"/><path d="M8.6 3.5v17" stroke="var(--coral)" stroke-width="1.7"/><path d="M11 9h5.2M11 12.4h5.2M11 15.8h3.2" stroke="var(--text)" stroke-width="1.5" stroke-linecap="round"/></svg>',
  boat: '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 11h20l-3 6H5Z" fill="var(--butter-edge)" stroke="var(--text)" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 10V2l6 6h-6" fill="var(--paper)" stroke="var(--text)" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  buoy: '<svg viewBox="-9 -11 18 20" aria-hidden="true"><path d="M0 0l-2-9 6 1.5-4.6 2.4" stroke="var(--text)" stroke-width="1.3" fill="var(--coral)"/><circle cy="2" r="5" fill="var(--coral)" stroke="var(--text)" stroke-width="1.3"/></svg>',
  spot: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="7" fill="none" stroke="var(--coral-text)" stroke-width="2"/><circle r="3.2" fill="var(--coral-text)"/></svg>',
  free: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-7 2q3.5-4 7 0t7 0M-7-3q3.5-4 7 0t7 0" fill="none" stroke="var(--text)" stroke-width="2" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" fill="var(--butter)" stroke="var(--text)" stroke-width="1.3"/><path d="M0-6 4.4 4 0 2-4.4 4Z" fill="var(--text)"/></svg>',
};
const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
};
const button = (name, text) => {
  const node = make("button", ["key", name].filter(Boolean).join(" "), text);
  node.type = "button";
  return node;
};
const countText = count => count ? count[0] + "/" + count[1] : "";
export const guideLabel = guide => [guide.line, countText(guide.count)].filter(Boolean).join(" ");

function picture(guide, portrait) {
  const frame = make("span", "guide-ico");
  if (guide.icon === "check") {
    frame.classList.add("check");
    frame.textContent = "✓";
  } else if (guide.icon === "talk") {
    frame.classList.add("face");
    const img = new Image();
    img.alt = "";
    img.src = faces[guide.speaker] + "?v=kid75";
    frame.append(img);
  } else if (guide.icon === "fish" && portrait) {
    const canvas = make("canvas");
    canvas.width = 96;
    canvas.height = 60;
    try { portrait(guide.fish, canvas); } catch { /* An empty frame still reads as a card. */ }
    frame.classList.add("fish");
    frame.append(canvas);
  } else frame.innerHTML = svg[guide.icon] ?? svg.spot;
  return frame;
}
function head(guide, portrait, tag = "div") {
  const row = make(tag, "guide-head");
  row.append(picture(guide, portrait), make("b", "", guide.line));
  if (guide.count) row.append(make("span", "guide-count", countText(guide.count)));
  return row;
}
// Why, what is left and what follows: the same three lines on the card and in the notebook.
function reasons(guide) {
  const rows = [];
  const row = (label, content) => {
    const p = make("p"), value = typeof content === "string" ? make("span", "", content) : content;
    p.append(make("i", "", label), value);
    rows.push(p);
  };
  if (guide.why) row(words.why, guide.why);
  if (guide.memo) rows.push(make("p", "guide-memo", "메모 · " + guide.memo));
  if (guide.left) {
    const chips = make("span", "guide-chips");
    for (const fish of guide.left) {
      chips.append(make("span", fish.got ? "got" : fish.now ? "now" : "", (fish.got ? "✓ " : "") + fish.name));
    }
    row(words.left, chips);
  }
  if (guide.next) row(words.next, guide.next);
  // How to do it, where the page has such a line of its own.
  if (guide.tip) rows.push(make("p", "guide-tip", guide.tip));
  return rows;
}

export function guideView({ host, enableTap = () => {}, portrait, onPress, onCancel }) {
  const root = make("div", "guide"), main = button("sky compact guide-strip"), clear = button("quiet-key compact round guide-clear", "×");
  const say = make("span", "guide-say");
  root.id = "guide";
  root.hidden = true;
  main.id = "guide-main";
  clear.id = "guide-clear";
  clear.hidden = true;
  clear.setAttribute("aria-label", "지우기");
  say.setAttribute("role", "status");
  const dir = make("span", "guide-dir"), meters = make("span");
  dir.setAttribute("aria-hidden", "true");
  dir.innerHTML = svg.arrow;
  dir.append(meters);
  dir.hidden = true;
  const more = make("i", "guide-more");
  more.setAttribute("aria-hidden", "true");
  root.append(main, clear);
  host.append(root, say);
  main.onclick = () => onPress?.();
  clear.onclick = () => onCancel?.();
  enableTap(main);
  enableTap(clear);

  let current = null, shownKey = "", flashUntil = 0, timer, lastTurn = null, lastMeters = null, urged = false;
  function paint(guide, flash) {
    const shown = flash ? { ...guide, line: guide.flash, icon: "check" } : guide;
    root.classList.toggle("talk", shown.icon === "talk");
    root.classList.toggle("flash", !!flash);
    main.replaceChildren(picture(shown, portrait), make("b", "", shown.line));
    if (shown.count) main.append(make("span", "guide-count", countText(shown.count)));
    main.append(dir, more);
    clear.hidden = !!flash || !guide.cancel;
    const label = guideLabel(shown);
    main.setAttribute("aria-label", label);
    // Only a new task is spoken. The arrow and its metres stay silent.
    if (say.textContent !== label) say.textContent = label;
  }
  return {
    root,
    get guide() { return current; },
    // A finished collection shows its tick first, then the task that follows.
    render(guide, announce = true) {
      const key = [guide.id, guide.line, countText(guide.count), guide.icon, guide.cancel].join("|");
      const changed = current && current.id !== guide.id;
      current = guide;
      if (key === shownKey) return;
      shownKey = key;
      clearTimeout(timer);
      if (changed && announce && guide.flash) {
        flashUntil = performance.now() + 2000;
        paint(guide, true);
        // A new task clears this timer, so whatever is current then is still this task.
        timer = setTimeout(() => { flashUntil = 0; paint(current, false); }, 2000);
      } else {
        flashUntil = 0;
        paint(guide, false);
      }
    },
    get flashing() { return performance.now() < flashUntil; },
    // `turn` is the arrow's angle on screen, clockwise from straight up.
    point(turn, distance, urge = false) {
      const off = turn == null || performance.now() < flashUntil;
      if (dir.hidden !== off) dir.hidden = off;
      if (urged !== urge) root.classList.toggle("urge", urged = urge);
      if (off) return;
      if (lastTurn === null || Math.abs(turn - lastTurn) > .04) {
        lastTurn = turn;
        dir.firstElementChild.style.transform = "rotate(" + turn.toFixed(2) + "rad)";
      }
      const value = distance == null ? "" : Math.round(distance) + "m";
      if (value !== lastMeters) meters.textContent = lastMeters = value;
    },
    set hidden(value) { if (root.hidden !== value) root.hidden = value; },
    get hidden() { return root.hidden; },
  };
}

// The opened strip. It is a modal dialog, so Escape and the phone's back key close it.
export function guideCard({ enableTap = () => {}, portrait, onClose }) {
  const dialog = make("dialog");
  dialog.id = "guide-card";
  document.body.append(dialog);
  // The chosen action runs once the card is gone; closing any other way just continues.
  let chosen = null;
  dialog.addEventListener("close", () => {
    const run = chosen;
    chosen = null;
    onClose?.(run);
  });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `actions` are [label, handler, primary, icon]; the last one continues the game.
    show(guide, actions) {
      const row = make("div", "guide-actions");
      for (const [label, action, primary, icon] of actions) {
        const item = button(primary ? "compact" : "sky compact", label);
        if (icon) item.insertAdjacentHTML("afterbegin", svg[icon]);
        item.onclick = () => { chosen = action; dialog.close(); };
        enableTap(item);
        row.append(item);
      }
      const title = head(guide, portrait, "h2");
      title.id = "guide-card-title";
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(title, ...reasons(guide), row);
      if (!dialog.open) dialog.showModal();
      row.lastElementChild.focus({ preventScroll: true });
    },
  };
}

// The same picture and word on the sea's small buttons and on the deck's row.
export function dress(item, kind) {
  item.innerHTML = svg[kind];
  item.append(make("span", "", words[kind]));
  return item;
}
export function toolButton(id, kind) {
  const item = dress(button("round compact guide-tool"), kind);
  item.id = id;
  return item;
}
export function boatButton(id = "guide-boat") {
  const item = button("quiet-key compact guide-boat");
  item.id = id;
  item.innerHTML = svg.boat;
  item.append(words.boat);
  return item;
}

export function seasonNotebook(seasons) {
  const section = make("section", "season-notebook");
  section.append(make("h3", "", "제주의 사계절"));
  const pages = make("div", "season-pages");
  for (const season of seasons) {
    const page = make("figure", "season-page");
    page.dataset.season = season.id;
    const caption = make("figcaption");
    caption.append(make("b", "", season.name));
    if (season.note) caption.append(make("p", "", season.note));
    if (season.photo) {
      const image = make("img");
      image.alt = "";
      image.addEventListener("error", () => {
        if (season.id === "summer") image.src = "home-note-young.webp?v=kid75";
        else image.remove();
      }, { once: true });
      image.src = season.photo;
      page.append(image);
    }
    page.append(caption);
    pages.append(page);
  }
  section.append(pages);
  return section;
}

// One notebook: the task, the animals, the pages each chapter already made, the talks heard so far.
export function guideNote({ enableTap = () => {}, portrait, onClose }) {
  const dialog = make("dialog");
  dialog.id = "guide-note";
  document.body.append(dialog);
  let after = null;
  dialog.addEventListener("close", () => {
    const next = after;
    after = null;
    dialog.replaceChildren();
    onClose?.(next);
  });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `leave(action)` closes the book and runs the action in place of the usual return.
    show({ guide, cards, total, pages = [], seasons = [], talks = [], onCard, onTalk }) {
      const leave = action => { after = action; dialog.close(); };
      const top = make("div", "guide-note-top"), title = make("h2", "", words.note), close = button("quiet-key compact", "닫기");
      title.id = "guide-note-title";
      close.onclick = () => dialog.close();
      enableTap(close);
      top.append(title, close);
      const todo = make("section", "guide-todo");
      todo.append(head(guide, portrait), ...reasons(guide));
      const animals = make("section", "guide-animals"), heading = make("h3", "", words.animals), grid = make("div", "guide-grid");
      heading.append(make("b", "", total));
      for (const card of cards) {
        const cell = button(card.got ? "card got" : "card");
        if (card.got) {
          const canvas = make("canvas");
          canvas.width = 96;
          canvas.height = 60;
          try { portrait?.(card.id, canvas); } catch { /* The name alone still opens the card. */ }
          if (card.photo) {
            const image = make("img", "guide-fish-photo");
            image.src = card.photo;
            image.alt = "";
            cell.append(image);
          } else if (portrait) cell.append(canvas);
          cell.append(make("span", "", card.name));
        } else {
          cell.append(make("b", card.visit ? "season-name" : "", card.visit ? card.name : "?"),
            make("span", "", card.visit || "수집 전"));
          cell.setAttribute("aria-label", card.visit ? card.name + " · " + card.visit : "수집 전");
        }
        cell.onclick = () => leave(() => onCard(card.id));
        enableTap(cell);
        grid.append(cell);
      }
      animals.append(heading, grid);
      const sections = [todo, ...(seasons.length ? [seasonNotebook(seasons)] : []), animals];
      if (pages.length) {
        const book = make("div", "guide-pages");
        book.append(...pages);
        sections.push(book);
      }
      if (talks.length) {
        const past = make("section", "guide-past"), list = make("ul");
        const name = make("h3", "", words.past);
        name.append(make("b", "", String(talks.length)));
        for (const talk of talks) {
          const line = make("li"), play = button("sky compact", words.replay);
          line.append(make("span", "", talk.who + " · " + talk.first));
          play.onclick = () => leave(() => onTalk(talk));
          enableTap(play);
          line.append(play);
          list.append(line);
        }
        past.append(name, list);
        sections.push(past);
      }
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(top, ...sections);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      close.focus({ preventScroll: true });
    },
  };
}

// A second page laid over the paused game. Removing the frame gives its graphics back.
export function pageOver({ enableTap = () => {}, onClose, onMessage }) {
  const dialog = make("dialog");
  dialog.id = "guide-over";
  const close = button("quiet-key compact", "닫기");
  close.onclick = () => dialog.close();
  enableTap(close);
  let frame = null;
  document.body.append(dialog);
  dialog.addEventListener("close", () => {
    frame?.remove();
    frame = null;
    onClose?.();
  });
  addEventListener("message", event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
    onMessage?.(event.data, () => dialog.close());
  });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    show(address, label) {
      frame = make("iframe");
      frame.title = label;
      frame.src = window.captainPractice?.fresh(address) ?? address;
      dialog.setAttribute("aria-label", label);
      dialog.replaceChildren(close, frame);
      dialog.showModal();
      close.focus({ preventScroll: true });
    },
  };
}

// The phone's back key closes whatever lies over the game, and nothing more.
export function backCloses(host = window) {
  let top = null, skip = 0, leaving = 0;
  host.addEventListener("popstate", () => {
    if (skip) { skip--; return; }
    const close = top;
    top = null;
    close?.();
  });
  return {
    opened(close) {
      top = close;
      // One overlay handing over to the next keeps the entry the first one made.
      if (leaving) {
        host.clearTimeout(leaving);
        leaving = 0;
        return;
      }
      if (!host.captainPractice) {
        try { host.history.pushState({ ...host.history.state, guideOver: true }, ""); } catch { top = null; }
      }
    },
    closed() {
      if (!top) return;
      top = null;
      if (!host.history.state?.guideOver) return;
      leaving = host.setTimeout(() => {
        leaving = 0;
        // The player's own back key may have taken the entry already.
        if (!host.history.state?.guideOver) return;
        skip++;
        host.history.back();
      }, 0);
    },
    // Off to another page straight from an overlay. Going back for the overlay's entry would call the
    // new page off, so the page takes that entry's place: the back key then returns to the game.
    go(address) {
      top = null;
      host.clearTimeout(leaving);
      leaving = 0;
      if (host.history.state?.guideOver) host.location.replace(address);
      else host.location.href = address;
    },
  };
}
