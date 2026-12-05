// Data table cell: look and behaviour modelled on Observable's "Data table cell"
// (summary charts per column, filter / columns / sort / slice, interactive selections).
// Plain DOM, no dependencies. The pure functions at the top are exported so they can be tested in Node.

// ---------------------------------------------------------------- data logic
export const TYPES = ["string", "number", "integer", "date", "boolean", "object"];
export const OPS = {
  string: ["is", "is not", "contains", "does not contain", "is in", "is not in", "is null", "is not null"],
  number: ["=", "≠", "<", ">", "<=", ">=", "is in", "is not in", "is null", "is not null"],
  boolean: ["=", "≠", "is null", "is not null"],
  date: ["is before", "is after", "is on or before", "is on or after", "is null", "is not null"],
  object: []
};
OPS.integer = OPS.number;
const isNum = (t) => t === "number" || t === "integer";
const NEGATIVE = new Set(["is not", "does not contain", "is not in", "≠"]);

export function columnsOf(rows) {
  const seen = new Set(), n = Math.min(rows.length, 500);
  for (let i = 0; i < n; i++) for (const k of Object.keys(rows[i] ?? {})) seen.add(k);
  return [...seen];
}

export function inferType(rows, col) {
  const kinds = new Set(); let seen = 0, whole = true;
  for (let i = 0; i < rows.length && seen < 2000; i++) {
    const v = rows[i]?.[col];
    if (v == null) continue;
    seen++;
    if ((typeof v === "number" || typeof v === "bigint" || v instanceof Number) && !Number.isInteger(Number(v))) whole = false;
    kinds.add(typeof v === "number" || typeof v === "bigint" || v instanceof Number ? "number" : v instanceof Date ? "date" : typeof v === "boolean" ? "boolean" : typeof v === "string" ? "string" : "object");
  }
  const k = kinds.size === 1 ? [...kinds][0] : "string";
  if (k === "number" && whole) for (let i = 0; i < rows.length; i++) { const v = rows[i]?.[col]; if (v != null && typeof v !== "bigint" && !Number.isInteger(Number(v))) { whole = false; break; } }   // not just the first 2000 rows
  return k === "number" && whole ? "integer" : k;
}

export function fmtDate(d) {
  if (Number.isNaN(+d)) return "Invalid date";
  const p = (x, n = 2) => String(x).padStart(n, "0"), day = `${p(d.getFullYear(), 4)}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return d.getHours() || d.getMinutes() || d.getSeconds() ? `${day} ${p(d.getHours())}:${p(d.getMinutes())}` : day;
}
export function fmtAxisDate(ms, span) { // short axis labels that fit the range: "Mon 26", "Oct 26", "Oct 2026"
  const d = new Date(ms), DAY = 864e5, wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (span < 2 * DAY) return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (span < 45 * DAY) return `${wd[d.getDay()]} ${d.getDate()}`;
  if (span < 700 * DAY) return `${mo[d.getMonth()]} ${d.getDate()}`;
  return `${mo[d.getMonth()]} ${d.getFullYear()}`;
}
export const fmtNum = (x) => (Number.isFinite(x) ? x.toLocaleString("en-US", {maximumFractionDigits: 3}) : String(x));

export function cast(v, t) {
  if (v == null) return null;
  switch (t) {
    case "number": case "integer": return typeof v === "number" ? v : v === "" ? null : Number(v);
    case "date": return v instanceof Date ? v : new Date(v);
    case "boolean": return typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : Boolean(v);
    case "string": return typeof v === "string" ? v : v instanceof Date ? fmtDate(v) : typeof v === "object" ? JSON.stringify(v) : String(v);
    default: return v;
  }
}
export const isValid = (v, t) => v != null && !(isNum(t) && !Number.isFinite(v)) && !(t === "date" && Number.isNaN(+v));

function tickStep(min, max, target) { // "nice" bin width: 1, 2 or 5 times a power of ten
  const s0 = (max - min) / target, p = Math.pow(10, Math.floor(Math.log10(s0))), e = s0 / p;
  return (e >= Math.sqrt(50) ? 10 : e >= Math.sqrt(10) ? 5 : e >= Math.sqrt(2) ? 2 : 1) * p;
}
const clean = (x) => +x.toPrecision(12);

// What the little chart above a column shows. vals are already cast to the column type.
export function summarize(vals, t) {
  const n = vals.length, valid = []; let nulls = 0;
  for (const v of vals) (isValid(v, t) ? valid.push(v) : nulls++);
  if (t === "object") return {kind: "text", n, nulls, message: `${n} objects`};
  if (!valid.length) return {kind: "text", n, nulls, message: n ? "no valid values" : "no rows"};
  if (isNum(t) || t === "date") {
    const nums = valid.map(Number); let min = Infinity, max = -Infinity;
    for (const x of nums) { if (x < min) min = x; if (x > max) max = x; }
    if (min === max) return {kind: "single", n, nulls, value: valid[0], t};
    let start, step, nb;
    let end;
    if (t === "integer" && max - min <= 40 && nums.every(Number.isInteger)) { step = 1; start = min; nb = max - min + 1; end = max; }   // one bar per whole number
    else if (isNum(t)) { step = tickStep(min, max, 16); if (t === "integer") step = Math.max(1, step); start = clean(Math.floor(min / step + 1e-9) * step); nb = Math.max(1, Math.ceil((max - start) / step - 1e-9)); }
    else { nb = 14; start = min; step = (max - min) / nb; }
    if (!(Number.isFinite(step) && step > 0)) return {kind: "text", n, nulls, message: "range too large to chart"};
    nb = Math.min(500, Math.max(1, Math.round(nb)));
    const counts = new Array(nb).fill(0);
    for (const x of nums) counts[Math.min(nb - 1, Math.floor((x - start) / step + 1e-9))]++;
    return {kind: "hist", n, nulls, t, start, step, nb, end: end ?? clean(start + nb * step), counts, max: Math.max(...counts)};
  }
  const counts = new Map();
  for (const v of valid) counts.set(v, (counts.get(v) ?? 0) + 1);
  if (counts.size === 1 && !nulls) return {kind: "single", n, nulls, value: valid[0], t};
  if (counts.size === valid.length && valid.length >= 2 && !nulls) return {kind: "unique", n, nulls, distinct: counts.size};
  const all = [...counts].sort((a, b) => b[1] - a[1]).map(([key, c]) => ({key, n: c}));
  const top = all.slice(0, 120), rest = all.slice(120);   // every category gets a (possibly hair-thin) segment, like Observable
  return {kind: "cats", n, nulls, t, distinct: counts.size, valid: valid.length, cats: top, others: rest.length ? {count: rest.length, n: rest.reduce((s, x) => s + x.n, 0)} : null};
}

const list = (q) => String(q ?? "").split(",").map((s) => s.trim()).filter((s) => s !== "");
export function testFilter(v, f, t) {
  const op = f.op;
  if (op === "is null") return !isValid(v, t);
  if (op === "is not null") return isValid(v, t);
  if (f.value === "" || f.value == null) return true;           // an unfinished filter row does nothing
  if (!isValid(v, t)) return NEGATIVE.has(op);
  switch (t) {
    case "string": {
      const q = String(f.value);
      return op === "is" ? v === q : op === "is not" ? v !== q : op === "contains" ? v.toLowerCase().includes(q.toLowerCase())
        : op === "does not contain" ? !v.toLowerCase().includes(q.toLowerCase()) : op === "is in" ? list(q).includes(v) : op === "is not in" ? !list(q).includes(v) : true;
    }
    case "number": case "integer": {
      const x = Number(f.value);
      if (op === "is in") return list(f.value).map(Number).includes(v);
      if (op === "is not in") return !list(f.value).map(Number).includes(v);
      if (Number.isNaN(x)) return true;
      return op === "=" ? v === x : op === "≠" ? v !== x : op === "<" ? v < x : op === ">" ? v > x : op === "<=" ? v <= x : op === ">=" ? v >= x : true;
    }
    case "boolean": { const b = String(f.value) === "true"; return op === "=" ? v === b : op === "≠" ? v !== b : true; }
    case "date": {
      const d = new Date(f.value); if (Number.isNaN(+d)) return true;
      return op === "is before" ? v < d : op === "is after" ? v > d : op === "is on or before" ? v <= d : op === "is on or after" ? v >= d : true;
    }
    default: return true;
  }
}

export function compareValues(a, b, t, dir) { // missing values always last
  const av = isValid(a, t), bv = isValid(b, t);
  if (!av || !bv) return av === bv ? 0 : av ? -1 : 1;
  const c = t === "string" ? a.localeCompare(b) : t === "boolean" ? Number(a) - Number(b) : a < b ? -1 : a > b ? 1 : 0;
  return dir === "desc" ? -c : c;
}

// ---------------------------------------------------------------- the component
const SVG = {
  table: '<svg viewBox="0 0 20 20" width="20" height="20"><rect x="2" y="3" width="16" height="14" rx="2.5" fill="none" stroke="#5a8fd6" stroke-width="1.8"/><path d="M2 8h16M2 12.5h16M8 8v9" stroke="#5a8fd6" stroke-width="1.8" fill="none"/></svg>',
  filter: '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M2 3h16l-6 7.5V17l-4-2v-4.5z" fill="currentColor"/></svg>',
  columns: '<svg viewBox="0 0 20 20" width="16" height="16"><rect x="2.5" y="2.5" width="15" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10.5l3 3 5-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  sort: '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M3 4h5M3 8h8M3 12h11M3 16h14" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  slice: '<svg viewBox="0 0 20 20" width="16" height="16"><circle cx="5" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="5" cy="15" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 6.5L17 14M7 13.5L17 6" stroke="currentColor" stroke-width="1.7"/></svg>',
  db: '<svg viewBox="0 0 20 20" width="18" height="18"><ellipse cx="10" cy="4.5" rx="6.5" ry="2.5" fill="none" stroke="#444" stroke-width="1.7"/><path d="M3.5 4.5v11c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-11M3.5 10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5" fill="none" stroke="#444" stroke-width="1.7"/></svg>',
  chevron: '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M4 7l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};

const CSS = `
.dt{--fs:16px;--blue:var(--c-3b55b5, #3b55b5);--bar:var(--c-7d93d2, #7d93d2);--bar-hl:var(--c-4b63b8, #4b63b8);--dim:var(--c-c9d0e6, #c9d0e6);--line:var(--c-e9ebef, #e9ebef);font:400 var(--fs)/1.4 -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--c-333333, #333);border:1px solid var(--c-dcdfe6, #dcdfe6);border-radius:8px;background:var(--c-ffffff, #fff);position:relative;overflow:visible}
.dt button,.dt select,.dt input{font:inherit;color:inherit}
.dt-bar{font-size:14px;display:flex;background:var(--c-f1f5fa, #f1f5fa);border-radius:0 0 8px 8px;border-top:1px solid var(--c-e3e8ef, #e3e8ef)}
.dt.nobar .dt-bar{display:none}
.dt-bar-icon{flex:none;width:44px;background:var(--c-e6edf7, #e6edf7);border-radius:0 0 0 8px;display:flex;justify-content:center;padding-top:6px}
.dt-bar-main{flex:1;min-width:0;padding:2px 12px 2px 8px;display:flex;flex-direction:column;gap:1px}
.dt-row1,.dt-row2{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dt-name{width:170px;border:1px solid transparent;border-radius:7px;background:transparent;padding:1px 8px;font:400 14px/1.3 var(--mono,monospace);color:var(--c-222222, #222)}
.dt-name:hover{background:var(--c-e9eff7, #e9eff7)}.dt-name:focus{background:var(--c-ffffff, #fff);border-color:var(--c-9fb1e3, #9fb1e3);outline:0}
.dt-name::placeholder{color:var(--c-8d96a6, #8d96a6)}
.dt-src,.dt-tab,.dt-save{border:1px solid transparent;border-radius:7px;background:transparent;padding:1px 10px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.dt-src{max-width:420px}.dt-src span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;max-width:360px}
.dt-src:hover,.dt-tab:hover{background:var(--c-e3eaf5, #e3eaf5)}
.dt-tab.on{background:var(--c-ffffff, #fff);box-shadow:0 0 0 1px var(--c-dbe2ee, #dbe2ee)}.dt-tab .n{font-weight:400}
.dt-export{border:1px solid var(--c-cfd6e4, #cfd6e4);border-radius:7px;background:var(--c-ffffff, #fff);color:var(--c-333333, #333);padding:1px 10px;cursor:pointer;margin-left:2px;font-weight:400}.dt-export:hover{background:var(--c-f3f6fb, #f3f6fb)}
.dt-save{background:var(--blue);color:var(--c-ffffff, #fff);margin-left:6px;font-weight:400}.dt-save[disabled]{background:var(--c-f8f9fc, #f8f9fc);color:var(--c-aab2c0, #aab2c0);cursor:default}
.dt-run{margin-left:auto;border:0;background:transparent;color:var(--blue);cursor:pointer;padding:4px 6px;border-radius:7px;display:flex}.dt-run:hover{background:var(--c-e3eaf5, #e3eaf5)}
.dt-panel{background:var(--c-ffffff, #fff);border:1px solid var(--c-dbe2ee, #dbe2ee);border-radius:7px;padding:10px 12px;display:none}
.dt-panel.open{display:block}
.dt-frow{display:flex;gap:8px;align-items:center;margin:4px 0;flex-wrap:wrap}
.dt-frow select,.dt-frow input[type=text],.dt-frow input[type=number]{border:1px solid var(--c-cfd6e4, #cfd6e4);border-radius:7px;padding:5px 8px;background:var(--c-ffffff, #fff);min-width:110px}
.dt-frow input[type=text]{min-width:190px;font-family:var(--mono,monospace);font-size:14px}.dt-frow input[type=number]{min-width:90px;width:110px}
.dt-frow select:disabled,.dt-frow.ghost select{color:var(--c-9aa3b2, #9aa3b2)}
.dt-x{border:0;background:transparent;color:var(--c-8b94a5, #8b94a5);cursor:pointer;font-size:18px;line-height:1;padding:2px 6px;border-radius:5px}.dt-x:hover{background:var(--c-eef1f6, #eef1f6);color:var(--c-222222, #222)}
.dt-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px 16px;max-height:260px;overflow:auto}
.dt-cols label{display:flex;align-items:center;gap:8px;padding:3px 4px;border-radius:5px;cursor:pointer}.dt-cols label:hover{background:var(--c-f1f5fa, #f1f5fa)}
.dt-cols .only{margin-left:auto;display:none;color:var(--blue);font-size:13px;border:0;background:none;cursor:pointer}.dt-cols label:hover .only{display:inline}
.dt-link{border:0;background:none;color:var(--blue);cursor:pointer;padding:2px 4px}.dt-link:hover{text-decoration:underline}
.dt-menu{position:absolute;z-index:30;background:var(--c-ffffff, #fff);border:1px solid var(--c-d5dbe6, #d5dbe6);border-radius:8px;box-shadow:0 8px 24px #0002;min-width:280px;max-height:320px;overflow:auto;padding:4px 0}
.dt-menu h6{margin:6px 12px 2px;font:400 13px var(--sans);color:var(--c-8b94a5, #8b94a5)}
.dt-menu div.it{display:flex;justify-content:space-between;gap:20px;padding:6px 12px;cursor:pointer}.dt-menu div.it:hover,.dt-menu div.it.sel{background:var(--c-eef2fb, #eef2fb)}.dt-menu small{color:var(--c-8b94a5, #8b94a5);font-size:13px}
.dt-db{display:flex}
.dt.emb .dt-run{display:none}
.dt-addcol{margin-left:22px;width:28px;height:22px;border:1px solid var(--c-cfd6e4, #cfd6e4);border-radius:7px;background:var(--c-ffffff, #fff);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:var(--c-222222, #222);padding:0}.dt-addcol:hover{background:var(--c-f3f6fb, #f3f6fb)}
.dt-colbar{font-size:14px;display:none;position:relative;align-items:center;gap:10px;flex-wrap:wrap;padding:3px 10px 3px 54px;background:var(--c-ffffff, #fff);border-top:1px solid var(--line)}.dt-colbar.open{display:flex}
.cb-name{width:170px;font-weight:600;border:1px solid var(--c-cfd6e4, #cfd6e4);border-radius:7px;padding:2px 8px;background:var(--c-ffffff, #fff)}
.cb-expr{flex:1;min-width:200px;border:1px solid var(--c-cfd6e4, #cfd6e4);border-radius:7px;padding:2px 10px;font-family:var(--mono,monospace);background:var(--c-ffffff, #fff)}.cb-expr.bad{border-color:var(--c-d9534f, #d9534f)}
.cb-icon{border:0;background:none;cursor:pointer;color:var(--c-8b94a5, #8b94a5);width:26px;height:26px;border-radius:50%;font-size:17px;display:inline-flex;align-items:center;justify-content:center}.cb-icon:hover{background:var(--c-eef1f6, #eef1f6);color:var(--c-222222, #222)}
.cb-text{border:0;background:none;cursor:pointer;color:var(--c-6d7686, #6d7686);padding:2px 8px;border-radius:7px}.cb-text:hover{background:var(--c-eef1f6, #eef1f6)}
.cb-done{border:0;background:var(--c-3b55d9, #3b55d9);color:var(--c-ffffff, #fff);font-weight:600;cursor:pointer;padding:3px 14px;border-radius:7px}.cb-done:hover{background:var(--c-3047bb, #3047bb)}
.cb-msg{flex-basis:100%;font-size:13px;color:var(--c-8a6d00, #8a6d00);padding-left:4px}.cb-msg.bad{color:var(--c-c0392b, #c0392b)}
.cb-pop{display:none;position:fixed;z-index:60;background:var(--c-ffffff, #fff);border:1px solid var(--c-d5dbe6, #d5dbe6);border-radius:8px;box-shadow:0 8px 28px #0003;overflow:hidden}.cb-pop.open{display:block}
.cb-h{padding:12px 16px;border-bottom:1px solid var(--line)}.cb-s{display:flex;align-items:center;gap:16px;padding:12px 16px 4px;color:var(--c-8b94a5, #8b94a5)}.cb-s input{flex:1;border:1px solid var(--c-d3d8e3, #d3d8e3);border-radius:7px;padding:7px 10px;background:var(--c-f7f8fa, #f7f8fa)}
.cb-list{max-height:calc(var(--pop-h,420px) - 140px);overflow:auto;padding:6px 16px 10px}.cb-g{margin:12px 0 4px;color:var(--c-8b94a5, #8b94a5);border-top:1px solid var(--line);padding-top:10px}
.cb-ex{display:flex;align-items:center;gap:14px;padding:7px 4px;cursor:pointer;border-radius:6px}.cb-ex:hover{background:var(--c-f3f6fb, #f3f6fb)}.cb-ex .l{flex:0 0 210px}.cb-ex code{flex:1;font-family:var(--mono,monospace);color:var(--c-2d3a55, #2d3a55);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cb-ex code.cell{color:var(--c-c0509a, #c0509a)}
.cb-ex code i{font-style:normal}.cb-ex code .s{color:var(--c-2b7bb9, #2b7bb9)}.cb-ex code .n{color:var(--c-2b7bb9, #2b7bb9)}.cb-ex code .k{color:var(--c-2d3a55, #2d3a55);font-weight:600}
.cb-copy{border:0;background:none;color:var(--c-8b94a5, #8b94a5);cursor:pointer;padding:2px 4px;border-radius:5px}.cb-copy:hover{color:var(--c-222222, #222);background:var(--c-e6eaf2, #e6eaf2)}
.dt th[data-draft]{background:var(--c-eef2fb, #eef2fb)}.dt td[data-draft]{background:var(--c-f1f4fb, #f1f4fb)}
.dt .th-ex{position:absolute;right:8px;top:27px;border:0;background:none;color:var(--c-8b94a5, #8b94a5);cursor:pointer;font:600 15px var(--mono,monospace);padding:2px 5px;border-radius:5px;z-index:2}.dt .th-ex:hover{background:var(--c-e3eaf5, #e3eaf5);color:var(--c-222222, #222)}
.dt .th-ex.ok{top:3px;border:1px solid var(--c-d3d8e3, #d3d8e3);background:var(--c-ffffff, #fff);color:var(--c-333333, #333);font:15px sans-serif;padding:4px 9px}
.dt-scroll{overflow:auto;max-height:var(--tbl-h,620px);border-radius:8px 8px 0 0}
.dt.nobar .foot{border-radius:0 0 8px 8px}
.dt table{border-collapse:separate;border-spacing:0;table-layout:fixed}
.dt th,.dt td{border-bottom:1px solid var(--line);border-right:1px solid var(--line);padding:0;background:var(--c-ffffff, #fff);text-align:left;font-weight:400;vertical-align:top}
.dt th:last-child,.dt td:last-child{border-right:0}
.dt thead th{position:sticky;top:0;z-index:3;border-bottom:1px solid var(--c-dfe3ea, #dfe3ea)}
.dt th.idx,.dt td.idx{width:var(--idx-w,44px);text-align:center;color:var(--c-b3b9c5, #b3b9c5);font-size:14px}
.dt td.idx{padding:0 4px;line-height:var(--lh,var(--row-h,20px));font-size:var(--cell-fs,13px)}
.dt th.idx{vertical-align:top;padding-top:6px}
.dt th.idx button{border:0;background:none;color:var(--c-444444, #444);cursor:pointer;padding:0 0 0 2px;border-radius:5px}.dt th.idx button:hover{background:var(--c-eef1f6, #eef1f6)}
.dt td{color:var(--cell-color,var(--c-333333, #333));height:var(--row-h,20px);padding:0 12px;line-height:var(--lh,var(--row-h,20px));font-size:var(--cell-fs,13px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dt td.num{text-align:right;font-variant-numeric:tabular-nums}
.dt td .nul{color:var(--c-b3b9c5, #b3b9c5)}
.dt tbody tr:hover td{background:var(--c-f7f9fd, #f7f9fd)}
.dt [data-sel] {background:var(--c-f3f6fd, #f3f6fd) !important}
.dt th.h{padding:6px 12px 0;position:sticky}
.dt .hn{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--lab-fs,13px);line-height:22px;height:22px;display:flex;align-items:center;gap:6px}
.dt .hn .grow{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.dt .sortb{flex:none;border:0;background:none;padding:0;margin-right:-5px;width:12px;height:18px;cursor:pointer;color:var(--c-8b94a5, #8b94a5);display:inline-flex;align-items:center;justify-content:center;border-radius:4px}
.dt .sortb:hover{background:var(--c-e3eaf5, #e3eaf5);color:var(--c-222222, #222)}
.dt .sortb .up,.dt .sortb .dn{fill:currentColor;opacity:.3}.dt .sortb.asc .up,.dt .sortb.desc .dn{opacity:1;color:var(--c-222222, #222)}
.dt .ht{color:var(--c-6d7686, #6d7686);display:flex;align-items:center;gap:4px;line-height:20px;height:20px;font-size:var(--hdr-fs,13px);white-space:nowrap}
.dt .ht select,.dt .tsel select{appearance:none;-webkit-appearance:none;border:0;background:transparent;padding:0 16px 0 0;box-sizing:border-box;color:var(--c-6d7686, #6d7686);cursor:pointer;border-radius:0}
.dt .tsel{display:none;align-items:center;font-weight:400;color:var(--c-6d7686, #6d7686);font-size:12px}.dt th:hover .tsel{display:flex}
.dt .ht .caret,.dt .tsel .caret{font-size:9px;color:var(--c-6d7686, #6d7686);margin-left:-16px;pointer-events:none;padding-right:3px}
.dt .ht .rows{color:var(--c-444444, #444)}
.dt .ht .clear{margin-left:auto;border:0;background:none;color:var(--blue);cursor:pointer;font-size:15px;padding:0 2px}
.dt .chart{height:var(--prof-h,30px);margin:6px 0 0;position:relative;user-select:none;font-size:var(--hdr-fs,13px)}
.dt .cap{height:21px;line-height:21px;font-size:var(--hdr-fs,13px);color:var(--c-6d7686, #6d7686);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative;display:flex;gap:8px;align-items:center}
.dt .cap .v{color:var(--c-444444, #444)}.dt .cap .blue{color:var(--blue);font-weight:400}
.dt .cap .blue.at{position:absolute;top:0;transform:translateX(-50%);background:var(--c-ffffff, #fff);padding:0 3px;z-index:1}
.dt .rowmark{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--c-1f2f7a, #1f2f7a);box-shadow:0 0 0 1px var(--c-ffffff, #fff);pointer-events:none;z-index:1}
.dt .cap .null{margin-left:auto;color:var(--c-d89a2a, #d89a2a)}
.dt .cats{display:flex;height:100%;border-radius:8px;overflow:hidden;cursor:pointer}
.dt .seg{background:var(--bar);color:var(--c-ffffff, #fff);display:flex;align-items:center;padding:0;white-space:nowrap;overflow:hidden;min-width:0;border-left:1px solid var(--c-a9c2f0, #a9c2f0);box-sizing:border-box;font-weight:400}
.dt .seg .sl{padding:0 9px;overflow:hidden;white-space:nowrap}
.dt .seg:first-child{border-left:0}
.dt .seg.oth{background:var(--c-a9b2cf, #a9b2cf)}
.dt .seg.nl{background:var(--c-e3b25c, #e3b25c);flex:none;width:34px;justify-content:center;padding:0;margin-left:6px;border-radius:8px;position:relative}
.dt .cats.dim .seg:not(.hl){background:var(--dim)}.dt .cats.dim .seg.oth:not(.hl){background:var(--c-dfe3ee, #dfe3ee)}.dt .cats.dim .seg.nl:not(.hl){background:var(--c-f0dcb4, #f0dcb4)}
.dt .cats.hasel .seg.sel{background:var(--bar-hl);box-shadow:inset 0 3px 0 var(--c-222222, #222)}
.dt .cats.hasel .seg:not(.sel){background:var(--c-d5d9e6, #d5d9e6)}
.dt .cats .seg.rowhl{box-shadow:inset 0 -4px 0 var(--blue)}.dt .cats.hasel .seg.sel.rowhl{box-shadow:inset 0 3px 0 var(--c-222222, #222),inset 0 -6px 0 var(--c-ffffff, #fff)}
/* linked charts: while something is selected, every bar shows how much of it is in the result (a fill rising from the bottom) */
.dt .cats.fl .seg,.dt .cats.fl.hasel .seg:not(.sel),.dt .cats.fl.hasel .seg.sel{background:var(--dim);color:var(--c-333333, #333);position:relative}
.dt .cats.fl .seg.oth{background:var(--c-dfe3ee, #dfe3ee)}.dt .cats.fl .seg.nl{background:var(--c-f0dcb4, #f0dcb4)}
.dt .cats.fl .seg .sl{position:relative;z-index:1}
.dt .bars.fl .bar,.dt .bars.fl.hasel .bar:not(.sel),.dt .bars.fl.hasel .bar.sel{background:var(--dim)}
.dt .fill{position:absolute;left:0;right:0;bottom:0;background:var(--bar);pointer-events:none}
.dt .seg.nl .fill{background:var(--c-e3b25c, #e3b25c)}
.dt .hist{display:flex;height:100%;align-items:flex-end;gap:6px;cursor:crosshair}
.dt .bars{flex:1;display:flex;align-items:flex-end;gap:1px;height:100%;position:relative}
.dt .bar{flex:1;background:var(--bar);min-height:2px;position:relative}
.dt .bar.e{background:var(--c-c9d0e6, #c9d0e6);min-height:1px;opacity:.55}
.dt .bars.dim .bar:not(.hl){background:var(--dim)}
.dt .bars.hasel .bar:not(.sel){background:var(--c-d5d9e6, #d5d9e6)}.dt .bars.hasel .bar.sel{background:var(--bar-hl);box-shadow:inset 0 3px 0 var(--c-222222, #222)}
.dt .hits{position:absolute;inset:0;display:flex}
.dt .hits i{flex:1}
.dt .nullbar{flex:none;width:10px;height:3px;background:var(--c-d89a2a, #d89a2a);align-self:flex-end;cursor:pointer;position:relative}
.dt .nullbar:before{content:"";position:absolute;inset:-40px -3px -2px}
.dt .nullbar.dimmed{opacity:.35}.dt .nullbar.sel{outline:2px solid var(--c-222222, #222);outline-offset:1px}
.dt .box{height:100%;border:1px solid var(--c-d3d8e3, #d3d8e3);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--c-6d7686, #6d7686);padding:0 10px;box-sizing:border-box;min-width:0}
.dt .box .bt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.dt .box.one{background:var(--c-cdd5f1, #cdd5f1);border:2px solid var(--c-6f86d6, #6f86d6);color:var(--c-2f46a6, #2f46a6)}
.dt .rz{position:absolute;right:-3px;top:0;bottom:0;width:7px;cursor:col-resize;z-index:4}.dt .rz:hover{background:#7d93d255}
.dt .foot{font-size:14px;display:flex;align-items:center;gap:12px;padding:2px 14px;color:var(--c-6d7686, #6d7686);border-top:1px solid var(--line);background:var(--c-ffffff, #fff)}
.dt .foot .dt-reset{font:inherit;font-size:13px;line-height:1.5;padding:0 9px;border:1px solid var(--c-d3d8e3, #d3d8e3);border-radius:6px;background:transparent;color:var(--blue);cursor:pointer}.dt .foot .dt-reset:hover{background:var(--c-eef2fb, #eef2fb)}
.dt .foot .fname{font-family:var(--mono,monospace);font-size:14px}.dt .foot .grow{flex:1}
.dt-searchw{display:flex;align-items:center;gap:6px;border:1px solid var(--c-d3d8e3, #d3d8e3);border-radius:7px;padding:0 10px;min-width:260px;color:var(--c-6d7686, #6d7686);background:var(--c-ffffff, #fff)}.dt-searchw:focus-within{border-color:var(--c-9fb1e3, #9fb1e3)}
.dt-searchw input{border:0;outline:0;flex:1;min-width:0;background:transparent;color:var(--c-222222, #222)}
.dt .empty{padding:28px 16px;color:var(--c-8b94a5, #8b94a5);text-align:center}
.dt .err{color:var(--c-b42318, #b42318);padding:8px 12px}
`;
let cssDone = false;
function injectCSS() {
  if (cssDone || typeof document === "undefined") return;
  const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); cssDone = true;
}

const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
const NULLKEY = "\u0000null";
const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);

/**
 * Mounts the table. input = array of row objects (or null while no source is chosen).
 * opts: {cfg, label, onConfig(cfg), onRows(rows), listSources(): Promise<{cells:[{name,type}], files:[name]}>, onSource(src), onName(name), error}
 */
export function mountDataTable(host, input, opts) {
  injectCSS();
  const baseRows = Array.isArray(input) ? input : [];
  let derived = (opts.derive ?? []).map((d) => ({...d}));            // [{name, fn, expr?, draft?}]
  const withDerived = () => { const act = derived.filter((d) => d.fn); return !act.length ? baseRows : baseRows.map((r, i) => { const x = {...r}; for (const d of act) { try { x[d.name] = d.fn(x, i); } catch { x[d.name] = null; } } return x; }); };
  let rows = withDerived();
  const cfg = {filters: [], sort: [], columns: null, slice: [0, Infinity], types: {}, widths: {}, ...opts.cfg};
  cfg.filters = (cfg.filters ?? []).map((f) => ({...f})); cfg.sort = (cfg.sort ?? []).map((s) => ({...s})); cfg.slice = [...(cfg.slice ?? [0, Infinity])];
  const L = opts.layout ?? {}, idxW = L.indexColumnWidth ?? 44, minW = L.minColumnWidth ?? 70, maxW = L.maxColumnWidth ?? Infinity, defW = Math.min(maxW, Math.max(minW, L.defaultColumnWidth ?? 150));
  const root = h("div", {class: "dt" + (cfg.hideBar ? " nobar" : "") + (opts.embedded ? " emb" : "")}), cleanups = [];
  { const px = (v) => (typeof v === "number" ? v + "px" : v), st = root.style;
    if (L.height != null) st.setProperty("--tbl-h", px(L.height)); if (L.profileHeight != null) st.setProperty("--prof-h", px(L.profileHeight));
    if (L.rowHeight != null) st.setProperty("--row-h", px(L.rowHeight)); if (L.lineHeight != null) st.setProperty("--lh", String(L.lineHeight));
    if (L.rootFontSize != null) { st.setProperty("--fs", px(L.rootFontSize)); st.setProperty("--hdr-fs", px(L.rootFontSize)); st.setProperty("--cell-fs", px(L.rootFontSize)); }
    if (L.color != null) st.setProperty("--cell-color", L.color); if (L.fontFamily != null) st.fontFamily = L.fontFamily;
    if (L.columnLabelFontSize != null) st.setProperty("--lab-fs", px(L.columnLabelFontSize)); if (L.indexColumnWidth != null) st.setProperty("--idx-w", px(L.indexColumnWidth)); }
  host.replaceChildren(root);
  let allCols = columnsOf(rows), inferred = Object.fromEntries(allCols.map((c) => [c, inferType(rows, c)]));
  const typeOf = (c) => cfg.types[c] ?? inferred[c] ?? "string";
  const colCache = new Map();
  const colVals = (c) => { const key = c + "\0" + typeOf(c); let a = colCache.get(key); if (!a) { const t = typeOf(c); a = rows.map((r) => cast(r?.[c], t)); colCache.set(key, a); } return a; };
  const visible = () => (cfg.columns ? cfg.columns.filter((c) => allCols.includes(c)) : allCols);
  let selections = {}, openPanel = null, summaries = new Map(), hoverRow = null;

  // the settings that can be written back into the cell's code (embedded mode); undefined = "not set"
  const settingsOf = () => {
    const f = cfg.filters.filter((x) => x.col).map(({col, op, value}) => ({col, op, value})), sl = cfg.slice, from = Math.max(0, +sl[0] || 0), to = sl[1] == null || !Number.isFinite(+sl[1]) ? null : +sl[1];
    return {filters: f.length ? f : undefined, sort: cfg.sort.length ? cfg.sort.map(({col, dir}) => ({col, dir})) : undefined, columns: cfg.columns ? [...cfg.columns] : undefined,
      slice: from === 0 && to === null ? undefined : [from, to], types: Object.keys(cfg.types).length ? {...cfg.types} : undefined, widths: Object.keys(cfg.widths).length ? {...cfg.widths} : undefined};
  };
  let baseline = JSON.stringify(settingsOf());
  const dirty = () => JSON.stringify(settingsOf()) !== baseline;
  const emitCfg = () => { const {hideBar, ...rest} = cfg; opts.onConfig?.({...rest, ...(hideBar ? {hideBar} : {})}); };

  // ---- pipeline: filters -> (summaries) -> pending selections -> sort -> slice
  let base = [], view = [], shown = [];
  function compute(withSummaries) {
    let idx = rows.map((_, i) => i);
    for (const f of cfg.filters) { if (!allCols.includes(f.col)) continue; const v = colVals(f.col), t = typeOf(f.col); idx = idx.filter((i) => testFilter(v[i], f, t)); }
    if (search) { const cols = visible(); idx = idx.filter((i) => cols.some((c) => String(rows[i]?.[c] ?? "").toLowerCase().includes(search))); }
    base = idx;
    if (withSummaries) summaries = new Map();
    let sel = idx;
    for (const [c, s] of Object.entries(selections)) { const v = colVals(c), t = typeOf(c); sel = sel.filter((i) => inSelection(v[i], s, t)); }
    if (cfg.sort.length) {
      const keys = cfg.sort.filter((s) => allCols.includes(s.col)).map((s) => ({v: colVals(s.col), t: typeOf(s.col), dir: s.dir}));
      sel = sel.slice().sort((a, b) => { for (const k of keys) { const c = compareValues(k.v[a], k.v[b], k.t, k.dir); if (c) return c; } return a - b; });
    }
    view = sel;
    const [s0, s1] = cfg.slice, from = Math.max(0, +s0 || 0), to = s1 == null || !Number.isFinite(+s1) ? view.length : Math.max(from, +s1);   // null / Infinity = to the end
    shown = view.slice(from, to);
  }
  function inSelection(v, s, t) {
    if (!isValid(v, t)) return !!s.nulls;
    if (s.cats) return s.cats.has(v);
    if (s.range) return v >= s.range.lo && (s.range.hiIncl ? v <= s.range.hi : v < s.range.hi) || (t === "date" && +v >= s.range.lo && (s.range.hiIncl ? +v <= s.range.hi : +v < s.range.hi));
    return false;
  }
  const summaryOf = (c) => { let s = summaries.get(c); if (!s) { try { const v = colVals(c); s = summarize(base.map((i) => v[i]), typeOf(c)); } catch (e) { console.error(`Data table: summary of column "${c}" failed`, e); s = {kind: "text", n: base.length, nulls: 0, message: `chart failed: ${e.message}`}; } summaries.set(c, s); } return s; };
  const project = () => { const cols = visible(); return cfg.columns ? shown.map((i) => Object.fromEntries(cols.map((c) => [c, rows[i][c]]))) : shown.map((i) => rows[i]); };

  // ---- toolbar
  const nameInput = h("input", {class: "dt-name", placeholder: opts.embedded ? "name (variable)" : opts.label ?? "name", value: cfg.name ?? "", spellcheck: "false", title: opts.embedded ? "Variable name: other cells can use this table (with its derived columns, filters, sort…) by this name" : "Name of this cell: other cells can use its rows by this name"});
  nameInput.addEventListener("change", () => opts.onName?.(nameInput.value.trim()));
  nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") nameInput.blur(); e.stopPropagation(); });
  let srcText = null;
  const srcLabel = () => (opts.embedded ? srcText ?? "Select a data source…" : typeof cfg.source === "string" ? cfg.source : cfg.source?.file ?? "Select a data source…");
  const srcBtn = h("button", {class: "dt-src", title: "Choose the data source"});
  const tabs = {};
  const mkTab = (id, icon, label) => (tabs[id] = h("button", {class: "dt-tab", onclick: () => togglePanel(id)}));
  mkTab("filter"); mkTab("columns"); mkTab("sort"); mkTab("slice");
  const saveBtn = h("button", {class: "dt-save", title: "Keep the selected values as a filter", onclick: () => { if (Object.keys(selections).length) saveSelections(); if (opts.embedded && opts.onSave) { const st = settingsOf(); baseline = JSON.stringify(st); opts.onSave(st); paintTabs(); } else if (!opts.embedded) { /* selections only */ } }}, "Save");
  // Export: download what the table currently shows as a CSV file (external, unlike Save, which writes into the cell's code):
  // the visible columns in table order (derived columns included) and every row that passes the filters, the search and the chart
  // selections, in the current sort order. The slice (a display limit, off by default) is not applied.
  function exportCsv() {
    const cols = visible(); if (!cols.length || !rows.length) return;
    const quote = (x) => (/[",\r\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x);
    const text = (v, t) => (!isValid(v, t) ? "" : t === "date" ? fmtDate(v) : t === "object" ? JSON.stringify(v) : String(v));
    const vals = cols.map((c) => colVals(c)), types = cols.map(typeOf), lines = [cols.map(quote).join(",")];
    for (const i of view) lines.push(vals.map((v, k) => quote(text(v[i], types[k]))).join(","));
    const csv = lines.join("\r\n") + "\r\n", fileName = (cfg.name || "table") + ".csv";
    if (globalThis.__obsSaveFile) return void globalThis.__obsSaveFile(fileName, csv); // inside VS Code a page cannot start a download: the extension asks where to save it
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const a = h("a", {href: url, download: fileName}); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const exportBtn = h("button", {class: "dt-export", title: "Download the table as a CSV file: the visible columns (derived ones too) and all rows that match the filters and the search, in the current sort order", onclick: exportCsv}, "Export");
  const runBtn = h("button", {class: "dt-run", title: "Run this cell", onclick: () => opts.onRun?.(), html: '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M5 3.5l11 6.5-11 6.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'});
  const panel = h("div", {class: "dt-panel"});
  const bar = h("div", {class: "dt-bar"}, h("div", {class: "dt-bar-icon", html: SVG.table}),
    h("div", {class: "dt-bar-main"}, h("div", {class: "dt-row1"}, nameInput, srcBtn, h("span", {class: "dt-db", html: SVG.db}), opts.embedded ? h("button", {class: "dt-addcol", title: "Insert new column", html: '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', onclick: () => openEditor(null)}) : null, runBtn), h("div", {class: "dt-row2"}, tabs.filter, tabs.columns, tabs.sort, tabs.slice, saveBtn, exportBtn), panel));
  const scroll = h("div", {class: "dt-scroll"});
  let search = "", searchTimer;
  const searchBox = h("input", {type: "text", placeholder: "Search", spellcheck: "false"}), count = h("span", {class: "fcount"});
  searchBox.addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { search = searchBox.value.trim().toLowerCase(); changed(true); }, 150); });
  searchBox.addEventListener("keydown", (e) => e.stopPropagation());
  const resetBtn = h("button", {class: "dt-reset", style: "display:none", title: "Clear the selections in the charts", onclick: () => { selections = {}; changed(false, true); }}, "Reset");
  const foot = h("div", {class: "foot"}, cfg.name ? h("span", {class: "fname"}, cfg.name) : null, h("label", {class: "dt-searchw", html: '<svg viewBox="0 0 20 20" width="17" height="17"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.8"/></svg>'}, searchBox), h("span", {class: "grow"}), resetBtn, count);
  // ---- "+": insert a new column / edit an expression column (embedded mode). Saved as `derive: {name: "expression"}` in the cell's code.
  let editing = null;                       // {orig, entry, saved}
  const colNames = (except) => new Set([...columnsOf(baseRows), ...derived.filter((d) => d !== except).map((d) => d.name)]);
  function rebuild() {
    rows = withDerived(); allCols = columnsOf(rows); inferred = Object.fromEntries(allCols.map((c) => [c, inferType(rows, c)]));
    colCache.clear(); summaries = new Map(); selections = {};
    if (cfg.columns) for (const d of derived) if (d.fn && !cfg.columns.includes(d.name)) cfg.columns.push(d.name);
    compute(true); paintTabs(); renderTable(); opts.onRows?.(project());
  }
  const cbName = h("input", {class: "cb-name", spellcheck: "false", placeholder: "column name", title: "Name of the new column"});
  const cbExpr = h("input", {class: "cb-expr", spellcheck: "false", placeholder: 'row["COLUMN"]', title: "JavaScript expression, evaluated once per row"});
  const cbMsg = h("div", {class: "cb-msg"}), help = h("div", {class: "cb-pop"});
  const cbHelp = h("button", {class: "cb-icon", title: "Examples", onclick: () => toggleHelp()}, "?");
  const cbRun = h("button", {class: "cb-icon", title: "Evaluate the expression", onclick: () => preview(), html: '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M5 3.5l11 6.5-11 6.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'});
  const cbDel = h("button", {class: "cb-text", onclick: () => removeCol()}, "Delete"), cbCancel = h("button", {class: "cb-text", onclick: () => cancelEdit()}, "Cancel"), cbDone = h("button", {class: "cb-done", onclick: () => commit()}, "Done");
  const colbar = h("div", {class: "dt-colbar"}, help, cbName, cbExpr, cbHelp, cbRun, cbDel, cbCancel, cbDone, cbMsg);
  const validate = () => {
    const name = cbName.value.trim(); let err = "", fn = null;
    if (!name) err = "Give the column a name."; else if (colNames(editing?.entry).has(name)) err = `There is already a column called “${name}”.`;
    if (!err) { try { fn = compileExpr(cbExpr.value); } catch (e) { err = e.message; } }
    return {name, fn, err};
  };
  const say = (text, bad) => { cbMsg.textContent = text; cbMsg.classList.toggle("bad", !!bad); cbMsg.style.display = text ? "" : "none"; cbExpr.classList.toggle("bad", !!bad); };
  function preview() {
    if (!editing) return;
    const {name, fn, err} = validate(), e = editing.entry;
    if (name && !colNames(e).has(name)) e.name = name;
    e.expr = cbExpr.value; e.fn = err ? null : fn;
    let warn = ""; if (fn) for (let i = 0; i < Math.min(5, baseRows.length) && !warn; i++) { try { fn(baseRows[i], i); } catch (x) { warn = `Row ${i}: ${x.message}`; } }
    say(err || warn, !!err || !!warn); rebuild();
  }
  let pt; const previewSoon = () => { clearTimeout(pt); pt = setTimeout(preview, 300); };
  cbName.addEventListener("input", previewSoon); cbExpr.addEventListener("input", previewSoon);
  for (const i of [cbName, cbExpr]) i.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); clearTimeout(pt); e.metaKey || e.ctrlKey ? commit() : preview(); } else if (e.key === "Escape") cancelEdit(); });
  function openEditor(orig) {
    if (editing) cancelEdit();
    let entry;
    if (orig) { entry = derived.find((d) => d.name === orig); if (!entry) return; editing = {orig, entry, saved: {...entry}}; entry.draft = true; cbName.value = orig; cbExpr.value = entry.expr ?? ""; }
    else {
      let n = "newColumn", k = 2; while (colNames().has(n)) n = "newColumn" + k++;
      entry = {name: n, expr: 'row["COLUMN"]', fn: null, draft: true}; derived.push(entry); editing = {orig: null, entry}; cbName.value = n; cbExpr.value = entry.expr;
    }
    colbar.classList.add("open"); cbDel.style.display = orig ? "" : "none"; say("");
    preview(); cbExpr.focus(); const i = cbExpr.value.indexOf("COLUMN"); if (i >= 0) cbExpr.setSelectionRange(i, i + 6);
  }
  function closeEditor() { colbar.classList.remove("open"); help.classList.remove("open"); editing = null; say(""); }
  function cancelEdit() {
    if (!editing) return;
    if (editing.orig) Object.assign(editing.entry, editing.saved), delete editing.entry.draft; else derived = derived.filter((d) => d !== editing.entry);
    closeEditor(); rebuild();
  }
  function commit() {
    if (!editing) return; clearTimeout(pt);
    const {name, fn, err} = validate(); if (err) return say(err, true);
    const e = editing.entry, orig = editing.orig; Object.assign(e, {name, expr: cbExpr.value, fn}); delete e.draft;
    closeEditor(); rebuild(); opts.onDerive?.({name, expr: e.expr, orig});
  }
  function removeCol() {
    if (!editing?.orig) return; const orig = editing.orig; derived = derived.filter((d) => d !== editing.entry);
    closeEditor(); rebuild(); opts.onDerive?.({remove: orig});
  }
  const hl = (code) => code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/("[^"]*"|'[^']*')|(\/\\\w[^/]*\/[a-z]*)|\b(\d+)\b|\b(row|index)\b/g, (m, a, b, c, d) => a ? `<i class="s">${a}</i>` : b ? `<i class="s">${b}</i>` : c ? `<i class="n">${c}</i>` : `<i class="k">${d}</i>`);
  function toggleHelp(force) {
    const open = force ?? !help.classList.contains("open"); help.classList.toggle("open", open); if (!open) return;
    { const r = colbar.getBoundingClientRect(), rr = root.getBoundingClientRect(), hgt = Math.max(220, Math.min(520, r.top - 12));
      Object.assign(help.style, {left: rr.left + 44 + "px", width: Math.max(300, rr.width - 56) + "px", bottom: window.innerHeight - r.top + 4 + "px"}); help.style.setProperty("--pop-h", hgt + "px"); }
    const q = h("input", {type: "text", placeholder: "Search examples…", spellcheck: "false"}), list = h("div", {class: "cb-list"});
    const paint = () => {
      const w = q.value.trim().toLowerCase(); list.replaceChildren();
      for (const [group, items] of EXAMPLES) {
        const hit = items.filter(([l, c]) => !w || l.toLowerCase().includes(w) || c.toLowerCase().includes(w)); if (!hit.length) continue;
        if (group) list.append(h("div", {class: "cb-g"}, group));
        for (const [label, code] of hit) {
          const copy = h("button", {class: "cb-copy", title: "Copy", html: '<svg viewBox="0 0 20 20" width="18" height="18"><rect x="7" y="7" width="10" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>', onclick: (e) => { e.stopPropagation(); navigator.clipboard?.writeText(code); } });
          list.append(h("div", {class: "cb-ex", onclick: () => { cbExpr.value = code; toggleHelp(false); preview(); cbExpr.focus(); const i = code.indexOf("COLUMN"); if (i >= 0) cbExpr.setSelectionRange(i, i + 6); }}, h("span", {class: "l"}, label), h("code", {class: code === "CELL_NAME" ? "cell" : "", html: code === "CELL_NAME" ? code : hl(code)}), copy));
        }
      }
    };
    q.addEventListener("input", paint); q.addEventListener("keydown", (e) => e.stopPropagation());
    help.replaceChildren(h("div", {class: "cb-h"}, "Write an expression to be evaluated once per row."), h("div", {class: "cb-s"}, h("span", {}, "Examples"), q), list); paint();
  }
  cleanups.push(() => clearTimeout(pt));
  root.append(scroll, foot, colbar, bar);                                  // like Observable: the table first, the controls underneath

  function paintTabs() {
    srcBtn.innerHTML = `<span>${srcLabel().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span><span style="font-size:10px">▼</span>`;
    const nf = cfg.filters.filter((f) => allCols.includes(f.col)).length, nc = visible().length, ns = cfg.sort.length;
    const set = (id, icon, label, n) => { tabs[id].innerHTML = `${icon ?? ""}<span>${label}</span>${n ? `<span class="n">${n}</span>` : ""}`; tabs[id].classList.toggle("on", openPanel === id); };
    set("filter", SVG.filter, "Filter", nf); set("columns", SVG.columns, "Columns", allCols.length ? nc : 0); set("sort", SVG.sort, "Sort", ns); set("slice", SVG.slice, "Slice", 0);
    const ssel = Object.keys(selections).length; saveBtn.disabled = !(ssel || (opts.embedded && opts.onSave && dirty()));
    saveBtn.title = opts.embedded ? "Write the filters, sort, columns, slice, types and widths into this cell's code (as options)" : "Keep the selected values as a filter";
  }
  function togglePanel(id) { openPanel = openPanel === id ? null : id; paintTabs(); paintPanel(); }

  const colSelect = (value, onChange, ghost) => {
    const s = h("select", {}, h("option", {value: "", disabled: true, selected: !value}, "Column"), allCols.map((c) => h("option", {value: c, selected: c === value}, c)));
    s.addEventListener("change", () => onChange(s.value)); return s;
  };
  function paintPanel() {
    panel.classList.toggle("open", !!openPanel); panel.replaceChildren();
    if (!openPanel) return;
    if (openPanel === "filter") {
      const mk = (f, i) => {
        const t = f ? typeOf(f.col) : null, ops = t ? OPS[t] : [], nullOp = f && /null/.test(f.op);
        const op = h("select", {disabled: !f}, !f ? h("option", {}, "Operator") : ops.map((o) => h("option", {value: o, selected: o === f.op}, o)));
        op.addEventListener("change", () => { f.op = op.value; changed(true); });
        let val = null;
        if (f && !nullOp) {
          if (t === "boolean") { val = h("select", {}, ["true", "false"].map((o) => h("option", {value: o, selected: String(f.value) === o}, o))); if (f.value == null || f.value === "") f.value = "true"; val.addEventListener("change", () => { f.value = val.value; changed(false); }); }
          else { val = h("input", {type: "text", value: f.value ?? "", placeholder: /in$/.test(f.op) ? "value1, value2, …" : t === "date" ? "YYYY-MM-DD" : "value", spellcheck: "false"}); val.addEventListener("input", () => { f.value = val.value; changed(false); }); val.addEventListener("keydown", (e) => e.stopPropagation()); }
        }
        const x = f ? h("button", {class: "dt-x", title: "Remove this filter", onclick: () => { cfg.filters.splice(i, 1); changed(true); paintPanel(); }}, "×") : null;
        const col = colSelect(f?.col, (c) => {
          if (f) { f.col = c; if (!OPS[typeOf(c)].includes(f.op)) f.op = OPS[typeOf(c)][0]; f.value = ""; } else cfg.filters.push({col: c, op: OPS[typeOf(c)][0], value: ""});
          changed(true); paintPanel();
        });
        return h("div", {class: "dt-frow" + (f ? "" : " ghost")}, col, op, val, x);
      };
      panel.append(...cfg.filters.map(mk), mk(null, cfg.filters.length));
      if (!allCols.length) panel.append(h("div", {class: "empty"}, "Select a data source first."));
    } else if (openPanel === "columns") {
      const cols = visible(), on = new Set(cols);
      const wrap = h("div", {class: "dt-cols"});
      for (const c of allCols) {
        const cb = h("input", {type: "checkbox", checked: on.has(c)});
        cb.addEventListener("change", () => { const cur = visible().slice(); if (cb.checked) cur.push(c); else cur.splice(cur.indexOf(c), 1); cfg.columns = cur.length === allCols.length ? null : cur; if (cur.length === allCols.length && cb.checked) cfg.columns = null; changed(true, true); paintPanel(); });
        wrap.append(h("label", {}, cb, h("span", {}, c), h("button", {class: "only", onclick: (e) => { e.preventDefault(); cfg.columns = [c]; changed(true, true); paintPanel(); }}, "only")));
      }
      panel.append(wrap, h("div", {style: "margin-top:6px"}, h("button", {class: "dt-link", onclick: () => { cfg.columns = null; changed(true, true); paintPanel(); }}, "Show all")));
    } else if (openPanel === "sort") {
      const mk = (s, i) => {
        const dir = h("select", {disabled: !s}, !s ? h("option", {}, "Direction") : [["asc", "Ascending"], ["desc", "Descending"]].map(([v, l]) => h("option", {value: v, selected: v === s.dir}, l)));
        dir.addEventListener("change", () => { s.dir = dir.value; changed(true, true); });
        const col = colSelect(s?.col, (c) => { if (s) s.col = c; else cfg.sort.push({col: c, dir: "asc"}); changed(true, true); paintPanel(); });
        const x = s ? h("button", {class: "dt-x", title: "Remove this sort key", onclick: () => { cfg.sort.splice(i, 1); changed(true, true); paintPanel(); }}, "×") : null;
        return h("div", {class: "dt-frow" + (s ? "" : " ghost")}, col, dir, x);
      };
      panel.append(...cfg.sort.map(mk), mk(null, cfg.sort.length));
    } else if (openPanel === "slice") {
      const mkN = (i, ph) => { const n = h("input", {type: "number", min: 0, value: cfg.slice[i] ?? "", placeholder: ph}); n.addEventListener("input", () => { cfg.slice[i] = n.value === "" ? (i ? Infinity : 0) : Math.max(0, Math.floor(+n.value)); changed(false, true); }); n.addEventListener("keydown", (e) => e.stopPropagation()); return n; };
      const a = mkN(0, "0"), b = mkN(1, "end");
      if (!Number.isFinite(cfg.slice[1])) b.value = "";
      panel.append(h("div", {class: "dt-frow"}, h("button", {class: "dt-link", onclick: () => { cfg.slice[0] = 0; a.value = 0; changed(false, true); }}, "Start"), a, h("span", {}, "to"), b, h("button", {class: "dt-link", onclick: () => { cfg.slice[1] = Infinity; b.value = ""; changed(false, true); }}, "End"), h("small", {style: "color:#8b94a5"}, `rows ${cfg.slice[0] ?? 0} – ${Number.isFinite(cfg.slice[1]) ? cfg.slice[1] : "end"} (default: all rows)`)));
    }
  }

  // source menu
  let menu = null;
  const closeMenu = () => { menu?.remove(); menu = null; };
  srcBtn.addEventListener("click", async (e) => {
    e.stopPropagation(); if (menu) return closeMenu();
    menu = h("div", {class: "dt-menu"}, h("h6", {}, "Loading…")); bar.querySelector(".dt-bar-main").style.position = "relative"; bar.querySelector(".dt-bar-main").append(menu);
    const mainEl = bar.querySelector(".dt-bar-main");
    menu.style.left = srcBtn.offsetLeft + "px"; menu.style.bottom = mainEl.clientHeight - srcBtn.offsetTop + 4 + "px";
    const s = await (opts.listSources?.() ?? {cells: [], files: []}).catch(() => ({cells: [], files: []}));
    if (!menu) return;
    menu.replaceChildren();
    const item = (label, kind, src) => h("div", {class: "it", onclick: () => { closeMenu(); opts.onSource?.(src); }}, h("span", {}, label), h("small", {}, kind));
    menu.append(h("h6", {}, "Cells"), ...(s.cells.length ? s.cells.map((c) => item(c.name, c.type ?? "array", c.name)) : [h("div", {class: "it", style: "color:#8b94a5;cursor:default"}, "No cell with rows yet. Run a cell that defines an array of objects.")]),
      h("h6", {}, "File attachments"), ...(s.files.length ? s.files.map((f) => item(f, f.split(".").pop(), {file: f})) : [h("div", {class: "it", style: "color:#8b94a5;cursor:default"}, "No .csv, .tsv or .json files in the files/ folder.")]));
  });
  const outside = (e) => { if (menu && !menu.contains(e.target) && e.target !== srcBtn) closeMenu(); };
  document.addEventListener("mousedown", outside); cleanups.push(() => document.removeEventListener("mousedown", outside));

  // ---- table
  let ths = {}, charts = {}, rowH = Math.max(1, parseFloat(getComputedStyle(root).getPropertyValue("--row-h")) || 20) + 1, winRender = () => {};
  const WIN_BUF = 25;   // rows drawn above and below the visible ones
  scroll.addEventListener("scroll", () => winRender(false), {passive: true});
  { const ro = new ResizeObserver(() => winRender(false)); ro.observe(scroll); cleanups.push(() => ro.disconnect()); }
  function changed(filtersOrTypes, skipSummaryReset) {
    compute(!!filtersOrTypes && !skipSummaryReset);
    if (filtersOrTypes && !skipSummaryReset) { /* summaries rebuilt lazily */ }
    paintTabs(); renderTable(); emitCfg(); opts.onRows?.(project());
  }
  function widthOf(c) { return Math.min(maxW, Math.max(minW, cfg.widths[c] ?? defW)); }

  function renderTable() {
    hoverRow = null;   // the table is rebuilt: the next hover must highlight again, even on the row that was hovered before
    const cols = visible();
    if (!rows.length) {
      scroll.replaceChildren(h("div", {class: opts.error ? "err" : "empty"}, opts.error ?? (cfg.source ? "No rows." : "Select a data source to see a table.")));
      foot.style.display = "none"; return;
    }
    foot.style.display = "";
    const colgroup = h("colgroup", {}, h("col", {style: `width:${idxW}px`}), cols.map((c) => h("col", {style: `width:${widthOf(c)}px`, ...(selections[c] ? {"data-sel": ""} : {})})));
    charts = {}; ths = {};
    const corner = h("th", {class: "idx"}, h("button", {title: "Show / hide the toolbar", html: SVG.chevron, onclick: () => { root.classList.toggle("nobar"); cfg.hideBar = root.classList.contains("nobar") || undefined; emitCfg(); }}));
    const thead = h("thead", {}, h("tr", {}, corner, cols.map(headerCell)));
    const tbody = h("tbody");
    const [s0] = cfg.slice, from = Math.max(0, +s0 || 0), n = shown.length;
    // Only the rows on screen (and a buffer above and below) exist as HTML; a spacer row above and one below stand for the rest, so the
    // scrollbar has the length of all rows. The rows have one height, measured from the first one drawn.
    const spacer = () => h("tr", {class: "sp"}, h("td", {colspan: cols.length + 1, style: "height:0;padding:0;border:0;line-height:0"}));
    const spTop = spacer(), spBot = spacer(), keep = scroll.scrollTop;
    tbody.append(spTop, spBot);
    const setSp = (a, b) => { spTop.firstChild.style.height = a * rowH + "px"; spBot.firstChild.style.height = (n - b) * rowH + "px"; };
    let wa = -1, wb = -1;
    const drawRows = (a, b) => {
      for (let el = spTop.nextSibling; el && el !== spBot; el = spTop.nextSibling) el.remove();
      const frag = document.createDocumentFragment();
      for (let k = a; k < b; k++) { const ri = shown[k], tr = h("tr", {"data-r": ri}, h("td", {class: "idx"}, String(from + k))); for (const c of cols) tr.append(cell(ri, c)); frag.append(tr); }
      spBot.before(frag); wa = a; wb = b;
    };
    winRender = (force) => {
      if (!tbody.isConnected) return;
      const top = Math.max(0, scroll.scrollTop - thead.offsetHeight), vh = Math.max(scroll.clientHeight, 200);
      if (!force && wa >= 0 && Math.floor(top / rowH) >= wa && Math.min(n, Math.ceil((top + vh) / rowH)) <= wb) return;   // the rows on screen are drawn already
      let a = Math.max(0, Math.floor(top / rowH) - WIN_BUF), b = Math.min(n, Math.ceil((top + vh) / rowH) + WIN_BUF);
      drawRows(a, b);
      const real = tbody.querySelector("tr[data-r]")?.getBoundingClientRect().height;   // the real row height: if it differs from the estimate, draw again with it
      if (real && Math.abs(real - rowH) > 0.01) { rowH = real; a = Math.max(0, Math.floor(top / rowH) - WIN_BUF); b = Math.min(n, Math.ceil((top + vh) / rowH) + WIN_BUF); drawRows(a, b); }
      setSp(a, b);
    };
    setSp(0, 0);
    const table = h("table", {style: `width:${idxW + cols.reduce((s, c) => s + widthOf(c), 0)}px`}, colgroup, thead, tbody);
    scroll.replaceChildren(table);
    scroll.scrollTop = keep;
    winRender(true);
    tbody.addEventListener("mouseover", (e) => { const tr = e.target.closest("tr"); if (tr && tr.dataset.r !== undefined && tr.dataset.r !== hoverRow) { hoverRow = tr.dataset.r; rowHover(+hoverRow); } });
    tbody.addEventListener("mouseleave", () => { hoverRow = null; rowHover(null); });
    resetBtn.style.display = Object.keys(selections).length ? "" : "none";
    count.textContent = `${view.length === rows.length ? "" : `${view.length.toLocaleString("en-US")} of `}${rows.length.toLocaleString("en-US")} rows` + (shown.length !== view.length ? ` · showing ${shown.length.toLocaleString("en-US")}` : "");
  }
  function cell(ri, c) {
    const t = typeOf(c), v = colVals(c)[ri], td = h("td");
    if (selections[c]) td.setAttribute("data-sel", "");
    if (editing?.entry.name === c) td.setAttribute("data-draft", "");
    if (!isValid(v, t)) td.append(h("span", {class: "nul"}, v == null ? "" : String(v)));
    else if (isNum(t)) { td.className = "num"; td.textContent = /(^|_)(year|id|zip|code)$/i.test(c) ? String(v) : fmtNum(v); }
    else if (t === "date") td.textContent = fmtDate(v);
    else if (t === "boolean") td.textContent = v ? "TRUE" : "FALSE";
    else if (t === "object") td.textContent = JSON.stringify(v).slice(0, 80);
    else td.textContent = String(v);
    if (t !== "object") td.title = isValid(v, t) ? (t === "date" ? fmtDate(v) : String(v)) : "";
    return td;
  }

  // ---- column headers with the summary charts
  function headerCell(c) {
    const th = h("th", {class: "h"}), t = typeOf(c); ths[c] = th;
    if (selections[c]) th.setAttribute("data-sel", "");
    const typeSel = h("select", {title: "Column type (click to override)"}, TYPES.map((o) => h("option", {value: o, selected: o === t}, o)));
    typeSel.addEventListener("change", () => { if (typeSel.value === inferred[c]) delete cfg.types[c]; else cfg.types[c] = typeSel.value; delete selections[c]; cfg.filters = cfg.filters.filter((f) => f.col !== c || OPS[typeOf(c)].includes(f.op)); changed(true); paintPanel(); });
    const fitType = () => { const g = (fitType.ctx ??= document.createElement("canvas").getContext("2d")); g.font = getComputedStyle(typeSel).font; typeSel.style.width = Math.ceil(g.measureText(typeSel.value).width) + 16 + "px"; };
    const line2 = h("div", {class: "ht"}, typeSel, h("span", {class: "caret"}, "▾"));
    requestAnimationFrame(fitType);
    const chartBox = h("div", {class: "chart"}), cap = h("div", {class: "cap"});
    const rz = h("div", {class: "rz", title: "Drag to resize"});
    rz.addEventListener("mousedown", (e) => {
      e.preventDefault(); e.stopPropagation(); const x0 = e.clientX, w0 = widthOf(c), colEl = scroll.querySelector("colgroup").children[1 + visible().indexOf(c)], table = scroll.querySelector("table");
      const mv = (ev) => { cfg.widths[c] = Math.min(maxW, Math.max(minW, Math.round(w0 + ev.clientX - x0))); colEl.style.width = cfg.widths[c] + "px"; table.style.width = idxW + visible().reduce((s, k) => s + widthOf(k), 0) + "px"; };
      const up = () => { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); emitCfg(); paintTabs(); };
      document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
    });
    const dcol = derived.find((d) => d.name === c);
    if (dcol?.draft) { th.setAttribute("data-draft", ""); th.append(h("button", {class: "th-ex ok", title: "Done — keep this column", html: "✓", onclick: () => commit()})); }
    else if (dcol?.expr !== undefined && opts.embedded) th.append(h("button", {class: "th-ex", title: "Edit this column's expression", html: "{}", onclick: () => openEditor(c)}));
    const catlike = ["cats", "single", "unique"].includes(summaryOf(c).kind);
    if (catlike) line2.replaceChildren();            // like Observable: categorical columns show "N rows (P%)" of the top category; the type menu appears on hover
    const sk = cfg.sort.find((s) => s.col === c);
    const sortBtn = h("button", {class: "sortb" + (sk ? " on " + sk.dir : ""), title: `Sort by ${c}: click for ascending / descending / off (Shift-click adds it to the current sort)`,
      html: '<svg viewBox="0 0 10 14" width="10" height="14"><path class="up" d="M5 1L9 6H1z"/><path class="dn" d="M5 13L9 8H1z"/></svg>'});
    sortBtn.addEventListener("mousedown", (e) => e.stopPropagation());
    sortBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const i = cfg.sort.findIndex((s) => s.col === c), cur = i < 0 ? null : cfg.sort[i].dir;
      const next = cur === null ? "asc" : cur === "asc" ? "desc" : null;
      if (!e.shiftKey) cfg.sort = next ? [{col: c, dir: next}] : [];                       // plain click: this column alone
      else if (i < 0) cfg.sort.push({col: c, dir: "asc"});                                  // Shift-click: add / flip / remove within the list
      else if (next) cfg.sort[i].dir = next; else cfg.sort.splice(i, 1);
      changed(true, true); paintPanel();
    });
    th.append(h("div", {class: "hn", title: c}, sortBtn, h("span", {class: "grow"}, c), catlike ? h("span", {class: "tsel"}, typeSel, h("span", {class: "caret"}, "▾")) : null), line2, chartBox, cap, rz);
    charts[c] = buildChart(c, th, line2, typeSel, chartBox, cap, catlike);
    return th;
  }

  // Rows of the current result (every selection applied) per bar of the chart of column c: the fill of the linked charts.
  function fillCounts(c, s) {
    const v = colVals(c), t = typeOf(c); let nulls = 0;
    if (s.kind === "cats") {
      const top = new Map(s.cats.map((k) => [k.key, 0])); let others = 0;
      for (const i of view) { const x = v[i]; if (!isValid(x, t)) nulls++; else if (top.has(x)) top.set(x, top.get(x) + 1); else others++; }
      return {cats: top, others, nulls};
    }
    const bins = new Array(s.nb).fill(0);
    for (const i of view) { const x = v[i]; if (!isValid(x, t)) nulls++; else bins[Math.min(s.nb - 1, Math.max(0, Math.floor((Number(x) - s.start) / s.step + 1e-9)))]++; }
    return {bins, nulls};
  }
  const fillEl = (n, total) => h("i", {class: "fill", style: `height:${total ? Math.round((n / total) * 100) : 0}%`});

  function buildChart(c, th, line2, typeSel, box, cap, catlike) {
    const s = summaryOf(c), t = typeOf(c), sel = selections[c], total = s.n;
    const api = {marks: {}, rowMark: () => null};
    const showHover = (rowsN, label) => { line2.replaceChildren(h("span", {class: "rows"}, `${rowsN.toLocaleString("en-US")} ${rowsN === 1 ? "row" : "rows"} (${pct(rowsN, total)}%)`)); cap.replaceChildren(h("span", {class: "v"}, label)); };
    const rowsText = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "row" : "rows"} (${pct(n, total)}%)`;
    const resetHover = () => {
      if (catlike) line2.replaceChildren(h("span", {class: "rows"}, rowsText(s.kind === "cats" ? s.valid : s.n - s.nulls))); else line2.replaceChildren(typeSel, h("span", {class: "caret"}, "▾"));
      if (sel) line2.append(h("button", {class: "clear", title: "Clear the selection", onclick: () => { delete selections[c]; changed(false, true); }}, "✕"));
      defaultCap();
    };
    let defaultCap = () => cap.replaceChildren();
    api.reset = resetHover;

    if (s.kind === "text") { box.append(h("div", {class: "box"}, h("span", {class: "bt"}, s.message))); defaultCap = () => cap.replaceChildren(); }
    else if (s.kind === "unique") { box.append(h("div", {class: "box"}, h("span", {class: "bt"}, `${s.distinct.toLocaleString("en-US")} unique values`))); }
    else if (s.kind === "single") { box.append(h("div", {class: "box one"}, h("span", {class: "bt"}, `all values: ${t === "string" ? JSON.stringify(s.value) : t === "date" ? fmtDate(s.value) : t === "boolean" ? String(s.value).toUpperCase() : String(s.value)}`))); }
    else if (s.kind === "cats") {
      const fc = Object.keys(selections).length ? fillCounts(c, s) : null;   // something is selected: the bars show their share in the result
      const cats = h("div", {class: "cats" + (sel ? " hasel" : "") + (fc ? " fl" : "")}), totalValid = s.valid;
      const of = (n, tot) => (fc ? ` (${n.toLocaleString("en-US")} in the selection)` : "");
      const segs = s.cats.map((k, i) => { const e = h("div", {class: "seg" + (sel?.cats?.has(k.key) ? " sel" : ""), style: `flex:${k.n} 1 0;min-width:2px`, title: `${k.key === "" ? "(empty)" : k.key}: ${k.n}${of(fc?.cats.get(k.key))}`}, fc ? fillEl(fc.cats.get(k.key), k.n) : null, h("span", {class: "sl"}, k.key === "" ? "(empty)" : String(k.key))); e.dataset.m = "c" + i; api.marks["c" + i] = e; return e; });
      if (s.others) { const e = h("div", {class: "seg oth", style: `flex:${s.others.n} 1 0;min-width:2px`, title: `${s.others.count} other categories: ${s.others.n}${of(fc?.others)}`}, fc ? fillEl(fc.others, s.others.n) : null, h("span", {class: "sl"}, `${s.others.count} others`)); e.dataset.m = "o"; api.marks.o = e; segs.push(e); }
      cats.append(...segs);
      const nl = s.nulls ? h("div", {class: "seg nl" + (sel?.nulls ? " sel" : ""), title: `${s.nulls} missing${of(fc?.nulls)}`}, fc ? fillEl(fc.nulls, s.nulls) : null, "∅") : null;
      if (nl) { nl.dataset.m = "null"; api.marks.null = nl; }
      const wrap = h("div", {style: "display:flex;height:100%"}, h("div", {style: "flex:1;min-width:0;height:100%"}, cats), nl);
      box.append(wrap);
      const hover = (m) => {
        if (!m && !sel && s.cats.length) m = "c0";            // default state: the most common category
        if (!m) { cats.classList.remove("dim"); Object.values(api.marks).forEach((e) => e.classList.remove("hl")); return resetHover(); }
        cats.classList.add("dim"); Object.entries(api.marks).forEach(([k, e]) => e.classList.toggle("hl", k === m));
        if (m === "null") showHover(s.nulls, "missing values"); else if (m === "o") showHover(s.others.n, `${s.others.count} other categories`); else { const k = s.cats[+m.slice(1)]; showHover(k.n, k.key === "" ? "(empty)" : String(k.key)); }
      };
      api.hover = hover;
      wrap.addEventListener("mouseover", (e) => hover(e.target.closest("[data-m]")?.dataset.m ?? null));
      wrap.addEventListener("mouseleave", () => hover(null));
      wrap.addEventListener("click", (e) => {
        const m = e.target.closest("[data-m]")?.dataset.m; if (!m || m === "o") return;
        const cur = selections[c] ?? {}, multi = e.metaKey || e.ctrlKey, cats0 = new Set(cur.cats ?? []); let nulls = !!cur.nulls;
        if (m === "null") { nulls = !nulls; if (!multi) cats0.clear(); }
        else { const key = s.cats[+m.slice(1)].key; if (multi) { cats0.has(key) ? cats0.delete(key) : cats0.add(key); } else { const only = cats0.size === 1 && cats0.has(key) && !nulls; cats0.clear(); nulls = false; if (!only) cats0.add(key); } }
        if (!cats0.size && !nulls) delete selections[c]; else selections[c] = {cats: cats0.size ? cats0 : undefined, nulls};
        changed(false, true);
      });
      defaultCap = () => { cap.replaceChildren(sel ? h("span", {class: "v"}, [...(sel.cats ?? [])].concat(sel.nulls ? ["∅"] : []).join(", ")) : h("span", {}, `${s.distinct.toLocaleString("en-US")} ${s.distinct === 1 ? "category" : "categories"}`)); };
      api.rowMark = (ri) => { const v = colVals(c)[ri]; if (!isValid(v, t)) return {m: nl ? "null" : null, label: ""}; const i = s.cats.findIndex((k) => k.key === v); return i >= 0 ? {m: "c" + i, label: v === "" ? "(empty)" : String(v)} : {m: s.others ? "o" : null, label: String(v)}; };
      api.rowHighlight = (r) => {
        Object.values(api.marks).forEach((e) => e.classList.remove("rowhl"));
        if (!r || !r.m) { hover(null); if (sel) defaultCap(); return; }
        if (sel) { api.marks[r.m]?.classList.add("rowhl"); return; }   // a selection keeps its own look and caption: the row's value is only underlined
        cats.classList.add("dim"); Object.entries(api.marks).forEach(([k, e]) => e.classList.toggle("hl", k === r.m)); cap.replaceChildren(h("span", {class: "blue"}, r.label));
      };
    } else if (s.kind === "hist") {
      const fc = Object.keys(selections).length ? fillCounts(c, s) : null;   // something is selected: the bars show their share in the result
      const bars = h("div", {class: "bars" + (sel ? " hasel" : "") + (fc ? " fl" : "")}), hits = h("div", {class: "hits"});
      const fmtV = (x) => (t === "date" ? fmtAxisDate(x, s.end - s.start) : fmtNum(clean(x)));
      const bi = (i) => [s.start + i * s.step, s.start + (i + 1) * s.step];
      s.counts.forEach((n, i) => {
        const b = h("div", {class: "bar" + (n ? "" : " e"), style: `height:${n ? Math.max(4, (n / s.max) * 100) : 0}%`}); b.dataset.m = "b" + i; api.marks["b" + i] = b; if (fc && n) b.append(fillEl(fc.bins[i], n)); bars.append(b);
        if (sel?.range && i >= sel.range.b0 && i <= sel.range.b1) b.classList.add("sel");
        hits.append(h("i", {"data-m": "b" + i}));
      });
      bars.append(hits);
      const nb = s.nulls ? h("div", {class: "nullbar" + (sel ? (sel.nulls ? " sel" : " dimmed") : ""), style: `height:${Math.max(3, (s.nulls / (s.max || 1)) * 100)}%;max-height:100%`, title: `${s.nulls} invalid`}) : null;
      if (nb) { nb.dataset.m = "null"; api.marks.null = nb; }
      const hist = h("div", {class: "hist"}, bars, nb);
      box.append(hist);
      defaultCap = () => {
        if (sel?.range) cap.replaceChildren(h("span", {class: "v"}, `${fmtV(sel.range.lo)} – ${fmtV(sel.range.hi)}`)); else
        cap.replaceChildren(...[h("span", {}, fmtV(s.start)), h("span", {style: "margin-left:auto"}, fmtV(s.end)), s.nulls ? h("span", {class: "null", title: `${s.nulls} invalid or missing`}, "∅") : null].filter(Boolean));
      };
      const hover = (m) => {
        if (!m) { bars.classList.remove("dim"); Object.values(api.marks).forEach((e) => e.classList.remove("hl")); return resetHover(); }
        bars.classList.add("dim"); Object.entries(api.marks).forEach(([k, e]) => e.classList.toggle("hl", k === m));
        if (m === "null") showHover(s.nulls, "invalid values"); else { const i = +m.slice(1), [a, b] = bi(i); showHover(s.counts[i], t === "integer" && s.step === 1 ? fmtV(a) : `${fmtV(a)} to ${fmtV(b)}`); }
      };
      api.hover = hover;
      hist.addEventListener("mouseover", (e) => { if (!drag) hover(e.target.closest("[data-m]")?.dataset.m ?? null); });
      hist.addEventListener("mouseleave", () => { if (!drag) hover(null); });
      // click a bar, or drag across bars, to select a range; click the orange mark to select invalid values
      let drag = null;
      const binAt = (e) => { const r = bars.getBoundingClientRect(); return Math.max(0, Math.min(s.nb - 1, Math.floor(((e.clientX - r.left) / r.width) * s.nb))); };
      bars.addEventListener("mousedown", (e) => {
        e.preventDefault(); const a = binAt(e); drag = {a, b: a};
        const mv = (ev) => { drag.b = binAt(ev); paintDrag(); };
        const up = () => {
          document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up);
          const b0 = Math.min(drag.a, drag.b), b1 = Math.max(drag.a, drag.b); drag = null;
          if (sel?.range && b0 === b1 && b0 >= sel.range.b0 && b0 <= sel.range.b1 && sel.range.b0 === sel.range.b1) { delete selections[c]; }   // click the selected bar again: clear
          else { const lo = bi(b0)[0], hi = bi(b1)[1]; selections[c] = {range: {lo: t === "date" ? lo : clean(lo), hi: t === "date" ? hi : clean(hi), hiIncl: b1 === s.nb - 1, b0, b1}, nulls: false}; }
          changed(false, true);
        };
        document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up); paintDrag();
      });
      const paintDrag = () => { const b0 = Math.min(drag.a, drag.b), b1 = Math.max(drag.a, drag.b); bars.classList.add("hasel"); Object.entries(api.marks).forEach(([k, e]) => { if (k[0] === "b") e.classList.toggle("sel", +k.slice(1) >= b0 && +k.slice(1) <= b1); }); };
      nb?.addEventListener("click", () => { const cur = selections[c]; if (cur?.nulls && !cur.range) delete selections[c]; else selections[c] = {nulls: true}; changed(false, true); });
      api.rowMark = (ri) => { const v = colVals(c)[ri]; if (!isValid(v, t)) return {m: nb ? "null" : null, label: ""}; const x = Number(v); return {m: "b" + Math.min(s.nb - 1, Math.max(0, Math.floor((x - s.start) / s.step + 1e-9))), label: fmtV(x), x}; };
      // hovering a table row: a thin marker at the row's exact value in the histogram, and its value in blue under the marker (min and max stay)
      const rowMark = h("div", {class: "rowmark"});
      api.rowHighlight = (r) => {
        if (!r || !r.m || r.x === undefined) { rowMark.remove(); defaultCap(); return; }
        const i = +r.m.slice(1), within = t === "integer" && s.step === 1 ? 0.5 : Math.min(1, Math.max(0, (r.x - (s.start + i * s.step)) / s.step));
        const pct = ((i + within) / s.nb) * 100, hw = r.label.length / 2 + 0.4;
        rowMark.style.left = pct + "%"; bars.append(rowMark);
        if (sel?.range) return;   // a selected range keeps its caption ("185 – 190"); the row is only marked in the bars
        cap.replaceChildren(...[h("span", {}, fmtV(s.start)), h("span", {style: "margin-left:auto"}, fmtV(s.end)), s.nulls ? h("span", {class: "null", style: "margin-left:0", title: `${s.nulls} invalid or missing`}, "∅") : null,
          h("span", {class: "blue at", style: `left:clamp(${hw}ch, ${pct}%, calc(100% - ${hw}ch))`}, r.label)].filter(Boolean));
      };
    }
    api.hover ??= () => {}; api.rowHighlight ??= () => {};
    if (catlike) { if (s.kind === "cats" && !sel) api.hover(null); else { resetHover(); } } else defaultCap();
    if (sel && !catlike) { line2.append(h("button", {class: "clear", title: "Clear the selection", onclick: () => { delete selections[c]; changed(false, true); }}, "✕")); }
    return api;
  }

  function rowHover(ri) { for (const c of visible()) { const ch = charts[c]; if (ri == null) ch?.rowHighlight(null); else ch?.rowHighlight(ch.rowMark(ri)); } }

  function saveSelections() {
    for (const [c, s] of Object.entries(selections)) {
      const t = typeOf(c);
      if (s.cats) cfg.filters.push({col: c, op: "is in", value: [...s.cats].join(",")});
      else if (s.range) { const date = t === "date"; cfg.filters.push({col: c, op: date ? "is on or after" : ">=", value: date ? fmtDate(new Date(s.range.lo)) : String(s.range.lo)}, {col: c, op: date ? (s.range.hiIncl ? "is on or before" : "is before") : s.range.hiIncl ? "<=" : "<", value: date ? fmtDate(new Date(s.range.hi)) : String(s.range.hi)}); }
      else if (s.nulls) cfg.filters.push({col: c, op: "is null", value: ""});
    }
    selections = {}; openPanel = "filter"; changed(true); paintPanel();
  }

  compute(true); paintTabs(); paintPanel(); renderTable(); opts.onRows?.(project());
  return {el: root, rows: () => project(), setSourceLabel(l) { srcText = l; paintTabs(); }, destroy() { cleanups.forEach((f) => f()); closeMenu(); }};
}

// An expression typed in the "new column" bar: evaluated once per row; `row` (or `d`) is the row, `index` its position,
// and the names of other notebook cells are visible too (through globalThis.__dtScope, set by the notebook page).
export function compileExpr(expr) {
  const g = new Function("row", "d", "index", "$s", `with ($s) { return (${expr}\n); }`);
  return (r, i) => g(r, r, i, globalThis.__dtScope ?? {});
}
export const EXAMPLES = [
  ["", [["Reference a cell value", "CELL_NAME"], ["Reference column", 'row["COLUMN"]'], ["Row number", "index"], ["Currency to number", '+row["COLUMN"].replace("$", "")'], ["Keep only digits", "row[\"COLUMN\"].replace(/\\D/g,'')"], ["Extract before", 'row["COLUMN"].split("A")[0]'], ["Extract after", 'row["COLUMN"].split("A").pop()']]],
  ["String operations", [["Uppercase", 'row["COLUMN"].toUpperCase()'], ["Lowercase", 'row["COLUMN"].toLowerCase()'], ["Trim spaces", 'row["COLUMN"].trim()'], ["Length", 'row["COLUMN"].length'], ["First 3 characters", 'row["COLUMN"].slice(0, 3)'], ["Contains text", 'row["COLUMN"].includes("text")'], ["Starts with", 'row["COLUMN"].startsWith("A")'], ["Replace text", 'row["COLUMN"].replace("old", "new")'], ["Join two columns", 'row["COLUMN"] + " " + row["OTHER"]'], ["First number in text", '+(row["COLUMN"].match(/-?\\d+(\\.\\d+)?/) ?? [])[0]']]],
  ["Numbers", [["Sum of two columns", 'row["COLUMN"] + row["OTHER"]'], ["Difference", 'row["COLUMN"] - row["OTHER"]'], ["Ratio", 'row["COLUMN"] / row["OTHER"]'], ["Percent", '100 * row["COLUMN"] / row["OTHER"]'], ["Round to 2 decimals", 'Math.round(row["COLUMN"] * 100) / 100'], ["Absolute value", 'Math.abs(row["COLUMN"])'], ["Square root", 'Math.sqrt(row["COLUMN"])'], ["Logarithm (base 10)", 'Math.log10(row["COLUMN"])'], ["Limit to a range", 'Math.min(Math.max(row["COLUMN"], 0), 100)'], ["Mean of columns", '(row["COLUMN"] + row["OTHER"]) / 2']]],
  ["Dates", [["Text to date", 'new Date(row["COLUMN"])'], ["Year", 'new Date(row["COLUMN"]).getFullYear()'], ["Month (1–12)", 'new Date(row["COLUMN"]).getMonth() + 1'], ["Weekday (0 = Sunday)", 'new Date(row["COLUMN"]).getDay()'], ["Day only (YYYY-MM-DD)", 'new Date(row["COLUMN"]).toISOString().slice(0, 10)'], ["Days between two dates", '(new Date(row["COLUMN"]) - new Date(row["OTHER"])) / 864e5']]],
  ["Conditions", [["If / else", 'row["COLUMN"] > 0 ? "positive" : "not positive"'], ["Three groups", 'row["COLUMN"] < 10 ? "low" : row["COLUMN"] < 20 ? "medium" : "high"'], ["Default for missing values", 'row["COLUMN"] ?? "n/a"'], ["Is missing", 'row["COLUMN"] == null'], ["Both conditions", 'row["COLUMN"] > 0 && row["OTHER"] > 0'], ["Value is in a list", '["A", "B"].includes(row["COLUMN"])']]]
];

// ---------------------------------------------------------------- DataTable(data, options): use it from a JavaScript cell
//   display(DataTable(data, {derive: {gediff: d => d.guessed - d.expected, di: "row.guessed - row.expected"}, height: 400, ...}))
// derive: {name: (row, index) => value | "expression using row (or d)"}; layout options: height, profileHeight, rowHeight,
// color (cell text, default dark grey #333), fontFamily, minColumnWidth, maxColumnWidth, columnWidth, rootFontSize, columnLabelFontSize, lineHeight, indexColumnWidth.
// Starting state: filters, sort, columns, slice, types, widths. Returns an element whose .value is the rows currently shown.
const LAYOUT_KEYS = ["color", "fontFamily", "height", "profileHeight", "rowHeight", "minColumnWidth", "maxColumnWidth", "rootFontSize", "columnLabelFontSize", "lineHeight", "indexColumnWidth"];
export function DataTable(data, options = {}) {
  const o = options ?? {};
  let rows = Array.isArray(data) ? data : data == null ? [] : typeof data.toArray === "function" ? data.toArray() : typeof data[Symbol.iterator] === "function" ? Array.from(data) : [];
  const derive = Object.entries(o.derive ?? {}).map(([name, f]) => {
    if (typeof f === "string") { try { return {name, expr: f, fn: compileExpr(f)}; } catch (e) { throw new SyntaxError(`derive "${name}": ${e.message}`); } }
    if (typeof f !== "function") throw new TypeError(`derive "${name}" must be a function or an expression string`);
    return {name, fn: f};
  });
  const layout = Object.fromEntries(LAYOUT_KEYS.filter((k) => o[k] != null).map((k) => [k, o[k]]));
  if (o.columnWidth != null) layout.defaultColumnWidth = o.columnWidth;
  const host = document.createElement("div");
  host.value = rows;
  const t = mountDataTable(host, rows, {
    embedded: true, layout, derive,
    onDerive: (d) => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: d.remove !== undefined ? {$deriveRemove: [d.remove]} : {$derive: {[d.name]: d.expr}, $deriveRemove: d.orig && d.orig !== d.name ? [d.orig] : undefined}})),
    cfg: Object.fromEntries(Object.entries({name: o.name || undefined, filters: o.filters, sort: o.sort, columns: o.columns, slice: o.slice, types: o.types, widths: o.widths, hideBar: o.toolbar === false ? true : undefined}).filter(([, v]) => v !== undefined)),
    listSources: () => new Promise((res) => { host.dispatchEvent(new CustomEvent("datatable-sources", {bubbles: true, detail: {respond: res}})); setTimeout(() => res({cells: [], files: []}), 1500); }),
    onSource: (src) => {
      const f = src?.file, q = f && JSON.stringify(f), expr = typeof src === "string" ? src : /\.tsv$/i.test(f) ? `await FileAttachment(${q}).tsv({typed: true})` : /\.json$/i.test(f) ? `await FileAttachment(${q}).json()` : `await FileAttachment(${q}).csv({typed: true})`;
      host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {$data: expr}}));
    },
    onName: (n) => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {name: n || undefined}})),
    onSave: (settings) => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: settings})),
    onRows: (r) => { host.value = r; host.dispatchEvent(new Event("input", {bubbles: true})); }
  });
  requestAnimationFrame(() => host.dispatchEvent(new CustomEvent("datatable-info", {bubbles: true, detail: {respond: (l) => t.setSourceLabel(l)}})));
  host.value = t.rows(); host.destroy = t.destroy; host.dtName = typeof o.name === "string" && o.name ? o.name : null;
  return host;
}

// ---------------------------------------------------------------- Stats(data, options): descriptive statistics, optionally per group
//   display(Stats(penguins, {columns: ["bill_length_mm", "body_mass_g"], by: "species", measures: ["n", "mean", "sd"]}))
// columns: the columns to describe (default: every numeric column), by: a column that splits the rows into groups,
// measures: what to calculate (default: n, missing, mean, sd, min, median, max), digits: decimals shown (default 3),
// name: the result rows become the notebook variable of that name. Missing values (null, NaN, "") are skipped and counted.
// Returns an element whose .value is the result: one row per column (and group), one field per measure.
export const STAT_MEASURES = {
  n: "values that count (not missing)", missing: "missing values", unique: "different values", sum: "total of the values", mean: "average", se: "standard error of the mean",
  sd: "standard deviation (n − 1)", variance: "variance (n − 1)", cv: "coefficient of variation (sd / mean)", min: "smallest value", q1: "first quartile (25 %)",
  median: "middle value (50 %)", q3: "third quartile (75 %)", max: "largest value", range: "max − min", iqr: "interquartile range (q3 − q1)"
};
const STAT_DEFAULT = ["n", "missing", "mean", "sd", "min", "median", "max"];
const quantileOf = (s, p) => { // s is sorted; linear interpolation between the closest ranks (the usual "type 7")
  const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
export function statsOf(values, measures) { // values: the cast column values of one group (null / NaN count as missing)
  const num = [], seen = new Set(); let missing = 0;
  for (const v of values) { if (v == null || v === "" || (typeof v === "number" && Number.isNaN(v))) { missing++; continue; } seen.add(v); if (typeof v === "number" && Number.isFinite(v)) num.push(v); }
  const n = values.length - missing, k = num.length, out = {};
  const sorted = k ? Float64Array.from(num).sort() : null, sum = num.reduce((a, b) => a + b, 0), mean = k ? sum / k : NaN;
  const variance = k > 1 ? num.reduce((a, x) => a + (x - mean) ** 2, 0) / (k - 1) : NaN;
  const calc = {
    n: () => n, missing: () => missing, unique: () => seen.size,
    sum: () => (k ? sum : null), mean: () => (k ? mean : null), variance: () => (k > 1 ? variance : null), sd: () => (k > 1 ? Math.sqrt(variance) : null),
    se: () => (k > 1 ? Math.sqrt(variance / k) : null), cv: () => (k > 1 && mean !== 0 ? Math.sqrt(variance) / mean : null),
    min: () => (k ? sorted[0] : null), max: () => (k ? sorted[k - 1] : null), range: () => (k ? sorted[k - 1] - sorted[0] : null),
    q1: () => (k ? quantileOf(sorted, .25) : null), median: () => (k ? quantileOf(sorted, .5) : null), q3: () => (k ? quantileOf(sorted, .75) : null),
    iqr: () => (k ? quantileOf(sorted, .75) - quantileOf(sorted, .25) : null)
  };
  for (const m of measures) out[m] = calc[m]();
  return out;
}
export function statsRows(rows, o = {}) {
  const all = columnsOf(rows), by = o.by == null || o.by === "" ? null : o.by;
  if (by != null && !all.includes(by)) throw new Error(`Stats: there is no column "${by}" to group by`);
  const measures = o.measures == null ? STAT_DEFAULT : [].concat(o.measures);
  for (const m of measures) if (!(m in STAT_MEASURES)) throw new Error(`Stats: unknown measure "${m}". Available: ${Object.keys(STAT_MEASURES).join(", ")}`);
  const cols = o.columns == null ? all.filter((c) => c !== by && isNum(inferType(rows, c))) : [].concat(o.columns);
  for (const c of cols) if (!all.includes(c)) throw new Error(`Stats: there is no column "${c}"`);
  const groups = new Map();
  if (by == null) groups.set(null, rows);
  else for (const r of rows) { const g = r?.[by]; const key = g == null || g === "" ? "(missing)" : g instanceof Date ? fmtDate(g) : g; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(r); }
  const out = [];
  for (const c of cols) {
    const t = inferType(rows, c);
    for (const [g, rs] of groups) out.push({variable: c, ...(by != null ? {[by]: g} : {}), ...statsOf(rs.map((r) => cast(r?.[c], t)), measures)});
  }
  return out;
}
const STATS_CSS = `
.dt.stats{max-width:100%}
.dt.stats .st-wrap{overflow:auto;max-height:var(--tbl-h,620px);border-radius:8px 8px 0 0}
.dt.stats table.st{border-collapse:collapse;width:100%;table-layout:auto;font:400 13px/1.4 var(--sans,inherit);font-variant-numeric:tabular-nums}
.dt.stats table.st th,.dt.stats table.st td{padding:4px 12px;white-space:nowrap;text-align:right;border:0;height:auto;line-height:1.4;font-size:13px;overflow:visible}
.dt.stats table.st th{position:sticky;top:0;background:var(--c-ffffff, #fff);font-weight:600;border-bottom:1px solid var(--c-dfe3ea, #dfe3ea)}
.dt.stats table.st th.l,.dt.stats table.st td.l{text-align:left}
.dt.stats table.st tr.first td{border-top:1px solid var(--line)}.dt.stats table.st tbody tr:first-child td{border-top:0}
.dt.stats table.st td.v{font-weight:600}.dt.stats table.st td.na{color:var(--c-b3b9c5, #b3b9c5)}
.dt.stats .st-note{padding:4px 12px 6px;font-size:12px;color:var(--c-6d7686, #6d7686)}
.dt.stats .dt-cols{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.dt.stats .dt-cols small{color:var(--c-8b94a5, #8b94a5)}
.dt.stats .dt-bar{border-radius:0 0 8px 8px}
`;
export function Stats(data, options = {}) {
  injectCSS();
  if (!document.getElementById("lop-stats-css")) { const st = document.createElement("style"); st.id = "lop-stats-css"; st.textContent = STATS_CSS; document.head.append(st); }
  const o = options ?? {};
  const rows = Array.isArray(data) ? data : data == null ? [] : typeof data.toArray === "function" ? data.toArray() : typeof data[Symbol.iterator] === "function" ? Array.from(data) : [];
  const all = columnsOf(rows), types = Object.fromEntries(all.map((c) => [c, inferType(rows, c)]));
  const digits = Number.isInteger(o.digits) ? o.digits : 3;
  // the state of the toolbar (what Save writes into the options): columns null = every numeric column
  const st = {cols: o.columns == null ? null : [].concat(o.columns), by: o.by == null || o.by === "" ? null : o.by, measures: o.measures == null ? null : [].concat(o.measures)};
  const measuresNow = () => st.measures ?? STAT_DEFAULT;
  const numericCols = () => all.filter((c) => c !== st.by && isNum(types[c]));
  let saved = JSON.stringify(st), result = [];
  const esc = (x) => String(x).replace(/[&<>"]/g, (ch) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[ch]));
  const fmt = (x) => (typeof x === "number" ? (Number.isFinite(x) ? x.toLocaleString("en-US", {maximumFractionDigits: digits}) : String(x)) : String(x));

  const host = h("div", {class: "dt stats"}), wrap = h("div", {class: "st-wrap"}), note = h("div", {class: "st-note"});
  host.dtName = typeof o.name === "string" && o.name ? o.name : null;
  function compute() { result = statsRows(rows, {columns: st.cols ?? undefined, by: st.by, measures: measuresNow()}); host.value = result; }
  function paint() {
    const by = st.by, ms = measuresNow();
    if (!result.length) { wrap.innerHTML = `<div class="st-note">Nothing to describe: ${rows.length ? "no numeric columns" : "no rows"}. Choose columns with the Columns button.</div>`; note.textContent = ""; return; }
    let html = `<table class="st"><thead><tr>${["variable", ...(by != null ? [by] : []), ...ms].map((c, i) => `<th class="${i < (by != null ? 2 : 1) ? "l" : ""}" title="${esc(STAT_MEASURES[c] ?? "")}">${esc(c)}</th>`).join("")}</tr></thead><tbody>`;
    let prev;
    for (const r of result) {
      html += `<tr class="${prev !== undefined && r.variable !== prev ? "first" : ""}"><td class="l v">${r.variable !== prev ? esc(r.variable) : ""}</td>${by != null ? `<td class="l">${esc(r[by])}</td>` : ""}`;
      for (const m of ms) html += r[m] == null ? `<td class="na">–</td>` : `<td>${esc(fmt(r[m]))}</td>`;
      html += "</tr>"; prev = r.variable;
    }
    wrap.innerHTML = html + "</tbody></table>";
    note.textContent = ms.includes("missing") ? "Missing values are left out of every measure." : "";
  }
  // ---- toolbar
  const nameInput = h("input", {class: "dt-name", placeholder: "name (variable)", value: host.dtName ?? "", spellcheck: "false", title: "Variable name: other cells can use the result rows"});
  nameInput.addEventListener("change", () => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {name: nameInput.value.trim() || undefined}})));
  nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") nameInput.blur(); e.stopPropagation(); });
  let srcText = null;
  const srcBtn = h("button", {class: "dt-src", title: "Choose the data to describe"});
  const paintSrc = () => { srcBtn.innerHTML = `<span>${esc(srcText ?? "Select a data source…")}</span><span style="font-size:10px">▼</span>`; };
  const tabs = {}, panel = h("div", {class: "dt-panel"});
  const saveBtn = h("button", {class: "dt-save", title: "Write columns, group and measures into the cell's options", onclick: () => {
    host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {columns: st.cols ?? undefined, by: st.by ?? undefined, measures: st.measures ?? undefined}}));
  }}, "Save");
  let open = null;
  const paintTabs = () => {
    tabs.columns.innerHTML = `Columns <span class="n">${st.cols ? st.cols.length : `all numeric (${numericCols().length})`}</span>`;
    tabs.by.innerHTML = `Group by <span class="n">${st.by ? esc(st.by) : "none"}</span>`;
    tabs.measures.innerHTML = `Measures <span class="n">${measuresNow().length}</span>`;
    for (const k in tabs) tabs[k].classList.toggle("on", open === k);
    saveBtn.disabled = JSON.stringify(st) === saved;
  };
  const changed = () => { try { compute(); } catch (e) { wrap.textContent = e.message; return; } paint(); paintTabs(); host.dispatchEvent(new Event("input", {bubbles: true})); };
  const check = (label, small, on, set) => { const cb = h("input", {type: "checkbox"}); cb.checked = on; cb.addEventListener("change", () => set(cb.checked)); return h("label", {}, cb, h("span", {}, label), small ? h("small", {}, small) : null); };
  function fillPanel() {
    panel.replaceChildren();
    if (open === "columns") {
      const sel = () => st.cols ?? numericCols(), set = (c, on) => { const cur = new Set(sel()); on ? cur.add(c) : cur.delete(c); st.cols = all.filter((x) => cur.has(x)); changed(); };
      panel.append(h("div", {class: "dt-frow"}, h("button", {class: "dt-link", onclick: () => { st.cols = null; changed(); fillPanel(); }}, "All numeric columns"), h("button", {class: "dt-link", onclick: () => { st.cols = []; changed(); fillPanel(); }}, "None")),
        h("div", {class: "dt-cols"}, all.filter((c) => c !== st.by).map((c) => check(c, types[c], sel().includes(c), (on) => set(c, on)))));
    } else if (open === "by") {
      const radio = (value, label, small) => { const r = h("input", {type: "radio", name: "st-by"}); r.checked = st.by === value; r.addEventListener("change", () => { st.by = value; if (value && st.cols) st.cols = st.cols.filter((c) => c !== value); changed(); }); return h("label", {}, r, h("span", {}, label), small ? h("small", {}, small) : null); };
      panel.append(h("div", {class: "dt-cols"}, [radio(null, "(no groups)"), ...all.map((c) => radio(c, c, types[c]))]));
    } else if (open === "measures") {
      const cur = () => new Set(measuresNow()), set = (m, on) => { const c = cur(); on ? c.add(m) : c.delete(m); st.measures = Object.keys(STAT_MEASURES).filter((x) => c.has(x)); changed(); };
      panel.append(h("div", {class: "dt-frow"}, h("button", {class: "dt-link", onclick: () => { st.measures = null; changed(); fillPanel(); }}, "Default")),
        h("div", {class: "dt-cols"}, Object.entries(STAT_MEASURES).map(([m, d]) => check(m, d, cur().has(m), (on) => set(m, on)))));
    }
    panel.classList.toggle("open", !!open);
  }
  for (const [id, label] of [["columns", "Columns"], ["by", "Group by"], ["measures", "Measures"]]) tabs[id] = h("button", {class: "dt-tab", title: label, onclick: () => { open = open === id ? null : id; fillPanel(); paintTabs(); }});
  // data source menu (the same as the Data table's)
  let menu = null;
  const closeMenu = () => { menu?.remove(); menu = null; };
  const listSources = () => new Promise((res) => { host.dispatchEvent(new CustomEvent("datatable-sources", {bubbles: true, detail: {respond: res}})); setTimeout(() => res({cells: [], files: []}), 1500); });
  const pick = (src) => {
    const f = src?.file, q = f && JSON.stringify(f), expr = typeof src === "string" ? src : /\.tsv$/i.test(f) ? `await FileAttachment(${q}).tsv({typed: true})` : /\.json$/i.test(f) ? `await FileAttachment(${q}).json()` : `await FileAttachment(${q}).csv({typed: true})`;
    host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {$data: expr, columns: undefined, by: undefined}}));   // other data: the old column choices may not exist there
  };
  srcBtn.addEventListener("click", async (e) => {
    e.stopPropagation(); if (menu) return closeMenu();
    const main = bar.querySelector(".dt-bar-main"); main.style.position = "relative";
    menu = h("div", {class: "dt-menu"}, h("h6", {}, "Loading…")); main.append(menu);
    menu.style.left = srcBtn.offsetLeft + "px"; menu.style.bottom = main.clientHeight - srcBtn.offsetTop + 4 + "px";
    const s = await listSources().catch(() => ({cells: [], files: []}));
    if (!menu) return;
    const item = (label, kind, src) => h("div", {class: "it", onclick: () => { closeMenu(); pick(src); }}, h("span", {}, label), h("small", {}, kind));
    const none = (t) => h("div", {class: "it", style: "color:#8b94a5;cursor:default"}, t);
    menu.replaceChildren(h("h6", {}, "Cells"), ...(s.cells.length ? s.cells.map((c) => item(c.name, c.type ?? "array", c.name)) : [none("No cell with rows yet. Run a cell that defines an array of objects.")]),
      h("h6", {}, "File attachments"), ...(s.files.length ? s.files.map((f) => item(f, f.split(".").pop(), {file: f})) : [none("No .csv, .tsv or .json files in the files/ folder.")]));
  });
  const outside = (e) => { if (menu && !menu.contains(e.target) && e.target !== srcBtn) closeMenu(); };
  document.addEventListener("mousedown", outside);
  const bar = h("div", {class: "dt-bar"}, h("div", {class: "dt-bar-icon", html: SVG.table}),
    h("div", {class: "dt-bar-main"}, h("div", {class: "dt-row1"}, nameInput, srcBtn, h("span", {class: "dt-db", html: SVG.db})), h("div", {class: "dt-row2"}, tabs.columns, tabs.by, tabs.measures, saveBtn), panel));
  host.append(wrap, note, bar);
  compute(); paint(); paintTabs(); paintSrc();
  requestAnimationFrame(() => host.dispatchEvent(new CustomEvent("datatable-info", {bubbles: true, detail: {respond: (l) => { srcText = l; paintSrc(); }}})));
  host.destroy = () => { document.removeEventListener("mousedown", outside); closeMenu(); };
  return host;
}

// ---------------------------------------------------------------- StatTest(data, options): choose a test by what you want to find out
//   display(StatTest(penguins, {goal: "two-groups", value: "body_mass_g", by: "species", groups: ["Adelie", "Gentoo"]}))
// The distributions (t, F, chi-square) are computed here, so there is no library and it works offline.
const lgamma = (x) => {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  x -= 1; let a = c[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
};
function betacf(a, b, x) {
  const T = 1e-300; let c = 1, d = 1 - ((a + b) * x) / (a + 1); if (Math.abs(d) < T) d = T; d = 1 / d; let hh = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = (m * (b - m) * x) / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; hh *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d;
    const del = d * c; hh *= del; if (Math.abs(del - 1) < 3e-16) break;
  }
  return hh;
}
const ibeta = (x, a, b) => {   // regularized incomplete beta function
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
};
const gammaQ = (a, x) => {   // regularized upper incomplete gamma function
  if (x <= 0) return 1;
  const pre = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) { let sum = 1 / a, del = sum, ap = a; for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; } return 1 - sum * pre; }
  const T = 1e-300; let b = x + 1 - a, c = 1 / T, d = 1 / b, hh = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < T) d = T; c = b + an / c; if (Math.abs(c) < T) c = T; d = 1 / d; const del = d * c; hh *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return pre * hh;
};
export const pT = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);                    // two-sided p of a t statistic
export const pF = (f, d1, d2) => (f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2));   // upper tail
export const pChi2 = (x, df) => gammaQ(df / 2, x / 2);                                  // upper tail
export function tCrit(df, alpha = 0.05) { let lo = 0, hi = 1e4; for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (pT(mid, df) > alpha) lo = mid; else hi = mid; } return (lo + hi) / 2; }

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const vari = (a) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); };
const finite = (a) => a.filter((x) => typeof x === "number" && Number.isFinite(x));
const label = (v, cuts, names) => names[cuts.findIndex((c) => v < c) < 0 ? cuts.length : cuts.findIndex((c) => v < c)];
const dLabel = (d) => label(Math.abs(d), [0.2, 0.5, 0.8], ["negligible", "small", "medium", "large"]);
const rLabel = (r) => label(Math.abs(r), [0.1, 0.3, 0.5], ["negligible", "weak", "moderate", "strong"]);
const etaLabel = (e) => label(e, [0.01, 0.06, 0.14], ["negligible", "small", "medium", "large"]);
export const fmtP = (p) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

// What each goal asks, in the words of someone who wants to find something out. `slots` are the choices inside the sentence.
export const TEST_GOALS = {
  "two-groups": {
    title: "Do two groups differ?", example: "Do Adelie and Gentoo penguins differ in body mass?",
    sentence: ["Looking at the groups in ", {by: 1}, ": is the average of ", {value: 1}, " different between ", {a: 1}, " and ", {b: 1}, "?"],
    method: "Welch's t-test",
    what: "It compares the two group averages and asks: if both groups really had the same average, how often would chance alone make them differ by this much or more? That chance is the p-value. It does not assume that both groups are equally spread out.",
    care: "Each group should have at least about 15 values, or look roughly bell-shaped. A few extreme values can move an average a lot. A small p-value says the difference is probably real, not that it is large: look at the size of the difference too.",
  },
  "many-groups": {
    title: "Do three or more groups differ?", example: "Do the three penguin species differ in flipper length?",
    sentence: ["Looking at the groups in ", {by: 1}, ": does the average of ", {value: 1}, " differ between them?"],
    method: "One-way analysis of variance (ANOVA)",
    what: "It compares how far the group averages lie apart with how much the values vary inside each group. If the groups lie further apart than chance would explain, at least one of them differs.",
    care: "It only says that some group differs, not which one: look at the table of group averages. The groups should be spread out about equally and be roughly bell-shaped, and every group needs a few values.",
  },
  "pairs": {
    title: "Which groups differ from which?", example: "Which of the three penguin species differ from each other in flipper length?",
    sentence: ["Looking at the groups in ", {by: 1}, ": which of them differ from each other in the average of ", {value: 1}, "?"],
    method: "Pairwise Welch t-tests with Bonferroni correction",
    what: "It compares every group with every other group, one pair at a time, with the same test as for two groups. Because many pairs give chance many opportunities to look like a difference, every p-value is multiplied by the number of pairs. That is the Bonferroni correction.",
    care: "Use it after the question “do three or more groups differ?” was answered with yes, or when you want to know which pairs differ. Each group needs at least about 15 values, or a roughly bell-shaped spread. With many groups the correction becomes strict, and real differences can be missed.",
  },
  "before-after": {
    title: "Did something change between two measurements?", example: "Is the second measurement of each row higher than the first?",
    sentence: ["Every row was measured twice: did the average change from ", {x: 1}, " to ", {y: 1}, "?"],
    method: "Paired t-test",
    what: "It takes the change in every row (second minus first) and asks whether the average change differs from zero by more than chance explains. Because each row is compared with itself, differences between rows do not disturb it.",
    care: "Both columns must belong to the same rows (the same person, plant, place…). The changes should be roughly bell-shaped, and every row needs both values.",
  },
  "relation": {
    title: "Do two numbers go up and down together?", example: "Do penguins with longer flippers weigh more?",
    sentence: ["Do ", {x: 1}, " and ", {y: 1}, " go up and down together?"],
    method: "Pearson correlation",
    what: "The correlation r runs from −1 (one goes up exactly when the other goes down) over 0 (no straight-line link) to +1 (they rise together). The p-value says how often chance alone would give a link at least this strong.",
    care: "It only finds straight-line links, and a few extreme points can create or hide one: look at a scatter plot as well. A link is not a cause. With many rows even a tiny link gets a small p-value.",
  },
  "categories": {
    title: "Are two categories connected?", example: "Does the island depend on the species?",
    sentence: ["Does the mix of ", {x: 1}, " depend on ", {y: 1}, "?"],
    method: "Chi-square test of independence",
    what: "It counts how many rows fall into each combination and compares the counts with what you would see if the two categories had nothing to do with each other. The further the counts are from that, the smaller the p-value.",
    care: "It works on counts of rows, not on measurements. If many combinations are expected to have fewer than 5 rows, the p-value is unreliable. It says that a connection exists, not how it looks: read the table.",
  },
  "repeated": {
    title: "Do repeated measurements differ between conditions?", example: "Was every participant measured with each of the four shapes: does the error differ between the shapes?",
    sentence: ["Each ", {subject: 1}, " was measured under every ", {by: 1}, ": does the average of ", {value: 1}, " differ between them?"],
    method: "One-way repeated-measures ANOVA",
    what: "Because every subject appears under every condition, it removes the differences between subjects first (a strong participant stays strong in every condition) and then asks whether the conditions differ more than the leftover noise explains. Several values of one subject under one condition are averaged.",
    care: "Only subjects with values under all conditions are used. With three or more conditions the p-value can come out too small when the changes between conditions vary a lot. To compare changes (for example after minus before), first make a column with the change per row.",
  },
  "vs-value": {
    title: "Is the average different from a value I expect?", example: "Is the average body mass different from 4000 g?",
    sentence: ["Is the average of ", {value: 1}, " different from ", {mu: 1}, "?"],
    method: "One-sample t-test",
    what: "It asks whether the average of your values lies further from the expected value than chance alone would explain, given how much the values vary.",
    care: "You need at least about 15 values, or a roughly bell-shaped column. Choose the expected value before you look at the data.",
  },
  "each": {
    title: "Does it hold in every subgroup?", example: "Is the change from before to after clear within each shape separately?",
    sentence: [],
    method: "Your chosen test, once per subgroup, with Bonferroni correction",
    what: "It takes the question you choose, splits the rows by the values of a column (for example every shape), and answers the question separately for each part. Because several tests give chance several opportunities, every p-value is multiplied by the number of tests (Bonferroni correction).",
    care: "Each part has fewer rows than the whole data, so a result can fail to be clear in a part simply because there is less to go on. A part with too few rows is reported, not hidden.",
  },
};

// How the goals belong together: a chain goes from the simple question to the advanced one that builds on it.
export const TEST_FLOW = [
  {label: "Compare with a known value", chain: ["vs-value"], links: []},
  {label: "Did the same rows change?", chain: ["before-after", "repeated"], links: ["more than two conditions"]},
  {label: "Do groups differ?", chain: ["two-groups", "many-groups", "pairs"], links: ["more than two groups", "which of them?"]},
  {label: "Are two things connected?", chain: ["relation", "categories"], links: []},
  {label: "Any question above, once per subgroup", chain: ["each"], links: []},
];

// Runs the test of a goal. rows: the data, s: the choices (value, by, a, b, x, y, mu), types: column types.
export function runStatTest(rows, types, goal, s, alpha = 0.05) {
  const num = (c) => rows.map((r) => cast(r?.[c], types[c]));
  const lvl = (r, c) => { const v = r?.[c]; return v == null || v === "" ? null : String(v); };
  const sig = (p) => p < alpha;
  const R = {goal, method: TEST_GOALS[goal].method, alpha};
  const fmt = (x, d) => (Number.isFinite(x) ? x.toLocaleString("en-US", {maximumFractionDigits: d ?? (Math.abs(x) >= 1000 ? 0 : Math.abs(x) >= 100 ? 1 : Math.abs(x) >= 10 ? 2 : 3)}) : String(x));
  const groupRows = (names) => names.map((g) => { const v = finite(rows.filter((r) => lvl(r, s.by) === g).map((r) => cast(r?.[s.value], types[s.value]))); return {group: g, n: v.length, mean: v.length ? mean(v) : NaN, sd: v.length > 1 ? Math.sqrt(vari(v)) : NaN, v}; });
  const welchOf = (A, B) => { const va = vari(A) / A.length, vb = vari(B) / B.length, se = Math.sqrt(va + vb), diff = mean(A) - mean(B), t = diff / se, df = (va + vb) ** 2 / (va ** 2 / (A.length - 1) + vb ** 2 / (B.length - 1)); return {diff, se, t, df, p: pT(t, df)}; };
  const pairOf = (d) => { const n = d.length, m = mean(d), se = Math.sqrt(vari(d) / n), t = m / se; return {m, t, df: n - 1, p: se ? pT(t, n - 1) : 1}; };
  const tOne = (d, mu0) => { const n = d.length, m = mean(d), sd = Math.sqrt(vari(d)), se = sd / Math.sqrt(n), t = (m - mu0) / se, df = n - 1, p = pT(t, df), ci = tCrit(df, 1 - (1 - alpha)) * se; return {n, m, sd, se, t, df, p, ci}; };
  if (goal === "two-groups") {
    const [A, B] = groupRows([s.a, s.b]);
    if (A.n < 2 || B.n < 2) return {...R, error: `Each group needs at least 2 values. ${s.a}: ${A.n}, ${s.b}: ${B.n}.`};
    const {diff, se, t, df, p} = welchOf(A.v, B.v), q = tCrit(df, alpha);
    const sp = Math.sqrt(((A.n - 1) * vari(A.v) + (B.n - 1) * vari(B.v)) / (A.n + B.n - 2)), d = sp ? diff / sp : 0;
    const hi = diff > 0 ? A : B, lo = diff > 0 ? B : A;
    Object.assign(R, {p, significant: sig(p), statistic: {t, df}, effect: {name: "Cohen's d", value: d, label: dLabel(d)}, difference: diff, ci: [diff - q * se, diff + q * se], n: [A.n, B.n]});
    R.verdict = sig(p) ? `Yes. ${s.a} and ${s.b} differ in ${s.value}: ${hi.group} is higher by ${fmt(Math.abs(diff))} on average. That is unlikely to be chance.` : `No clear difference. ${s.a} and ${s.b} differ by ${fmt(Math.abs(diff))} on average, which chance alone can easily explain with these data. That does not prove they are equal.`;
    R.short = `t(${fmt(df, 1)}) = ${fmt(t)}`; R.table = {head: [s.by, "n", "mean", "sd"], rows: [A, B].map((g) => [g.group, g.n, fmt(g.mean), fmt(g.sd)])};
    R.stats = [["t", fmt(t), "how many standard errors the averages lie apart"], ["df", fmt(df, 1), "degrees of freedom (Welch)"], ["p", fmtP(p), "chance of a difference at least this large if the groups were alike"], ["difference", fmt(diff), `${s.a} minus ${s.b}`], [`${100 * (1 - alpha)} % interval`, `${fmt(R.ci[0])} to ${fmt(R.ci[1])}`, "where the true difference probably lies"], ["Cohen's d", `${fmt(d)} (${dLabel(d)})`, "difference in units of the spread inside the groups"]];
    if (Math.min(A.n, B.n) < 15) R.warn = "A group has fewer than 15 values: the result is shaky unless the values are roughly bell-shaped.";
  } else if (goal === "many-groups") {
    const names = [...new Set(rows.map((r) => lvl(r, s.by)).filter((g) => g != null))].sort();
    const G = groupRows(names).filter((g) => g.n > 0), N = G.reduce((t, g) => t + g.n, 0), k = G.length;
    if (k < 2 || N - k < 1) return {...R, error: "At least 2 groups and more values than groups are needed."};
    const gm = mean(G.flatMap((g) => g.v)), ssb = G.reduce((t, g) => t + g.n * (g.mean - gm) ** 2, 0), ssw = G.reduce((t, g) => t + g.v.reduce((u, x) => u + (x - g.mean) ** 2, 0), 0);
    const df1 = k - 1, df2 = N - k, F = ssb / df1 / (ssw / df2), p = pF(F, df1, df2), eta = ssb / (ssb + ssw);
    Object.assign(R, {p, significant: sig(p), statistic: {F, df1, df2}, effect: {name: "eta squared", value: eta, label: etaLabel(eta)}, n: G.map((g) => g.n)});
    R.verdict = sig(p) ? `Yes. The groups of ${s.by} differ in ${s.value}: at least one group has a different average. That is unlikely to be chance. The test does not say which one; compare the averages below.` : `No clear difference. The group averages of ${s.value} lie no further apart than chance can explain. That does not prove they are equal.`;
    R.short = `F(${df1}, ${df2}) = ${fmt(F)}`;
    R.table = {head: [s.by, "n", "mean", "sd"], rows: G.map((g) => [g.group, g.n, fmt(g.mean), fmt(g.sd)])};
    R.stats = [["F", fmt(F), "spread between the group averages compared with the spread inside the groups"], ["df", `${df1}, ${df2}`, "degrees of freedom (between, within)"], ["p", fmtP(p), "chance of such a spread between the groups if they were alike"], ["eta squared", `${fmt(eta)} (${etaLabel(eta)})`, "share of the variation in the values that the groups explain"]];
    if (G.some((g) => g.n < 5)) R.warn = "A group has fewer than 5 values: the result is shaky.";
  } else if (goal === "pairs") {
    const names = [...new Set(rows.map((r) => lvl(r, s.by)).filter((g) => g != null))].sort(), G = groupRows(names).filter((g) => g.n >= 2), k = G.length;
    if (k < 2) return {...R, error: "At least 2 groups with at least 2 values each are needed."};
    const m = (k * (k - 1)) / 2, P = [];
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const w = welchOf(G[i].v, G[j].v), pc = Math.min(1, w.p * m), sp = Math.sqrt(((G[i].n - 1) * vari(G[i].v) + (G[j].n - 1) * vari(G[j].v)) / (G[i].n + G[j].n - 2)); P.push({a: G[i].group, b: G[j].group, diff: w.diff, p: w.p, pc, d: sp ? w.diff / sp : 0}); }
    const clear = P.filter((x) => x.pc < alpha), big = P.reduce((t, x) => (Math.abs(x.d) > Math.abs(t.d) ? x : t));
    Object.assign(R, {p: Math.min(...P.map((x) => x.pc)), significant: clear.length > 0, statistic: {pairs: m}, effect: {name: "largest Cohen's d", value: big.d, label: dLabel(big.d)}, n: G.map((g) => g.n)});
    R.short = `${clear.length} of ${m} pairs`;
    R.verdict = clear.length ? `Yes. ${clear.length} of ${m} pairs differ clearly in ${s.value}: ${clear.slice(0, 6).map((x) => `${x.a} and ${x.b}`).join("; ")}${clear.length > 6 ? "; …" : ""}. That is unlikely to be chance, even after correcting for the number of pairs.` : `No pair differs clearly in ${s.value} once the p-values are corrected for the ${m} pairs. That does not prove the groups are equal.`;
    R.table = {head: ["pair", "difference", "p", "p corrected", "clear"], rows: P.map((x) => [`${x.a} – ${x.b}`, fmt(x.diff), fmtP(x.p), fmtP(x.pc), x.pc < alpha ? "yes" : ""])};
    R.extras = [{title: "The groups", head: [s.by, "n", "mean", "sd"], rows: G.map((g) => [g.group, g.n, fmt(g.mean), fmt(g.sd)])}];
    R.stats = [["pairs", String(m), "every group compared with every other group"], ["clear pairs", String(clear.length), "pairs whose corrected p-value is below " + alpha], ["correction", `p × ${m}`, "Bonferroni: each p-value is multiplied by the number of pairs"]];
    if (G.some((g) => g.n < 15)) R.warn = "A group has fewer than 15 values: the result is shaky unless the values are roughly bell-shaped.";
  } else if (goal === "before-after" || goal === "vs-value") {
    let d, mu0 = 0, desc;
    if (goal === "before-after") { const a = num(s.x), b = num(s.y); d = []; rows.forEach((_, i) => { if (Number.isFinite(a[i]) && Number.isFinite(b[i])) d.push(b[i] - a[i]); }); desc = `the change from ${s.x} to ${s.y}`; }
    else { d = finite(num(s.value)); mu0 = Number(s.mu); if (!Number.isFinite(mu0)) return {...R, error: "Enter the value you expect as a number."}; desc = `the average of ${s.value}`; }
    if (d.length < 2) return {...R, error: `At least 2 values are needed (found ${d.length}).`};
    const T = tOne(d, mu0), dz = T.sd ? (T.m - mu0) / T.sd : 0, q = tCrit(T.df, alpha) * T.se;
    Object.assign(R, {p: T.p, significant: sig(T.p), statistic: {t: T.t, df: T.df}, effect: {name: goal === "before-after" ? "Cohen's d (paired)" : "Cohen's d", value: dz, label: dLabel(dz)}, difference: T.m - mu0, ci: [T.m - mu0 - q, T.m - mu0 + q], n: T.n});
    if (goal === "before-after") {
      R.verdict = sig(T.p) ? `Yes. ${s.y} is ${T.m > 0 ? "higher" : "lower"} than ${s.x} by ${fmt(Math.abs(T.m))} on average. That is unlikely to be chance.` : `No clear change. On average ${s.y} is ${fmt(Math.abs(T.m))} ${T.m > 0 ? "higher" : "lower"} than ${s.x}, which chance alone can explain. That does not prove nothing changed.`;
      R.stats = [["rows", fmt(T.n), "rows with both values"], ["average change", fmt(T.m), `${s.y} minus ${s.x}`]];
    } else {
      R.verdict = sig(T.p) ? `Yes. The average of ${s.value} (${fmt(T.m)}) is different from ${fmt(mu0)}. That is unlikely to be chance.` : `No clear difference. The average of ${s.value} is ${fmt(T.m)}; chance alone can explain its distance from ${fmt(mu0)}. That does not prove it equals ${fmt(mu0)}.`;
      R.stats = [["n", fmt(T.n), "values used"], ["average", fmt(T.m), ""], ["sd", fmt(T.sd), "spread of the values"]];
    }
    R.short = `t(${fmt(T.df)}) = ${fmt(T.t)}`;
    R.stats.push(["t", fmt(T.t), "how many standard errors the average lies from " + (goal === "before-after" ? "zero" : fmt(mu0))], ["df", fmt(T.df), "degrees of freedom"], ["p", fmtP(T.p), `chance of ${desc} being this far from ${fmt(mu0)} if it really were ${fmt(mu0)}`], [`${100 * (1 - alpha)} % interval`, `${fmt(R.ci[0])} to ${fmt(R.ci[1])}`, "where the true " + (goal === "before-after" ? "change" : "distance") + " probably lies"], [R.effect.name, `${fmt(dz)} (${dLabel(dz)})`, "size of the effect in units of the spread"]);
    if (T.n < 15) R.warn = "Fewer than 15 values: the result is shaky unless the values are roughly bell-shaped.";
  } else if (goal === "relation") {
    const a = num(s.x), b = num(s.y), P = [];
    rows.forEach((_, i) => { if (Number.isFinite(a[i]) && Number.isFinite(b[i])) P.push([a[i], b[i]]); });
    if (P.length < 3) return {...R, error: `At least 3 rows with both values are needed (found ${P.length}).`};
    const mx = mean(P.map((q) => q[0])), my = mean(P.map((q) => q[1]));
    const sxx = P.reduce((t, q) => t + (q[0] - mx) ** 2, 0), syy = P.reduce((t, q) => t + (q[1] - my) ** 2, 0), sxy = P.reduce((t, q) => t + (q[0] - mx) * (q[1] - my), 0);
    if (!sxx || !syy) return {...R, error: "One of the columns has the same value in every row, so there is nothing to compare."};
    const r = sxy / Math.sqrt(sxx * syy), n = P.length, df = n - 2, t = r * Math.sqrt(df / Math.max(1e-300, 1 - r * r)), p = Math.abs(r) >= 1 ? 0 : pT(t, df), slope = sxy / sxx;
    Object.assign(R, {p, significant: sig(p), statistic: {r, df}, effect: {name: "r squared", value: r * r, label: rLabel(r)}, n, slope});
    R.verdict = sig(p) ? `Yes. ${s.x} and ${s.y} are linked: ${r > 0 ? "when one is higher, the other tends to be higher" : "when one is higher, the other tends to be lower"} (a ${rLabel(r)} link). That is unlikely to be chance.` : `No clear link. ${s.x} and ${s.y} show a ${rLabel(r)} link (r = ${fmt(r)}) that chance alone can explain. That does not prove there is none.`;
    R.short = `r(${df}) = ${fmt(r)}`;
    R.stats = [["n", fmt(n), "rows with both values"], ["r", `${fmt(r)} (${rLabel(r)})`, "−1 = opposite, 0 = no straight-line link, +1 = together"], ["r squared", fmt(r * r), "share of the variation of one that a straight line through the other explains"], ["slope", fmt(slope), `${s.y} changes by this much for 1 more of ${s.x}`], ["p", fmtP(p), "chance of a link at least this strong if there were none"]];
    if (n < 10) R.warn = "Fewer than 10 rows: the result is shaky.";
  } else if (goal === "categories") {
    const T = new Map(), xs = new Set(), ys = new Set(); let n = 0;
    for (const r of rows) { const a = lvl(r, s.x), b = lvl(r, s.y); if (a == null || b == null) continue; xs.add(a); ys.add(b); T.set(a + "\u0001" + b, (T.get(a + "\u0001" + b) ?? 0) + 1); n++; }
    const X = [...xs].sort(), Y = [...ys].sort();
    if (X.length < 2 || Y.length < 2) return {...R, error: "Each of the two columns needs at least 2 different values."};
    if (X.length > 30 || Y.length > 30) return {...R, error: "A column with more than 30 different values is not a category. Choose another column."};
    const rt = X.map((a) => Y.reduce((t, b) => t + (T.get(a + "\u0001" + b) ?? 0), 0)), ct = Y.map((b) => X.reduce((t, a) => t + (T.get(a + "\u0001" + b) ?? 0), 0));
    let chi = 0, small = 0;
    X.forEach((a, i) => Y.forEach((b, j) => { const e = (rt[i] * ct[j]) / n, o = T.get(a + "\u0001" + b) ?? 0; chi += (o - e) ** 2 / e; if (e < 5) small++; }));
    const df = (X.length - 1) * (Y.length - 1), p = pChi2(chi, df), V = Math.sqrt(chi / (n * Math.min(X.length - 1, Y.length - 1)));
    Object.assign(R, {p, significant: sig(p), statistic: {chi2: chi, df}, effect: {name: "Cramér's V", value: V, label: rLabel(V)}, n});
    R.verdict = sig(p) ? `Yes. ${s.x} and ${s.y} are connected: the mix of ${s.x} is not the same in every ${s.y} group. That is unlikely to be chance.` : `No clear connection. The counts differ from "no connection" by no more than chance can explain. That does not prove there is none.`;
    R.short = `χ²(${df}) = ${fmt(chi)}`;
    R.table = {head: [`${s.x} \\ ${s.y}`, ...Y], rows: X.map((a) => [a, ...Y.map((b) => T.get(a + "\u0001" + b) ?? 0)])};
    R.stats = [["n", fmt(n), "rows with both values"], ["chi-square", fmt(chi), "how far the counts are from “no connection”"], ["df", String(df), "degrees of freedom"], ["p", fmtP(p), "chance of counts this far off if there were no connection"], ["Cramér's V", `${fmt(V)} (${rLabel(V)})`, "strength of the connection, 0 to 1"]];
    if (small > 0) R.warn = `${small} of ${X.length * Y.length} combinations are expected to have fewer than 5 rows: the p-value is unreliable.`;
  } else if (goal === "repeated") {
    if (s.subject === s.by) return {...R, error: "The subject and the condition must be different columns."};
    const bySub = new Map(), conds = new Set();
    for (const r of rows) { const a = lvl(r, s.subject), c = lvl(r, s.by), v = cast(r?.[s.value], types[s.value]); if (a == null || c == null || !Number.isFinite(v)) continue; conds.add(c); const m = bySub.get(a) ?? new Map(); (m.get(c) ?? m.set(c, []).get(c)).push(v); bySub.set(a, m); }
    const C = [...conds].sort(), all = [...bySub.entries()], full = all.filter(([, m]) => C.every((c) => m.has(c)));
    if (C.length < 2) return {...R, error: "The condition column needs at least 2 different values."};
    if (full.length < 2) return {...R, error: `At least 2 ${s.subject} values need a measurement under every ${s.by} (found ${full.length}).`};
    const X = full.map(([, m]) => C.map((c) => mean(m.get(c)))), n = X.length, k = C.length;
    const cm = C.map((_, j) => mean(X.map((r) => r[j]))), sm = X.map((r) => mean(r)), gm = mean(sm);
    const ssC = n * cm.reduce((t, x) => t + (x - gm) ** 2, 0), ssS = k * sm.reduce((t, x) => t + (x - gm) ** 2, 0), ssT = X.reduce((t, r) => t + r.reduce((u, x) => u + (x - gm) ** 2, 0), 0), ssE = ssT - ssC - ssS;
    if (!(ssE > 1e-12)) return {...R, error: "There is no variation left after removing the differences between the subjects, so the test cannot be computed."};
    const df1 = k - 1, df2 = (n - 1) * (k - 1), F = ssC / df1 / (ssE / df2), p = pF(F, df1, df2), eta = ssC / (ssC + ssE);
    Object.assign(R, {p, significant: sig(p), statistic: {F, df1, df2}, effect: {name: "partial eta squared", value: eta, label: etaLabel(eta)}, n});
    R.short = `F(${df1}, ${df2}) = ${fmt(F)}`;
    R.verdict = sig(p) ? `Yes. ${s.value} differs between the ${s.by} conditions: at least one condition has a different average. That is unlikely to be chance.${k > 2 ? " The test does not say which one; see the pairs below." : ""}` : `No clear difference. The averages of ${s.value} under the ${s.by} conditions lie no further apart than chance can explain. That does not prove they are equal.`;
    R.table = {head: [s.by, "n", "mean", "sd"], rows: C.map((c, j) => { const col = X.map((r) => r[j]); return [c, n, fmt(cm[j]), fmt(Math.sqrt(vari(col)))]; })};
    R.stats = [["F", fmt(F), "differences between conditions compared with the leftover noise"], ["df", `${df1}, ${df2}`, "degrees of freedom (conditions, error)"], ["p", fmtP(p), "chance of conditions this far apart if they were alike"], ["partial eta squared", `${fmt(eta)} (${etaLabel(eta)})`, "share of the variation (after the subjects) that the conditions explain"], [s.subject, fmt(n), "subjects with every condition"]];
    if (sig(p) && k > 2) {
      const rowsP = [], m = (k * (k - 1)) / 2;
      for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const d = X.map((r) => r[i] - r[j]), w = pairOf(d), pc = Math.min(1, w.p * m); rowsP.push([`${C[i]} – ${C[j]}`, fmt(w.m), fmtP(w.p), fmtP(pc), pc < alpha ? "yes" : ""]); }
      R.extras = [{title: "Which conditions differ?", head: ["pair", "difference", "p", "p corrected", "clear"], rows: rowsP, note: `Paired t-tests for every pair, with the p-value multiplied by the number of pairs (${m}, Bonferroni correction).`}];
    }
    const dropped = all.length - full.length; const w = [];
    if (dropped) w.push(`${dropped} ${s.subject} value${dropped > 1 ? "s were" : " was"} left out because not every ${s.by} was measured.`);
    if (k > 2) w.push("With three or more conditions the p-value can be too small if the changes between conditions vary a lot.");
    if (n < 10) w.push("Fewer than 10 subjects: the result is shaky.");
    if (w.length) R.warn = w.join(" ");
  }
  return R;
}

// The same test once for every value of a column ("for each shape…"). The p-values are corrected for the number of tests.
export function runEach(rows, types, goal, s, alpha, col) {
  const vals = [...new Set(rows.map((r) => r?.[col]).filter((v) => v != null && v !== "").map(String))].sort();
  if (vals.length < 2) return {error: `"${col}" has fewer than 2 different values.`};
  if (vals.length > 30) return {error: `"${col}" has more than 30 different values: choose a column with fewer.`};
  const res = vals.map((v) => ({v, r: runStatTest(rows.filter((r) => String(r?.[col]) === v), types, goal, s, alpha)}));
  const m = res.filter((x) => !x.r.error).length, f = (x) => x.toLocaleString("en-US", {maximumFractionDigits: 2});
  return {
    title: `For each ${col}`, head: [col, "n", "result", "p", "p corrected", "effect", "clear"],
    rows: res.map(({v, r}) => r.error ? [v, "", r.error, "", "", "", ""] : [v, [].concat(r.n).reduce((a, b) => a + b, 0), r.short, fmtP(r.p), fmtP(Math.min(1, r.p * m)), `${f(r.effect.value)} (${r.effect.label})`, Math.min(1, r.p * m) < alpha ? "yes" : ""]),
    note: `The same test, run separately for every ${col}. “p corrected” is p multiplied by the number of tests (${m}, Bonferroni correction): the more tests you run, the more likely chance alone gives a small p.`,
    each: res.map(({v, r}) => ({value: v, ...r})),
  };
}
const TT_CSS = `
.dt.tt{max-width:100%;font:400 13.5px/1.5 var(--sans,inherit)}
.dt.tt .tt-goals{padding:6px 12px 0}.dt.tt .tt-flow{margin-top:8px}.dt.tt .tt-fl{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--c-8b94a5, #8b94a5);margin:0 0 4px}
.dt.tt .tt-chain{display:flex;flex-wrap:wrap;align-items:stretch;gap:6px 0}.dt.tt .tt-chain .tt-goal{flex:0 1 270px;min-width:200px;position:relative}
.dt.tt .tt-link{display:flex;flex-direction:column;align-items:center;justify-content:center;width:84px;color:var(--blue);font-size:18px;line-height:1;text-align:center}.dt.tt .tt-link small{font-size:10.5px;line-height:1.2;color:var(--c-6d7686, #6d7686);margin-top:2px;padding:0 4px}
.dt.tt .tt-adv{display:inline-block;margin-bottom:3px;font-size:10px;letter-spacing:.03em;text-transform:uppercase;color:var(--blue);border:1px solid var(--blue);border-radius:9px;padding:0 6px}.dt.tt .tt-goal.on .tt-adv{background:var(--c-ffffff, #fff)}
.dt.tt .tt-goal{text-align:left;border:1px solid var(--c-dfe3ea, #dfe3ea);background:var(--c-ffffff, #fff);color:inherit;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit;display:block;height:auto;width:auto}
.dt.tt .tt-goal:hover{border-color:var(--blue)}.dt.tt .tt-goal b{display:block;font-weight:600;padding-right:0}.dt.tt .tt-goal small{display:block;color:var(--c-6d7686, #6d7686);font-size:12px;margin-top:2px}
.dt.tt .tt-goal small.tt-m{color:var(--c-8b94a5, #8b94a5);font-size:11px;margin-top:5px}.dt.tt .tt-goal.on{border-color:var(--blue);background:var(--c-e8eefc, #e8eefc)}
.dt.tt .tt-q{margin:12px 12px 0;padding:12px 14px;border-radius:8px;background:var(--c-f6f8fc, #f6f8fc);font-size:15px;line-height:2.1}
.dt.tt .tt-q select,.dt.tt .tt-q input{font:600 14px var(--sans,inherit);color:var(--blue);background:var(--c-ffffff, #fff);border:1px solid var(--c-cccccc, #ccc);border-radius:6px;padding:2px 6px;height:auto;width:auto;max-width:220px}
.dt.tt .tt-q input{width:90px}
.dt.tt .tt-q hr{border:0;border-top:1px solid var(--c-dfe3ea, #dfe3ea);margin:6px 0 2px}
.dt.tt .tt-extra{margin-top:14px}.dt.tt .tt-extra h4{margin:0;font-size:13.5px;font-weight:600}
.dt.tt .tt-hint{padding:12px 14px;color:var(--c-6d7686, #6d7686)}
.dt.tt .tt-res{padding:10px 14px 12px}
.dt.tt .tt-verdict{font-size:15px;font-weight:600;padding:8px 12px;border-radius:8px;border-left:4px solid var(--c-b3b9c5, #b3b9c5);background:var(--c-f6f8fc, #f6f8fc)}
.dt.tt .tt-verdict.yes{border-left-color:var(--blue)}.dt.tt .tt-verdict.err{border-left-color:#c0392b}
.dt.tt .tt-warn{margin-top:6px;color:#a15c00;font-size:12.5px}
.dt.tt table.st{border-collapse:collapse;margin:10px 0 0;width:auto!important;min-width:360px;font:400 13px/1.4 var(--sans,inherit);font-variant-numeric:tabular-nums}
.dt.tt table.st th,.dt.tt table.st td{padding:3px 12px;text-align:right;border:0;height:auto;line-height:1.4;font-size:13px;white-space:nowrap;overflow:visible}
.dt.tt table.st th{font-weight:600;border-bottom:1px solid var(--c-dfe3ea, #dfe3ea)}.dt.tt table.st th:first-child,.dt.tt table.st td:first-child{text-align:left}
.dt.tt dl.tt-stats{display:grid;grid-template-columns:auto auto 1fr;gap:2px 14px;margin:10px 0 0;align-items:baseline}
.dt.tt dl.tt-stats dt{font-weight:600}.dt.tt dl.tt-stats dd{margin:0;font-variant-numeric:tabular-nums}.dt.tt dl.tt-stats dd.h{color:var(--c-6d7686, #6d7686);font-size:12px}
.dt.tt .tt-foot{margin-top:10px;font-size:12.5px;color:var(--c-6d7686, #6d7686)}.dt.tt .tt-foot select{font:inherit;color:inherit;border:1px solid var(--c-cccccc, #ccc);border-radius:5px;height:auto;width:auto;padding:0 3px;background:transparent}
.dt.tt .tt-how{margin-top:10px;padding-top:8px;border-top:1px solid var(--line);font-size:13px}.dt.tt .tt-how p{margin:6px 0}.dt.tt .tt-how .tt-name{color:var(--c-6d7686, #6d7686)}.dt.tt .tt-how .tt-name b{color:inherit}
.dt.tt .dt-bar{border-radius:0 0 8px 8px}
`;
export function StatTest(data, options = {}) {
  injectCSS();
  for (const [id, css] of [["lop-stats-css", STATS_CSS], ["lop-tt-css", TT_CSS]]) if (!document.getElementById(id)) { const st = document.createElement("style"); st.id = id; st.textContent = css; document.head.append(st); }
  const o = options ?? {};
  const rows = Array.isArray(data) ? data : data == null ? [] : typeof data.toArray === "function" ? data.toArray() : typeof data[Symbol.iterator] === "function" ? Array.from(data) : [];
  const all = columnsOf(rows), types = Object.fromEntries(all.map((c) => [c, inferType(rows, c)]));
  if (o.goal != null && !(o.goal in TEST_GOALS)) throw new Error(`StatTest: unknown goal "${o.goal}". Available: ${Object.keys(TEST_GOALS).join(", ")}`);
  for (const k of ["value", "by", "x", "y", "subject", "each"]) if (o[k] != null && !all.includes(o[k])) throw new Error(`StatTest: there is no column "${o[k]}" (${k})`);
  const uniq = (c) => new Set(rows.map((r) => r?.[c]).filter((v) => v != null && v !== "").map(String));
  const numCols = all.filter((c) => isNum(types[c])), catCols = all.filter((c) => { const n = uniq(c).size; return n >= 2 && n <= 30; }).sort((p, q) => isNum(types[p]) - isNum(types[q]));
  const st = {goal: o.goal ?? null, value: o.value ?? null, by: o.by ?? null, a: o.groups?.[0] ?? null, b: o.groups?.[1] ?? null, x: o.x ?? null, y: o.y ?? null, mu: o.mu ?? null, alpha: o.alpha ?? 0.05, subject: o.subject ?? null, each: o.each ?? null, question: o.question ?? "two-groups"};
  const INNER = Object.keys(TEST_GOALS).filter((k) => k !== "each" && k !== "pairs");
  if (o.question != null && !INNER.includes(o.question)) throw new Error(`StatTest: unknown question "${o.question}". Available: ${INNER.join(", ")}`);
  const core = () => (st.goal === "each" ? st.question : st.goal);   // the question that is asked (for "each": the chosen one, once per subgroup)
  const groupsOf = (by) => (by ? [...uniq(by)].sort() : []);
  function eff() {   // the choices with the defaults filled in
    const e = {...st}; e.value ??= numCols[0]; e.by ??= catCols.find((c) => c !== e.value) ?? catCols[0];
    const gl = groupsOf(e.by); if (!gl.includes(e.a)) e.a = gl[0]; if (!gl.includes(e.b) || e.b === e.a) e.b = gl.find((g) => g !== e.a);
    if (core() === "categories") { e.x ??= catCols[0]; e.y ??= catCols.find((c) => c !== e.x); } else { e.x ??= numCols[0]; e.y ??= numCols.find((c) => c !== e.x) ?? numCols[0]; }
    e.mu ??= 0;
    if (core() === "repeated") {   // condition: the column with the fewer values; subject: the one with the most
      const u = (c) => uniq(c).size, cands = all.filter((c) => c !== e.value && !isNum(types[c]) && u(c) >= 2);
      e.by = st.by ?? [...cands].sort((p, q) => u(p) - u(q))[0]; e.subject ??= [...cands].filter((c) => c !== e.by).sort((p, q) => u(q) - u(p))[0];
    }
    if (st.goal === "each") e.each ??= catCols.find((c) => ![e.value, e.by, e.x, e.y, e.subject].includes(c)) ?? catCols[0];
    return e;
  }
  const payload = () => {
    const e = eff(), g = core(), d = {goal: st.goal ?? undefined, question: undefined, each: undefined, value: undefined, by: undefined, groups: undefined, x: undefined, y: undefined, mu: undefined, subject: undefined, alpha: st.alpha === 0.05 ? undefined : st.alpha};
    if (g === "two-groups") Object.assign(d, {value: e.value, by: e.by, groups: [e.a, e.b]});
    else if (g === "many-groups" || g === "pairs") Object.assign(d, {value: e.value, by: e.by});
    else if (g === "repeated") Object.assign(d, {value: e.value, by: e.by, subject: e.subject});
    else if (g === "vs-value") Object.assign(d, {value: e.value, mu: e.mu});
    else if (g) Object.assign(d, {x: e.x, y: e.y});
    if (st.goal === "each") Object.assign(d, {question: st.question, each: e.each});
    return d;
  };
  let saved = JSON.stringify(payload()), result = null;
  const esc = (x) => String(x).replace(/[&<>"]/g, (ch) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[ch]));
  const host = h("div", {class: "dt stats tt"}), goalsBox = h("div", {class: "tt-goals"}), qBox = h("div", {}), resBox = h("div", {});
  host.dtName = typeof o.name === "string" && o.name ? o.name : null;
  const saveBtn = h("button", {class: "dt-save", title: "Write the goal and the choices into the cell's options", onclick: () => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: payload()}))}, "Save");
  function select(opts, value, set, title) { const s = h("select", {title}); for (const v of opts) { const op = h("option", {value: v}, v); if (v === value) op.selected = true; s.append(op); } s.addEventListener("change", () => set(s.value)); return s; }
  function paintGoals() {
    const card = (id, advanced) => { const g = TEST_GOALS[id]; return h("button", {class: "tt-goal" + (st.goal === id ? " on" : ""), onclick: () => { st.goal = id; update(); }}, advanced ? h("span", {class: "tt-adv"}, "advanced") : null, h("b", {}, g.title), h("small", {}, g.example), h("small", {class: "tt-m"}, g.method)); };
    goalsBox.replaceChildren(...TEST_FLOW.map((f) => h("div", {class: "tt-flow"}, h("div", {class: "tt-fl"}, f.label),
      h("div", {class: "tt-chain"}, f.chain.flatMap((id, i) => [i > 0 && f.links.length ? h("div", {class: "tt-link"}, h("span", {}, "→"), h("small", {}, f.links[i - 1])) : null, card(id, (i > 0 && f.links.length > 0) || id === "each")])))));
  }
  function paintQ() {
    qBox.replaceChildren();
    if (!st.goal) { qBox.append(h("div", {class: "tt-hint"}, "Choose what you want to find out. Then fill in the sentence with your columns.")); return; }
    const e = eff(), q = h("div", {class: "tt-q"}), cg = core();
    const anyCols = all.filter((c) => uniq(c).size >= 2), choose = (k, list, title) => select(list, e[k], (v) => { st[k] = v; if (k === "by") st.a = st.b = null; update(); }, title);
    if (st.goal === "each") {
      const sel = h("select", {title: "The question to answer in every subgroup"});
      for (const id of INNER) { const op = h("option", {value: id}, TEST_GOALS[id].title); if (id === st.question) op.selected = true; sel.append(op); }
      sel.addEventListener("change", () => { st.question = sel.value; update(); });
      q.append("Answer the question ", sel, " separately for each ", select(catCols, e.each, (v) => { st.each = v; update(); }, "The column that splits the rows into subgroups"), ".", h("hr", {}));
    }
    for (const part of TEST_GOALS[cg].sentence) {
      if (typeof part === "string") { q.append(part); continue; }
      const k = Object.keys(part)[0];
      if (k === "mu") { const i = h("input", {type: "number", step: "any", value: e.mu, title: "The value you expect"}); i.addEventListener("change", () => { st.mu = i.value === "" ? null : Number(i.value); update(); }); i.addEventListener("keydown", (ev) => ev.stopPropagation()); q.append(i); }
      else if (k === "value") q.append(choose("value", numCols, "A numeric column"));
      else if (k === "by") q.append(choose("by", cg === "repeated" ? anyCols : catCols, cg === "repeated" ? "The column with the conditions" : "The column that divides the rows into groups"));
      else if (k === "subject") q.append(choose("subject", anyCols, "The column that says who or what was measured repeatedly"));
      else if (k === "a" || k === "b") q.append(choose(k, groupsOf(e.by).filter((g) => k === "a" || g !== e.a), "A group"));
      else q.append(choose(k, cg === "categories" ? catCols : numCols, cg === "categories" ? "A column with categories" : "A numeric column"));
    }
    qBox.append(q);
  }
  function paintResult() {
    resBox.replaceChildren(); if (!st.goal) return;
    const G = TEST_GOALS[st.goal], cg = core(), I = TEST_GOALS[cg], e = eff();
    const need = ["two-groups", "many-groups", "pairs", "vs-value", "repeated"].includes(cg) ? numCols.length < 1 : cg === "categories" ? catCols.length < 2 : numCols.length < 2;
    if (need || !rows.length) { resBox.append(h("div", {class: "tt-res"}, h("div", {class: "tt-verdict err"}, rows.length ? "This data has no suitable columns for this question." : "There are no rows yet. Choose a data source below."))); return; }
    try {
      if (st.goal === "each") {
        const ea = runEach(rows, types, cg, e, st.alpha, e.each);
        if (ea.error) result = {error: ea.error};
        else {
          const m = ea.rows.filter((r) => r[6] !== "" || r[3] !== "").length, clear = ea.rows.filter((r) => r[6] === "yes").length;
          result = {goal: "each", significant: clear > 0, each: ea.each, table: {head: ea.head, rows: ea.rows}, stats: [], note: ea.note,
            verdict: clear ? `The result is clear in ${clear} of ${m} ${e.each} values (after correcting for the number of tests).` : `The result is not clear in any ${e.each} value (after correcting for the number of tests). Each part has fewer rows than the whole data, so this does not prove there is nothing.`};
        }
      } else result = runStatTest(rows, types, st.goal, e, st.alpha);
    } catch (err) { result = {error: err.message}; }
    host.value = result;
    const box = h("div", {class: "tt-res"});
    if (result.error) box.append(h("div", {class: "tt-verdict err"}, result.error));
    else {
      box.append(h("div", {class: "tt-verdict " + (result.significant ? "yes" : "no")}, result.verdict));
      if (result.warn) box.append(h("div", {class: "tt-warn"}, "⚠ " + result.warn));
      if (result.table) box.append(h("table", {class: "st", html: `<thead><tr>${result.table.head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${result.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>`}));
      if (result.stats.length) box.append(h("dl", {class: "tt-stats"}, result.stats.flatMap(([k, v, hint]) => [h("dt", {}, k), h("dd", {}, v), h("dd", {class: "h"}, hint)])));
    }
    const extras = [...(result.extras ?? [])]; if (result.note) extras.push({title: "", head: [], rows: [], note: result.note, bare: true});
    for (const x of extras) box.append(h("div", {class: "tt-extra"}, x.title ? h("h4", {}, x.title) : null, x.bare ? null : x.error ? h("div", {class: "tt-warn"}, x.error) : h("table", {class: "st", html: `<thead><tr>${x.head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${x.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>`}), x.note ? h("div", {class: "tt-foot"}, x.note) : null));
    const al = select(["0.10", "0.05", "0.01"], String(st.alpha.toFixed(2)), (v) => { st.alpha = Number(v); update(); }, "A p-value below this counts as a clear result");
    box.append(h("div", {class: "tt-foot"}, "A p-value below ", al, " counts as a clear result."),
      h("div", {class: "tt-how"}, h("p", {}, h("b", {}, "How does it work? "), G.what), st.goal === "each" ? h("p", {}, h("b", {}, "In every part: "), I.what) : null, h("p", {}, h("b", {}, "Be careful: "), G.care, st.goal === "each" ? " " + I.care : ""),
        h("p", {class: "tt-name"}, "The test behind this is called the ", h("b", {}, st.goal === "each" ? `${I.method}` : G.method), st.goal === "each" ? ", run once per subgroup, with the Bonferroni correction. Now you know what to look up." : ". Now you know what to look up.")));
    resBox.append(box);
  }
  // data source, name (the same bar as the other table cells)
  const nameInput = h("input", {class: "dt-name", placeholder: "name (variable)", value: host.dtName ?? "", spellcheck: "false", title: "Variable name: other cells can use the result"});
  nameInput.addEventListener("change", () => host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {name: nameInput.value.trim() || undefined}})));
  nameInput.addEventListener("keydown", (ev) => { if (ev.key === "Enter") nameInput.blur(); ev.stopPropagation(); });
  let srcText = null, menu = null;
  const srcBtn = h("button", {class: "dt-src", title: "Choose the data to test"});
  const paintSrc = () => { srcBtn.innerHTML = `<span>${esc(srcText ?? "Select a data source…")}</span><span style="font-size:10px">▼</span>`; };
  const closeMenu = () => { menu?.remove(); menu = null; };
  const listSources = () => new Promise((res) => { host.dispatchEvent(new CustomEvent("datatable-sources", {bubbles: true, detail: {respond: res}})); setTimeout(() => res({cells: [], files: []}), 1500); });
  const pick = (src) => {
    const f = src?.file, qq = f && JSON.stringify(f), expr = typeof src === "string" ? src : /\.tsv$/i.test(f) ? `await FileAttachment(${qq}).tsv({typed: true})` : /\.json$/i.test(f) ? `await FileAttachment(${qq}).json()` : `await FileAttachment(${qq}).csv({typed: true})`;
    host.dispatchEvent(new CustomEvent("datatable-save", {bubbles: true, detail: {$data: expr, value: undefined, by: undefined, groups: undefined, x: undefined, y: undefined, subject: undefined, each: undefined}}));
  };
  srcBtn.addEventListener("click", async (ev) => {
    ev.stopPropagation(); if (menu) return closeMenu();
    const main = bar.querySelector(".dt-bar-main"); main.style.position = "relative";
    menu = h("div", {class: "dt-menu"}, h("h6", {}, "Loading…")); main.append(menu);
    menu.style.left = srcBtn.offsetLeft + "px"; menu.style.bottom = main.clientHeight - srcBtn.offsetTop + 4 + "px";
    const s = await listSources().catch(() => ({cells: [], files: []}));
    if (!menu) return;
    const item = (l, kind, src) => h("div", {class: "it", onclick: () => { closeMenu(); pick(src); }}, h("span", {}, l), h("small", {}, kind));
    const none = (t) => h("div", {class: "it", style: "color:#8b94a5;cursor:default"}, t);
    menu.replaceChildren(h("h6", {}, "Cells"), ...(s.cells.length ? s.cells.map((c) => item(c.name, c.type ?? "array", c.name)) : [none("No cell with rows yet. Run a cell that defines an array of objects.")]),
      h("h6", {}, "File attachments"), ...(s.files.length ? s.files.map((f) => item(f, f.split(".").pop(), {file: f})) : [none("No .csv, .tsv or .json files in the files/ folder.")]));
  });
  const outside = (ev) => { if (menu && !menu.contains(ev.target) && ev.target !== srcBtn) closeMenu(); };
  document.addEventListener("mousedown", outside);
  const bar = h("div", {class: "dt-bar"}, h("div", {class: "dt-bar-icon", html: SVG.table}),
    h("div", {class: "dt-bar-main"}, h("div", {class: "dt-row1"}, nameInput, srcBtn, h("span", {class: "dt-db", html: SVG.db})), h("div", {class: "dt-row2"}, saveBtn)));
  function update() { paintGoals(); paintQ(); paintResult(); saveBtn.disabled = JSON.stringify(payload()) === saved; host.dispatchEvent(new Event("input", {bubbles: true})); }
  host.append(goalsBox, qBox, resBox, bar);
  update(); paintSrc();
  requestAnimationFrame(() => host.dispatchEvent(new CustomEvent("datatable-info", {bubbles: true, detail: {respond: (l) => { srcText = l; paintSrc(); }}})));
  host.destroy = () => { document.removeEventListener("mousedown", outside); closeMenu(); };
  return host;
}
