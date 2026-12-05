// Rewrites the options object of a DataTable(data, {...}) call inside a cell's source code.
// patchDataTable(src, callIndex, settings) -> new source, or {error}. Only the keys present in `settings` are touched
// (undefined = remove the key); everything else the user wrote (derive functions, comments, layout options) stays as it is.

function mask(src) { // 1 = code, 0 = inside a string, 2 = comment
  const n = src.length, m = new Uint8Array(n).fill(1);
  function code(i, untilBrace) {
    let depth = 0;
    while (i < n) {
      const ch = src[i];
      if (ch === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") m[i++] = 2; continue; }
      if (ch === "/" && src[i + 1] === "*") { let j = src.indexOf("*/", i + 2); j = j < 0 ? n : j + 2; while (i < j) m[i++] = 2; continue; }
      if (ch === '"' || ch === "'") { m[i++] = 0; while (i < n && src[i] !== ch && src[i] !== "\n") { if (src[i] === "\\") m[i++] = 0; m[i++] = 0; } if (i < n) m[i++] = 0; continue; }
      if (ch === "`") { i = template(i); continue; }
      if (untilBrace) { if (ch === "{") depth++; else if (ch === "}") { if (depth === 0) return i; depth--; } }
      i++;
    }
    return i;
  }
  function template(i) {
    m[i++] = 0;
    while (i < n && src[i] !== "`") {
      if (src[i] === "\\") { m[i++] = 0; m[i++] = 0; continue; }
      if (src[i] === "$" && src[i + 1] === "{") { m[i++] = 0; m[i++] = 0; i = code(i, true); if (i < n) m[i++] = 0; continue; }
      m[i++] = 0;
    }
    if (i < n) m[i++] = 0;
    return i;
  }
  code(0, false);
  return m;
}

const isKey = (s) => /^[A-Za-z_$][\w$]*$/.test(s);
const lit = (s) => JSON.stringify(s);
export function js(v, ind = "") {
  if (v === null || v === undefined) return "null";
  if (typeof v === "string") return v.includes('"') && !/['\\\n\r\t]/.test(v) ? "'" + v + "'" : lit(v);
  if (typeof v !== "object") return String(v);
  if (Array.isArray(v)) {
    if (v.length > 1 && v.every((x) => x && typeof x === "object")) return "[\n" + v.map((x) => ind + "  " + js(x, ind + "  ")).join(",\n") + "\n" + ind + "]";
    return "[" + v.map((x) => js(x, ind)).join(", ") + "]";
  }
  const e = Object.entries(v).filter(([, x]) => x !== undefined);
  return e.length ? "{ " + e.map(([k, x]) => `${isKey(k) ? k : lit(k)}: ${js(x, ind)}`).join(", ") + " }" : "{}";
}

function locate(src, callIndex) {
  const m = mask(src), re = /\b(?:DataTable|StatTest|Stats)\s*\(/g;
  let hit, k = 0, call = null;
  while ((hit = re.exec(src))) { if (m[hit.index] !== 1) continue; if (k++ === callIndex) { call = hit; break; } }
  if (!call) return {error: "Could not find the DataTable( call in this cell's code."};
  const open = call.index + call[0].length - 1;
  // split the argument list at top-level commas
  const args = []; let depth = 0, start = open + 1, close = -1;
  for (let i = open + 1; i < src.length; i++) {
    if (m[i] !== 1) continue;
    const ch = src[i];
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") { if (depth === 0) { args.push([start, i]); close = i; break; } depth--; }
    else if (ch === "," && depth === 0) { args.push([start, i]); start = i + 1; }
  }
  if (close < 0) return {error: "The DataTable( call is not closed."};
  return {m, call, args};
}

// the text of the first argument (the data) of the n-th DataTable( call
export function dataArgOf(src, callIndex) {
  const L = locate(src, callIndex);
  if (L.error) return null;
  let t = ""; for (let i = L.args[0][0]; i < L.args[0][1]; i++) if (L.m[i] !== 2) t += src[i];   // without the comments the template puts there
  return t.trim();
}

const matching = (src, m, os, limit) => { let depth = 0; for (let i = os; i < limit; i++) { if (m[i] !== 1) continue; const ch = src[i]; if (ch === "{" || ch === "[" || ch === "(") depth++; else if (ch === "}" || ch === "]" || ch === ")") { depth--; if (depth === 0) return i; } } return -1; };

// top-level comma separated properties of the object literal src[os] = "{" … src[oe] = "}"
function segmentsOf(src, m, os, oe) {
  const cuts = []; let s0 = os + 1, depth = 0;
  for (let i = os + 1; i < oe; i++) {
    if (m[i] !== 1) continue; const ch = src[i];
    if (ch === "(" || ch === "[" || ch === "{") depth++; else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (ch === "," && depth === 0) { cuts.push([s0, i]); s0 = i + 1; }
  }
  cuts.push([s0, oe]);
  return cuts.map(([a, b]) => {
    let i = a; while (i < b && (/\s/.test(src[i]) || m[i] === 2)) i++;
    const mm = /^(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:/.exec(src.slice(i, b));
    return {a, b, key: mm ? (mm[1] ?? mm[2] ?? mm[3]) : null, valueAt: mm ? i + mm[0].length : null};
  });
}

// the new text between the braces of that object after applying `props` (undefined = remove the key)
function mergeBody(src, m, os, oe, props, baseInd) {
  const body = src.slice(os + 1, oe), segs = segmentsOf(src, m, os, oe);
  const items = segs.map((g) => ({raw: src.slice(g.a, g.b), key: g.key, valueAt: g.valueAt == null ? null : g.valueAt - g.a}));
  let tail = ""; if (items.length && !items[items.length - 1].raw.trim()) tail = items.pop().raw;       // whitespace after a trailing comma
  const multi = body.includes("\n"), ind = multi ? (items.map((x) => /^\s*\n([ \t]*)\S/.exec(x.raw)?.[1]).filter((x) => x != null).pop() ?? baseInd + "  ") : "", sep = multi ? "\n" + ind : " ";
  for (const [key, v] of Object.entries(props)) {
    const i = items.findIndex((x) => x.key === key);
    if (i >= 0) {
      if (v === undefined) { const tw = /\s*$/.exec(items[i].raw)[0]; items.splice(i, 1); if (i === items.length && items.length) items[items.length - 1].raw = items[items.length - 1].raw.replace(/\s*$/, "") + tw; }
      else { const raw = items[i].raw, tw = /\s*$/.exec(raw)[0], from = items[i].valueAt, lead = /^\s*/.exec(raw.slice(from))[0]; items[i].raw = raw.slice(0, from) + lead + js(v, ind) + tw; }
    } else if (v !== undefined) {
      const last = items[items.length - 1], tw = last ? /\s*$/.exec(last.raw)[0] : multi ? "\n" + baseInd : " ";
      if (last) {
        last.raw = last.raw.replace(/\s*$/, "");
        const mk = mask(last.raw), ls = last.raw.lastIndexOf("\n") + 1; let ci = -1;       // a trailing // comment must stay behind the comma
        for (let i = ls; i < last.raw.length; i++) if (mk[i] === 2 && last.raw.startsWith("//", i)) { ci = i; break; }
        if (ci >= 0) { const code = last.raw.slice(0, ci); last.raw = code.replace(/\s*$/, "") + "," + /\s*$/.exec(code)[0] + last.raw.slice(ci); last.comma = true; }
      }
      items.push({raw: sep + `${isKey(key) ? key : lit(key)}: ${js(v, ind)}` + tw, key});
    }
  }
  return items.length ? items.map((x, i) => x.raw + (i < items.length - 1 && !x.comma ? "," : "")).join("") + (tail ? "," + tail : "") : "";
}

function optionsRange(src, L) {   // {os, oe} of the options object literal, or {none: true}, or {error}
  const {m, args} = L;
  if (args.length < 2 || ![...src.slice(args[1][0], args[1][1])].some((ch, i) => !/\s/.test(ch) && m[args[1][0] + i] !== 2)) return {none: true};
  const [a1, b1] = args[1]; let os = a1; while (os < b1 && (/\s/.test(src[os]) || m[os] === 2)) os++;
  if (src[os] !== "{" || m[os] !== 1) return {error: "The options of DataTable(…) must be an object literal ({ … }) to save settings into it."};
  const oe = matching(src, m, os, b1);
  return oe < 0 ? {error: "The options object is not closed."} : {os, oe};
}

const baseIndOf = (src, at) => /^[ \t]*/.exec(src.slice(src.lastIndexOf("\n", at) + 1))[0];

// add / replace / remove entries inside the options' `derive: { … }` object, keeping everything else the user wrote
function patchDerive(src, callIndex, set, remove) {
  const L = locate(src, callIndex); if (L.error) return L;
  const R = optionsRange(src, L); if (R.error) return R;
  if (R.none) return Object.keys(set).length ? patchDataTable(src, callIndex, {derive: set}) : src;
  const {m} = L, d = segmentsOf(src, m, R.os, R.oe).find((g) => g.key === "derive");
  if (!d) return Object.keys(set).length ? patchDataTable(src, callIndex, {derive: set}) : src;
  let vs = d.valueAt; while (/\s/.test(src[vs]) || m[vs] === 2) vs++;
  if (src[vs] !== "{" || m[vs] !== 1) return {error: "`derive` must be an object literal ({ name: … }) to save a new column into it."};
  const ve = matching(src, m, vs, d.b); if (ve < 0) return {error: "The derive object is not closed."};
  const props = {}; for (const k of remove) props[k] = undefined; Object.assign(props, set);
  return src.slice(0, vs + 1) + mergeBody(src, m, vs, ve, props, baseIndOf(src, vs)) + src.slice(ve);
}

export function patchDataTable(src, callIndex, settings) {
  if (settings.$data !== undefined) {     // replace the data argument first, then the options
    const L0 = locate(src, callIndex); if (L0.error) return L0;
    const [a0, b0] = L0.args[0], text = src.slice(a0, b0), lead = /^\s*/.exec(text)[0], tail = /\s*$/.exec(text)[0];
    const {$data, ...rest} = settings;
    return patchDataTable(src.slice(0, a0) + lead + $data + tail + src.slice(b0), callIndex, rest);
  }
  if (settings.$derive || settings.$deriveRemove) {
    const {$derive, $deriveRemove, ...rest} = settings;
    const r = Object.keys(rest).length ? patchDataTable(src, callIndex, rest) : src;
    return typeof r === "string" ? patchDerive(r, callIndex, $derive ?? {}, $deriveRemove ?? []) : r;
  }
  const L = locate(src, callIndex); if (L.error) return L;
  const {m, args, call} = L, baseInd = baseIndOf(src, call.index);
  const keys = Object.keys(settings), props = (ind) => keys.filter((key) => settings[key] !== undefined).map((key) => `${isKey(key) ? key : lit(key)}: ${js(settings[key], ind)}`);
  const R = optionsRange(src, L); if (R.error) return R;
  if (R.none) {   // no options yet: add them
    const p = props(baseInd + "  "); if (!p.length) return src;
    const end0 = (() => { let b = args[0][1]; while (b > args[0][0] && /\s/.test(src[b - 1])) b--; return b; })();
    return src.slice(0, end0) + ", {\n" + p.map((x) => baseInd + "  " + x).join(",\n") + "\n" + baseInd + "}" + src.slice(args[0][1]);
  }
  return src.slice(0, R.os + 1) + mergeBody(src, m, R.os, R.oe, settings, baseInd) + src.slice(R.oe);
}
