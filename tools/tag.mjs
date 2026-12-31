// The game's cache tag (?v=kidNN): one tool to move it, and one check that it is whole.
//   node tools/tag.mjs kid46     every ?v=kidNN in site/ and tests/ becomes ?v=kid46; no other byte moves
//   node tools/tag.mjs --check   fails when two tags are mixed, or when the game loads a file without the
//                                tag that is new or has changed since it was last looked at
//   node tools/tag.mjs --pin     accepts the files the game loads without the tag today, as they are today
// A phone keeps a file for as long as its address stays the same. A file loaded as "x.mjs?v=kidNN" gets a
// new address with every tag; one loaded bare or with an older mark ("?v=1", "?v=deck1") does not, so a
// phone may go on using its old copy. Those files are listed in tag-pins.json with what they hold, and the
// check fails as soon as one of them changes: give it the game's tag then, or pin it again on purpose.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, "..");
export const pinFile = path.join(here, "tag-pins.json");
const folders = ["site", "tests"];
const text = /\.(?:mjs|cjs|js|html|css|json|webmanifest|txt|md|svg)$/iu;
const mark = /\?v=kid\d+/gu;
// The pages of the game itself. The older studies beside them keep their own marks.
const game = "site/studies/captain-dive";
export const pages = ["reef.html", "tank.html", "jeju.html", "far.html", "forest.html", "care.html", "homecoming.html", "urchin.html", "yaeyama.html", "palau.html", "palau-lake.html", "palau-light.html", "mariana.html", "ningaloo.html", "ningaloo-film.html", "ningaloo-swim.html", "ningaloo3-calendar.html", "ningaloo-shore.html", "check.html", "check-life.html", "mariana-window.html"];

const slash = name => name.split(path.sep).join("/");
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (text.test(entry.name)) out.push(full);
  }
  return out;
}
// Bytes in, bytes out: one letter for each byte, so that nothing but the tag can change.
const read = file => fs.readFileSync(file).toString("latin1");
const lineOf = (body, index) => body.slice(0, index).split("\n").length;
export const textFiles = (base = root) => folders.flatMap(name => walk(path.join(base, name))).sort();

// Every game tag in the two folders: [{ file, line, tag }].
export function tags(base = root) {
  const found = [];
  for (const file of textFiles(base)) {
    const body = read(file);
    for (const hit of body.matchAll(mark)) found.push({ file: slash(path.relative(base, file)), line: lineOf(body, hit.index), tag: hit[0].slice(3) });
  }
  return found;
}
// Returns the files that changed.
export function retag(next, base = root) {
  if (!/^kid\d+$/u.test(next)) throw new Error(`"${next}" is not a game tag (kid46).`);
  const changed = [];
  for (const file of textFiles(base)) {
    const body = read(file), moved = body.replace(mark, "?v=" + next);
    if (moved === body) continue;
    fs.writeFileSync(file, Buffer.from(moved, "latin1"));
    changed.push(slash(path.relative(base, file)));
  }
  return changed;
}

// ---- What the game loads ----
const loaders = [
  /\bfrom\s*(["'])([^"'\n]+?)\1/gu,
  /\bimport\s*\(?\s*(["'`])([^"'`\n]+?)\1/gu,
  /\b(?:href|src)\s*[:=]\s*(["'`])([^"'`\n]+?)\1/gu,
  /@import\s+(?:url\(\s*)?(["']?)([^"')\s]+)\1/gu,
];
const code = /\.(?:mjs|js|css)$/u;
// Every script and style sheet the game's pages load, followed from file to file:
// [{ from, line, file, query }], with paths from the repository's root.
export function loads(base = root) {
  const home = path.join(base, game), seen = new Set(), queue = pages.map(name => path.join(home, name)), found = [];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    const body = read(file);
    for (const pattern of loaders) for (const hit of body.matchAll(pattern)) {
      const [address, query = ""] = hit[2].split("#")[0].split(/(?=\?)/u);
      if (!code.test(address) || /^[a-z]+:/iu.test(address) || address.includes("${")) continue;
      // A script names a style sheet as the page sees it.
      const target = [path.resolve(path.dirname(file), address), path.resolve(home, address)].find(fs.existsSync);
      if (!target) continue;
      found.push({ from: slash(path.relative(base, file)), line: lineOf(body, hit.index), file: slash(path.relative(base, target)), query });
      queue.push(target);
    }
  }
  return found;
}
// What a file holds, apart from the game tag written inside it: a new tag alone is not a change.
const digest = file => crypto.createHash("sha256").update(read(file).replace(mark, "?v=kid"), "latin1").digest("hex");
export const readPins = () => fs.existsSync(pinFile) ? JSON.parse(fs.readFileSync(pinFile, "utf8")) : {};

// mixed: tags other than the one most used. loose: files the game loads without that tag which are not
// pinned, or have changed since. twice: files the game loads under more than one address.
export function check(base = root, pins = readPins()) {
  const all = tags(base), count = new Map();
  for (const { tag } of all) count.set(tag, (count.get(tag) ?? 0) + 1);
  const tag = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const mixed = all.filter(item => item.tag !== tag);
  const byFile = new Map();
  for (const load of loads(base)) byFile.set(load.file, [...byFile.get(load.file) ?? [], load]);
  const loose = [], twice = [], bare = {};
  for (const [file, list] of [...byFile].sort()) {
    const untagged = list.filter(load => load.query !== "?v=" + tag);
    const addresses = [...new Set(list.map(load => load.query))];
    if (addresses.length > 1) twice.push({ file, addresses, loads: list });
    if (!untagged.length) continue;
    bare[file] = digest(path.join(base, file));
    if (pins[file] !== bare[file]) loose.push({ file, why: pins[file] ? "changed" : "new", loads: untagged });
  }
  return { tag, mixed, loose, twice, bare };
}

const at = load => `${load.from}:${load.line}`;
function report(result) {
  const lines = [`game tag: ${result.tag}`];
  for (const item of result.mixed) lines.push(`MIXED  ${item.file}:${item.line}  ?v=${item.tag}`);
  for (const item of result.loose) {
    lines.push(`${item.why === "new" ? "NO TAG " : "CHANGED"}  ${item.file}  (${item.why === "new" ? "loaded without the game tag" : "changed, but its address did not"})`);
    for (const load of item.loads) lines.push(`         ${at(load)}  ${load.query || "(bare)"}`);
  }
  return lines;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg === "--check" || arg === "--pin") {
    const result = check();
    if (arg === "--pin") {
      fs.writeFileSync(pinFile, JSON.stringify(result.bare, null, 2) + "\n");
      console.log(`pinned ${Object.keys(result.bare).length} files in ${slash(path.relative(root, pinFile))}`);
      result.loose = [];
    }
    console.log(report(result).join("\n"));
    if (process.argv.includes("--twice")) for (const item of result.twice) {
      console.log(`TWICE  ${item.file}  ${item.addresses.map(q => q || "(bare)").join("  ")}`);
    }
    const bad = result.mixed.length + result.loose.length;
    console.log(bad ? `${bad} to fix.` : `ok: one tag, ${Object.keys(result.bare).length} untagged files unchanged.`);
    process.exit(bad ? 1 : 0);
  } else if (arg && /^kid\d+$/u.test(arg)) {
    const changed = retag(arg);
    console.log(`?v=${arg} in ${changed.length} files.`);
    const result = check();
    if (result.mixed.length || result.loose.length) {
      console.log(report(result).join("\n"));
      process.exit(1);
    }
  } else {
    console.log("usage: node tools/tag.mjs kid46 | --check [--twice] | --pin");
    process.exit(arg ? 1 : 0);
  }
}
