// Writes a notebook as one stand-alone HTML page: the compiled cells, the Observable runtime (from the CDN), the Data table, and — for a
// download — the data files the cells read with FileAttachment. Cells that produce no output (definitions, helper code) are hidden by
// the page's CSS, and so are all editor controls: the page only has the notebook's results and inputs.
import {promises as fs} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const RUNNABLE = new Set(["module", "text/x-typescript", "text/markdown", "text/html", "application/x-tex", "text/vnd.graphviz", "application/vnd.observable.javascript"]);
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const scriptJSON = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"); // safe inside <script>

const CSS = `
:root{--blue:#3b5fc0;--sans:"Poppins",system-ui,-apple-system,"Segoe UI",sans-serif;--serif:var(--sans);--sans-serif:var(--sans);--mono:"Source Code Pro",Menlo,Consolas,monospace}
*{box-sizing:border-box}
body{margin:0;font:300 16px/1.6 var(--serif);color:#111;background:#fff}
main{width:90%;margin:0 auto;padding:24px 0 80px}
#nb{display:flex;flex-wrap:wrap;margin:0 -8px}   /* side by side: a cell with data-w (percent) shares its row until the widths add up to 100 */
.cell{margin:3px 0;flex:0 0 100%;padding:0 8px}
.cell[data-w]{flex-basis:calc(var(--w) * 1%)}
@media (max-width:700px){.cell[data-w]{flex-basis:100%}}
.cell:not(:has(.out > *)){display:none}      /* no output = nothing to show */
.out{min-height:1.4em;padding:5px 0;overflow-x:auto}
.out.pending{opacity:.45}
.out.error{color:#b00020;font:13px var(--mono);white-space:pre-wrap}
.out h1,.out h2,.out h3{font-family:var(--sans)}
.out figure[class^="plot-"]{margin-left:0;margin-right:0}
.out :is(h1,h2,h3,h4,h5,h6,p,ul,ol,blockquote,pre,table,figure):first-child{margin-top:0}
.out :is(h1,h2,h3,h4,h5,h6,p,ul,ol,blockquote,pre,table,figure):last-child{margin-bottom:0}
.out .lop-text :is(h1,h2,h3){column-span:all}
.out .lop-text :is(pre,table,blockquote,figure,img,li){break-inside:avoid}
/* a Data table here is for looking: filter / sort / columns / slice and search work, saving settings into code does not exist */
.dt-save,.dt-name,.dt-src,.dt-db,.dt-addcol,.dt-run{display:none!important}
.lop-caption{margin:2px 0 6px;font-size:14px;line-height:1.45}.lop-caption b{font-weight:600}.lop-caption .warn{color:#c0392b}.lop-ref{color:var(--blue);cursor:pointer}
@media print{main{width:100%;padding:0}}
`;

// `print` (the print preview): {name, code, w}; the page then also gets every cell's source and exportprint.js, which lays it out in pages
export async function buildExport(nb, {compileCell, embed, print = null, dtSource, readData, assetsDir = here}) {
  const refsjs = await fs.readFile(path.join(assetsDir, "refs.js"), "utf8");
  const refs = await import("./refs.js");
  const compiled = await Promise.all(nb.cells.map(async (c, i) => {
    const base = {id: i + 1, hidden: !!c.hidden, width: c.attrs?.width, type: c.type, note: refs.cellNote(c.type, c.value)};   // width: the share of a row (side by side), see index.html
    if (!RUNNABLE.has(c.type) || !c.value.trim()) return {...base, skip: true};
    const t = await compileCell({id: i + 1, type: c.type, value: c.value});
    return t.error ? {...base, error: t.error} : {...base, name: t.name, body: t.body, inputs: t.inputs, outputs: t.outputs, module: /\bimport\.meta\b/.test(t.body)};
  }));

  const files = {};
  if (embed) { // every FileAttachment("…") with a literal name; the page then needs no server
    for (const c of nb.cells) for (const m of c.value.matchAll(/FileAttachment\(\s*["'`]([^"'`]+)["'`]/g)) {
      let name = m[1];
      if (/^https?:/.test(name)) continue;
      try { name = decodeURIComponent(name); } catch {}
      name = name.replace(/^\/?files\//, "").replace(/^(\.\/)+/, "").replace(/^\/+/, "");
      if (files[name] !== undefined) continue;
      const f = await readData(name).catch(() => null);
      files[name] = f ? {type: f.type, b64: f.bytes.toString("base64")} : null;
    }
    for (const k of Object.keys(files)) if (!files[k]) delete files[k];
  }

  const client = await fs.readFile(path.join(assetsDir, "exportclient.js"), "utf8");
  const data = {cells: compiled, files, datatable: dtSource, refsjs, lopmarks: await fs.readFile(path.join(assetsDir, "lop-marks.js"), "utf8"), lopdata: await fs.readFile(path.join(assetsDir, "lop-data.js"), "utf8")};
  if (print) { data.print = {...print, title: nb.title || "Notebook", src: nb.cells.map((c) => ({type: c.type, value: c.value}))}; data.printjs = await fs.readFile(path.join(assetsDir, "exportprint.js"), "utf8"); }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(nb.title || "Notebook")}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@observablehq/inspector@5/dist/inspector.css">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap">
<style>${CSS}</style>
</head>
<body>
<main id="nb"></main>
<script type="application/json" id="nb-data">${scriptJSON(data)}</script>
<script type="module">
${client.replace(/<\/script/gi, "<\\/script")}
</script>
</body>
</html>
`;
}
