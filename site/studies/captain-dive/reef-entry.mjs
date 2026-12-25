// Enter through the cover on a normal visit. A direct return from the
// aquarium and the comparison links keep their existing shortcuts.
export function entryPlan(url, referrer) {
  const { searchParams: query } = new URL(url);
  const comparison = query.has("who") || query.has("study");
  const from = referrer && new URL(referrer);
  const back = from && ["tank.html", "far.html", "jeju.html", "forest.html"].some(page => {
    const { origin, pathname } = new URL(page, url);
    return from.origin === origin && from.pathname === pathname;
  });
  return {
    cover: !comparison && !back && !query.has("target"),
    info: comparison,
  };
}

// The comparison decks may already show the instructions. Keep their first view.
export function bindIntroReview({ button, info, title, tank, onChange }) {
  if (tank.hidden) return;
  button.hidden = false;
  function sync() {
    button.textContent = info.hidden ? "설명 다시 보기" : "설명 닫기";
    button.setAttribute("aria-expanded", String(!info.hidden));
  }
  sync();
  button.onclick = () => {
    info.hidden = !info.hidden;
    title.hidden = true;
    info.classList.add("review");
    sync();
    onChange();
  };
}

// Interpolate the approved phone crops in the 854 × 1842 artwork.
// Limit the crop on tablets and extra tall phones so the dome stays whole.
export function entryLayout(width, height) {
  const wide = width > height;
  const w = Math.min(width, height / 1.775);
  const ratio = height / w;
  const t = Math.min(1, (ratio - 1.775) / (844 / 390 - 1.775));
  const scale = w / (770 - 6 * t);
  const x = (wide ? width * .26 : width / 2) - (426 - t) * scale;
  const y = -Math.max(0, Math.min(208 - 104 * t, 1842 - height / scale)) * scale;
  const mark = w * (.85 + t * (338 / 390 - .85));
  const top = w * (21/320 + t * (47/390 - 21/320));
  const hat = y + 510 * scale;
  return { width: 854 * scale, x, y, mark: Math.min(mark, (hat-top-11)*1053/345), top, hat };
}
