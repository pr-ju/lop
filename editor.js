// Pure editor logic (no DOM): syntax highlighting + completion sources. Shared by the page, testable in Node.
export const KEYWORDS = "async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield".split(" ");
export const LITERALS = ["true", "false", "null", "undefined", "NaN", "Infinity"];
export const GLOBALS = "Array ArrayBuffer BigInt Boolean Date Error Float32Array Float64Array Int32Array Intl JSON Map Math Number Object Promise Proxy Reflect RegExp Set String Symbol Uint8Array URL URLSearchParams WeakMap WeakSet atob btoa clearInterval clearTimeout console document fetch isNaN localStorage location navigator parseFloat parseInt requestAnimationFrame setInterval setTimeout structuredClone window".split(" ");
const KW = new Set(KEYWORDS), LIT = new Set(LITERALS);

export const OJS = "application/vnd.observable.javascript";
export const TS = "text/x-typescript";   // TypeScript: the Notebook Kit strips the types, there is no type checking
export const isCode = (type) => type === "module" || type === OJS || type === TS;
// words that only mean something in TypeScript (highlighted as keywords in TS cells); the built-in type names too
const TS_KW = new Set("interface type enum namespace declare abstract implements readonly keyof infer is as satisfies public private protected override asserts unique string number boolean bigint symbol object any unknown never".split(" "));
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const span = (c, s) => `<span class="${c}">${esc(s)}</span>`;
const JS = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\[\s\S]|[^`\\])*(?:`|$)|"(?:\\.|[^"\\\n])*(?:"|$)|'(?:\\.|[^'\\\n])*(?:'|$))|(\b(?:0[xX][\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|([A-Za-z_$][\w$]*)|([\s\S])/g;

// known = {declared: Set (names defined in any cell), builtins: Set}
export function highlight(src, type, known = {}) {
  if (type === "text/markdown")
    return esc(src).replace(/^(#{1,6} .*)$/gm, '<span class="kw">$1</span>').replace(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g, '<span class="str">$1</span>').replace(/(\$\{[^}\n]*\})/g, '<span class="ref">$1</span>');
  if (type === "text/html")
    return esc(src).replace(/(&lt;\/?[\w-]+)/g, '<span class="kw">$1</span>').replace(/(\$\{[^}\n]*\})/g, '<span class="ref">$1</span>');
  if (!isCode(type)) return esc(src);
  let out = "";
  for (const m of src.matchAll(JS)) {
    if (m[1] != null) out += span("com", m[1]);
    else if (m[2] != null) out += span("str", m[2]);
    else if (m[3] != null) out += span("num", m[3]);
    else if (m[4] != null) {
      const w = m[4], prop = src[m.index - 1] === ".";
      out += prop ? esc(w) : KW.has(w) || (type === TS && TS_KW.has(w)) ? span("kw", w) : LIT.has(w) ? span("lit", w)
        : known.declared?.has(w) ? span("ref", w) : known.builtins?.has(w) ? span("bi", w) : esc(w);
    } else out += esc(m[5]);
  }
  return out;
}

// Names declared by a JS cell: const/let/var/function/class and simple destructuring.
export function scanDecl(src, ojs = false) {
  const out = new Set();
  if (ojs) { const m = /^(?:\s+|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*([A-Za-z_$][\w$]*)\s*=(?![=>])/.exec(src); if (m) out.add(m[1]); }
  for (const m of src.matchAll(/\b(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  for (const m of src.matchAll(/\b(?:const|let|var)\s*[{[]([^}\];]*)[}\]]/g))
    for (const part of m[1].split(",")) { const id = /([A-Za-z_$][\w$]*)\s*$/.exec(part.split("=")[0].trim()); if (id) out.add(id[1]); }
  return out;
}

export const wordsOf = (src) => new Set(src.match(/[A-Za-z_$][\w$]*/g) ?? []);

// Everything completable at a plain identifier position, across ALL cells.
// cells: [{type, value, compiled?}]; values: Map name -> last value (to tell functions from variables)
export function sourceItems(cells, cur, builtinNames, values = new Map()) {
  const m = new Map();
  const add = (label, type, detail, rank) => { if (!m.has(label)) m.set(label, {label, type, detail, rank}); };
  cells.forEach((c, i) => {
    if (!isCode(c.type)) return;
    for (const n of new Set([...(c.compiled ?? []), ...scanDecl(c.value, c.type === OJS)]))
      add(n, typeof values.get(n) === "function" || new RegExp(`\\b(?:function\\*?\\s+|class\\s+)${n.replace(/\$/g, "\\$")}\\b`).test(c.value) ? "function" : "variable", `cell ${i + 1}`, 0);
  });
  for (const n of builtinNames) add(n, "builtin", "built-in", 2);
  for (const n of GLOBALS) add(n, "global", "global", 3);
  for (const n of [...KEYWORDS, ...LITERALS]) add(n, "keyword", "keyword", 3);
  for (const w of wordsOf(cells[cur]?.value ?? "")) add(w, "text", "local", 1);
  cells.forEach((c, i) => { if (isCode(c.type) && i !== cur) for (const w of wordsOf(c.value)) add(w, "text", "word", 4); });
  return [...m.values()];
}

export function filterItems(items, word, limit = 50) {
  const w = word.toLowerCase(), scored = [];
  for (const it of items) {
    const l = it.label.toLowerCase();
    const s = !w ? 2 : l.startsWith(w) ? (it.label.startsWith(word) ? 0 : 1) : l.includes(w) ? 3 : -1;
    if (s >= 0 && it.label !== word) scored.push([s, it.rank ?? 5, it]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (w ? a[2].label.length - b[2].label.length : 0) || (a[2].label < b[2].label ? -1 : 1));
  return scored.slice(0, limit).map((x) => x[2]);
}
