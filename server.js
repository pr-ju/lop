import http from "node:http";
import {promises as fs} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {serialize} from "./format.js";
import {resolveSpecifier} from "./imports.js";
import {createCore, sample, MIME} from "./core.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.env.NOTEBOOKS || path.join(here, "notebooks"));
const port = +process.env.PORT || 3000;
const host = process.env.HOST || "127.0.0.1"; // cells run arbitrary code: keep it local

const filesDir = path.resolve(process.env.FILES || path.join(here, "files")); // FileAttachment("x.csv") reads from here
const tplDir = path.resolve(process.env.TEMPLATES || path.join(here, "templates"));
const core = createCore({dir, filesDir, tplDir, assetsDir: here, trashDir: path.join(dir, ".trash")});

const cellModules = new Map(); let moduleCount = 0; // compiled cells are served as real ES modules (import.meta and relative URLs then work)
const json = (res, code, body) => (res.writeHead(code, {"content-type": "application/json"}), res.end(JSON.stringify(body)));
const readJSON = (req) => new Promise((ok, no) => {
  let s = ""; req.on("data", (d) => (s += d));
  req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { no(e); } });
});

await fs.mkdir(dir, {recursive: true});
await fs.mkdir(filesDir, {recursive: true});
if (!(await fs.readdir(dir)).some((f) => f.endsWith(".html"))) await fs.writeFile(core.file("hello"), serialize(sample));

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    if (p === "/editor.js" || p === "/datatable.js" || p === "/dtcode.js") {
      res.writeHead(200, {"content-type": "text/javascript", "cache-control": "no-cache"});
      return res.end(await fs.readFile(path.join(here, p.slice(1))));
    }
    const cm = /^\/files\/\.cell-(\d+)\.js$/.exec(p);
    if (cm && cellModules.has(+cm[1])) { res.writeHead(200, {"content-type": "text/javascript", "cache-control": "no-store"}); return res.end(cellModules.get(+cm[1])); }
    if (p.startsWith("/files/")) {
      const rel = decodeURIComponent(p.slice(7)), f = await core.findFile(rel);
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
      return res.end(await fs.readFile(path.join(here, "index.html")));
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
        const n = decodeURIComponent(p.split("/").pop()), download = url.searchParams.get("download") === "1";
        res.writeHead(r.status, {"content-type": r.type, "cache-control": "no-store", ...(download ? {"content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(n)}.html`} : {})});
        return res.end(r.body);
      }
      return json(res, r.status, r.body);
    }
    json(res, 404, {error: "Not found"});
  } catch (e) { json(res, 500, {error: e.message}); }
}).listen(port, host, () => console.log(`Notebooks in ${dir}\nhttp://${host}:${port}`));
