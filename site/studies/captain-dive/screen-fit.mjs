// Some phones report a page taller than what they show: opened from the home screen, or with the
// address bar at the bottom. Every full-height screen uses --tall, the smallest height reported.
// Loaded as a plain script in the head, before the page is first drawn. No imports here.
(() => {
  const root = document.documentElement;
  let tall = 0;
  function measure() {
    const seen = window.visualViewport;
    const heights = [innerHeight, window.outerHeight, screen.height];
    // An enlarged page shows a part of itself: that is not a shorter screen.
    if (seen && Math.abs(seen.scale - 1) < .01) heights.push(seen.height);
    return Math.floor(Math.min(...heights.filter(n => n > 0)));
  }
  function fit() {
    // The keyboard covers the page for a moment. The page keeps its height meanwhile.
    if (document.activeElement?.matches?.("input:not([type=checkbox], [type=radio], [type=range]), textarea")) return;
    const now = measure();
    if (!now || now === tall) return;
    const first = !tall;
    tall = now;
    root.style.setProperty("--tall", tall + "px");
    if (!first) dispatchEvent(new Event("resize"));
  }
  fit();
  addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
  for (const name of ["pageshow", "orientationchange", "load"]) addEventListener(name, () => { fit(); setTimeout(fit, 350); setTimeout(fit, 1500); });
  for (const name of ["visibilitychange", "fullscreenchange", "focusout"]) document.addEventListener(name, () => setTimeout(fit, 120));
})();
