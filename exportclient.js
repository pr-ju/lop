// The runtime of an exported notebook. export.js inlines this file into the page it writes, together with the compiled cells
// (JSON in <script id="nb-data">) and the source of datatable.js. It is a small copy of what index.html does when it runs cells,
// without the editor: no gutter, no code, no saving.
import {Runtime, Inspector, Library} from "https://cdn.jsdelivr.net/npm/@observablehq/runtime@5.9.9/dist/runtime.js";

const D = JSON.parse(document.getElementById("nb-data").textContent);
const NOOP = {pending() {}, fulfilled() {}, rejected() {}};
const lib = new Library();
const G = typeof lib.Generators === "function" ? lib.Generators() : lib.Generators;
const builtin = async (n) => (typeof lib[n] === "function" ? lib[n]() : lib[n]);
const {DataTable, Stats} = await import(URL.createObjectURL(new Blob([D.datatable], {type: "text/javascript"})));
const {createLop, Coordinator} = await import(URL.createObjectURL(new Blob([D.lopmarks], {type: "text/javascript"})));
const {titanic} = await import(URL.createObjectURL(new Blob([D.lopdata], {type: "text/javascript"})));
let lopLib;   // Lop: made when a cell first asks for it, with the Plot and d3 of the notebook
const values = new Map(); // last value of every top-level name (the Data table's expressions can use other cells' names)
globalThis.__dtScope = new Proxy({}, {has: (_, k) => typeof k === "string" && k !== "row" && k !== "d" && k !== "index" && values.has(k), get: (_, k) => (typeof k === "string" ? values.get(k) : undefined)});

const Mutable = (value) => {
  let change;
  const g = G.observe((c) => { change = c; if (value !== undefined) c(value); });
  return Object.defineProperty(g, "value", {get: () => value, set: (v) => void change((value = v))});
};

// FileAttachment: files that were embedded into the page, otherwise the server's /files/ route (the preview has no embedded files)
const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const FileAttachment = (file) => {
  let name = typeof file === "string" ? file : file instanceof URL ? file.href : file?.path ?? file?.name ?? String(file);
  const remote = /^https?:/.test(name) && new URL(name).origin !== location.origin;
  if (!remote) { try { if (/^https?:/.test(name)) name = new URL(name).pathname; } catch {} name = decodeURIComponent(name).replace(/^\/?files\//, "").replace(/^(\.\/)+/, "").replace(/^\/+/, ""); }
  const emb = D.files[name];
  const url = remote ? name : new URL("/files/" + name.split("/").map(encodeURIComponent).join("/"), location.href).href;
  const get = () => emb ? Promise.resolve(new Response(bytesOf(emb.b64), {headers: {"content-type": emb.type}}))
    : fetch(url).then((r) => (r.ok ? r : Promise.reject(new Error(`File not found: ${name}. This page was exported without it; export again from the notebook editor so the data files are embedded.`))));
  const csv = async ({typed = false, delimiter = ","} = {}) => {
    const d3 = await builtin("d3"), text = await get().then((r) => r.text());
    return d3.dsvFormat(delimiter).parse(text, typed ? d3.autoType : undefined);
  };
  return {name, url: async () => (emb ? URL.createObjectURL(await get().then((r) => r.blob())) : url), text: () => get().then((r) => r.text()), json: () => get().then((r) => r.json()),
    blob: () => get().then((r) => r.blob()), arrayBuffer: () => get().then((r) => r.arrayBuffer()), csv, tsv: (o) => csv({...o, delimiter: "\t"}),
    image: async () => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => no(new Error(`Cannot load ${name}`)); get().then((r) => r.blob()).then((b) => { i.src = URL.createObjectURL(b); }, no); })};
};
const width = () => G.observe((notify) => {
  const nbEl = document.getElementById("nb"); let w = nbEl.clientWidth; notify(w);
  const ro = new ResizeObserver(() => { if (nbEl.clientWidth !== w) { w = nbEl.clientWidth; notify(w); } });
  ro.observe(nbEl);
  return () => ro.disconnect();
});

const runtime = new Runtime({...lib, Mutable: () => Mutable, DataTable: () => DataTable, Stats: () => Stats, titanic: () => titanic, Coordinator: () => Coordinator, Lop: () => (lopLib ??= Promise.all([builtin("Plot"), builtin("d3")]).then(([P, d3]) => createLop(P, d3))), FileAttachment: () => FileAttachment, width});
const main = runtime.module();
const el = (tag, cls) => Object.assign(document.createElement(tag), {className: cls ?? ""});
const render = (v) => { const d = el("div"); new Inspector(d).fulfilled(v); return d; };
const renderError = (e) => { const d = el("div"); new Inspector(d).rejected(e); return d; };
const fail = (c, e) => { c.out.className = "out error"; c.out.replaceChildren(renderError(e)); };

// DataTable(data, {name: "x"}): the rows shown become the notebook variable `x`
function registerDT(c, host) {
  const n = host.dtName;
  if (!/^[A-Za-z_$][\w$]*$/.test(n) || c.dtName === n) return;
  const v = main.variable(NOOP);
  v.define(n, [], () => G.observe((notify) => { notify(host.value); const f = () => { values.set(n, host.value); notify(host.value); }; host.addEventListener("input", f); return () => host.removeEventListener("input", f); }));
  c.vars.push(v); c.dtName = n; values.set(n, host.value);
}

function define(c, t, fn) {
  const direct = t.name ?? null, outputs = direct ? [] : t.outputs, hasView = t.inputs.includes("view");
  const hasDisplay = hasView || t.inputs.includes("display");
  const rest = t.inputs.filter((i) => i !== "display" && i !== "view");
  const dn = `display ${c.id}`, vn = `view ${c.id}`;
  const mk = (n, ins, def, obs) => { const v = main.variable(obs ?? NOOP); v.define(n, ins, def); c.vars.push(v); };
  if (hasDisplay) { // per-cell display(): the first call after a (re)run clears the previous output
    mk(dn, rest, () => {
      const g = ++c.dgen; let first = true;
      return (value) => {
        if (g !== c.dgen) throw new Error("stale display");
        if (first) { c.out.replaceChildren(); first = false; }
        c.out.append(render(value)); c.last = value; if (value?.dtName) registerDT(c, value); return value;
      };
    });
    if (hasView) mk(vn, [dn, "Generators"], (d, Gen) => (input) => (d(input), Gen.input(input)));
  }
  const inputs = t.inputs.map((i) => (i === "display" ? dn : i === "view" ? vn : i));
  mk(direct ?? (outputs.length ? `cell ${c.id}` : null), inputs, fn, {
    pending() { c.out.classList.add("pending"); },
    fulfilled(v) {
      c.out.className = "out";
      if (direct) values.set(direct, v);
      if (!hasView && !outputs.length && v !== undefined && v !== c.last) c.out.replaceChildren(render(v));
    },
    rejected(e) { fail(c, e); }
  });
  for (const o of outputs) mk(o, [`cell ${c.id}`], (x) => x[o], {...NOOP, fulfilled: (v) => values.set(o, v)});
}

async function prepare(c) {
  if (c.error) return {c, error: new SyntaxError(c.error)};
  try {
    let fn;
    try { if (c.module) throw 0; fn = (0, eval)(`(${c.body})`); }
    catch { fn = (await import(URL.createObjectURL(new Blob([`export default (${c.body});`], {type: "text/javascript"})))).default; }
    return {c, fn};
  } catch (error) { return {c, error}; }
}

// One section per cell, in notebook order. A section without anything in its output is hidden by the page's CSS.
const nb = document.getElementById("nb"), cells = D.cells.map((c) => {
  const section = el("section", "cell"), out = el("div", "out"); section.append(out);
  section.hidden = !!c.hidden; nb.append(section);
  const w = parseFloat(c.width); if (w > 0 && w < 100) { section.dataset.w = w; section.style.setProperty("--w", w); }
  return {...c, out, vars: [], dgen: 0, last: undefined};
});
const done = await Promise.all(cells.filter((c) => !c.skip).map(prepare));   // compile everything first, then define the whole graph in one step
for (const p of done) {
  if (p.error) fail(p.c, p.error);
  else define(p.c, p.c, p.fn);
}

// captions and @references, as in the editor
const {startRefs} = await import(URL.createObjectURL(new Blob([D.refsjs], {type: "text/javascript"})));
startRefs({root: nb, cells: () => cells.map((c) => ({el: c.out.parentElement, out: c.out, type: c.type, note: c.note, hidden: c.hidden})), tex: async (s) => (await builtin("tex"))`${s}`});

// Export ▸ Print / Save as PDF: the notebook keeps running out of view, and exportprint.js copies it into pages (with an options panel)
if (D.print) (await import(URL.createObjectURL(new Blob([D.printjs], {type: "text/javascript"})))).startPrint(D.print, nb);
