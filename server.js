import http from "node:http";
import {promises as fs, createReadStream} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {serialize} from "./format.js";
import {resolveSpecifier} from "./imports.js";
import {createCore, sample, MIME} from "./core.js";
import {createR} from "./rlang.js";
import {createPy, probePython, venvPython} from "./pylang.js";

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

// Python cells (the Notebook Kit's text/x-python) run only with `node server.js --python`, in the project's own environment (.venv-lop, made by `npm run setup:python`)
let pylang = null;
if (process.argv.includes("--python")) {
  const python = venvPython(path.join(here, ".venv-lop")), found = probePython(python);
  if (found.error) console.error(`--python: ${found.error === "not found" ? "the Python environment is missing: run  npm run setup:python  once" : found.error}; Python cells stay off.`);
  else {
    const py = createPy({python, mplConfig: path.join(here, ".venv-lop", "mplconfig")});
    pylang = Object.assign(py, found);
    const missing = ["pandas", "matplotlib", "numpy"].filter((m) => !found[m]);
    console.log(`Python ${found.version} enabled (--python): the Python cells of a notebook share one Python session` + (missing.length ? `\n  (missing in the environment: ${missing.join(", ")}; run  npm run setup:python  to install them)` : ""));
    process.on("exit", () => py.stopAll());
    for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => process.exit(0));
  }
}

const filesDir = path.resolve(process.env.FILES || path.join(here, "files")); // FileAttachment("x.csv") reads from here
const tplDir = path.resolve(process.env.TEMPLATES || path.join(here, "templates"));
const coursesDir = path.resolve(process.env.COURSES || path.join(dir, "courses"));   // courses/<course>/course.md and material/: the Course button appears only if this folder has a course
const libsDir = process.env.LIBS ? path.resolve(process.env.LIBS) : null;   // LIBS=<folder made by tools/libs.mjs>: the page uses these files instead of the CDNs (works offline)
let pageHtml = null;
async function indexPage() {   // index.html; with LIBS its CDN addresses point to the local files and the page learns which libraries are there; with LOP_APP the page shows the project panel
  let h = await fs.readFile(path.join(here, "index.html"), "utf8"), flags = "";
  if (rlang) flags += `window.__LOP_R__ = ${JSON.stringify({version: rlang.version})};`;
  if (pylang) flags += `window.__LOP_PY__ = ${JSON.stringify({version: pylang.version, pandas: pylang.pandas, matplotlib: pylang.matplotlib})};`;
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
const core = createCore({dir, filesDir, tplDir, assetsDir: here, trashDir: path.join(dir, ".trash"), coursesDir});

// Running R or Python is running code on this machine: only the page this server sent may ask (no other site, no DNS-rebinding name)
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
    if (p === "/editor.js" || p === "/datatable.js" || p === "/dtcode.js" || p === "/lop-marks.js" || p === "/lop-data.js" || p === "/refs.js" || p === "/latex.js") {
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
    const cf = /^\/course-files\/([^/]+)\/(.+)$/.exec(p);
    if (cf) {   // a file of a course (slides, exercises, …): from its material/ folder, or from the project folder; notebooks are opened in the page, not served as files
      const f = /\.html?$/i.test(cf[2]) ? null : await core.courseFile(decodeURIComponent(cf[1]), decodeURIComponent(cf[2]));
      if (!f) return json(res, 404, {error: "File not found"});
      res.writeHead(200, {"content-type": MIME[path.extname(f).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store"});
      return createReadStream(f).pipe(res);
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
    const lm = /^\/api\/(r|py)\/(run|restart)$/.exec(p);
    if (lm && req.method === "POST") {   // one cell of a language: its code runs in the notebook's session of that language, stdout comes back as bytes (base64)
      const lang = lm[1] === "r" ? rlang : pylang;
      if (!lang) return json(res, 400, {error: lm[1] === "r" ? "R is off: start the server with --rlang (and install R)" : "Python is off: start the server with --python (after  npm run setup:python)"});
      if (!sameOrigin(req)) return json(res, 403, {error: "Cross-origin request refused"});
      const b = await readJSON(req), nb = String(b.nb ?? "");
      if (lm[2] === "restart") return json(res, 200, {stopped: lang.stop(nb)});
      if (!nb || !(await fs.stat(core.file(nb)).catch(() => null))) return json(res, 404, {error: `Notebook not found: ${nb}`});
      return json(res, 200, await lang.run(nb, path.dirname(core.file(nb)), {code: String(b.code ?? ""), raw: !!b.raw, want: b.want, name: b.name}));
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
      if (r.type) { // the notebook as a stand-alone page: ?download=1 embeds the data files and sends it as a file; ?notebook=1 sends the notebook file itself
        const full = decodeURIComponent(p.split("/").pop()).split("/").pop(), notebook = url.searchParams.get("notebook") === "1";
        const n = notebook ? full : full.replace(/\.onb$/, ""), download = notebook || url.searchParams.get("download") === "1";   // X.onb.html is the notebook, X.html its page
        res.writeHead(r.status, {"content-type": r.type, "cache-control": "no-store", ...(download ? {"content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(n)}.html`} : {})});
        return res.end(r.body);
      }
      return json(res, r.status, r.body);
    }
    json(res, 404, {error: "Not found"});
  } catch (e) { json(res, 500, {error: e.message}); }
}).listen(port, host, () => console.log(`Notebooks in ${dir}\nhttp://${host}:${port}`));
