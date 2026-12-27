// The print preview of a notebook (Export ▸ Print / Save as PDF). export.js inlines this file into the export page in print mode, and
// exportclient.js calls startPrint once the cells are defined. The notebook keeps running out of view (#nb, laid out at the width of the
// paper, so that charts are drawn for it); every change of an option copies it into pages with Paged.js. Only the pages print: the options
// panel and the live notebook never do. Print → "Save as PDF" in the browser's dialog then makes the PDF.
import {Previewer, Handler, registerHandlers} from "https://cdn.jsdelivr.net/npm/pagedjs@0.4.3/dist/paged.esm.js";

// Paged.js keeps an element marked data-break-inside="avoid" whole only when it starts below the page end; one that starts on the page
// is split all the same (a table between its rows). This moves such a break to just before the outermost marked element, unless that
// element already starts at the top of the page (then it is longer than a page and has to break).
class KeepWhole extends Handler {
  onOverflow(overflow, rendered, bounds) {
    if (!overflow) return;
    const c = overflow.startContainer;
    let el = c.nodeType === 1 ? c.childNodes[overflow.startOffset] || c : c.parentElement, keep = null;
    for (; el && el !== rendered; el = el.parentElement) if (el.dataset?.breakInside === "avoid") keep = el;
    if (!keep || keep.getBoundingClientRect().top <= bounds.top + 1) return;
    const range = document.createRange();
    range.setStartBefore(keep); range.setEndAfter(rendered.lastChild);
    return range;
  }
}
registerHandlers(KeepWhole);

const PAPER = {A4: [210, 297], Letter: [215.9, 279.4]};   // mm, portrait
const MARGIN = {top: 18, side: 15, bottom: 20};           // mm
const PX = 96 / 25.4;                                      // CSS px per mm
const DEFAULTS = {rows: "side", size: "fit", paper: "A4", orient: "portrait", code: "screen", keep: "on", footer: "on"};
const OPTIONS = [
  ["rows", "Cells side by side", [["side", "Side by side"], ["stack", "Stacked"]]],
  ["size", "Chart size", [["fit", "Fit the page"], ["width", "Paper width"], ["screen", "As on screen"]]],
  ["paper", "Paper", [["A4", "A4"], ["Letter", "Letter"]]],
  ["orient", "Orientation", [["portrait", "Portrait"], ["landscape", "Landscape"]]],
  ["code", "Code", [["screen", "As on screen"], ["none", "None"], ["all", "All cells"]]],
  ["keep", "Charts with their text", [["on", "Keep together"], ["off", "Fill pages"]]],
  ["footer", "Title and page numbers", [["on", "On"], ["off", "Off"]]],
];
// what is left out on paper: the toolbar and search of a Data table, and inputs (Inputs.table is a form too, but it is kept).
// The copy marks them with .lp-hide: Paged.js reads the page rules with its own CSS parser, which does not understand lists inside :is() or :not().
const INPUT = 'form[class^="inputs-"]:not(:has(table))', HIDE = `.dt-bar, .dt-searchw, ${INPUT}`, CONTROL = "button, input, select";

const UI_CSS = `
body.lop-print{background:#e9eaee}
#nb.lp-src{position:fixed;left:0;top:0;margin:0;opacity:0;pointer-events:none;z-index:-1}   /* the live notebook: running, but out of view */
#lp-panel{position:fixed;left:0;top:0;bottom:0;width:250px;overflow:auto;z-index:10;background:#fff;border-right:1px solid #d9dde3;padding:16px 16px 24px;font:13px var(--sans);color:#222}
#lp-panel h2{font:600 15px var(--sans);margin:0 0 2px}#lp-panel .sub{color:#777;font-size:12px;margin:0 0 14px;overflow-wrap:anywhere}
#lp-panel .opt{margin:0 0 11px}#lp-panel .opt>span{display:block;font-weight:500;margin-bottom:4px;color:#444}
#lp-panel .seg{display:flex;border:1px solid #cfd4db;border-radius:6px;overflow:hidden}
#lp-panel .seg button{flex:1;border:0;border-left:1px solid #cfd4db;background:#fff;padding:4px 4px;font:12px var(--sans);color:#333;cursor:pointer}
#lp-panel .seg button:first-child{border-left:0}#lp-panel .seg button:hover{background:#f3f4f6}
#lp-panel .seg button.on{background:#eef2fc;color:var(--blue);font-weight:600}
#lp-panel .print{width:100%;margin:6px 0 0;padding:8px;border:0;border-radius:6px;background:#2b3138;color:#fff;font:600 13px var(--sans);cursor:pointer}
#lp-panel .print:disabled{opacity:.5;cursor:default}
#lp-panel .busy{min-height:1.5em;margin:8px 0 0;color:#666;font-size:12px}
#lp-panel .note{margin:14px 0 0;color:#777;font-size:12px;line-height:1.45}
#lp-pages{margin-left:250px;padding:24px 0}
#lp-pages .pagedjs_pages{display:flex;flex-direction:column;align-items:center;gap:20px}
#lp-pages .pagedjs_page{background:#fff;box-shadow:0 2px 12px #0002}
@media print{#lp-panel,#nb.lp-src{display:none!important}body.lop-print{background:#fff}#lp-pages{margin:0;padding:0}#lp-pages .pagedjs_pages{display:block}#lp-pages .pagedjs_page{box-shadow:none}}
`;

// The stylesheet that Paged.js lays the pages out with: the page box, and the rules for the copy of the notebook. Rules for its look are
// anchored at .pagedjs_page (the copy's own wrapper does not reach every page); break rules use plain classes, because Paged.js matches
// them against the copy before it makes the pages.
function pageCSS(o, title, size) {
  const foot = o.footer === "on" ? `@bottom-left{content:${JSON.stringify(title)};font:8pt Poppins,sans-serif;color:#888}@bottom-right{content:counter(page) " / " counter(pages);font:8pt Poppins,sans-serif;color:#888}` : "";
  const pg = ".pagedjs_page";
  return `@page{size:${size[0]}mm ${size[1]}mm;margin:${MARGIN.top}mm ${MARGIN.side}mm ${MARGIN.bottom}mm;${foot}}
${pg} .lp-nb{display:block;margin:0 -8px}   /* not flex as on screen: Paged.js cannot split a flex item, it would move or cut a long cell */
${pg} .lp-row{display:flex;min-width:0}
${pg} .lp-row > .cell[data-w]{flex:0 0 calc(var(--w) * 1%)}
${pg} .lp-dtclip{max-height:none!important;overflow:hidden!important}
${pg} .cell.lp-hascode{display:block}
${pg} .lp-hide{display:none!important}
${pg} pre.lp-code{margin:6px 0 2px;padding:6px 9px;background:#f4f5f7;border-left:3px solid #3b5fc0;font:9.5px/1.45 "Source Code Pro",Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#24292e}
${["svg", "figure", "img", "canvas", ".katex-display", "pre", "blockquote"].map((x) => `.lp-nb ${x}`).join(", ")}{break-inside:avoid}
${["h1", "h2", "h3", "h4", "h5", "h6"].map((x) => `.lp-nb ${x}`).join(", ")}{break-after:avoid}
.lp-nb p, .lp-nb li{orphans:3;widows:3}
${pg} .lp-keep{display:block}`;
}

export function startPrint(P, nb) {
  const key = "lopPrint:" + P.name;   // the options are remembered per notebook, in this browser
  let o; try { o = {...DEFAULTS, ...JSON.parse(localStorage.getItem(key) ?? "{}")}; } catch { o = {...DEFAULTS}; }
  for (const [k, , choices] of OPTIONS) if (!choices.some(([v]) => v === o[k])) o[k] = DEFAULTS[k];

  document.head.append(Object.assign(document.createElement("style"), {textContent: UI_CSS}));
  document.body.classList.add("lop-print"); nb.classList.add("lp-src");
  const panel = Object.assign(document.createElement("aside"), {id: "lp-panel"}), pages = Object.assign(document.createElement("div"), {id: "lp-pages"});
  panel.innerHTML = `<h2>Print / Save as PDF</h2><p class="sub"></p>` +
    OPTIONS.map(([k, label, choices]) => `<div class="opt" data-k="${k}"><span>${label}</span><div class="seg">${choices.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join("")}</div></div>`).join("") +
    `<button class="print" disabled>Print…</button><p class="busy"></p>
    <p class="note">In the print dialog, choose <b>Save as PDF</b> as the printer to get a PDF. Sliders, buttons and the toolbars of Data tables are left out; a Data table prints the rows you can see.</p>`;
  panel.querySelector(".sub").textContent = P.title;
  document.body.append(panel, pages);
  const busy = (t) => { panel.querySelector(".busy").textContent = t; };
  const paint = () => panel.querySelectorAll(".opt").forEach((r) => r.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === o[r.dataset.k])));
  paint();
  panel.addEventListener("click", (e) => {
    const b = e.target.closest(".seg button"); if (!b) return;
    const k = b.closest(".opt").dataset.k; if (o[k] === b.dataset.v) return;
    o[k] = b.dataset.v; paint(); try { localStorage.setItem(key, JSON.stringify(o)); } catch {}
    render();
  });
  panel.querySelector(".print").onclick = () => window.print();

  // the notebook has settled when nothing in it changed for a moment and no cell is still running (at most 15 s)
  const settle = () => new Promise((ok) => {
    const start = performance.now(); let t;
    const kick = () => { clearTimeout(t); t = setTimeout(() => (nb.querySelector(".out.pending") && performance.now() - start < 15000 ? kick() : (mo.disconnect(), ok())), 700); };
    const mo = new MutationObserver(kick); mo.observe(nb, {subtree: true, childList: true, attributes: true, characterData: true}); kick();
  });

  // a copy of the notebook as it is now, with the code blocks and the classes the page rules need
  // `zoom`: the scale from the live notebook to the page; `pageH`: the height of a page's content in px. "Keep together" is only asked
  // of Paged.js where it can work (a block that fits on one page): when it cannot, Paged.js leaves an empty page or loses content.
  function snapshot(zoom, pageH) {
    // kept whole on one page: Paged.js reads the computed break-inside (from the inline style) to find where to break, and the attribute to not split text
    const avoid = (e) => { e.dataset.breakInside = e.style.breakInside = "avoid"; };
    const copy = nb.cloneNode(true); copy.removeAttribute("id"); copy.className = "lp-nb"; copy.removeAttribute("style");
    if (zoom !== 1) copy.style.zoom = zoom;   // "As on screen": laid out wider, scaled down to the page
    // heights on paper, measured in the live notebook before the copy changes
    const height = (e) => e.getBoundingClientRect().height * zoom;
    const liveSecs = [...nb.querySelectorAll(":scope > section.cell")], secs = [...copy.querySelectorAll(":scope > section.cell")];
    secs.forEach((sec, i) => { sec.dataset.h = liveSecs[i] ? height(liveSecs[i]) : 0; });
    // charts (not icons, legends or formulas): "Paper width" scales each to the width of its cell, "Fit the page" only shrinks one that is taller than a page
    if (o.size !== "screen") {
      const find = (root) => [...root.querySelectorAll(".out svg, .out canvas")].filter((e) => !e.closest(".dt, .katex, form") && !e.parentElement.closest("svg"));
      const live = find(nb), copied = find(copy), rects = live.map((e) => e.getBoundingClientRect());
      live.forEach((e, i) => {
        const r = rects[i], out = e.closest(".out"), c = copied[i];
        if (!c || r.width < 150 || r.height < 100) return;
        // charts next to each other in one output stay as they are
        if (rects.some((q, j) => j !== i && live[j].closest(".out") === out && q.width >= 150 && q.height >= 100 && q.top < r.bottom - 1 && q.bottom > r.top + 1)) return;
        const full = o.rows === "stack" ? nb.clientWidth - 16 : out.clientWidth;
        const f = Math.min(o.size === "width" ? full / r.width : 1, pageH * 0.9 / r.height);
        if (Math.abs(f - 1) < 0.02) return;
        if (c.tagName === "svg" && !c.getAttribute("viewBox")) c.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
        Object.assign(c.style, {width: r.width * f + "px", height: r.height * f + "px", maxWidth: "none"});
        const sec = c.closest("section.cell"); sec.dataset.h = +sec.dataset.h + (f - 1) * r.height;
      });
    }
    const liveDts = [...nb.querySelectorAll(".out .dt")];
    copy.querySelectorAll(".out .dt").forEach((t, i) => { if (liveDts[i] && height(liveDts[i]) < pageH * 0.9) avoid(t); });
    // a short table of text (Markdown, HTML) stays whole: up to a third of a page; longer ones may break between rows
    const sel = ".out table:not(.dt table)", liveTabs = [...nb.querySelectorAll(sel)];
    copy.querySelectorAll(sel).forEach((t, i) => {   // Paged.js splits a table between rows whatever it is told, but not a div kept whole
      if (!liveTabs[i] || height(liveTabs[i]) >= pageH / 3) return;
      const box = Object.assign(document.createElement("div"), {className: "lp-keep"}); avoid(box); t.before(box); box.append(t);
    });
    const live = nb.querySelectorAll("canvas"), copied = copy.querySelectorAll("canvas");   // a copied canvas is empty: it becomes a picture of the live one
    live.forEach((c, i) => { try { const img = new Image(); img.src = c.toDataURL(); img.style.cssText = `width:${copied[i].style.width || c.clientWidth + "px"};height:${copied[i].style.height || c.clientHeight + "px"};max-width:100%`; copied[i].replaceWith(img); } catch {} });
    copy.querySelectorAll(HIDE).forEach((e) => e.classList.add("lp-hide"));
    copy.querySelectorAll(".out " + CONTROL.replaceAll(", ", ", .out ")).forEach((e) => { if (!e.closest(".dt, form:has(table)")) e.classList.add("lp-hide"); });
    // a Data table prints the rows that are visible in its scroll area, from where it is scrolled to
    const scrolls = nb.querySelectorAll(".dt-scroll, .st-wrap"), copies = copy.querySelectorAll(".dt-scroll, .st-wrap");
    scrolls.forEach((sc, i) => {
      const cp = copies[i]; if (!cp) return;
      const top = sc.scrollTop + (sc.querySelector("thead")?.offsetHeight ?? 0), bottom = sc.scrollTop + sc.clientHeight;
      const live = [...sc.querySelectorAll("tbody > tr")], rows = [...cp.querySelectorAll("tbody > tr")];
      live.forEach((tr, k) => { if (rows[k] && (tr.classList.contains("sp") || tr.offsetTop + tr.offsetHeight <= top || tr.offsetTop >= bottom)) rows[k].remove(); });
      cp.classList.add("lp-dtclip"); const t = cp.querySelector("table"); if (t && sc.scrollLeft) t.style.marginLeft = -sc.scrollLeft + "px";
    });
    secs.forEach((sec, i) => {
      const c = P.src[i], out = sec.querySelector(".out");
      const code = c && c.value.trim() && (o.code === "all" ? c.type !== "text/markdown" : o.code === "screen" && P.code.includes(i));
      if (code) { sec.prepend(Object.assign(document.createElement("pre"), {className: "lp-code", textContent: c.value.trim()})); sec.classList.add("lp-hascode"); sec.dataset.h = +sec.dataset.h + 14 * c.value.trim().split("\n").length; }
      if (!out || sec.hidden) return;
      const kids = [...out.children];
      if (kids.length && kids.every((e) => e.classList.contains("lp-hide"))) sec.classList.add("lp-onlyinput");   // nothing of it is left on paper
      else if (out.querySelector("svg:not(.katex svg), figure, img, canvas, .dt") && !out.querySelector(":scope > :is(h1,h2,h3,h4,p,ul,ol)")) sec.dataset.fig = "1";
    });
    // cells that print nothing are taken out (not only hidden), so that "keep with the next one" reaches the block that is really next
    const shown = secs.filter((s) => { const keep = !s.hidden && !s.classList.contains("lp-onlyinput") && (s.classList.contains("lp-hascode") || s.querySelector(".out > :not(.lp-hide)")); if (!keep) s.remove(); return keep; });
    // a chart with its code above it stays together (if the two fit on a page)
    shown.forEach((s) => { if (s.dataset.fig && s.classList.contains("lp-hascode") && +s.dataset.h < pageH * 0.9) avoid(s); });
    // cells side by side: each row becomes one block, so that a page break does not separate them (if the row fits on a page)
    if (o.rows === "side") {
      let row = null, sum = 0;
      for (const sec of shown) {
        const w = parseFloat(sec.dataset.w);
        if (!(w > 0) || (row && sum + w > 100.5)) { row = null; sum = 0; }
        if (!(w > 0)) continue;
        if (!row) { row = document.createElement("div"); row.className = "lp-row"; row.dataset.h = 0; sec.before(row); }
        row.append(sec); sum += w; row.dataset.h = Math.max(+row.dataset.h, +sec.dataset.h); if (sec.dataset.fig) row.dataset.fig = "1";
      }
      copy.querySelectorAll(":scope > .lp-row").forEach((r) => { if (+r.dataset.h < pageH * 0.9) avoid(r); });
    }
    // a chart stays on the page of the short text right before it, if the two fit on one page together
    if (o.keep === "on") {
      const blocks = [...copy.children];
      blocks.forEach((b, i) => {
        if (!b.dataset.fig) return;
        // the text before it, reaching back past short blocks (a caption, a result line) to the text that leads in
        // Paged.js does not keep to break-after: avoid, so the text and the chart go into one block that it keeps whole
        const f = +b.dataset.h; let t = 0, first = i;
        for (let j = i - 1; j >= 0; j--) {
          const p = blocks[j], h = +p.dataset.h;
          if (p.dataset.fig || p.classList.contains("lp-keep") || t + h >= pageH * 0.4 || t + h + f >= pageH * 0.9) break;
          first = j; t += h;
          if (h >= pageH * 0.08) break;
        }
        if (first === i) return;
        const box = Object.assign(document.createElement("div"), {className: "lp-keep"}); avoid(box);
        blocks[first].before(box); box.append(...blocks.slice(first, i + 1));
      });
    }
    const flow = document.createElement("div"); flow.append(copy);   // Paged.js lays out the children of what it gets: the copy itself (.lp-nb) has to be one
    return flow;
  }

  let previewer = null, running = false, again = false;
  async function renderOnce() {
    const [pw, ph] = PAPER[o.paper], size = o.orient === "landscape" ? [ph, pw] : [pw, ph];
    const content = Math.floor((size[0] - 2 * MARGIN.side) * PX);
    const layout = o.size === "screen" ? Math.max(content, P.w) : content;   // "As on screen": laid out as wide as in the editor, then scaled down
    panel.querySelector(".print").disabled = true;
    if (nb.style.width !== layout + "px") { busy("Drawing the charts for the paper…"); nb.style.width = layout + "px"; await settle(); }
    await document.fonts.ready;
    busy("Laying out the pages…");
    if (previewer) { try { previewer.chunker.pages.forEach((p) => p.destroy()); previewer.polisher.destroy(); previewer.chunker.destroy(); } catch {} }   // the old pages stop watching their size
    pages.replaceChildren();
    previewer = new Previewer();
    const flow = await previewer.preview(snapshot(content / layout, (size[1] - MARGIN.top - MARGIN.bottom) * PX), [{[location.href.split("#")[0] + "#lop-print"]: pageCSS(o, P.title, size)}], pages);
    busy(flow.total === 1 ? "1 page" : `${flow.total} pages`);
    panel.querySelector(".print").disabled = false;
  }
  async function render() {   // one layout at a time; a change during a layout starts one more afterwards
    if (running) { again = true; return; }
    running = true;
    try { do { again = false; await renderOnce(); } while (again); }
    catch (e) { busy("The pages could not be laid out: " + (e?.message ?? e)); }
    finally { running = false; }
  }
  busy("Running the notebook…");
  settle().then(render);
}
