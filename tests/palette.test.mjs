// One set of colours: the game's own screens name a role from palette.css and write no colour of their own.
// A new colour belongs in palette.css (screens) or palette.mjs (the sea) under the name of what it is for.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../site/studies/captain-dive");
const read = name => fs.readFileSync(path.join(game, name), "utf8");

// The stylesheets the game itself loads. The older pages (journey, grandpa, index, harbor-try) keep their own.
const sheets = ["yaeyama.css", "palau.css", "palau-light.css", "button.css", "reef.css", "reef-guide.css", "reef-talk.css", "reef-today.css", "reef-keep.css", "reef-compare.css",
  "reef-restore.css", "reef-guard.css", "jeju.css", "jeju-visit.css", "tank.css", "far.css", "far-tank.css",
  "forest.css", "forest-note.css", "urchin.css", "mariana.css", "sea-pick.css", "ningaloo.css", "ningaloo-film.css", "ningaloo-frame.css", "ningaloo3-calendar.css", "ningaloo1-slow.css", "ningaloo-shore.css", "mariana-frame.css", "mariana-window.css"];
const pages = ["reef.html", "tank.html", "jeju.html", "far.html", "forest.html", "urchin.html", "yaeyama.html", "palau.html", "palau-lake.html", "palau-light.html", "mariana.html", "ningaloo.html", "ningaloo-film.html", "ningaloo-swim.html", "ningaloo3-calendar.html", "ningaloo-shore.html", "mariana-window.html"];

// What may stand outside the palette, and why.
const allowed = [
  { file: "reef.css", colour: "#000", why: "the shape of a mask (the ring of the follow meter); it is never seen as a colour" },
  { file: "reef.css", colour: "black", why: "the shape of a mask (the cover picture's soft edges); it is never seen as a colour" },
  { file: "reef-restore.css", colour: "black", why: "the shape of a mask (a story scene's soft sides on wide screens); it is never seen as a colour" },
  { file: "far.css", colour: "black", why: "the shape of a mask (the harbour picture's soft sides on wide screens); it is never seen as a colour" },
];

const palette = read("palette.css");
const roles = new Map([...palette.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(found => [found[1], found[2].trim()]));
const values = new Set([...palette.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(found => found[0].toLowerCase()));
const strip = css => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)/g, "url()");
const literal = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|color-mix|color)\(|\b(?:white|black|silver|gray|grey|red|orange|yellow|green|blue|navy|teal|gold|pink|brown|purple|aqua|ivory|beige)\b(?!-)/gi;
// A colour function that only reads a role is not a colour of its own.
const colours = css => [...strip(css).matchAll(literal)].map(found => found[0].toLowerCase());

test("the game's stylesheets write no colour of their own", () => {
  const strays = [];
  for (const file of sheets) {
    for (const colour of colours(read(file))) {
      if (!allowed.some(item => item.file === file && item.colour === colour)) strays.push(`${file}: ${colour}`);
    }
  }
  assert.deepEqual(strays, [], "name a role in palette.css instead, or add the exception with its reason");
});

test("every exception is still needed", () => {
  for (const item of allowed) assert.ok(colours(read(item.file)).includes(item.colour), `${item.file} no longer holds ${item.colour}`);
});

test("the old names of the navy screens are gone, and every role that is read exists", () => {
  for (const file of sheets) {
    const css = strip(read(file));
    assert.doesNotMatch(css, /var\(--(?:ink|navy|sun|foam)\b/, file);
    assert.doesNotMatch(css, /^\s*--(?:paper|text|line|butter|cloud|coral|mint|veil|lift|sky|water|sand|cast|halo|shine)[\w-]*\s*:/m, `${file} gives a palette role a value of its own`);
  }
  const named = /var\(--((?:paper|text|line|butter|cloud|coral|mint|veil|lift|sky|water|sand|cast|halo|shine)[\w-]*)\)/g;
  const texts = [...sheets, ...pages, "reef-chart.mjs", "reef-guide-view.mjs", "jeju.mjs", "jeju-visit.mjs", "forest-view.mjs", "far-hull-view.mjs",
    "far-turtle-view.mjs", "reef-guard.mjs", "reef-compare.mjs", "reef-restore-jobs.mjs", "reef-restore-work.mjs"];
  for (const file of texts) for (const found of read(file).matchAll(named)) assert.ok(roles.has("--" + found[1]), `${file} reads --${found[1]}, which palette.css does not name`);
});

test("each page calls the palette before its other stylesheets and its own styles", () => {
  for (const page of pages) {
    const html = read(page);
    const at = html.indexOf('href="palette.css?v=');
    assert.ok(at > 0, `${page} does not load palette.css`);
    const first = html.search(/<link rel="stylesheet"|<style>/);
    assert.equal(html.indexOf("<link", first), html.lastIndexOf("<link", at), `${page} loads another stylesheet before palette.css`);
  }
});

test("colours written into a page, its drawings and the home-screen card are the palette's own values", () => {
  for (const page of pages) {
    const html = read(page);
    const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
    assert.deepEqual(colours(style), [], `${page}: its own styles write a colour`);
    const drawn = [...html.matchAll(/(?:fill|stroke|stop-color)="(#[0-9a-f]{3,8})"/gi)].map(found => found[1]);
    assert.deepEqual(drawn, [], `${page}: a drawing writes a colour`);
    const theme = html.match(/<meta name="theme-color" content="([^"]+)"/)?.[1];
    assert.ok(values.has(theme?.toLowerCase()), `${page}: theme-color ${theme} is not a palette value`);
  }
  // A drawing used as a background picture cannot read a name, so it writes the palette's values themselves.
  for (const colour of colours(read("reef-stick.svg"))) assert.ok(values.has(colour), `reef-stick.svg: ${colour} is not a palette value`);
  const card = JSON.parse(read("manifest.webmanifest"));
  for (const key of ["theme_color", "background_color"]) assert.ok(values.has(card[key].toLowerCase()), `manifest ${key} ${card[key]} is not a palette value`);
});

test("writing on its ground keeps the contrast the screens are built on", () => {
  const hex = name => roles.get(name).slice(0, 7);
  const light = colour => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const ratio = (a, b) => { const [hi, lo] = [light(hex(a)), light(hex(b))].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
  // [writing, ground]: the pairs the screens use for body and button writing.
  const pairs = [["--text", "--paper"], ["--text", "--paper-deep"], ["--text", "--butter"], ["--text", "--cloud"], ["--text", "--mint"],
    ["--text-soft", "--paper"], ["--coral-text", "--paper"], ["--paper", "--coral-text"], ["--mint-text", "--paper"], ["--mint-text", "--mint"]];
  for (const [writing, ground] of pairs) assert.ok(ratio(writing, ground) >= 4.5, `${writing} on ${ground}: ${ratio(writing, ground).toFixed(2)}`);
});

test("the sea's colours named for the screens are the sea's own values", async () => {
  const { paint } = await import("../site/studies/captain-dive/palette.mjs");
  const role = name => palette.match(new RegExp(`--${name}:\\s*(#[0-9a-f]+)`))?.[1];
  for (const [name, value] of [["sky", paint.sky], ["water", paint.surface], ["water-deep", paint.deep], ["sand", paint.sand], ["leaf", paint.kelp[0]]])
    assert.equal(role(name), value, `--${name} in palette.css and its colour in palette.mjs have drifted apart`);
});
