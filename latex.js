// Export ▸ LaTeX: a .zip with main.tex, one PDF per figure and one .tex file per table, made from the notebook that is open (nothing runs
// again, so the results of R and Python are there too). main.tex holds the text and includes the other files, so a later export can replace
// figures/ and tables/ while the text goes on being edited elsewhere.
import {isGraphic, REF} from "./refs.js";

const PREFIX = {figure: "fig", table: "tab", equation: "eq"};
const UNICODE = {"−": "$-$", "≤": "$\\leq$", "≥": "$\\geq$", "≠": "$\\neq$", "≈": "$\\approx$", "×": "$\\times$", "±": "$\\pm$", "·": "$\\cdot$", "→": "$\\rightarrow$", "▸": "$\\triangleright$", "←": "$\\leftarrow$", "°": "\\textdegree{}", "²": "\\textsuperscript{2}", "³": "\\textsuperscript{3}", "…": "\\dots{}",
  ...Object.fromEntries([..."αβγδεζηθικλμνξπρστυφχψω"].map((c, i) => [c, `$\\${"alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi chi psi omega".split(" ")[i]}$`])),
  ...Object.fromEntries([..."ΓΔΘΛΞΠΣΦΨΩ"].map((c, i) => [c, `$\\${"Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega".split(" ")[i]}$`]))};
const SPECIAL = {"\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", $: "\\$", "&": "\\&", "#": "\\#", "%": "\\%", _: "\\_", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}"};
export const esc = (s) => String(s).replace(/[\\{}$&#%_^~]|[^\x00-\x7f]/g, (c) => SPECIAL[c] ?? UNICODE[c] ?? c);
const url = (s) => String(s).replace(/[\\{}%#]/g, (c) => "\\" + c);

// text with @labels -> LaTeX
function withRefs(text, labels) {
  let out = "", at = 0;
  for (const m of text.matchAll(REF)) {
    const l = labels.get(m[2]); if (!l) continue;
    const start = m.index + m[1].length;
    out += esc(text.slice(at, start)) + l; at = start + m[2].length + 1;
  }
  return out + esc(text.slice(at));
}
const caption = (text, labels) => text.split(/(\$[^$]+\$|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/).map((p) =>
  /^\$.+\$$/.test(p) ? p : /^`.+`$/.test(p) ? `\\texttt{${esc(p.slice(1, -1))}}` : /^\*\*.+\*\*$/.test(p) ? `\\textbf{${withRefs(p.slice(2, -2), labels)}}` : /^\*.+\*$/.test(p) ? `\\emph{${withRefs(p.slice(1, -1), labels)}}` : withRefs(p, labels)).join("");

// ---- the text of a Markdown or HTML output
function prose(node, ctx) {
  if (node.nodeType === 3) return esc(node.data);
  if (node.nodeType !== 1) return "";
  const el = node, tag = el.localName, all = () => [...el.childNodes].map((n) => prose(n, ctx)).join("");
  if (el.classList.contains("lop-caption")) return "";   // it goes into \caption
  const own = ctx.info(el);   // a table or an image with a caption or a label
  if (own?.number && own.kind === "table") return ctx.table(el, own);
  if (own?.number && own.kind === "figure") return ctx.image(el.matches("img") ? el : el.querySelector("img"), own) + (el.matches("img") ? "" : all());
  if (tag === "img") return ctx.image(el);
  if (el.classList.contains("lop-ref")) return ctx.labels.get(el.dataset.label) ?? esc(el.textContent);
  if (el.classList.contains("katex-display") || el.classList.contains("katex")) {
    const src = el.querySelector("annotation")?.textContent ?? "";
    return el.classList.contains("katex-display") ? `\n\\[\n${src.trim()}\n\\]\n` : `$${src.trim()}$`;
  }
  const h = /^h([1-6])$/.exec(tag);
  if (h) {
    if (el === ctx.titleEl) return "";
    const level = ["section", "subsection", "subsubsection", "paragraph"][Math.min(3, +h[1] - ctx.top)];
    return `\n\\${level}{${all().trim()}}\n`;
  }
  if (tag === "p") return `\n${all().trim()}\n`;
  if (tag === "br") return "\\\\\n";
  if (tag === "hr") return "\n\\medskip\\hrule\\medskip\n";
  if (tag === "strong" || tag === "b") return `\\textbf{${all()}}`;
  if (tag === "em" || tag === "i") return `\\emph{${all()}}`;
  if (tag === "sup") return `\\textsuperscript{${all()}}`;
  if (tag === "sub") return `\\textsubscript{${all()}}`;
  if (tag === "code") return `\\texttt{${esc(el.textContent)}}`;
  if (tag === "pre") return `\n\\begin{verbatim}\n${el.textContent.replace(/\n+$/, "")}\n\\end{verbatim}\n`;
  if (tag === "blockquote") return `\n\\begin{quote}${all()}\\end{quote}\n`;
  if (tag === "ul" || tag === "ol") { const env = tag === "ul" ? "itemize" : "enumerate"; return `\n\\begin{${env}}\n${[...el.children].map((li) => `\\item ${prose(li, ctx).trim()}\n`).join("")}\\end{${env}}\n`; }
  if (tag === "a") { const href = el.getAttribute("href") ?? ""; return /^(https?|mailto):/.test(href) ? `\\href{${url(href)}}{${all()}}` : all(); }
  if (tag === "table") { const t = tableData(el); return t ? `\n\\begin{center}\n${tabular(t, false)}\\end{center}\n` : ""; }
  if (["style", "script", "input", "button", "select", "textarea", "form", "svg", "canvas", "video"].includes(tag)) return "";
  return all();
}

// ---- tables: what the page shows. A Data table: the rows that are in view
function tableData(table) {
  const scroll = table.closest(".dt-scroll"), view = scroll?.getBoundingClientRect();
  const headRow = [...table.querySelectorAll(":scope > thead > tr")].at(-1) ?? table.querySelector("tr");
  if (!headRow) return null;
  const head = [...headRow.children], keep = head.map((th) => !th.classList.contains("idx") && !th.querySelector("input[type=checkbox], input[type=radio]"));
  const rows = [...table.querySelectorAll(":scope > tbody > tr, :scope > tfoot > tr, :scope > tr")].filter((tr) => {
    if (tr === headRow || tr.classList.contains("sp")) return false;
    if (!view) return true;
    const r = tr.getBoundingClientRect(); return r.bottom > view.top + head[0].offsetHeight + 4 && r.top < view.bottom - 4;
  });
  const text = (td) => (td?.textContent ?? "").replace(/\s+/g, " ").trim();
  const cols = head.map((th, j) => j).filter((j) => keep[j] && (text(head[j]) || rows.some((tr) => text(tr.children[j]))));   // Inputs.table without a selection keeps an empty column
  return {
    head: cols.map((j) => text(head[j].querySelector(".hn > .grow") ?? head[j])),   // a Data table header also holds a chart and menus
    align: cols.map((j) => { const td = rows[0]?.children[j]; const a = td && getComputedStyle(td).textAlign; return a === "right" || a === "end" ? "r" : a === "center" ? "c" : "l"; }),
    rows: rows.map((tr) => cols.map((j) => text(tr.children[j])))
  };
}
function tabular(t, long) {
  const line = (cells) => cells.map((c) => (/^< \d/.test(c) ? "$<$ " + c.slice(2) : esc(c))).join(" & ") + " \\\\\n";
  const env = long ? "longtable" : "tabular", head = `\\toprule\n${line(t.head)}\\midrule\n`;
  return `\\begin{${env}}{${t.align.join("")}}\n${long ? "\\loptablecaption\n" + head + "\\endhead\n" : head}${t.rows.map(line).join("")}\\bottomrule\n\\end{${env}}\n`;
}

// ---- figures: everything that is drawn in an output, as one PDF (vector); PNG when its letters are not in the PDF's standard font
const CDN = "https://cdn.jsdelivr.net/npm/";   // svg2pdf adds itself to the jsPDF it imports: the versions have to match
let libs;
const pdfLibs = () => (libs ??= import(CDN + "jspdf@2.5.1/+esm").then(async (m) => { await import(CDN + "svg2pdf.js@2.2.4/+esm"); return m.jsPDF; }).catch((e) => { libs = null; throw e; }));
const WINANSI = /^[\x00-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
const plain = (s) => s.replace(/^\s*[↑↓←→]\s+|\s+[↑↓←→]\s*$/g, "").replace(/−/g, "-")   /* the arrows of Plot's axis labels and the minus sign are not in the standard fonts */
  .replace(/[   ]/g, " ");
const STYLE = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "font-size", "font-weight", "font-style", "text-anchor", "dominant-baseline", "display", "visibility", "stop-color", "stop-opacity"];

function inlineSvg(svg, w, h) {   // a copy that looks the same without the page's stylesheets
  const copy = svg.cloneNode(true), from = [svg, ...svg.querySelectorAll("*")], to = [copy, ...copy.querySelectorAll("*")];
  from.forEach((e, i) => {
    if (e.localName === "style" || e.closest("defs") && e.localName !== "stop") return;
    const s = getComputedStyle(e);
    for (const p of STYLE) { const v = s.getPropertyValue(p); if (v) to[i].style.setProperty(p, v.replace(/url\("[^#]*#/, 'url("#')); }
    to[i].style.fontFamily = "helvetica";
    to[i].style.fontWeight = +s.fontWeight >= 600 ? "bold" : "normal";   // svg2pdf has no weights like "400": it would fall back to Times
    if (e.localName === "rect") for (const a of ["width", "height"]) if (e.getAttribute(a)?.endsWith("%")) to[i].setAttribute(a, e[a].baseVal.value);   // the swatches of a legend
    if (e.localName === "text" || e.localName === "tspan") for (const n of to[i].childNodes) if (n.nodeType === 3) n.data = plain(n.data);
  });
  copy.querySelectorAll("style").forEach((s) => s.remove());
  if (!copy.getAttribute("viewBox")) copy.setAttribute("viewBox", `0 0 ${parseFloat(svg.getAttribute("width")) || w} ${parseFloat(svg.getAttribute("height")) || h}`);
  copy.setAttribute("width", w); copy.setAttribute("height", h); copy.style.cssText += ";margin:0;width:" + w + "px;height:" + h + "px;max-width:none;overflow:visible";
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return copy;
}
async function svgFile(img) {   // an R or matplotlib plot is an <img> of an SVG: its drawing, or null
  const r = await fetch(img.src); if (!/svg/.test(r.headers.get("content-type") ?? "")) return null;
  return new DOMParser().parseFromString(await r.text(), "image/svg+xml").documentElement;
}
async function figure(out) {
  const skip = "form, button, select, textarea, .dt-bar, .dt-searchw, .katex, table, figure > h2";
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== "hidden"; };
  const marks = [...out.querySelectorAll("svg, canvas, img")].filter((e) => !e.parentElement.closest("svg") && !e.closest(skip) && shown(e));
  const texts = [], walker = document.createTreeWalker(out, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, p = n.parentElement;
    if (!n.data.trim() || p.closest("svg, style, script, " + skip) || !shown(p)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect(); if (r.width) texts.push({text: plain(n.data.replace(/\s+/g, " ").trim()), r, s: getComputedStyle(p)});
  }
  const boxes = [...marks.map((m) => m.getBoundingClientRect()), ...texts.map((t) => t.r)];
  const left = Math.min(...boxes.map((r) => r.left)), top = Math.min(...boxes.map((r) => r.top));
  const width = Math.max(...boxes.map((r) => r.right)) - left, height = Math.max(...boxes.map((r) => r.bottom)) - top;
  const items = [];
  for (const m of marks) {
    const r = m.getBoundingClientRect(), box = {x: r.left - left, y: r.top - top, w: r.width, h: r.height};
    const svg = m.localName === "svg" ? m : m.localName === "img" ? await svgFile(m) : null;
    items.push({...box, svg, el: m});
  }
  const hidden = Object.assign(document.createElement("div"), {style: "position:absolute;left:-10000px;top:0;color:#000"}); document.body.append(hidden);
  try {
    const drawn = items.map((i) => {
      if (!i.svg) return i;
      if (i.svg === i.el) return {...i, svg: inlineSvg(i.svg, i.w, i.h)};
      const file = document.importNode(i.svg, true); hidden.append(file);
      return {...i, svg: inlineSvg(file, i.w, i.h)};
    });
    const vector = [...texts.map((t) => t.text), ...drawn.map((i) => i.svg?.textContent ?? "")].every((t) => WINANSI.test(plain(t)));
    if (vector) {
      const jsPDF = await pdfLibs(), k = 0.75, doc = new jsPDF({unit: "pt", format: [width * k, height * k], orientation: width >= height ? "l" : "p", compress: true});
      for (const i of drawn) {
        if (i.svg) { hidden.replaceChildren(i.svg); await doc.svg(i.svg, {x: i.x * k, y: i.y * k, width: i.w * k, height: i.h * k}); }
        else doc.addImage(bitmap(i.el, i.w, i.h), "PNG", i.x * k, i.y * k, i.w * k, i.h * k);
      }
      for (const t of texts) {
        doc.setFont("helvetica", +t.s.fontWeight >= 600 ? "bold" : t.s.fontStyle === "italic" ? "italic" : "normal");
        doc.setFontSize(parseFloat(t.s.fontSize) * k); doc.setTextColor(...rgb(t.s.color));
        doc.text(t.text, (t.r.left - left) * k, (t.r.top - top + t.r.height / 2) * k, {baseline: "middle"});
      }
      return {ext: "pdf", width, data: new Uint8Array(doc.output("arraybuffer"))};
    }
    const scale = 3, canvas = Object.assign(document.createElement("canvas"), {width: Math.ceil(width * scale), height: Math.ceil(height * scale)}), g = canvas.getContext("2d");
    g.scale(scale, scale);
    for (const i of drawn) {
      let src = i.el;
      if (i.svg) { src = new Image(); src.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(i.svg)); await src.decode(); }
      g.drawImage(src, i.x, i.y, i.w, i.h);
    }
    g.textBaseline = "middle";
    for (const t of texts) { g.font = `${t.s.fontStyle} ${t.s.fontWeight} ${t.s.fontSize} ${t.s.fontFamily}`; g.fillStyle = t.s.color; g.fillText(t.text, t.r.left - left, t.r.top - top + t.r.height / 2); }
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
    return {ext: "png", width, data: new Uint8Array(await blob.arrayBuffer())};
  } finally { hidden.remove(); }
}
const bitmap = (el, w, h) => { const c = Object.assign(document.createElement("canvas"), {width: Math.ceil(w * 3), height: Math.ceil(h * 3)}); c.getContext("2d").drawImage(el, 0, 0, c.width, c.height); return c.toDataURL("image/png"); };
const rgb = (css) => (css.match(/[\d.]+/g) ?? [0, 0, 0]).slice(0, 3).map(Number);

// an image of the text: PNG and JPEG as they are, an SVG as PDF, anything else drawn into a PNG
async function imageFile(img) {
  await img.decode();
  const r = await fetch(img.src), type = r.headers.get("content-type") ?? "";
  if (/png|jpe?g/.test(type)) return {ext: /png/.test(type) ? "png" : "jpg", data: new Uint8Array(await r.arrayBuffer())};
  if (/svg/.test(type)) {
    const box = Object.assign(document.createElement("div"), {style: "position:absolute;left:-10000px;top:0;width:max-content"});
    box.append(Object.assign(img.cloneNode(), {style: `width:${img.width}px;height:${img.height}px`})); document.body.append(box);
    try { await box.firstChild.decode(); return await figure(box); } finally { box.remove(); }
  }
  const png = bitmap(img, img.naturalWidth, img.naturalHeight);
  return {ext: "png", data: new Uint8Array(await (await fetch(png)).arrayBuffer())};
}

// ---- a .zip without compression
const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function zip(files) {
  const parts = [], central = []; let offset = 0;
  const num = (...pairs) => { const b = []; for (const [v, n] of pairs) for (let k = 0; k < n; k++) b.push((v >>> (8 * k)) & 255); return new Uint8Array(b); };
  for (const f of files) {
    const name = new TextEncoder().encode(f.name), data = typeof f.data === "string" ? new TextEncoder().encode(f.data) : f.data;
    let crc = -1; for (const b of data) crc = CRC[(crc ^ b) & 255] ^ (crc >>> 8); crc = (crc ^ -1) >>> 0;
    const common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc, 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
    parts.push(num([0x04034b50, 4], ...common), name, data);
    central.push(num([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0);
  return new Blob([...parts, ...central, num([0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2])], {type: "application/zip"});
}

// ---- the whole notebook. cells: [{el, out, type, source, hidden, open, note}], info(el): what startRefs() knows about a cell
export async function buildLatex({title, cells, info, all}) {
  const dark = document.documentElement.classList.contains("dark");
  document.documentElement.classList.remove("dark");   // paper is white: the charts are read in the light colours
  try {
    const shown = cells.filter((c) => !c.hidden);
    const labels = new Map();
    for (const i of all()) { if (i?.label && i.number && !i.twice) labels.set(i.label, `${{figure: "Figure", table: "Table", equation: "Equation"}[i.kind]}~\\ref{${PREFIX[i.kind]}:${i.label}}`); }
    const isText = (c) => c.type === "text/markdown" || c.type === "text/html" || (!info(c.el)?.kind && !!c.out.querySelector(":scope > div > :is(h1,h2,h3,h4,p,ul,ol,blockquote), :scope > :is(h1,h2,h3,h4,p,ul,ol,blockquote)"));
    const heads = shown.filter(isText).flatMap((c) => [...c.out.querySelectorAll("h1,h2,h3,h4,h5,h6")]);
    const titleEl = heads[0]?.localName === "h1" && shown.find(isText)?.out.contains(heads[0]) ? heads[0] : null;
    const ctx = {labels, titleEl, top: Math.min(6, ...heads.filter((h) => h !== titleEl).map((h) => +h.localName[1]))};
    const files = [], used = new Set(), body = [], problems = [];
    const fileName = (base) => { let n = base, k = 2; while (used.has(n)) n = `${base}-${k++}`; used.add(n); return n; };
    const titleText = titleEl ? titleEl.textContent.trim() : title;
    // tables and images inside the text: main.tex gets a mark where the file is made later (images have to be fetched)
    let cell, at = 0; const jobs = [];
    const head = (i) => `\\caption{${caption(i.caption || i.title, labels)}}${i.label ? `\\label{${PREFIX[i.kind]}:${i.label}}` : ""}`;
    const stem = (i) => fileName(i?.label || `cell-${cell.id}`);   // the label, else the id of the cell: neither changes when cells move
    Object.assign(ctx, {
      info,
      table(el, i) {
        const t = tableData(el); if (!t) return "";
        const name = `tables/${stem(i)}.tex`; files.push({name, data: tabular(t, false)});
        return `\n\\begin{table}[htbp]\n\\centering\n${head(i)}\\par\\medskip\n\\input{${name}}\n\\end{table}\n`;
      },
      image(img, i) {
        const base = stem(i), mark = `\u0000${jobs.length}\u0000`, where = at, width = Math.min(1, img.getBoundingClientRect().width / 700).toFixed(2);
        jobs.push(imageFile(img).then((f) => {
          const name = `figures/${base}.${f.ext}`, graphic = `\\includegraphics[width=${width}\\linewidth]{${name}}`;
          files.push({name, data: f.data});
          return i ? `\n\\begin{figure}[htbp]\n\\centering\n${graphic}\n${head(i)}\n\\end{figure}\n` : `\n\\begin{center}\n${graphic}\n\\end{center}\n`;
        }).catch((e) => { problems.push(`Cell ${where}: an image could not be fetched (${e?.message ?? e})`); return ""; }));
        return mark;
      }
    });
    for (const c of cells) {
      if (c.hidden) continue;
      cell = c; at = c.id;
      const i = info(c.el) ?? {};
      if (c.open && c.type !== "text/markdown" && c.type !== "application/x-datatable" && c.source.trim()) body.push(`\n\\begin{verbatim}\n${c.source.replace(/\n+$/, "")}\n\\end{verbatim}\n`);
      if (c.out.classList.contains("error")) { problems.push(`Cell ${at} shows an error and is left out`); continue; }
      if (c.type === "application/x-tex") {
        const src = c.source.split("\n").filter((l) => !/^\s*%\|/.test(l)).join("\n").trim(); if (!src) continue;
        const label = i.number ? `\\label{eq:${i.label}}` : "", star = i.number ? "" : "*";
        if (/\\begin\{(equation|align|gather|multline)/.test(src)) body.push(`\n${src}\n`);
        else body.push(`\n\\begin{equation${star}}${label}\n${/\\\\|&/.test(src) && !/\\begin\{/.test(src) ? `\\begin{aligned}\n${src}\n\\end{aligned}` : src}\n\\end{equation${star}}\n`);
        continue;
      }
      if (isText(c)) { const t = [...c.out.childNodes].map((n) => prose(n, ctx)).join("").trim(); if (t) body.push(`\n${t}\n`); continue; }
      const base = i.label || `cell-${c.id}`;
      const float = i.number ? head(i) : "";
      if ([...c.out.querySelectorAll("svg, canvas, img")].some(isGraphic)) {
        try {
          const f = await figure(c.out), name = `figures/${fileName(base)}.${f.ext}`;
          files.push({name, data: f.data});
          const graphic = `\\includegraphics[width=${Math.min(1, f.width / 700).toFixed(2)}\\linewidth]{${name}}`;
          body.push(i.number && i.kind === "figure" ? `\n\\begin{figure}[htbp]\n\\centering\n${graphic}\n${float}\n\\end{figure}\n` : `\n\\begin{center}\n${graphic}\n\\end{center}\n`);
        } catch (e) { problems.push(`Cell ${at}: the figure could not be made (${e?.message ?? e})`); }
      }
      for (const table of c.out.querySelectorAll("table")) {
        if (table.parentElement.closest("table, svg")) continue;
        const t = tableData(table); if (!t || !t.head.length) continue;
        const long = t.rows.length > 35, name = `tables/${fileName(base)}.tex`;
        const lop = table.closest(".lop-table"), note = lop?.querySelector(".note")?.textContent;
        if (lop?.table?.rows.length > t.rows.length) problems.push(`Cell ${at}: the table has ${lop.table.rows.length} rows, the first ${t.rows.length} are in the file`);
        files.push({name, data: (t.head.length > 8 ? "\\small\\setlength{\\tabcolsep}{4pt}\n" : "") + tabular(t, long) + (note ? `\n\\par\\smallskip{\\footnotesize ${esc(note)}}\n` : "")});
        const own = i.number && i.kind === "table" ? float : "";
        if (long) body.push(`\n\\def\\loptablecaption{${own ? own + "\\\\" : ""}}\n\\input{${name}}\n`);
        else body.push(own ? `\n\\begin{table}[htbp]\n\\centering\n${own}\\par\\medskip\n\\input{${name}}\n\\end{table}\n` : `\n\\begin{center}\n\\input{${name}}\n\\end{center}\n`);
      }
    }
    const made = await Promise.all(jobs), text = body.join("").replace(/\u0000(\d+)\u0000/g, (_, k) => made[k]);
    const tex = `% Made by LOP (Local Observable Plot). A later export writes this file again: keep your edited copy and take only figures/ and tables/.
\\documentclass[11pt,a4paper]{article}
\\usepackage{iftex}
\\ifPDFTeX\\usepackage[T1]{fontenc}\\usepackage[utf8]{inputenc}\\usepackage{textcomp}\\fi
\\usepackage[margin=25mm]{geometry}
\\usepackage{amsmath,amssymb,graphicx,booktabs,longtable}
\\usepackage[hidelinks]{hyperref}

\\title{${esc(titleText)}}
\\date{}

\\begin{document}
\\maketitle
${text}
\\end{document}
`;
    return {files: [{name: "main.tex", data: tex}, ...files], problems};
  } finally { document.documentElement.classList.toggle("dark", dark); }
}
