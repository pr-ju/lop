// Reads/writes the Notebook Kit HTML notebook format (compatible with Observable Desktop).
const esc = (s) => s.replaceAll("</script>", "<\\/script>");
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const unescHtml = (s) => s.replace(/&lt;/g, "<").replace(/&amp;/g, "&");

export function parse(src) {
  const head = src.split(/<script\b/)[0];
  const title = /<title>([\s\S]*?)<\/title>/.exec(head)?.[1].trim() ?? "Untitled";
  const nbAttrs = {};   // everything else on <notebook> (e.g. readonly) is kept as it is
  for (const a of (/<notebook\b([^>]*)>/.exec(head)?.[1] ?? "").matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) nbAttrs[a[1]] = a[2] ?? "";
  const {theme = "air", ...nbRest} = nbAttrs;
  const cells = [];
  for (const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] ?? "";
    const {id, type = "module", pinned, hidden, ...extra} = attrs;
    const value = m[2].replaceAll("<\\/script>", "</script>").replace(/^\n/, "").replace(/\s+$/, "").replace(/^ {4}/gm, "");
    cells.push({...(/^[1-9]\d*$/.test(id) ? {id: +id} : {}), type, value, pinned: pinned !== undefined, hidden: hidden !== undefined, attrs: extra});
  }
  return {title: unescHtml(title), theme, nbAttrs: nbRest, cells};
}

const attrText = (k, v) => (v === "" ? ` ${k}` : ` ${k}="${String(v).replace(/"/g, "&quot;")}"`);
// A cell keeps its id for good (other things are named after it, such as the files of the LaTeX export): moving, adding and deleting cells
// renumbers nothing. New cells get the next number; `last-id` on <notebook> remembers the highest one given when that cell is gone.
export const lastId = (nb) => Math.max(0, +nb?.nbAttrs?.["last-id"] || 0, ...(nb?.cells ?? []).map((c) => +c.id || 0));
export function serialize({title, theme = "air", nbAttrs: given = {}, cells}) {
  let top = lastId({nbAttrs: given, cells});
  const used = new Set(), ids = cells.map((c) => { const id = Number.isInteger(c.id) && c.id > 0 && !used.has(c.id) ? c.id : ++top; used.add(id); return id; });
  const nbAttrs = {...given}; delete nbAttrs["last-id"];
  if (top > Math.max(0, ...ids)) nbAttrs["last-id"] = String(top);
  const scripts = cells.map((c, i) =>
    `  <script id="${ids[i]}" type="${c.type}"${c.pinned ?? c.type === "module" ? " pinned" : ""}${c.hidden ? " hidden" : ""}${Object.entries(c.attrs ?? {}).map(([k, v]) => attrText(k, v)).join("")}>\n${esc(c.value).replace(/^(?=.)/gm, "    ")}\n  </script>`);
  return `<!doctype html>\n<notebook theme="${theme}"${Object.entries(nbAttrs).map(([k, v]) => attrText(k, v)).join("")}>\n  <title>${escHtml(title)}</title>\n${scripts.join("\n")}\n</notebook>\n`;
}
