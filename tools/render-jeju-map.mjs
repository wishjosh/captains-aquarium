
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const tools = path.dirname(fileURLToPath(import.meta.url));
const site = path.join(tools, "../site");
const study = "/studies/captain-dive/";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "jeju-art-"));
const extensions = {
  ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".js": "text/javascript",
  ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".glb": "model/gltf-binary",
};
const document = '<!doctype html><script type="module" src="map-render.mjs"></script>';
const flag = process.argv[2];
const preview = flag === "--preview" ? process.argv[3] : null;
const task = ({ "--cloud-only": "cloud", "--boat-only": "boat", "--chart-only": "chart" })[flag] ?? "all";
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(url.pathname);
  const file = path.resolve(site, "." + p);
  if (!file.startsWith(site + path.sep)) return res.writeHead(403).end();
  const name = p.slice(study.length);
  let body;
  try {
    if (p === study + "map-render.html") body = document;
    else if (p === study + "map-render.mjs") body = fs.readFileSync(path.join(tools, "jeju-map-scene.mjs"));
    else if (p === study + "map-palette.mjs") body = fs.readFileSync(path.join(tools, "palette.mjs"));
    else {
      body = fs.readFileSync(file);
      if (name === "reef-boat.mjs" && url.searchParams.has("map-render")) body += "\nexport { builder };\n";
    }
  } catch {
    return res.writeHead(404).end();
  }
  res.writeHead(200, { "content-type": extensions[path.extname(p)] ?? "application/octet-stream" }).end(body);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  page.on("pageerror", error => console.error(error));
  page.on("response", res => { if (!res.ok()) console.error(res.status(),res.url()); });
  async function open(layout) {
    await page.goto("http://127.0.0.1:" + server.address().port + study + "map-render.html?layout=" + layout);
    await page.waitForFunction(() => window.renderMap, null, { timeout: 30000 });
  }
  async function render(fn, argument, file) {
    const png = await page.evaluate(([fn, arg]) => window.renderMap[fn](arg), [fn, argument]);
    fs.writeFileSync(file, Buffer.from(png, "base64"));
  }

  await open("portrait");
  if (preview) {
    await render("chartFrame", "all", preview);
  } else {
    if (task === "all" || task === "chart") {
      for (const layout of ["portrait", "wide"]) {
        if (layout === "wide") await open(layout);
        fs.writeFileSync(path.join(temp, layout + ".json"), JSON.stringify(await page.evaluate(() => window.renderMap.layout)));
        const names = ["sea", "site1", "site2", "site3", "site4", "site5"];
        for (const [index, name] of names.entries()) {
          await render("chartFrame", index - 1, path.join(temp, layout + "-" + name + ".png"));
        }
        console.log("Rendered", layout);
      }
    }
    if (task === "all" || task === "cloud") {
      for (const part of ["left", "right", "top"]) {
        await render("cloudFrame", part, path.join(temp, "cloud-" + part + ".png"));
      }
    }
    if (task === "all" || task === "boat") await render("boatFrame", null, path.join(temp, "boat.png"));
    execFileSync("python", [path.join(tools, "pack-jeju-map.py"), temp, path.join(site, study.slice(1)), task], { stdio: "inherit" });
  }
} finally {
  await browser?.close();
  server.close();
  fs.rmSync(temp, { recursive: true, force: true });
}
