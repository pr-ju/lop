// Captions, labels and references. A code cell says them in comment lines, Quarto style (#| in R and Python, %| in TeX):
//   //| label: penguins
//   //| caption: Body mass against flipper length.
// startRefs() numbers the figures, tables and equations of a page in the order of the cells, writes the caption below the output and turns
// @label in Markdown (and in captions) into "Figure 1". The editor (index.html) and the exported page (exportclient.js) use it.
export const NAMES = {figure: "Figure", table: "Table", equation: "Equation"};
const PROSE = new Set(["text/markdown", "text/html"]);
const LINE = /^[ \t]*(?:#JS>[ \t]*)?(?:\/\/|#|%)\|[ ]?(.*)$/;
export const REF = /(^|[^\w@./\\`-])@([a-z][a-z0-9-]*[a-z0-9]|[a-z])(?![\w@]|\.\w)/g;

export function cellNote(type, source) {   // -> {label, caption} (empty texts when the cell says nothing)
  const note = {label: "", caption: ""};
  if (PROSE.has(type)) return note;   // "#|" at the start of a Markdown line is text
  let more = false;   // an indented //| line continues the caption
  for (const line of String(source ?? "").split("\n")) {
    const m = LINE.exec(line);
    if (!m) { more = false; continue; }
    const kv = /^(label|caption):\s*(.*)$/.exec(m[1]);
    if (kv) { note[kv[1]] = kv[2].trim(); more = kv[1] === "caption"; }
    else if (more && /^\s+\S/.test(m[1])) note.caption = `${note.caption} ${m[1].trim()}`.trim();
    else more = false;
  }
  if (!/^[a-z][a-z0-9-]*$/.test(note.label)) note.label = "";
  return note;
}

// Markdown (and HTML) cells: a comment right before a table or an image gives it a caption and a label:  <!--| label: sizes -->
// -> [{target, kind, note}] in the order of the text
export function proseItems(out) {
  const walker = document.createTreeWalker(out, NodeFilter.SHOW_COMMENT), found = new Map();
  while (walker.nextNode()) {
    const c = walker.currentNode; if (!c.data.startsWith("|")) continue;
    let target = c.nextElementSibling; if (!target) continue;
    const kind = target.localName === "table" ? "table" : target.matches("img") || target.querySelector("img") ? "figure" : null;
    if (kind) found.set(target, {kind, lines: (found.get(target)?.lines ?? "") + c.data.split("\n").map((l) => "//|" + l.replace(/^\s*\|/, "")).join("\n") + "\n"});
  }
  return [...found].map(([target, f]) => ({target, kind: f.kind, note: cellNote("module", f.lines)})).filter((i) => i.note.label || i.note.caption);
}

// A chart, a picture: something big. A table: a <table> without one (its sort icons are small)
export const isGraphic = (e) => { const r = e.getBoundingClientRect(); return r.width >= 100 && r.height >= 60 && !e.closest(".katex, table"); };
export function kindOfOutput(type, out) {
  if (type === "application/x-tex") return "equation";
  if (PROSE.has(type) || !out) return null;
  if ([...out.querySelectorAll("svg, canvas, img")].some(isGraphic)) return "figure";
  return out.querySelector("table") ? "table" : null;
}
export const titleOf = (out) => out?.querySelector("figure > h2")?.textContent.trim() ?? "";   // the title of a plot

// `**bold**`, *italic*, `code`, $math$ and @label in a caption -> DOM nodes
function inline(text, tex) {
  const box = document.createDocumentFragment();
  for (const part of text.split(/(\$[^$]+\$|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/)) {
    if (!part) continue;
    const el = (tag, t) => Object.assign(document.createElement(tag), {textContent: t});
    if (/^\$.+\$$/.test(part)) { const s = el("span", part); box.append(s); tex?.(part.slice(1, -1)).then((n) => s.replaceChildren(n), () => {}); }
    else if (/^`.+`$/.test(part)) box.append(el("code", part.slice(1, -1)));
    else if (/^\*\*.+\*\*$/.test(part)) box.append(el("strong", part.slice(2, -2)));
    else if (/^\*.+\*$/.test(part)) box.append(el("em", part.slice(1, -1)));
    else box.append(part);
  }
  return box;
}

// cells(): [{el, out, type, note, hidden}] in notebook order. tex(source) -> Promise of a node
export function startRefs({root, cells, tex}) {
  let labels = new Map(), info = new Map(), timer;
  const name = (i) => `${NAMES[i.kind]} ${i.number}`;
  function link(box) {   // @label in the text of `box`
    for (const s of box.querySelectorAll(".lop-ref")) {
      const i = labels.get(s.dataset.label), text = i ? name(i) : "@" + s.dataset.label;
      if (s.textContent !== text) s.textContent = text;
    }
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), found = [];
    while (walker.nextNode()) { const n = walker.currentNode; if (n.data.includes("@") && !n.parentElement.closest("code, pre, a, .katex, .lop-ref, textarea, script, style")) found.push(n); }
    for (const node of found) {
      const parts = []; let at = 0;
      for (const m of node.data.matchAll(REF)) {
        const i = labels.get(m[2]); if (!i) continue;
        const start = m.index + m[1].length;
        const s = Object.assign(document.createElement("span"), {className: "lop-ref", textContent: name(i)});
        s.dataset.label = m[2]; s.onclick = () => labels.get(s.dataset.label)?.el.scrollIntoView({behavior: "smooth", block: "center"});
        parts.push(node.data.slice(at, start), s); at = start + m[2].length + 1;
      }
      if (parts.length) node.replaceWith(...parts, node.data.slice(at));
    }
  }
  function caption(i, after) {   // the line "Figure 1: …" right after `after`
    let box = after.nextElementSibling?.matches(".lop-caption") ? after.nextElementSibling : null;
    if (!i.number) return box?.remove();
    if (!box) { box = Object.assign(document.createElement("div"), {className: "lop-caption"}); after.after(box); }
    const warn = i.twice ? `The label "${i.label}" is used twice` : "", sig = JSON.stringify([i.kind, i.number, i.caption, warn]);
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.replaceChildren(Object.assign(document.createElement("b"), {textContent: name(i) + (i.caption ? ": " : "")}), inline(i.caption, tex));
      if (warn) box.append(Object.assign(document.createElement("span"), {className: "warn", textContent: " " + warn}));
    }
    link(box);
  }
  function update() {
    const list = cells().map((c) => ({...c, kind: c.hidden ? null : kindOfOutput(c.type, c.out), title: titleOf(c.out), inner: !c.hidden && PROSE.has(c.type) && c.out ? proseItems(c.out) : []}));
    const uses = list.some((c) => c.note.label || c.note.caption || c.inner.length), count = {figure: 0, table: 0, equation: 0};
    labels = new Map(); info = new Map();
    const add = (key, after, kind, note, title) => {   // numbered: what LaTeX will number too (a \caption: a caption, a label, or a plot title; an equation: only with a label)
      const {label, caption: text} = note;
      const numbered = kind && (kind === "equation" ? !!label : !!(label || text || (uses && title)));
      const i = {el: key, after, kind, title, label, caption: text, number: numbered ? ++count[kind] : null, twice: !!label && labels.has(label)};
      if (numbered && label && !i.twice) labels.set(label, i);
      info.set(key, i);
    };
    for (const c of list) {
      if (PROSE.has(c.type)) for (const p of c.inner) add(p.target, p.target, p.kind, p.note, "");   // a table or image in the text
      else add(c.el, c.out, c.kind, c.note, c.title);
    }
    for (const i of info.values()) if (i.after) caption(i, i.after);
    for (const c of list) if (c.type === "text/markdown" && c.out) link(c.out);
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(update, 150); };
  new MutationObserver(soon).observe(root, {childList: true, subtree: true, characterData: true});
  soon();
  return {
    update,
    info: (el) => info.get(el),
    all: () => [...info.values()],   // also the tables and images in the text
    labels: () => [...labels].map(([label, i]) => ({label, name: name(i), caption: i.caption || i.title}))
  };
}
