// Everything the notebook editor needs from "the other side" of the page, independent of how the page is reached:
// server.js serves it over HTTP, the VS Code extension answers the same requests from its extension host.
//   createCore({dir, filesDir, tplDir, assetsDir, store, local, trashDir, coursesDir, projectDir}) -> {api, compileCell, findFile, readData, listDataFiles, ...}
// `coursesDir`: the folder with the courses (<course>/course.md and <course>/material/); without it, or without such a folder, there is no course feature. `projectDir`: where entries of a course are looked for after material/ (default `dir`).
// `trashDir`: where deleted cells are kept, one <notebook>.json per notebook (server.js: notebooks/.trash). Without it the "deleted cells" requests answer 404.
// `store` is where notebooks live (default: files in `dir`); the extension replaces read/write for the notebook that is open in an editor.
import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {transpile} from "@observablehq/notebook-kit";
import {parse, serialize, lastId} from "./format.js";
import {ojsToModern, ojsToExpression} from "./ojs.js";
import {rewriteImports} from "./imports.js";
import {buildExport} from "./export.js";
import {parseCourse} from "./course.js";

export const MIME = {".csv": "text/csv", ".tsv": "text/tab-separated-values", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml", ".webp": "image/webp", ".xml": "text/xml", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".html": "text/html", ".js": "text/javascript", ".pdf": "application/pdf", ".zip": "application/zip", ".md": "text/markdown", ".mp4": "video/mp4", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation"};
const TPL_EXT = {"module": ".js", "text/markdown": ".md", "text/html": ".html", "application/x-tex": ".tex", "text/vnd.graphviz": ".dot", "application/x-datatable": ".json"};
const OJS_TYPE = "application/vnd.observable.javascript";
const TS_TYPE = "text/x-typescript";   // a TypeScript cell: the Notebook Kit's "ts" mode strips the types (no type checking)
const PY_TYPE = "text/x-python";   // a Python cell, the same way (its comment sign is # too, so the "#JSHR>" and "#JS>" lines work as they are)
const R_TYPE = "text/x-r";   // an R cell. If its first line is "#JSHR>" (an R JS Hybrid), the lines that start with "#JS>" are JavaScript and the rest is R; to R and to the Notebook Kit all of that is comments.
const LANG_OBJ = {[R_TYPE]: "R", [PY_TYPE]: "Py"};   // the name of the notebook's session in a cell: R.csv("cars"), Py.csv("df")
// How the Kit's own R cells read their stdout when the cell says so (`format`, `output`); `R.raw(code)` answers with a Response
const R_FORMAT = {
  text: "r.text()", json: "r.json()", blob: "r.blob()", xml: "r.text().then((t) => new DOMParser().parseFromString(t, 'text/xml'))", buffer: "r.arrayBuffer()",
  csv: "r.text().then((t) => d3.csvParse(t, d3.autoType))", tsv: "r.text().then((t) => d3.tsvParse(t, d3.autoType))", html: "r.text().then((t) => htl.html({raw: [t]}))"
};
for (const f of ["svg", "png", "jpeg", "gif", "webp"]) R_FORMAT[f] = `r.blob().then((b) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("The code did not write a ${f} image")); i.src = URL.createObjectURL(b); }))`;
const R_MIME = {svg: "image/svg+xml", png: "image/png", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp"};
// The cell's text (as saved) -> parts [{js: bool, text}] in order; a part is R code or JavaScript (the "#JS> " prefix removed)
export function splitR(value) {
  const parts = [];
  for (const line of value.split("\n")) {
    const js = line.startsWith("#JS>"), text = js ? line.slice(line.startsWith("#JS> ") ? 5 : 4) : line, last = parts.at(-1);
    if (last && last.js === js) last.lines.push(text); else parts.push({js, lines: [text]});
  }
  return parts.map((p) => ({js: p.js, text: p.lines.join("\n"), n: p.lines.length}));
}
const hasRCode = (t) => t.split("\n").some((l) => l.trim() && !l.trim().startsWith("#"));   // a part of only comments and blank lines runs nothing
const pre = (v) => "htl.html`<pre style=\"white-space:pre-wrap;margin:0\">${" + v + "}</pre>`";
function rSource(value, attrs = {}, obj = "R") {
  if (value.startsWith("#JSHR>")) {   // R JS Hybrid: R and JavaScript in one cell. The JavaScript stays as written, every R part becomes one call of the notebook's R session (the line count stays the same)
    const lines = [];
    for (const p of splitR("\n" + value.slice(value.indexOf("\n") + 1))) {
      if (p.js) lines.push(p.text);
      else { lines.push(hasRCode(p.text) ? `await ${obj}.run(${JSON.stringify(p.text)});` : ""); for (let k = 1; k < p.n; k++) lines.push(""); }
    }
    return lines.join("\n");
  }
  const format = attrs.format, out = attrs.output;
  if (format || out) {   // the Notebook Kit's own R cell: what the code writes to stdout is the value, read as its format
    const f = format || "text";
    if (!(f in R_FORMAT)) throw new Error(`Unknown format "${f}" of the ${obj} cell (use ${Object.keys(R_FORMAT).join(", ")})`);
    if (out && !/^[A-Za-z_$][\w$]*$/.test(out)) throw new Error(`Invalid output name "${out}" of the ${obj} cell`);
    const expr = `${obj}.raw(${JSON.stringify(value)}, ${JSON.stringify(R_MIME[f] ?? "application/octet-stream")}).then((r) => ${R_FORMAT[f]})`;
    if (out) return `const ${out} = await ${expr};\ndisplay(${f === "text" ? pre(out) : out});`;
    return f === "text" ? `${expr}.then((t) => ${pre("t")})` : expr;
  }
  return `${obj}.show(${JSON.stringify(value)})`;   // an R cell without JavaScript shows what R printed and the plots it drew
}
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

export function createCore({dir, filesDir, tplDir, assetsDir, store, local, trashDir, coursesDir = null, projectDir = dir}) {
  // A notebook's name is its path inside the project folder without ".html": "hello", or "lectures/week1/intro" for a notebook in subfolders.
  // Any file name is fine (spaces, dots, …) as long as it stays inside the folder and no part of it starts with a dot (".trash" and the like are ours).
  const nameOk = (n) => typeof n === "string" && !!n && !/[\\\0]/.test(n) && n.split("/").every((x) => x && !x.startsWith("."));
  const inside = (rel) => { // a path inside the project folder (any kind of entry), or an error
    if (!nameOk(rel)) throw new Error(`Invalid path: ${rel}`);
    const f = path.resolve(dir, rel);
    if (!f.startsWith(dir + path.sep)) throw new Error(`Invalid path: ${rel}`);
    return f;
  };
  const file = (n) => { if (!nameOk(n)) throw new Error(`Invalid notebook name: ${n}`); return inside(`${n}.html`); };
  const fsStore = {read: (n) => fs.readFile(file(n), "utf8"), write: async (n, text) => { const f = file(n); await fs.mkdir(path.dirname(f), {recursive: true}); return fs.writeFile(f, text); }};
  const st = {...fsStore, ...store};
  // Info notebooks (templates/info/<id>.onb.html): an explanation of a chart with an example, papers and links, shipped with LOP and opened as "@info/<id>".
  // Course notebooks (<coursesDir>/<course>/material/<path>.html) are opened as "@course/<course>/<path>" in the same way.
  // They are read only (no save, rename, delete or deleted cells) and never appear in the project folder; a fork copies one into the project folder.
  const INFO = "@info/", COURSE = "@course/", isInfo = (n) => typeof n === "string" && (n.startsWith(INFO) || n.startsWith(COURSE));
  const courseId = (id) => typeof id === "string" && /^[\w. -]+$/.test(id) && !id.startsWith(".");
  const infoFile = (n) => {
    if (n.startsWith(COURSE)) {
      const m = /^@course\/([^/]+)\/(.+)$/.exec(n);
      if (!m || !coursesDir || !courseId(m[1]) || !nameOk(m[2])) throw new Error(`Invalid course notebook: ${n}`);
      const material = path.resolve(coursesDir, m[1], "material"), f = path.resolve(material, m[2] + ".html");
      if (!f.startsWith(material + path.sep)) throw new Error(`Invalid course notebook: ${n}`);
      return f;
    }
    const id = n.slice(INFO.length); if (!/^[\w-]+$/.test(id)) throw new Error(`Invalid info notebook: ${n}`); return path.join(tplDir, "info", id + ".onb.html");
  };
  const readNb = (n) => (isInfo(n) ? fs.readFile(infoFile(n), "utf8") : st.read(n));
  const READ_ONLY = "Info and course notebooks are read only: fork one to get your own copy";

  // ---- deleted cells: kept per notebook so that they can be restored later, even after a reload. Newest last in the file, at most 200.
  const MAX_TRASH = 200; let trashQueue = Promise.resolve(), lastPrune = 0;
  const trashFile = (n) => { file(n); return path.join(trashDir, n + ".json"); };   // file(n) checks the name
  const readTrash = async (n) => { try { const t = JSON.parse(await fs.readFile(trashFile(n), "utf8")); return Array.isArray(t) ? t : []; } catch { return []; } };
  const changeTrash = (n, fn) => (trashQueue = trashQueue.then(async () => { // one change at a time: two quick deletions must not overwrite each other
    const list = fn(await readTrash(n)).slice(-MAX_TRASH);
    if (!list.length) return fs.rm(trashFile(n), {force: true});   // nothing left: no file
    await fs.mkdir(path.dirname(trashFile(n)), {recursive: true}); await fs.writeFile(trashFile(n), JSON.stringify(list));
  }));
  const plainCell = (x) => { // only what a cell is made of
    if (!x || typeof x.type !== "string" || typeof x.value !== "string") throw new Error("a cell needs a type and a value");
    return {...(Number.isInteger(x.id) ? {id: x.id} : {}), type: x.type, value: x.value, pinned: !!x.pinned, open: !!x.open, hidden: !!x.hidden, attrs: x.attrs && typeof x.attrs === "object" ? JSON.parse(JSON.stringify(x.attrs)) : {}};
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
        items.push({...it, code, icon: (await readText(path.join(tplDir, "icons", it.id + ".svg"))) ?? "", ...((await isFile(path.join(tplDir, "info", it.id + ".onb.html"))) ? {info: true} : {})});   // info: the entry has an info notebook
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

  // ---- courses: <coursesDir>/<course>/course.md lists the lectures; the files it names are in <course>/material/ (then in the project folder), or are web links
  const safeRel = (rel) => typeof rel === "string" && !!rel && !/[\\\0]/.test(rel) && rel.split("/").every((x) => x && !x.startsWith("."));
  async function courseFile(id, rel) {   // the absolute path of a file (or notebook) of a course, or null: material/ first, then the project folder
    if (!coursesDir || !courseId(id) || !safeRel(rel)) return null;
    for (const root of [path.resolve(coursesDir, id, "material"), projectDir]) {
      const f = path.resolve(root, rel);
      if (f.startsWith(root + path.sep) && (await isFile(f))) return f;
    }
    return null;
  }
  async function resolveEntry(id, e) {   // what an entry of course.md points to: a web link, a notebook or a file; `missing` if there is no such file
    const key = e.key, t = e.target;
    if (/^https?:\/\//i.test(t)) { let host = t; try { host = new URL(t).host; } catch {} return {key, kind: "link", url: t, label: e.label || host}; }
    const rel = t.replace(/^\.?\/+/, "").replace(/^\.\//, ""), nb = /\.html?$/i.test(rel), f = await courseFile(id, rel);
    if (!f) return {key, kind: nb ? "notebook" : "file", target: t, label: e.label || path.basename(t), missing: true};
    const material = path.resolve(coursesDir, id, "material"), inMaterial = f.startsWith(material + path.sep);
    const file = path.relative(inMaterial ? material : projectDir, f).split(path.sep).join("/");
    if (!nb) return {key, kind: "file", file, label: e.label || path.basename(f), rel: f};
    let title = path.basename(f).replace(/(\.onb)?\.html?$/i, "");
    try { title = parse(await fs.readFile(f, "utf8")).title || title; } catch {}
    return {key, kind: "notebook", file, name: inMaterial ? `${COURSE}${id}/${file.replace(/\.html?$/i, "")}` : file.replace(/\.html?$/i, ""), label: e.label || title, rel: f};
  }
  async function listCourses() {   // every folder of coursesDir that has a course.md, with its lectures worked out (read again on every request, so edits show at once)
    if (!coursesDir) return [];
    const out = [];
    for (const e of (await fs.readdir(coursesDir, {withFileTypes: true}).catch(() => [])).sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}))) {
      if (!e.isDirectory() || !courseId(e.name)) continue;
      const text = await readText(path.join(coursesDir, e.name, "course.md")); if (text == null) continue;
      const c = parseCourse(text), used = new Set(), lectures = [];
      for (const l of c.lectures) {
        const entries = []; for (const x of l.entries) { const r = await resolveEntry(e.name, x); if (r.rel) used.add(r.rel); delete r.rel; entries.push(r); }
        lectures.push({title: l.title, notes: l.notes, entries});
      }
      const more = [], material = path.join(coursesDir, e.name, "material");   // files of material/ that course.md does not mention
      const walk = async (d, depth) => {
        for (const x of (await fs.readdir(d, {withFileTypes: true}).catch(() => [])).sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}))) {
          if (x.name.startsWith(".") || more.length >= 200) continue;
          const f = path.join(d, x.name);
          if (x.isDirectory()) { if (depth < 3) await walk(f, depth + 1); continue; }
          if (!x.isFile() || used.has(f)) continue;
          const rel = path.relative(material, f).split(path.sep).join("/");
          more.push(await resolveEntry(e.name, {key: "more", label: "", target: rel}).then((r) => (delete r.rel, r)));
        }
      };
      await walk(material, 0);
      out.push({id: e.name, title: c.title || e.name, intro: c.intro, lectures, more});
    }
    return out;
  }

  // ---- data files: like Notebook Kit, files and modules live next to the notebook; files/ works too
  async function findFile(rel, nb) { // exact path first (next to the notebook, in files/, in the project folder), then the same name in a subfolder
    const nbDir = nb && !isInfo(nb) && nameOk(nb) && nb.includes("/") ? path.dirname(file(nb)) : null;   // a notebook in a subfolder: files next to it come first
    const roots = [...(nbDir ? [nbDir] : []), filesDir, dir];
    for (const root of roots) {
      const exact = path.resolve(root, rel);
      if ((exact === root || exact.startsWith(root + path.sep)) && !(exact.endsWith(".html") && root !== filesDir) && (await isFile(exact))) return exact; // never expose notebooks themselves
    }
    const base = path.basename(rel), hits = [];
    const walk = async (d) => { for (const e of await fs.readdir(d, {withFileTypes: true}).catch(() => [])) { const f = path.join(d, e.name); if (e.isDirectory()) await walk(f); else if (e.name === base && !f.endsWith(".html")) hits.push(f); } };
    for (const root of roots) await walk(root);
    return hits[0] ?? null;
  }
  async function readData(rel, nb) {
    const f = await findFile(rel, nb);
    return f ? {type: MIME[path.extname(f).toLowerCase()] ?? "application/octet-stream", bytes: await fs.readFile(f)} : null;
  }
  // Copy a data file (name and base64 content, as the page sends it) into the files folder. An existing file is never overwritten: "x.csv" becomes "x-2.csv".
  async function addDataFile(name, data, folder, sub) {   // folder: a folder of the project (the tree panel's drop target); default: the files folder; sub: a subfolder of the files folder ("images")
    if (typeof data !== "string" || typeof name !== "string") throw new Error("A file name and its content are needed");
    if (data.length > 140e6) throw new Error("The file is too large (limit: about 100 MB)");
    const base = path.basename(name.replace(/\\/g, "/")).trim().replace(/[^\p{L}\p{N}._ -]+/gu, "_").replace(/^[.\s]+/, "").slice(0, 120);
    if (!base) throw new Error("This file name cannot be used");
    const target = folder === "." ? dir : folder ? inside(String(folder)) : filesDir;   // "." is the project folder itself
    if (sub !== undefined && !folder) {   // a subfolder of the files folder; the name returned is relative to it, like the names FileAttachment uses
      const t = path.resolve(filesDir, String(sub));
      if (typeof sub !== "string" || !sub || t === filesDir || !t.startsWith(filesDir + path.sep)) throw new Error("This folder cannot be used");
      return await writeUnique(t, base, data, path.relative(filesDir, t).split(path.sep).join("/") + "/");
    }
    return await writeUnique(target, base, data, null, folder);
  }
  async function writeUnique(target, base, data, prefix, folder) {   // never overwrites: "x.png" becomes "x-2.png"
    const ext = path.extname(base), stem = base.slice(0, base.length - ext.length);
    await fs.mkdir(target, {recursive: true});
    let n = base, k = 2;
    for (;;) {
      try { await fs.writeFile(path.join(target, n), Buffer.from(data, "base64"), {flag: "wx"}); return {name: prefix ? prefix + n : folder ? path.relative(dir, path.join(target, n)).split(path.sep).join("/") : n}; }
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
  // A Markdown cell can be wrapped in <div class="lop-text" style="…"> (the Text layout of the editor). The runtime's Markdown does not read
  // Markdown inside an HTML block, so the inner text is compiled alone and the style is put on the rendered result.
  const LOP_TEXT = /^<div class="lop-text" style="([^"]*)">\n\n([\s\S]*?)\n*<\/div>\s*$/;
  async function compileCell({id, type, value, attrs}) {
    let name = null, textStyle = null;
    if (type === "text/markdown") { const m = LOP_TEXT.exec(value); if (m) { textStyle = m[1]; value = m[2]; } }
    let source = value;
    try {
      if (type === OJS_TYPE) ({name, expression: source} = ojsToExpression(value)); // classic cell: one named variable
      else if (type in LANG_OBJ) source = rSource(value, attrs, LANG_OBJ[type]);
      else source = wrap(type, value);
      if (type === "module" || type === TS_TYPE || (type === OJS_TYPE && !name)) source = rewriteImports(source, local);
      const t = await transpile({id: +id || 1, mode: type === TS_TYPE ? "ts" : "js", value: source, pinned: false, hidden: false});
      let body = String(t.body).replace(/(["'`])npm:([^"'`]+)\1/g, (_, q, spec) => JSON.stringify(cdn(spec)));
      if (textStyle) body = body.replace("return (\n", () => `return ((n) => { if (n?.classList) { n.classList.add("lop-text"); n.style.cssText += ${JSON.stringify(textStyle)}; } return n; })(\n`);
      return {name, body, source, inputs: t.inputs ?? [], outputs: t.outputs ?? []};
    } catch (e) { return {error: e.message, source}; }
  }

  // The stand-alone page of a notebook (see export.js). `embed`: put the data files into it.
  // `print`: the print preview (Export ▸ Print / Save as PDF): {code: indexes of the cells whose code is open in the editor, w: the notebook's width there}
  async function exportPage(n, embed, print = null) {
    return buildExport(parse(await readNb(n)), {compileCell, embed, print: print && {...print, name: n}, dtSource: await fs.readFile(path.join(assetsDir, "datatable.js"), "utf8"), readData: (rel) => readData(rel, n), assetsDir});
  }

  // A copy of a notebook, titled "<title> Fork" (then "Fork 2", …); its file name follows the title like a rename does, and is a .onb notebook.
  // The copy can be changed: a readonly attribute of the original is left out. The fork of an info notebook goes into the project folder itself.
  async function forkNotebook(from) {
    const text = await readNb(from);
    const stem = (x) => x.trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_-]+/gu, "_").replace(/_{2,}/g, "_").slice(0, 100).replace(/^[_-]+|[_-]+$/g, "");
    const pre = !isInfo(from) && from.includes("/") ? from.slice(0, from.lastIndexOf("/") + 1) : "";   // the copy stays in the folder of the original
    const oldTitle = parse(text).title; let title = `${oldTitle} Fork`, k = 2, n = `${pre}${stem(title)}.onb`;
    while (await exists(file(n))) { title = `${oldTitle} Fork ${k++}`; n = `${pre}${stem(title)}.onb`; }
    const cut = text.search(/<script\b/), head = cut < 0 ? text : text.slice(0, cut);
    const titleHtml = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const copy = head.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${titleHtml}</title>`).replace(/(<notebook\b[^>]*?)\s+readonly(?:="[^"]*")?(?=[\s>])/, "$1") + (cut < 0 ? "" : text.slice(cut)); // the rest of the file is copied untouched
    await fs.writeFile(file(n), copy, {flag: "wx"});
    return {name: n, title, path: file(n)};
  }

  // The file text for what the page sends (title and cells): the notebook's own settings (theme, readonly, …) stay as they are in the file.
  async function notebookText(n, body) {
    const prev = await st.read(n).then(parse, () => null);
    const nbAttrs = {...(body.nbAttrs ?? prev?.nbAttrs)}, last = lastId(prev);   // ids of cells that were just deleted are not given again
    if (last) nbAttrs["last-id"] = String(last);
    return serialize({...body, theme: body.theme ?? prev?.theme, nbAttrs});
  }

  // ---- the project folder as a tree: folders, notebooks (.html) and other files; names that start with a dot and node_modules are left out
  async function walkProject(maxEntries = 5000) {
    const out = [];
    const walk = async (d, rel, depth) => {
      const list = (await fs.readdir(d, {withFileTypes: true}).catch(() => [])).filter((e) => !e.name.startsWith(".") && e.name !== "node_modules").sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
      for (const e of list) {
        if (out.length >= maxEntries) return;
        if (coursesDir && path.join(d, e.name) === coursesDir) continue;   // the courses are not notebooks of the project: they have their own panel
        const p = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) { out.push({path: p, kind: "dir"}); if (depth < 12) await walk(path.join(d, e.name), p, depth + 1); }
        else if (e.isFile()) out.push({path: p, kind: e.name.endsWith(".html") ? "notebook" : "file"});
      }
    };
    await walk(dir, "", 0);
    return out;
  }
  // changes to the tree: new folder, rename or move (a folder, a notebook, any file), delete (a file, or an empty folder)
  async function changeTree(op, body) {
    if (op === "mkdir") { await fs.mkdir(inside(String(body.path ?? "")), {recursive: true}); return {ok: true}; }
    if (op === "delete") {
      const f = inside(String(body.path ?? "")), s = await fs.stat(f).catch(() => null);
      if (!s) throw new Error("Not found");
      if (s.isDirectory()) { if ((await fs.readdir(f)).some((x) => !x.startsWith("."))) throw new Error("The folder is not empty"); await fs.rm(f, {recursive: true, force: true}); }
      else { await fs.unlink(f); if (trashDir && f.endsWith(".html")) await fs.rm(trashFile(String(body.path).slice(0, -5)), {force: true}).catch(() => {}); }
      return {ok: true};
    }
    if (op === "rename") {
      const from = String(body.from ?? ""), to = String(body.to ?? ""), a = inside(from), b = inside(to);
      if (!(await exists(a))) throw new Error("Not found");
      if (b === a) return {path: to};
      if (b.toLowerCase() !== a.toLowerCase() && (await exists(b))) throw new Error(`“${to}” already exists`);
      if (b.startsWith(a + path.sep)) throw new Error("A folder cannot be moved into itself");
      await fs.mkdir(path.dirname(b), {recursive: true}); await fs.rename(a, b);
      if (trashDir) {   // deleted cells go with the notebook (or with every notebook of a moved folder)
        const t = (r) => path.join(trashDir, r);
        if (from.endsWith(".html") && to.endsWith(".html")) { await fs.mkdir(path.dirname(t(to.slice(0, -5) + ".json")), {recursive: true}); await fs.rename(t(from.slice(0, -5) + ".json"), t(to.slice(0, -5) + ".json")).catch(() => {}); }
        else if ((await fs.stat(b)).isDirectory() && (await exists(t(from)))) { await fs.mkdir(path.dirname(t(to)), {recursive: true}); await fs.rename(t(from), t(to)).catch(() => {}); }
      }
      return {path: to};
    }
    throw new Error("Unknown operation");
  }

  // ---- the JSON requests the page makes: api("GET", "/api/notebooks/x") -> {status, body, type?}
  async function api(method, p, body = {}, query = new URLSearchParams()) {
    const ok = (b, status = 200) => ({status, body: b}), fail = (status, message) => ({status, body: {error: message}});
    try {
      if (p === "/api/tree" && method === "GET") return ok({root: path.basename(dir), entries: await walkProject()});
      if (p === "/api/tree" && method === "POST") { try { return ok(await changeTree(String(body.op), body)); } catch (e) { return fail(400, e.message); } }
      if (p === "/api/courses" && method === "GET") return ok(await listCourses());
      if (p === "/api/files" && method === "GET") return ok(await listDataFiles());
      if (p === "/api/files" && method === "POST") return ok(await addDataFile(body.name, body.data, body.dir, body.sub)); // a data file chosen in the page: copied into the files folder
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
        const names = (await walkProject()).filter((e) => e.kind === "notebook").map((e) => e.path.slice(0, -5)).sort();
        return ok(await Promise.all(names.map(async (name) => { // one unreadable file must not break the list
          try { return {name, title: parse(await st.read(name)).title}; } catch { return {name, title: name}; }
        })));
      }
      let m = /^\/api\/export\/([^/]+)$/.exec(p);
      if (m && method === "GET") return {status: 200, type: "text/html; charset=utf-8", body: query.get("notebook") === "1" ? await readNb(decodeURIComponent(m[1])) : await exportPage(decodeURIComponent(m[1]), query.get("download") === "1",
        query.get("print") === "1" ? {code: (query.get("code") ?? "").split(",").filter((x) => /^\d+$/.test(x)).map(Number), w: Math.min(3000, Math.max(300, +query.get("w") || 1000))} : null)};
      m = /^\/api\/notebooks\/([^/]+)\/(fork|rename)$/.exec(p); // fork: a copy titled "<title> Fork"; rename: the file takes a new name
      if (m && method === "POST") {
        const from = decodeURIComponent(m[1]);
        if (isInfo(from) && m[2] === "fork") { if (!(await isFile(infoFile(from)))) return fail(404, `No such notebook “${from}”`); return ok(await forkNotebook(from)); }
        if (isInfo(from)) return fail(403, READ_ONLY);
        const src = file(from);
        if (!(await exists(src))) return fail(404, `No notebook called “${from}”`);
        if (m[2] === "fork") return ok(await forkNotebook(from));
        const to = String(body.to ?? "");
        let dest; try { dest = file(to); } catch (e) { return fail(400, e.message); }
        if (to !== from && dest.toLowerCase() !== src.toLowerCase() && (await exists(dest))) return fail(409, `A notebook called “${to}” already exists`);
        if (dest !== src) { await fs.mkdir(path.dirname(dest), {recursive: true}); await fs.rename(src, dest); }
        if (trashDir && dest !== src) { await fs.mkdir(path.dirname(trashFile(to)), {recursive: true}); await fs.rename(trashFile(from), trashFile(to)).catch(() => {}); }   // its deleted cells go with it
        return ok({name: to});
      }
      m = /^\/api\/notebooks\/([^/]+)\/trash(?:\/([^/]+))?$/.exec(p); // deleted cells: GET list (newest first), POST keep one, DELETE <id> forget one, DELETE without id forget all
      if (m) {
        if (!trashDir) return fail(404, "Deleted cells are not kept in this version");
        const n = decodeURIComponent(m[1]), id = m[2] && decodeURIComponent(m[2]);
        if (isInfo(n)) return method === "GET" ? ok([]) : fail(403, READ_ONLY);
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
        if (isInfo(n)) { if (method !== "GET") return fail(403, READ_ONLY); try { return ok({...parse(await readNb(n)), info: true}); } catch { return fail(404, `No such notebook “${n}”`); } }
        if (method === "GET") return ok(parse(await st.read(n)));
        if (method === "PUT") { await st.write(n, await notebookText(n, body)); return ok({ok: true}); }
        if (method === "DELETE") { await fs.unlink(file(n)); return ok({ok: true}); }
      }
      return fail(404, "Not found");
    } catch (e) { return fail(500, e.message); }
  }

  return {api, file, isInfo, courseFile, listCourses, notebookText, compileCell, findFile, readData, listDataFiles, loadTemplates, exportPage, forkNotebook};
}
