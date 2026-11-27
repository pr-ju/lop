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
    cells.push({type, value, pinned: pinned !== undefined, hidden: hidden !== undefined, attrs: extra});
  }
  return {title: unescHtml(title), theme, nbAttrs: nbRest, cells};
}

const attrText = (k, v) => (v === "" ? ` ${k}` : ` ${k}="${String(v).replace(/"/g, "&quot;")}"`);
export function serialize({title, theme = "air", nbAttrs = {}, cells}) {
  const scripts = cells.map((c, i) =>
    `  <script id="${i + 1}" type="${c.type}"${c.pinned ?? c.type === "module" ? " pinned" : ""}${c.hidden ? " hidden" : ""}${Object.entries(c.attrs ?? {}).map(([k, v]) => attrText(k, v)).join("")}>\n${esc(c.value).replace(/^(?=.)/gm, "    ")}\n  </script>`);
  return `<!doctype html>\n<notebook theme="${theme}"${Object.entries(nbAttrs).map(([k, v]) => attrText(k, v)).join("")}>\n  <title>${escHtml(title)}</title>\n${scripts.join("\n")}\n</notebook>\n`;
}
