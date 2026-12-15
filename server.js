import http from "node:http";
import {promises as fs} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {serialize} from "./format.js";
import {resolveSpecifier} from "./imports.js";
import {createCore, sample, MIME} from "./core.js";
import {createR} from "./rlang.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.env.NOTEBOOKS || path.join(here, "notebooks"));
const port = +process.env.PORT || 3000;
const host = process.env.HOST || "127.0.0.1"; // cells run arbitrary code: keep it local

// R cells (the Notebook Kit's text/x-r) run only with `node server.js --rlang` and only if Rscript is installed (RSCRIPT=<path> names another one)
let rlang = null;
if (process.argv.includes("--rlang")) {
  const r = createR(), found = r.detect();
  if (found.error) console.error(`--rlang: R is not available (${found.error}); R cells stay off.`);
  else { rlang = Object.assign(r, found); console.log(`R ${found.version} enabled (--rlang): the R cells of a notebook share one R session`); }
  process.on("exit", () => r.stopAll());
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => process.exit(0));
}

const filesDir = path.resolve(process.env.FILES || path.join(here, "files")); // FileAttachment("x.csv") reads from here
const tplDir = path.resolve(process.env.TEMPLATES || path.join(here, "templates"));
const libsDir = process.env.LIBS ? path.resolve(process.env.LIBS) : null;   // LIBS=<folder made by tools/libs.mjs>: the page uses these files instead of the CDNs (works offline)
let pageHtml = null;
async function indexPage() {   // index.html; with LIBS its CDN addresses point to the local files and the page learns which libraries are there; with LOP_APP the page shows the project panel
  let h = await fs.readFile(path.join(here, "index.html"), "utf8"), flags = "";
  if (rlang) flags += `window.__LOP_R__ = ${JSON.stringify({version: rlang.version})};`;
  if (process.env.LOP_APP) flags += `window.__OBS_APP__ = ${JSON.stringify({root: path.basename(dir)})};`;
  if (libsDir) {
    try {
      const index = JSON.parse(await fs.readFile(path.join(libsDir, "lib", "index.json"), "utf8"));
      h = h.split("https://cdn.jsdelivr.net/npm/@observablehq/runtime@5.9.9/dist/runtime.js").join("/_libs/runtime.js").split("https://cdn.jsdelivr.net/npm/@observablehq/inspector@5/dist/inspector.css").join("/_libs/inspector.css");
      if (await fs.stat(path.join(libsDir, "fonts", "poppins.css")).then(() => true, () => false)) h = h.replace('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', "").split("https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap").join("/_libs/fonts/poppins.css");
      const datasets = await fs.readFile(path.join(libsDir, "datasets", "index.json"), "utf8").then((t) => ({base: "/_libs/datasets/", map: JSON.parse(t)}), () => null);
      flags += `window.__OBS_LIBS__ = ${JSON.stringify({base: "/_libs/lib/", index, datasets})};`;
    } catch (e) { console.error("LIBS ignored (" + e.message + "): the page loads its libraries from the CDNs"); }
  }
  return flags ? h.replace('<script type="module">', `<script>${flags}</script>\n<script type="module">`) : h;
}
const core = createCore({dir, filesDir, tplDir, assetsDir: here, trashDir: path.join(dir, ".trash")});

// Running R is running code on this machine: only the page this server sent may ask (no other site, no DNS-rebinding name)
const sameOrigin = (req) => {
  const h = req.headers.host ?? "", o = req.headers.origin;
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(h) && (!o || new URL(o).host === h) && /^application\/json/.test(req.headers["content-type"] ?? "");
};
const cellModules = new Map(); let moduleCount = 0; // compiled cells are served as real ES modules (import.meta and relative URLs then work)
const json = (res, code, body) => (res.writeHead(code, {"content-type": "application/json"}), res.end(JSON.stringify(body)));
const readJSON = (req) => new Promise((ok, no) => {
  let s = ""; req.on("data", (d) => (s += d));
  req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { no(e); } });
});

await fs.mkdir(dir, {recursive: true});
await fs.mkdir(filesDir, {recursive: true});
if (!(await core.api("GET", "/api/notebooks")).body.length) await fs.writeFile(core.file("hello"), serialize(sample));   // a folder without any notebook (in any subfolder) gets the Hello notebook

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    if (p === "/editor.js" || p === "/datatable.js" || p === "/dtcode.js" || p === "/lop-marks.js" || p === "/lop-data.js") {
      res.writeHead(200, {"content-type": "text/javascript", "cache-control": "no-cache"});
      return res.end(await fs.readFile(path.join(here, p.slice(1))));
    }
    const cm = /^\/files\/\.cell-(\d+)\.js$/.exec(p);
    if (cm && cellModules.has(+cm[1])) { res.writeHead(200, {"content-type": "text/javascript", "cache-control": "no-store"}); return res.end(cellModules.get(+cm[1])); }
    if (p.startsWith("/files/")) {
      const rel = decodeURIComponent(p.slice(7)), f = await core.findFile(rel, url.searchParams.get("nb"));
      if (!f) return json(res, 404, {error: `File not found: ${rel} (looked in ${filesDir} and ${dir})`});
      res.writeHead(200, {"content-type": MIME[path.extname(f).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store"});
      if (/\.m?js$/.test(f)) { // local modules may use npm: imports, which browsers can't resolve
        const code = (await fs.readFile(f, "utf8")).replace(/(["'])(npm:[^"'\n]+)\1/g, (m, q, s) => JSON.stringify(resolveSpecifier(s)));
        return res.end(code);
      }
      return res.end(await fs.readFile(f));
    }
    if (p === "/") {
      res.writeHead(200, {"content-type": "text/html"});
      return res.end(await indexPage());
    }
    if (libsDir && p.startsWith("/_libs/")) {   // the downloaded libraries: files of the folder only
      const f = path.resolve(libsDir, decodeURIComponent(p.slice(7)));
      if (f.startsWith(libsDir + path.sep) && (await fs.stat(f).then((s) => s.isFile(), () => false))) {
        res.writeHead(200, {"content-type": {".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".png": "image/png"}[path.extname(f)] ?? "application/octet-stream", "cache-control": "max-age=86400"});
        return res.end(await fs.readFile(f));
      }
      return json(res, 404, {error: "Not found"});
    }
    if (p === "/api/r/run" && req.method === "POST") {   // one R cell: its code runs in the notebook's session, stdout comes back as bytes (base64)
      if (!rlang) return json(res, 400, {error: "R is off: start the server with --rlang (and install R)"});
      if (!sameOrigin(req)) return json(res, 403, {error: "Cross-origin request refused"});
      const b = await readJSON(req), nb = String(b.nb ?? "");
      if (!nb || !(await fs.stat(core.file(nb)).catch(() => null))) return json(res, 404, {error: `Notebook not found: ${nb}`});
      const r = await rlang.run(nb, path.dirname(core.file(nb)), {code: String(b.code ?? ""), raw: !!b.raw, want: b.want, name: b.name});
      return json(res, 200, r);
    }
    if (p === "/api/r/restart" && req.method === "POST") {
      if (!rlang) return json(res, 400, {error: "R is off"});
      if (!sameOrigin(req)) return json(res, 403, {error: "Cross-origin request refused"});
      return json(res, 200, {stopped: rlang.stop(String((await readJSON(req)).nb ?? ""))});
    }
    if (p === "/api/transpile" && req.method === "POST") {
      const r = await core.api("POST", p, await readJSON(req));
      if (r.body.error) return json(res, 200, r.body);
      const key = ++moduleCount;
      cellModules.set(key, `export default (${r.body.body});\n`);
      if (cellModules.size > 2000) cellModules.delete(cellModules.keys().next().value);
      return json(res, 200, {url: `/files/.cell-${key}.js`, ...r.body});
    }
    if (p.startsWith("/api/")) {
      const body = req.method === "POST" || req.method === "PUT" ? await readJSON(req) : {};
      const r = await core.api(req.method, p, body, url.searchParams);
      if (r.type) { // the notebook as a stand-alone page: ?download=1 embeds the data files and sends it as a file
        const n = decodeURIComponent(p.split("/").pop()).split("/").pop(), download = url.searchParams.get("download") === "1";
        res.writeHead(r.status, {"content-type": r.type, "cache-control": "no-store", ...(download ? {"content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(n)}.html`} : {})});
        return res.end(r.body);
      }
      return json(res, r.status, r.body);
    }
    json(res, 404, {error: "Not found"});
  } catch (e) { json(res, 500, {error: e.message}); }
}).listen(port, host, () => console.log(`Notebooks in ${dir}\nhttp://${host}:${port}`));
