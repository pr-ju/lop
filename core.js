// Everything the notebook editor needs from "the other side" of the page, independent of how the page is reached:
// server.js serves it over HTTP, the VS Code extension answers the same requests from its extension host.
//   createCore({dir, filesDir, tplDir, assetsDir, store, local, trashDir}) -> {api, compileCell, findFile, readData, listDataFiles, ...}
// `trashDir`: where deleted cells are kept, one <notebook>.json per notebook (server.js: notebooks/.trash). Without it the "deleted cells" requests answer 404.
// `store` is where notebooks live (default: files in `dir`); the extension replaces read/write for the notebook that is open in an editor.
import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {transpile} from "@observablehq/notebook-kit";
import {parse, serialize} from "./format.js";
import {ojsToModern, ojsToExpression} from "./ojs.js";
import {rewriteImports} from "./imports.js";
import {buildExport} from "./export.js";

export const MIME = {".csv": "text/csv", ".tsv": "text/tab-separated-values", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml", ".webp": "image/webp", ".xml": "text/xml", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".html": "text/html", ".js": "text/javascript"};
const TPL_EXT = {"module": ".js", "text/markdown": ".md", "text/html": ".html", "application/x-tex": ".tex", "text/vnd.graphviz": ".dot", "application/x-datatable": ".json"};
const OJS_TYPE = "application/vnd.observable.javascript";
const cdn = (s) => `https://cdn.jsdelivr.net/npm/${s}${/\.m?js$/.test(s) ? "" : "/+esm"}`;
const tag = (name, v) => `${name}\`${v.replace(/[\\`]/g, "\\$&")}\``; // keeps ${…} interpolation
const wrap = (type, v) => ({
  "text/markdown": () => tag("md", v), "text/html": () => tag("html", v), "text/vnd.graphviz": () => tag("dot", v),
  "application/vnd.observable.javascript": () => ojsToModern(v),
  "application/x-tex": () => `tex.block({raw: [${JSON.stringify(v)}]})`
})[type]?.() ?? v;
const readText = (f) => fs.readFile(f, "utf8").then((t) => t.replace(/\s+$/, ""), () => null);
const isFile = async (f) => (await fs.stat(f).catch(() => null))?.isFile();
const exists = (f) => fs.stat(f).then(() => true, () => false);

export const sample = {
  title: "Hello, notebook",
  cells: [
    {type: "text/markdown", value: "# Hello, notebook\n\nClassic look, new cell syntax. Edit any cell and press **Shift-Enter**."},
    {type: "module", pinned: true, value: 'const n = view(Inputs.range([1, 20], {label: "Bars", step: 1, value: 8}));'},
    {type: "module", pinned: true, value: 'Plot.barY(d3.range(n).map((i) => ({i, v: 2 + Math.sin(i)})), {x: "i", y: "v"}).plot()'},
    {type: "application/x-tex", value: "\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}"},
    {type: "module", pinned: true, value: "const clicks = Mutable(0);\nconst bump = () => { clicks.value++; };"},
    {type: "module", pinned: true, value: "display(htl.html`<button onclick=${bump}>Clicked ${clicks} times</button>`);"}
  ]
};

// Deleted cells older than `days` are removed for real: every <notebook>.json under `root` (at any depth) loses its old entries; files left empty and empty folders go away.
export async function pruneTrash(root, days = 30, now = Date.now()) {
  const cutoff = now - days * 864e5; let removed = 0;
  const walk = async (dir) => {
    for (const e of await fs.readdir(dir, {withFileTypes: true}).catch(() => [])) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { await walk(f); await fs.rmdir(f).catch(() => {}); continue; }   // rmdir only succeeds on an empty folder
      if (!e.name.endsWith(".json")) continue;
      let list; try { list = JSON.parse(await fs.readFile(f, "utf8")); } catch { continue; }
      if (!Array.isArray(list)) continue;
      const keep = list.filter((t) => !(Date.parse(t.at) < cutoff));   // an entry without a readable date is kept
      removed += list.length - keep.length;
      if (keep.length === list.length) continue;
      if (keep.length) await fs.writeFile(f, JSON.stringify(keep)); else await fs.unlink(f);
    }
  };
  await walk(root); return removed;
}

export function createCore({dir, filesDir, tplDir, assetsDir, store, local, trashDir}) {
  const file = (n) => { // any file name is fine (spaces, dots, …) as long as it stays inside the notebooks folder
    const f = path.resolve(dir, `${n}.html`);
    if (!n || /[\\/\0]/.test(n) || n.startsWith(".") || path.dirname(f) !== dir) throw new Error(`Invalid notebook name: ${n}`);
    return f;
  };
  const fsStore = {read: (n) => fs.readFile(file(n), "utf8"), write: (n, text) => fs.writeFile(file(n), text)};
  const st = {...fsStore, ...store};

  // ---- deleted cells: kept per notebook so that they can be restored later, even after a reload. Newest last in the file, at most 200.
  const MAX_TRASH = 200; let trashQueue = Promise.resolve(), lastPrune = 0;
  const trashFile = (n) => { file(n); return path.join(trashDir, n + ".json"); };   // file(n) checks the name
  const readTrash = async (n) => { try { const t = JSON.parse(await fs.readFile(trashFile(n), "utf8")); return Array.isArray(t) ? t : []; } catch { return []; } };
  const changeTrash = (n, fn) => (trashQueue = trashQueue.then(async () => { // one change at a time: two quick deletions must not overwrite each other
    const list = fn(await readTrash(n)).slice(-MAX_TRASH);
    if (!list.length) return fs.rm(trashFile(n), {force: true});   // nothing left: no file
    await fs.mkdir(trashDir, {recursive: true}); await fs.writeFile(trashFile(n), JSON.stringify(list));
  }));
  const plainCell = (x) => { // only what a cell is made of
    if (!x || typeof x.type !== "string" || typeof x.value !== "string") throw new Error("a cell needs a type and a value");
    return {type: x.type, value: x.value, pinned: !!x.pinned, open: !!x.open, hidden: !!x.hidden, attrs: x.attrs && typeof x.attrs === "object" ? JSON.parse(JSON.stringify(x.attrs)) : {}};
  };

  // ---- "Add cell" menu: templates/ holds menu.json, cells/<id>.<ext>, datasets/<name>.js and icons/<id>.svg (kept apart from the notebooks)
  async function loadTemplates() {
    const menu = JSON.parse(await fs.readFile(path.join(tplDir, "menu.json"), "utf8"));
    const datasets = {};
    for (const [name, d] of Object.entries(menu.datasets ?? {})) {
      if (!/^[\w-]+$/.test(name)) continue;
      datasets[name] = {provides: d.provides ?? [name], code: (await readText(path.join(tplDir, "datasets", name + ".js"))) ?? ""};
    }
    const loadItems = async (list) => {
      const items = [];
      for (const it of list ?? []) {
        if (!/^[\w-]+$/.test(it.id)) continue;
        let code = (await readText(path.join(tplDir, "cells", it.id + (TPL_EXT[it.type] ?? ".js")))) ?? "";
        if (it.dataset && datasets[it.dataset]) code = datasets[it.dataset].code + (code ? "\n\n" + code : ""); // sample-data items = the dataset + a table of it
        items.push({...it, code, icon: (await readText(path.join(tplDir, "icons", it.id + ".svg"))) ?? ""});
      }
      return items;
    };
    const sections = [];
    for (const sec of menu.sections ?? []) {
      const out = {title: sec.title ?? "", items: await loadItems(sec.items)};
      if (sec.submenu) out.submenu = await Promise.all(sec.submenu.map(async (sub) => ({title: sub.title ?? "", items: await loadItems(sub.items)})));   // a section with a second menu that opens to the right of the main one
      sections.push(out);
    }
    const ids = new Set(sections.flatMap((s) => [...s.items, ...(s.submenu ?? []).flatMap((x) => x.items)]).map((i) => i.id));
    const lecture = (menu.lecture ?? []).map((g) => ({title: g.title ?? "", collapsed: !!g.collapsed, items: (g.items ?? []).filter((id) => ids.has(id))}));   // the Lecture menu: topics that list entries by id
    return {sections, datasets, lecture};
  }

  // ---- data files: like Notebook Kit, files and modules live next to the notebook; files/ works too
  async function findFile(rel) { // exact path first, then the same name in a subfolder
    const roots = [filesDir, dir];
    for (const root of roots) {
      const exact = path.resolve(root, rel);
      if ((exact === root || exact.startsWith(root + path.sep)) && !(root === dir && exact.endsWith(".html")) && (await isFile(exact))) return exact; // never expose notebooks themselves
    }
    const base = path.basename(rel), hits = [];
    const walk = async (d) => { for (const e of await fs.readdir(d, {withFileTypes: true}).catch(() => [])) { const f = path.join(d, e.name); if (e.isDirectory()) await walk(f); else if (e.name === base && !f.endsWith(".html")) hits.push(f); } };
    for (const root of roots) await walk(root);
    return hits[0] ?? null;
  }
  async function readData(rel) {
    const f = await findFile(rel);
    return f ? {type: MIME[path.extname(f).toLowerCase()] ?? "application/octet-stream", bytes: await fs.readFile(f)} : null;
  }
  // Copy a data file (name and base64 content, as the page sends it) into the files folder. An existing file is never overwritten: "x.csv" becomes "x-2.csv".
  async function addDataFile(name, data) {
    if (typeof data !== "string" || typeof name !== "string") throw new Error("A file name and its content are needed");
    if (data.length > 140e6) throw new Error("The file is too large (limit: about 100 MB)");
    const base = path.basename(name.replace(/\\/g, "/")).trim().replace(/[^\p{L}\p{N}._ -]+/gu, "_").replace(/^[.\s]+/, "").slice(0, 120);
    if (!base) throw new Error("This file name cannot be used");
    const ext = path.extname(base), stem = base.slice(0, base.length - ext.length);
    await fs.mkdir(filesDir, {recursive: true});
    let n = base, k = 2;
    for (;;) {
      try { await fs.writeFile(path.join(filesDir, n), Buffer.from(data, "base64"), {flag: "wx"}); return {name: n}; }
      catch (e) { if (e.code !== "EEXIST") throw e; n = `${stem}-${k++}${ext}`; }
    }
  }
  async function listDataFiles() { // data files a Data table cell can use as its source
    const found = new Set();
    for (const root of [filesDir, dir]) {
      const walk = async (d, depth) => {
        for (const e of await fs.readdir(d, {withFileTypes: true}).catch(() => [])) {
          if (e.name.startsWith(".") || e.name === "node_modules") continue;
          if (e.isDirectory() && depth < 2) await walk(path.join(d, e.name), depth + 1);
          else if (e.isFile() && /\.(csv|tsv|json)$/i.test(e.name)) found.add(path.relative(root, path.join(d, e.name)).split(path.sep).join("/"));
        }
      };
      await walk(root, 0);
    }
    return [...found].sort();
  }

  // ---- compile one cell to a plain function body (shared by the editor's transpile request and by the exporter)
  async function compileCell({id, type, value}) {
    let source = value, name = null;
    try {
      if (type === OJS_TYPE) ({name, expression: source} = ojsToExpression(value)); // classic cell: one named variable
      else source = wrap(type, value);
      if (type === "module" || (type === OJS_TYPE && !name)) source = rewriteImports(source, local);
      const t = await transpile({id: +id || 1, mode: "js", value: source, pinned: false, hidden: false});
      const body = String(t.body).replace(/(["'`])npm:([^"'`]+)\1/g, (_, q, spec) => JSON.stringify(cdn(spec)));
      return {name, body, source, inputs: t.inputs ?? [], outputs: t.outputs ?? []};
    } catch (e) { return {error: e.message, source}; }
  }

  // The stand-alone page of a notebook (see export.js). `embed`: put the data files into it.
  async function exportPage(n, embed) {
    return buildExport(parse(await st.read(n)), {compileCell, embed, dtSource: await fs.readFile(path.join(assetsDir, "datatable.js"), "utf8"), readData, assetsDir});
  }

  // A copy of a notebook, titled "<title> Fork" (then "Fork 2", …); its file name follows the title like a rename does, and is a .onb notebook.
  async function forkNotebook(from) {
    const text = await st.read(from);
    const stem = (x) => x.trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_-]+/gu, "_").replace(/_{2,}/g, "_").slice(0, 100).replace(/^[_-]+|[_-]+$/g, "");
    const oldTitle = parse(text).title; let title = `${oldTitle} Fork`, k = 2, n = `${stem(title)}.onb`;
    while (await exists(file(n))) { title = `${oldTitle} Fork ${k++}`; n = `${stem(title)}.onb`; }
    const cut = text.search(/<script\b/), head = cut < 0 ? text : text.slice(0, cut);
    const titleHtml = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const copy = head.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${titleHtml}</title>`) + (cut < 0 ? "" : text.slice(cut)); // the rest of the file is copied untouched
    await fs.writeFile(file(n), copy, {flag: "wx"});
    return {name: n, title, path: file(n)};
  }

  // The file text for what the page sends (title and cells): the notebook's own settings (theme, readonly, …) stay as they are in the file.
  async function notebookText(n, body) {
    const prev = await st.read(n).then(parse, () => null);
    return serialize({...body, theme: body.theme ?? prev?.theme, nbAttrs: body.nbAttrs ?? prev?.nbAttrs});
  }

  // ---- the JSON requests the page makes: api("GET", "/api/notebooks/x") -> {status, body, type?}
  async function api(method, p, body = {}, query = new URLSearchParams()) {
    const ok = (b, status = 200) => ({status, body: b}), fail = (status, message) => ({status, body: {error: message}});
    try {
      if (p === "/api/files" && method === "GET") return ok(await listDataFiles());
      if (p === "/api/files" && method === "POST") return ok(await addDataFile(body.name, body.data)); // a data file chosen in the page: copied into the files folder
      if (p === "/api/trash/prune" && method === "POST") { // deleted cells older than 30 days are removed for real; asked by the page a few seconds after a notebook is shown, done at most every 6 hours
        if (!trashDir) return fail(404, "Deleted cells are not kept in this version");
        const due = Date.now() - lastPrune >= 6 * 36e5; if (due) lastPrune = Date.now();
        return ok({removed: due ? await pruneTrash(trashDir, 30) : 0, checked: due});
      }
      if (p === "/api/templates" && method === "GET") {
        try { return ok(await loadTemplates()); } catch (e) { return ok({error: `Could not read templates (${tplDir}): ${e.message}`}); }
      }
      if (p === "/api/transpile" && method === "POST") { const t = await compileCell(body); return ok(t.error ? t : {module: /\bimport\.meta\b/.test(t.body), ...t}); }
      if (p === "/api/notebooks" && method === "GET") {
        const names = (await fs.readdir(dir)).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
        return ok(await Promise.all(names.map(async (name) => { // one unreadable file must not break the list
          try { return {name, title: parse(await st.read(name)).title}; } catch { return {name, title: name}; }
        })));
      }
      let m = /^\/api\/export\/([^/]+)$/.exec(p);
      if (m && method === "GET") return {status: 200, type: "text/html; charset=utf-8", body: await exportPage(decodeURIComponent(m[1]), query.get("download") === "1")};
      m = /^\/api\/notebooks\/([^/]+)\/(fork|rename)$/.exec(p); // fork: a copy titled "<title> Fork"; rename: the file takes a new name
      if (m && method === "POST") {
        const from = decodeURIComponent(m[1]), src = file(from);
        if (!(await exists(src))) return fail(404, `No notebook called “${from}”`);
        if (m[2] === "fork") return ok(await forkNotebook(from));
        const to = String(body.to ?? "");
        let dest; try { dest = file(to); } catch (e) { return fail(400, e.message); }
        if (to !== from && dest.toLowerCase() !== src.toLowerCase() && (await exists(dest))) return fail(409, `A notebook called “${to}” already exists`);
        if (dest !== src) await fs.rename(src, dest);
        if (trashDir && dest !== src) await fs.rename(trashFile(from), trashFile(to)).catch(() => {});   // its deleted cells go with it
        return ok({name: to});
      }
      m = /^\/api\/notebooks\/([^/]+)\/trash(?:\/([^/]+))?$/.exec(p); // deleted cells: GET list (newest first), POST keep one, DELETE <id> forget one, DELETE without id forget all
      if (m) {
        if (!trashDir) return fail(404, "Deleted cells are not kept in this version");
        const n = decodeURIComponent(m[1]), id = m[2] && decodeURIComponent(m[2]);
        if (method === "GET" && !id) return ok((await readTrash(n)).reverse());
        if (method === "POST" && !id) {
          const entry = {id: crypto.randomBytes(6).toString("hex"), at: new Date().toISOString(), index: Math.max(0, Math.trunc(+body.index) || 0), cell: plainCell(body.cell)};
          await changeTrash(n, (list) => [...list, entry]); return ok({id: entry.id});
        }
        if (method === "DELETE" && !id) { await changeTrash(n, () => []); return ok({ok: true}); }   // delete all
        if (method === "DELETE" && id) { await changeTrash(n, (list) => list.filter((t) => t.id !== id)); return ok({ok: true}); }
      }
      m = /^\/api\/notebooks\/([^/]+)$/.exec(p);
      if (m) {
        const n = decodeURIComponent(m[1]);
        if (method === "GET") return ok(parse(await st.read(n)));
        if (method === "PUT") { await st.write(n, await notebookText(n, body)); return ok({ok: true}); }
        if (method === "DELETE") { await fs.unlink(file(n)); return ok({ok: true}); }
      }
      return fail(404, "Not found");
    } catch (e) { return fail(500, e.message); }
  }

  return {api, file, notebookText, compileCell, findFile, readData, listDataFiles, loadTemplates, exportPage, forkNotebook};
}
