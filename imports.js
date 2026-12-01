// Rewrites static `import` declarations in code cells into `const … = await import(url)` so that
// jStat-style npm: imports and local modules work without depending on how the transpiler emits imports.
import path from "node:path";

const npmUrl = (s) => `https://cdn.jsdelivr.net/npm/${s}${/\.m?js$|\+esm$/.test(s) ? "" : "/+esm"}`;

// `local` (optional): maps a path inside files/ (e.g. "/x.js") to the URL the page loads it from. The editor server serves them under /files/;
// the VS Code extension passes a function that makes webview URLs.
export function resolveSpecifier(spec, local) {
  if (/^https?:\/\//.test(spec)) return spec;
  if (spec.startsWith("npm:")) return npmUrl(spec.slice(4));
  if (spec.startsWith("jsr:")) return `https://esm.sh/jsr/${spec.slice(4)}`;
  if (/^(\.{0,2}\/)/.test(spec)) { const rel = path.posix.normalize("/" + spec); return local ? local(rel) : "/files" + rel; } // local modules live in files/
  if (/^[a-z]+:/i.test(spec)) throw new Error(`Unsupported import specifier "${spec}"`);
  return npmUrl(spec); // bare name, e.g. "d3-array"
}

// Packages that jsDelivr's /+esm cannot bundle (UMD such as jstat) fall back to esm.sh.
export function fallbackSpecifier(spec) {
  if (spec.startsWith("npm:")) return `https://esm.sh/${spec.slice(4)}`;
  if (!/^([a-z]+:|\.{0,2}\/)/i.test(spec)) return `https://esm.sh/${spec}`;
  return null;
}
const load = (spec, local) => {
  const url = JSON.stringify(resolveSpecifier(spec, local)), fb = fallbackSpecifier(spec);
  return fb ? `await import(${url}).catch(() => import(${JSON.stringify(fb)}))` : `await import(${url})`;
};

function toConst(clause, spec, local) {
  const mod = load(spec, local);
  let rest = clause.trim(), def, ns, named;
  const d = /^([A-Za-z_$][\w$]*)\s*(,|$)/.exec(rest);
  if (d) { def = d[1]; rest = rest.slice(d[0].length).trim(); }
  const n = /^\*\s+as\s+([A-Za-z_$][\w$]*)$/.exec(rest); if (n) ns = n[1];
  const b = /^\{([\s\S]*)\}$/.exec(rest);
  if (b) named = b[1].split(",").map((s) => s.trim()).filter((s) => s && !/^type\s/.test(s)).map((s) => s.replace(/\s+as\s+/, ": "));   // `{type Foo, bar}` (TypeScript): the type is not a value
  if (ns) return `const ${ns} = ${mod};` + (def ? ` const {default: ${def}} = ${ns};` : "");
  const items = [def && `default: ${def}`, ...(named ?? [])].filter(Boolean);
  return `const {${items.join(", ")}} = ${mod};`;
}

export function rewriteImports(src, local) {
  return src
    .replace(/^([ \t]*)import\s+([\w$\s,*{}]+?)\s+from\s*(["'])([^"'\n]+)\3[ \t]*;?/gm, (m, ind, clause, q, spec) => /^type\s/.test(clause) ? ind : ind + toConst(clause, spec, local))   // `import type {…} from …` (TypeScript) loads nothing
    .replace(/^([ \t]*)import\s*(["'])([^"'\n]+)\2[ \t]*;?/gm, (m, ind, q, spec) => `${ind}${load(spec, local)};`);
}
