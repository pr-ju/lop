// Lop: charts that are built from Plot's own marks, so the colour scale and legend, tooltips, fill / stroke and the rest of Plot work as usual.
//   Lop.splom(data, {attr, fill, tip, parts, diagonal, …})   a scatterplot matrix; goes into the marks of a Plot.plot
//   Lop.paracoords(data, {attr, stroke, tip, …})            parallel coordinates (Lop.pcp is the short name)
//   Lop.star(data, {attr, stroke, fill, tip, …})            a star plot (parallel coordinates in a circular layout)
//   Lop.line(data, {x, y, z, brush, tip, …})                a line chart (one line per series; hover, selection and a brush across x)
//   Lop.parasets(data, {attr, layout, tip, …})              parallel sets (categories as bars, ribbons for the combinations)
//   Lop.mosaic(data, {attr, split, fill, tip, …})            a mosaic plot (nested rectangles, as big as the number of rows with that path of categories)
//   Lop.upset(data, {sets | attr, order, tip, …})                 an UpSet plot (the combinations of sets that the rows are in)
//   Lop.linear(data, {sets | attr, fill, order, title, tip, …})  a linear diagram (every row a column, every set a line; the lines run where a row is in the set)
//   Lop.burger(data, {sets | attr, fill, order, tip, …})        a burger chart (the combinations of sets as layered columns, as wide as they are big)
//   Lop.plot({…})                                           like Plot.plot, and adds the plot settings the Lop marks need (no axes, the size of the matrix)
// createLop(Plot, d3) gets the libraries of the notebook (index.html and the exported page hand them over).

// Coordinator(data, {resolve}): the state that Lop charts (and the data table) of one dataset share: which rows are selected and which row is under the pointer.
// A chart tells it what its user did (select, setHover), it tells every other chart that subscribed. Rows are identified by their index in co.data.
// resolve: how the brushes of several charts combine: "intersect" (a row must be in all of them; default), "union" (in any), "single" (the latest replaces the others).
// Tiers of coordination, each can be switched off: highlight (the row under the pointer is shown in every chart; default on), select (brushing / picking rows;
// default on), filter (not built yet). With a tier off the charts do not offer it: no hover reaction, or no brushing and picking.   Coordinator(data, {select: false})
// dye (alias colorBy): one colour for the whole dataset: a column, a function of the row, an array (one value per row), {value, scale} or a CSS colour. Every Lop chart that
// has no fill / stroke of its own uses it (as fill, or as stroke in parallel coordinates and the star plot), with the same colour domain; co.dye gives it to plain Plot charts.
//   Coordinator(penguins, {dye: "species"})
// Other static options, used by every Lop chart that has no setting of its own: labels {column: "name"}, format {column: ".1f" or a function}, tip, attr (the default columns:
// a list for the numeric charts, or {numeric, categorical}), title (a column or a function of the row: the name in tooltips), where (a function of a row: only these rows exist for the charts).
// dyeScale: the options of the colour scale for the dye, as in a Plot color scale, all optional: {domain, range, scheme, legend, …}; a color option of the plot itself wins.
//   Coordinator(penguins, {dye: "species", dyeScale: {range: ["orange", "grey", "green"], legend: true}})
export function Coordinator(data, {resolve = "intersect", highlight = true, select = true, filter = false, dye, colorBy, dyeScale, labels, title, format, tip, attr, where} = {}) {
  if (filter) throw new Error("Coordinator: the tier filter is not built yet (only highlight and select)");
  if (!["intersect", "union", "single"].includes(resolve)) throw new Error(`Coordinator: resolve "${resolve}" is unknown. Use "intersect" (default), "union" or "single".`);
  if (where != null && typeof where !== "function") throw new Error("Coordinator: where is a function of a row, for example where: (d) => d.species !== \"Adelie\"");
  const rows = Array.from(data ?? []).filter(where ?? (() => true)), co = new EventTarget(), clauses = new Map(), subs = new Set(), hasCol = (c) => rows.some((r) => r && typeof r === "object" && c in r);   // clauses: chart -> the Set of rows its brush selects

  // the shared colour: normalised to a column name, a function of the row or a CSS colour, plus the colour domain of a categorical one
  if (colorBy != null && dye != null) throw new Error("Coordinator: give dye or colorBy (the same option), not both");
  let spec = dye ?? colorBy, colour = null, colourDomain = null, colourLiteral = false;
  if (spec != null) {
    if (typeof spec === "object" && !Array.isArray(spec) && !ArrayBuffer.isView(spec) && "value" in spec) { colourLiteral = spec.scale === null; spec = spec.value; }
    if (Array.isArray(spec) || ArrayBuffer.isView(spec)) { const arr = spec, at = new Map(rows.map((r, i) => [r, i])); spec = (r) => arr[at.get(r)]; }
    if (typeof spec === "function") colour = spec;
    else if (typeof spec === "string" && rows.some((r) => r && typeof r === "object" && spec in r)) colour = spec;
    else if (typeof spec === "string" && (typeof CSS === "undefined" || !CSS.supports || CSS.supports("color", spec))) colour = spec;
    else throw new Error(`Coordinator: dye "${spec}" is neither a column of the data nor a CSS colour. Use a column name, a function of the row, an array with one value per row, or a colour.`);
    const get = typeof colour === "function" ? colour : rows.some((r) => r && typeof r === "object" && colour in r) ? (r) => r?.[colour] : null;
    if (get && !colourLiteral) {
      const vals = rows.map((r) => get(r)).filter((v) => v != null && v !== "");
      if (vals.length && vals.every((v) => typeof v === "string" || typeof v === "boolean")) colourDomain = [...new Set(vals)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      colourDomain = colourDomain && colourDomain.length ? colourDomain : null;
    }
  }
  let selection = null, hovered = null;   // Sets of row indices, or null (nothing selected, nothing hovered)
  const tell = (what) => {
    for (const f of [...subs]) { if (f.owner && f.owner.isConnected === false) subs.delete(f); else f(what); }   // a chart that left the page is dropped
    co.dispatchEvent(new CustomEvent("input", {detail: what}));
  };
  const combine = () => {
    for (const src of [...clauses.keys()]) if (src.isConnected === false) clauses.delete(src);   // a chart that left the page (its cell ran again) no longer holds a selection
    const sets = [...clauses.values()];
    if (!sets.length) return null;
    if (resolve === "union") return new Set(sets.flatMap((x) => [...x]));
    return new Set([...sets[0]].filter((i) => sets.every((x) => x.has(i))));
  };
  if (dyeScale != null && (typeof dyeScale !== "object" || Array.isArray(dyeScale))) throw new Error("Coordinator: dyeScale is an object with the options of a colour scale, for example {domain: [...], range: [...], legend: true}");
  const scaleOptions = colour == null || colourLiteral ? (dyeScale ? Object.freeze({...dyeScale}) : undefined) : Object.freeze({...(colourDomain ? {domain: colourDomain} : {}), ...dyeScale});   // the domain (the values, sorted) unless given
  // static options every chart uses unless it has its own: labels (column -> name), format (column -> number format), tip, attr (default columns), title (the name of a row)
  for (const [k, v] of Object.entries({labels, format})) if (v != null && (typeof v !== "object" || Array.isArray(v))) throw new Error(`Coordinator: ${k} is an object with one entry per column, for example ${k}: {body_mass_g: ...}`);
  if (attr != null && !Array.isArray(attr) && !(typeof attr === "object" && (attr.numeric || attr.categorical))) throw new Error("Coordinator: attr is a list of columns, or {numeric: [...], categorical: [...]}");
  if (title != null && typeof title !== "function" && !(typeof title === "string" && rows.some((r) => r && typeof r === "object" && title in r))) throw new Error("Coordinator: title is a column of the data or a function of the row");
  const titleFn = title == null ? undefined : typeof title === "function" ? title : (r) => r?.[title];
  Object.defineProperties(co, {
    isCoordinator: {value: true}, data: {value: rows}, labels: {value: labels ? Object.freeze({...labels}) : undefined}, format: {value: format ? Object.freeze({...format}) : undefined}, tip: {value: tip}, attr: {value: attr}, title: {value: titleFn},   // title: (row) => name, for fill-like use in plain Plot charts: title: co.title
    dyeSpec: {value: colour}, dyeLiteral: {value: colourLiteral}, dyeScale: {value: scaleOptions},   // dyeScale: the colour scale options (domain, range, scheme, legend …) every chart with this dye gets
    // for plain Plot charts: fill: co.dye (a Plot channel {value, label, scale}; a plain colour string for a constant colour)
    dye: {value: colour == null ? undefined : typeof colour === "string" && !hasCol(colour) ? colour : {value: typeof colour === "function" ? (d, i) => colour(rows[i]) : (d, i) => rows[i]?.[colour], ...(typeof colour === "string" ? {label: colour} : {}), scale: colourLiteral ? null : "color"}},
    resolve: {value: resolve}, tiers: {value: Object.freeze({highlight: !!highlight, select: !!select, filter: false})},
    selection: {get: () => selection}, hover: {get: () => hovered},
    selected: {get: () => (selection ? rows.filter((_, i) => selection.has(i)) : [])},   // the selected rows (none: an empty array)
    value: {get: () => co.selected}
  });
  co.select = (source, indices, {replace = false} = {}) => {
    if (!select) return;   // the tier is off   // source: the chart that speaks; indices: the rows its brush selects, or null to take its brush away; replace: the other charts' brushes go (picking single rows)
    if (resolve === "single" || (replace && indices != null)) clauses.clear();
    if (indices == null) clauses.delete(source); else clauses.set(source, new Set(indices));
    selection = combine(); tell("selection");
  };
  co.hasClause = (source) => clauses.has(source);
  co.clear = () => { clauses.clear(); selection = null; tell("selection"); };
  co.setHover = (indices) => { if (!highlight) return; const next = indices == null ? null : new Set(indices); if (!next && !hovered) return; hovered = next; tell("hover"); };
  co.subscribe = (fn, owner) => { fn.owner = owner; subs.add(fn); return () => subs.delete(fn); };
  return co;
}

export function createLop(Plot, d3) {
  // options of a dot that may be a column name, a function or an array: they are read from the original row, not from the point the matrix draws
  const CHANNELS = new Set(["r", "fill", "fillOpacity", "stroke", "strokeOpacity", "strokeWidth", "opacity", "title", "href", "target", "ariaLabel", "symbol", "rotate", "z", "filter"]);
  // the static options of the Coordinator (labels, format, tip, attr, title) for a chart that has none of its own; kind: "numeric" or "categorical" (which default columns it takes)
  const withDefaults = (co, o, kind) => {
    if (!co?.isCoordinator) return o;
    const r = {};
    if (co.labels) r.labels = {...co.labels, ...o.labels};
    if (co.format && kind === "numeric") r.format = {...co.format, ...o.format};
    if (o.tip === undefined && co.tip !== undefined) r.tip = co.tip;
    if (o.attr === undefined && o.sets === undefined) { const a = Array.isArray(co.attr) ? (kind === "numeric" ? co.attr : undefined) : co.attr?.[kind]; if (a) r.attr = a; }
    if (kind === "numeric" && o.title === undefined && co.title) r.title = co.title;
    return Object.keys(r).length ? {...o, ...r} : o;
  };
  // the Coordinator's dye for a chart that has no fill or stroke of its own (ch: the channel of this chart); columnOnly: only a column or a colour; attrOnly: not with sets given as tests
  const withColor = (co, o, ch, {columnOnly = false, attrOnly = false} = {}) => {
    const s = co?.dyeSpec;
    if (s == null || o.fill !== undefined || o.stroke !== undefined || (attrOnly && o.sets !== undefined) || (columnOnly && typeof s === "function")) return o;
    const literal = co.dyeLiteral && !attrOnly && !columnOnly;   // {scale: null}: the values are colours themselves
    return {...o, [ch]: literal ? {value: s, scale: null} : s};
  };
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
  const label = (c) => String(c).replace(/_/g, " ");

  // the settings of two Lop marks / the user: what is written later wins; x and y (scale options) are merged one level deep
  const merge = (base, over) => {
    const out = {...base};
    for (const [k, v] of Object.entries(over ?? {})) out[k] = plain(v) && plain(out[k]) ? {...out[k], ...v} : v;
    return out;
  };
  const collect = (marks, found = []) => {
    for (const m of [marks].flat()) if (Array.isArray(m)) { if (m.plotOptions) found.push(m.plotOptions); collect(m, found); }
    return found;
  };

  // Plot adds an axis for every position scale. The matrix has its own tick labels, so these (0 … n of the internal scale) are taken away again
  // once the plot is built. Lop.plot does not need this, it switches the axes off before.
  // The names of the attributes, outside the cells on all four sides. Drawn here (not with Plot.text) because the line breaks depend on the size of a cell:
  // a name breaks at spaces when it does not fit the width avail (greedy, at most three lines); the line length is estimated at 6.4 px a letter
  const wrapName = (text, avail) => {
    const words = String(text).split(/\s+/), lines = [];
    let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (cur && t.length * 6.4 > avail * 0.92 && lines.length < 2) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur);
    return lines;
  };
  // a name wraps only when it does not fit along its cell (at the top and bottom the width of a cell, at the left and right its height).
  class Names extends Plot.Mark {
    constructor(list, o) { super([0], {}, {}, {}); this.list = list; this.o = {sides: ["top", "bottom", "left", "right"], ...o}; }
    render(index, scales, channels, dimensions, context) {
      const {width: W, height: H, marginTop: mt, marginRight: mr, marginBottom: mb, marginLeft: ml} = dimensions;
      const n = this.list.length, {onlyUpper, onlyLower, sides, onAxes} = this.o;
      const cw = (W - ml - mr) / (onAxes ? n - 1 : n), ch = (H - mt - mb) / n;   // onAxes: the names stand at the axes of parallel coordinates (the first at the left edge, the last at the right edge), not in cells
      const far = 26, near = 8, line = 12, size = 11;
      const doc = context?.document ?? document, NS = "http://www.w3.org/2000/svg";
      const g = doc.createElementNS(NS, "g");
      g.setAttribute("font-weight", "bold"); g.setAttribute("font-size", size); g.setAttribute("fill", "currentColor"); g.setAttribute("fill-opacity", 0.7); g.setAttribute("text-anchor", "middle");
      const wrap = wrapName;
      let tag = 0;
      const put = (str, x, y, rotate) => { const t = doc.createElementNS(NS, "text"); t.setAttribute("data-k", tag); t.setAttribute("transform", `translate(${x},${y})${rotate ? ` rotate(${rotate})` : ""}`); t.textContent = str; g.append(t); };
      this.list.forEach((nameText, k) => {
        tag = k;
        const across = wrap(nameText, cw - (this.o.gap ?? 0)), along = wrap(nameText, ch), x = ml + (onAxes ? k : k + 0.5) * cw, y = H - mb - (k + 0.5) * ch;
        const top = mt - (onlyUpper ? far : near) - 2, bottom = H - mb + (onlyUpper ? near : far) + 10;   // baselines: the last line at the top, the first line at the bottom
        across.forEach((l, t) => { if (sides.includes("top")) put(l, x, top - (across.length - 1 - t) * line, 0); if (sides.includes("bottom")) put(l, x, bottom + t * line, 0); });
        const left = ml - (onlyLower ? near : far + 12), right = W - mr + (onlyLower ? far + 12 : near);   // baselines of the rotated lines
        along.forEach((l, t) => { if (sides.includes("left")) put(l, left - (along.length - 1 - t) * line, y, -90); if (sides.includes("right")) put(l, right + (along.length - 1 - t) * line, y, 90); });
      });
      return g;
    }
  }

  class TakeAxesAway extends Plot.Mark {
    constructor(need, dyn) { super([0], {}, {}, {}); this.need = need; this.dyn = dyn; }   // dyn(width): the room the names need at that width, for a chart whose margins depend on it
    render(index, scales, channels, dimensions, context) {
      const g = (context?.document ?? document).createElementNS("http://www.w3.org/2000/svg", "g"), need = this.dyn && dimensions.width !== 640 ? this.dyn(dimensions.width) : this.need;
      queueMicrotask(() => {
        const svg = g.closest("svg");
        if (!svg) return;
        svg.querySelectorAll('[aria-label^="x-axis"],[aria-label^="y-axis"],[aria-label="x-grid"],[aria-label="y-grid"]').forEach((e) => e.remove());
        // the names of the attributes stand in the margins: if the plot's margins are smaller, the page gets the room around the svg
        svg.style.overflow = "visible";
        const room = (n, have) => Math.max(0, n - (have ?? 0));
        const mt = room(need.marginTop, dimensions.marginTop), mr = room(need.marginRight, dimensions.marginRight), mb = room(need.marginBottom, dimensions.marginBottom), ml = room(need.marginLeft, dimensions.marginLeft);
        // Plot's default width is 640. A plot that has no width of its own fills the space of its cell: the whole drawing is scaled (margins in % of the cell width,
        // so the names in the margins scale with it). Lop.plot lays the plot out again instead.
        if (dimensions.width === 640) {
          const den = (640 + ml + mr) / 100;
          svg.style.margin = `${mt / den}% ${mr / den}% ${mb / den}% ${ml / den}%`;
          svg.style.width = `${640 / den}%`; svg.style.height = "auto"; svg.style.maxWidth = "none";
        } else svg.style.margin = `${mt}px ${mr}px ${mb}px ${ml}px`;
      });
      return g;
    }
  }

  function pearson(a, b) {
    const n = a.length; if (n < 3) return NaN;
    const ma = d3.mean(a), mb = d3.mean(b);
    let sab = 0, saa = 0, sbb = 0;
    for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
    return saa && sbb ? sab / Math.sqrt(saa * sbb) : NaN;
  }

  function splom(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);   // without a coordinator the chart is its own: brushing works in it alone
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "numeric");
    const o0 = o; o = withColor(co, o, "fill"); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {x: _x, y: _y, coordinator: _co, attr, parts = "all", diagonal = "none", grid = true, ticks = 3, size, labels = {}, format = {}, axes = false, channels: userChannels = {}, tip, ...rest} = o;
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    const cols = attr ?? (rows.length ? Object.keys(rows[0]).filter((k) => rows.some((r) => typeof r?.[k] === "number")).slice(0, 6) : []);
    if (!Array.isArray(cols) || cols.length < 2) throw new Error("Lop.splom: attr needs at least two columns, for example attr: [\"flipper_length_mm\", \"body_mass_g\"]");
    for (const c of cols) if (!has(c)) throw new Error(`Lop.splom: the data has no column "${c}".`);
    const n = cols.length;

    // parts: which parts of the matrix are drawn
    const names = [parts].flat().flatMap((p) => (p === "all" ? ["lower", "upper", "diagonal"] : [p]));
    for (const p of names) if (!["lower", "upper", "diagonal", "corr"].includes(p)) throw new Error(`Lop.splom: parts "${p}" is unknown. Use "all", "lower", "upper", "diagonal" and "corr" (single or in an array).`);
    const hasLower = names.includes("lower"), hasUpper = names.includes("upper"), hasDiag = names.includes("diagonal"), hasCorr = names.includes("corr");
    if (hasUpper && hasCorr) throw new Error('Lop.splom: parts can have "upper" (dots) or "corr" (correlations) for the upper half, not both.');
    if (!["none", "dot", "hist", "density"].includes(diagonal)) throw new Error(`Lop.splom: diagonal "${diagonal}" is unknown. Use "none", "dot", "hist" or "density".`);
    // the tick labels are at the bottom and the left; only the upper half (top left of the diagonal): at the top; only the lower half: at the right
    const onlyUpper = (hasUpper || hasCorr) && !hasLower, onlyLower = hasLower && !hasUpper && !hasCorr;
    const cellOn = (i, j) => (i === j ? hasDiag : i < j ? hasUpper || hasCorr : hasLower);   // column i, row j (row 0 at the bottom, like column 0 at the left): the diagonal runs from the bottom left to the top right

    // every column rescaled to 0…1 inside its cell (with a little space around)
    const val = cols.map((c) => rows.map((r) => { const v = r?.[c]; return v == null || v === "" ? NaN : +v; }));
    const ext = val.map((v, k) => { const e = d3.extent(v.filter(Number.isFinite)); if (e[0] === undefined) throw new Error(`Lop.splom: column "${cols[k]}" has no numbers.`); return e; });
    const pad = 0.08;
    const u = (k, v) => pad + (1 - 2 * pad) * (ext[k][1] === ext[k][0] ? 0.5 : (v - ext[k][0]) / (ext[k][1] - ext[k][0]));
    const tk = cols.map((_, k) => d3.ticks(ext[k][0], ext[k][1], ticks));
    const fmt = cols.map((c, k) => (format[c] != null ? (typeof format[c] === "function" ? format[c] : d3.format(format[c])) : d3.tickFormat(ext[k][0], ext[k][1], ticks)));
    const name = (c) => labels[c] ?? label(c);

    // the points: one per row of the data and cell, with the position in the unit square of the cell
    const pts = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!(i === j ? hasDiag && diagonal === "dot" : i < j ? hasUpper : hasLower)) continue;
      for (let k = 0; k < rows.length; k++) {
        const a = val[i][k], b = val[j][k];
        if (Number.isFinite(a) && Number.isFinite(b)) pts.push({k, x: i + u(i, a), y: j + u(j, b)});
      }
    }

    // fill, stroke, r, title, … : as in Plot.dot; a column name, a function(row, index) or an array is read from the row of the data
    const wrap = (v) => {
      if (typeof v === "function") return (p) => v(rows[p.k], p.k);
      if (Array.isArray(v) || ArrayBuffer.isView(v)) return (p) => v[p.k];
      if (typeof v === "string" && has(v)) return (p) => rows[p.k][v];
      if (plain(v) && "value" in v) return {...v, value: wrap(v.value)};
      return v;
    };
    const dot = {r: 2.5};
    for (const [k, v] of Object.entries(rest)) dot[k] = CHANNELS.has(k) ? wrap(v) : v;
    if (dot.fill === undefined && dot.stroke === undefined) dot.fill = "currentColor";
    if (dot.fill !== undefined && dot.fillOpacity === undefined) dot.fillOpacity = 0.7;
    const channels = {};
    for (const [k, v] of Object.entries(userChannels)) channels[k] = wrap(v);
    if (tip) {   // the tooltip shows the real values of the row (all attributes), not the rescaled x and y
      for (const c of cols) channels[c] = (p) => rows[p.k][c];
      const t = plain(tip) ? tip : {}, hide = {x: false, y: false};
      for (const c of cols) if (format[c] != null) hide[c] = format[c];
      for (const k of ["fill", "stroke", "r", "fillOpacity", "opacity"]) if (typeof rest[k] === "string" && has(rest[k])) { channels[rest[k]] = wrap(rest[k]); hide[k] = false; }   // named after the column ("species"), not "fill"
      dot.tip = {...t, format: {...hide, ...t.format}};
    }
    if (Object.keys(channels).length) dot.channels = channels;

    const marks = [];
    const L = (anchor) => ({fill: "currentColor", ...anchor});
    // the cells: a frame for each, and an invisible rectangle around everything, so that the scales run from 0 to n whatever is shown
    marks.push(Plot.rect([{x1: 0, x2: n, y1: 0, y2: n}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    const frames = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (cellOn(i, j)) frames.push({x1: i, x2: i + 1, y1: j, y2: j + 1});
    marks.push(Plot.rect(frames, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "currentColor", strokeOpacity: 0.3}));

    if (grid) {
      const vx = [], hy = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        if (!cellOn(i, j) || (i === j && diagonal === "none")) continue;
        for (const t of tk[i]) vx.push({x: i + u(i, t), y1: j, y2: j + 1});
        if (i !== j || diagonal === "dot") for (const t of tk[j]) hy.push({y: j + u(j, t), x1: i, x2: i + 1});
      }
      const g = {stroke: "currentColor", strokeOpacity: 0.1};
      marks.push(Plot.ruleX(vx, {x: "x", y1: "y1", y2: "y2", ...g}), Plot.ruleY(hy, {y: "y", x1: "x1", x2: "x2", ...g}));
    }

    // the diagonal
    const fillCol = typeof rest.fill === "string" && has(rest.fill) ? rest.fill : null;
    const diagCells = d3.range(n);
    if (hasDiag && (diagonal === "hist" || diagonal === "density")) {
      const groups = fillCol ? [...new Set(rows.map((r) => r[fillCol]))].filter((g) => g != null) : [null];
      const members = (g, k) => d3.range(rows.length).filter((r) => Number.isFinite(val[k][r]) && (g === null || rows[r][fillCol] === g));
      const hist = [], dens = [];
      for (const k of diagCells) {
        const base = k + pad, H = 1 - 2 * pad;
        if (diagonal === "hist") {
          const bins = d3.bin().domain(ext[k]).thresholds(10).value((r) => val[k][r])(d3.range(rows.length).filter((r) => Number.isFinite(val[k][r])));
          const top = d3.max(bins, (b) => b.length) || 1;
          for (const b of bins) {
            let y = base;
            for (const g of groups) {
              const c = b.filter((r) => g === null || rows[r][fillCol] === g).length, h = (H * 0.9 * c) / top;
              if (c) hist.push({x1: k + u(k, b.x0), x2: k + u(k, Math.min(b.x1, ext[k][1])), y1: y, y2: y + h, g});
              y += h;
            }
          }
        } else {
          const xs = d3.range(41).map((s) => ext[k][0] + ((ext[k][1] - ext[k][0]) * s) / 40);
          const curves = groups.map((g) => {
            const v = members(g, k).map((r) => val[k][r]);
            const sd = v.length > 1 ? d3.deviation(v) : 0, bw = Math.max(1.06 * sd * Math.pow(v.length, -0.2), (ext[k][1] - ext[k][0]) / 60) || 1;
            return {g, y: v.length < 2 ? null : xs.map((x) => d3.sum(v, (a) => Math.exp(-0.5 * ((x - a) / bw) ** 2)) / (v.length * bw * Math.sqrt(2 * Math.PI)))};
          }).filter((c) => c.y);
          const top = d3.max(curves, (c) => d3.max(c.y)) || 1;
          for (const c of curves) xs.forEach((x, s) => dens.push({x: k + u(k, x), y1: base, y2: base + (H * 0.9 * c.y[s]) / top, g: c.g ?? "all", z: k + "|" + (c.g ?? "all")}));
        }
      }
      if (hist.length) marks.push(Plot.rect(hist, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: fillCol ? "g" : "currentColor", fillOpacity: fillCol ? 0.75 : 0.3, inset: 0.3}));
      if (dens.length) marks.push(Plot.areaY(dens, {x: "x", y1: "y1", y2: "y2", z: "z", fill: fillCol ? "g" : "currentColor", fillOpacity: fillCol ? 0.45 : 0.25, stroke: fillCol ? "g" : "currentColor", strokeOpacity: 0.8}));
    }
    // the names of the attributes stand outside, on all four sides (the tick labels are on the bottom and the left, or the top and the right)
    marks.push(new Names(cols.map(name), {onlyUpper, onlyLower}));

    // correlations in the upper half
    if (hasCorr) {
      const cs = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < j; i++) {
        const ok = d3.range(rows.length).filter((k) => Number.isFinite(val[i][k]) && Number.isFinite(val[j][k]));
        const r = pearson(ok.map((k) => val[i][k]), ok.map((k) => val[j][k]));
        cs.push({x: i + 0.5, y: j + 0.5, t: Number.isFinite(r) ? "r = " + r.toFixed(2).replace("-", "−") : "r = –", a: Number.isFinite(r) ? 0.4 + 0.6 * Math.abs(r) : 0.4});
      }
      marks.push(Plot.text(cs, {x: "x", y: "y", text: "t", fillOpacity: "a", fontSize: 13, ...L({})}));
    }

    // the dots
    if (pts.length) marks.push(Plot.dot(pts, {x: "x", y: "y", ...dot}));

    // tick labels: at the bottom and at the left of the matrix (at the top and at the right when only the upper half is shown)
    const lab = {fontSize: 9, fillOpacity: 0.7, ...L({})};
    const lx = [], ly = [];
    for (let k = 0; k < n; k++) for (const t of tk[k]) {
      lx.push({x: k + u(k, t), y: onlyUpper ? n : 0, t: fmt[k](t)});
      ly.push({y: k + u(k, t), x: onlyLower ? n : 0, t: fmt[k](t)});
    }
    marks.push(Plot.text(lx, {x: "x", y: "y", text: "t", dy: onlyUpper ? -4 : 4, lineAnchor: onlyUpper ? "bottom" : "top", ...lab}));
    marks.push(Plot.text(ly, {x: "x", y: "y", text: "t", dx: onlyLower ? 4 : -4, textAnchor: onlyLower ? "start" : "end", ...lab}));


    const cell = size ?? Math.max(80, Math.min(150, Math.floor(600 / n)));
    const m = {marginTop: onlyUpper ? 46 : 24, marginRight: onlyLower ? 72 : 24, marginBottom: onlyUpper ? 24 : 46, marginLeft: onlyLower ? 24 : 72};
    if (!axes) marks.push(new TakeAxesAway(m));

    // what the plot needs: no axes of its own, the scales from 0 to n, and a size that fits the number of cells
    marks.margins = m; marks.aspect = 1; marks.fixedAspect = true;   // square: a height of your own can only make it smaller
    marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    // Brushing: drag a rectangle in a cell (drag inside it to move it, a click takes it away). The rows inside are selected, in all cells and in every chart of the coordinator:
    // selected dots stay as they are, the others fade; the row(s) under the pointer are drawn big.
    marks.interact = (svg, st, {source}) => {
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - m.marginLeft - m.marginRight, ih = H - m.marginTop - m.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      svg.append(layer);
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const gx = (px) => ((px - m.marginLeft) / iw) * n, gy = (py) => ((H - m.marginBottom - py) / ih) * n;   // pixels to the internal units (0…n)
      const pxOf = (x) => m.marginLeft + (x / n) * iw, pyOf = (y) => H - m.marginBottom - (y / n) * ih;
      const back = (k, t) => ext[k][0] + ((t - pad) / (1 - 2 * pad)) * (ext[k][1] - ext[k][0]);   // from a place in a cell (0…1) to the value
      const clamp01 = (t) => Math.min(1 - pad / 2, Math.max(pad / 2, t));
      const hasDots = (i, j) => (i === j ? hasDiag && diagonal === "dot" : i < j ? hasUpper : hasLower);
      const tipOff = document.createElementNS(NS, "style"); tipOff.textContent = 'svg[data-brushing] g[aria-label="tip"] { display: none }'; layer.append(tipOff);
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("fill", "currentColor"); rect.setAttribute("fill-opacity", 0.12); rect.setAttribute("stroke", "currentColor"); rect.setAttribute("stroke-opacity", 0.7); rect.style.display = "none";
      layer.append(rect);
      const drawBrush = () => {
        const b = st.brush; rect.style.display = b ? "" : "none";
        if (!b) return;
        const x0 = b.i + u(b.i, b.x[0]), x1 = b.i + u(b.i, b.x[1]), y0 = b.j + u(b.j, b.y[0]), y1 = b.j + u(b.j, b.y[1]);
        rect.setAttribute("x", pxOf(x0)); rect.setAttribute("width", Math.max(1, pxOf(x1) - pxOf(x0))); rect.setAttribute("y", pyOf(y1)); rect.setAttribute("height", Math.max(1, pyOf(y0) - pyOf(y1)));
      };
      const commit = () => {
        const b = st.brush;
        if (!b) return co.select(source, null);
        const picked = [];
        for (let k = 0; k < rows.length; k++) { const a = val[b.i][k], c = val[b.j][k]; if (a >= b.x[0] && a <= b.x[1] && c >= b.y[0] && c <= b.y[1]) picked.push(k); }
        co.select(source, picked);
      };
      svg.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !co.tiers.select) return;   // (a tooltip under the pointer does not stop it: the cell decides)
        const p = toSvg(e), X = gx(p.x), Y = gy(p.y), i = Math.floor(X), j = Math.floor(Y);
        if (i < 0 || j < 0 || i >= n || j >= n || !hasDots(i, j)) return;
        e.preventDefault(); e.stopImmediatePropagation();   // Plot's own handlers (tooltip, pinning it) do not see this press
        svg.setAttribute("data-brushing", "");   // no tooltip while a rectangle is drawn
        const b0 = st.brush, inside = b0 && b0.i === i && b0.j === j && (() => { const bx = [b0.i + u(i, b0.x[0]), b0.i + u(i, b0.x[1])], by = [b0.j + u(j, b0.y[0]), b0.j + u(j, b0.y[1])]; return X >= bx[0] && X <= bx[1] && Y >= by[0] && Y <= by[1]; })();
        const start = {X, Y}, was = b0 && {x: b0.x.slice(), y: b0.y.slice()};
        let moved = false;
        const move = (ev) => {
          ev.stopImmediatePropagation();   // nor the moves: the tooltip stays out of the way
          const q = toSvg(ev), X2 = gx(q.x), Y2 = gy(q.y);
          if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 3) moved = true;
          const cx = Math.min(1 - pad / 2, Math.max(pad / 2, X2 - i)), cy = Math.min(1 - pad / 2, Math.max(pad / 2, Y2 - j));
          if (inside) {
            const dx = (X2 - start.X) / (1 - 2 * pad) * (ext[i][1] - ext[i][0]), dy = (Y2 - start.Y) / (1 - 2 * pad) * (ext[j][1] - ext[j][0]);
            const sx = Math.min(ext[i][1] - was.x[1], Math.max(ext[i][0] - was.x[0], dx)), sy = Math.min(ext[j][1] - was.y[1], Math.max(ext[j][0] - was.y[0], dy));
            st.brush = {i, j, x: [was.x[0] + sx, was.x[1] + sx], y: [was.y[0] + sy, was.y[1] + sy]};
          } else {
            const a = back(i, clamp01(start.X - i)), a2 = back(i, cx), c = back(j, clamp01(start.Y - j)), c2 = back(j, cy);
            st.brush = {i, j, x: [Math.min(a, a2), Math.max(a, a2)], y: [Math.min(c, c2), Math.max(c, c2)]};
          }
          drawBrush(); commit();
        };
        const up = () => {
          window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
          svg.removeAttribute("data-brushing");
          if (!moved) { st.brush = null; drawBrush(); commit(); }   // a click: the brush goes away
        };
        window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
      }, true);   // capture: before the handlers of Plot's tooltip on the same chart
      // the dots (in the order Plot draws them: by size, biggest first, when r is a channel)
      const dotG = svg.querySelector('g[aria-label="dot"]');
      let circles = dotG ? [...dotG.querySelectorAll("circle")] : [];
      let order = pts.map((_, q) => q);
      if (typeof dot.r === "function") { const rv = pts.map((p) => dot.r(p)); order = order.sort((a, b) => d3.descending(rv[a], rv[b])); }
      if (circles.length !== pts.length) circles = [];
      const rowOfCircle = new Map(circles.map((c, q) => [c, pts[order[q]].k])), base = new Map(circles.map((c) => [c, c.getAttribute("r")]));
      if (dotG) {
        dotG.addEventListener("pointerover", (e) => { if (svg.hasAttribute("data-brushing")) return; const r = rowOfCircle.get(e.target); if (r !== undefined) co.setHover([r]); });
        dotG.addEventListener("pointerout", (e) => { if (!svg.hasAttribute("data-brushing") && rowOfCircle.has(e.target)) co.setHover(null); });
      }
      const restyle = () => {
        if (st.brush && !co.hasClause(source)) { st.brush = null; drawBrush(); }   // another chart took the selection over, or it was cleared
        const sel = co.selection, hov = co.hover;
        circles.forEach((c) => {
          const r = rowOfCircle.get(c);
          if (!sel && !hov) { c.style.removeProperty("opacity"); c.style.removeProperty("stroke"); c.style.removeProperty("stroke-width"); c.setAttribute("r", base.get(c)); return; }
          const on = hov?.has(r), inSel = sel?.has(r);
          if (on || (sel && inSel)) c.style.opacity = 1; else if (sel) c.style.opacity = 0.06; else c.style.removeProperty("opacity");   // a hover alone leaves the others as they are
          if (on) { c.style.stroke = "currentColor"; c.style.strokeWidth = 1.5; c.setAttribute("r", base.get(c) * 1.8); }
          else { c.style.removeProperty("stroke"); c.style.removeProperty("stroke-width"); c.setAttribute("r", base.get(c)); }
        });
      };
      drawBrush();
      return {restyle};
    };    marks.plotOptions = {x: {axis: null, domain: [0, n]}, y: {axis: null, domain: [0, n]}, width: cell * n + m.marginLeft + m.marginRight, height: cell * n + m.marginTop + m.marginBottom, ...m};
    return marks;
  }

  // Lop.paracoords(data, {attr, stroke, tip, …}): parallel coordinates, one line per row across one axis per attribute. Like Lop.splom: Plot marks in an
  // internal coordinate system (the axes at x = 0, 1, 2, …, every attribute rescaled to 0…1), so the colour scale, legend, tooltip and the line options of Plot work.
  function paracoords(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);   // without a coordinator the chart is its own: brushing works in it alone
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "numeric");
    const o0 = o; o = withColor(co, o, "stroke"); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {x: _x, y: _y, coordinator: _co, attr, ticks = 5, size, labels = {}, format = {}, axes = false, aspect = 0.5, reorder = true, channels: userChannels = {}, tip, ...rest} = o;
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    const cols = attr ?? (rows.length ? Object.keys(rows[0]).filter((k) => rows.some((r) => typeof r?.[k] === "number")).slice(0, 6) : []);
    if (!Array.isArray(cols) || cols.length < 2) throw new Error("Lop.paracoords: attr needs at least two columns, for example attr: [\"flipper_length_mm\", \"body_mass_g\"]");
    for (const c of cols) if (!has(c)) throw new Error(`Lop.paracoords: the data has no column "${c}".`);
    const n = cols.length;
    const val = cols.map((c) => rows.map((r) => { const v = r?.[c]; return v == null || v === "" ? NaN : +v; }));
    const ext = val.map((v, k) => { const e = d3.extent(v.filter(Number.isFinite)); if (e[0] === undefined) throw new Error(`Lop.paracoords: column "${cols[k]}" has no numbers.`); return e; });
    const pad = 0.05;
    const u = (k, v) => pad + (1 - 2 * pad) * (ext[k][1] === ext[k][0] ? 0.5 : (v - ext[k][0]) / (ext[k][1] - ext[k][0]));
    const tk = cols.map((_, k) => d3.ticks(ext[k][0], ext[k][1], ticks));
    const fmt = cols.map((c, k) => (format[c] != null ? (typeof format[c] === "function" ? format[c] : d3.format(format[c])) : d3.tickFormat(ext[k][0], ext[k][1], ticks)));
    const name = (c) => labels[c] ?? label(c);

    // a row with a missing value in one of the attributes is left out
    const pts = [], kept = [];   // kept: the rows that are drawn, in the order of their lines
    for (let k = 0; k < rows.length; k++) if (cols.every((_, i) => Number.isFinite(val[i][k]))) { kept.push(k); cols.forEach((_, i) => pts.push({k, x: i, y: u(i, val[i][k])})); }

    const wrap = (v) => {
      if (typeof v === "function") return (p) => v(rows[p.k], p.k);
      if (Array.isArray(v) || ArrayBuffer.isView(v)) return (p) => v[p.k];
      if (typeof v === "string" && has(v)) return (p) => rows[p.k][v];
      if (plain(v) && "value" in v) return {...v, value: wrap(v.value)};
      return v;
    };
    const lineOpts = {strokeOpacity: 0.5, strokeWidth: 1.2};
    if (rest.fill !== undefined && rest.stroke === undefined) rest.stroke = rest.fill;   // "fill" colours the lines as well, like in Lop.splom
    delete rest.fill;
    for (const [k, v] of Object.entries(rest)) lineOpts[k] = CHANNELS.has(k) ? wrap(v) : v;
    if (lineOpts.stroke === undefined) lineOpts.stroke = "currentColor";
    const channels = {};
    for (const [k, v] of Object.entries(userChannels)) channels[k] = wrap(v);
    if (tip) {
      for (const c of cols) channels[c] = (p) => rows[p.k][c];
      const hide = {x: false, y: false, z: false};
      for (const c of cols) if (format[c] != null) hide[c] = format[c];
      for (const k of ["stroke", "strokeOpacity", "opacity"]) if (typeof rest[k] === "string" && has(rest[k])) { channels[rest[k]] = wrap(rest[k]); hide[k] = false; }
      const t = plain(tip) ? tip : {};
      lineOpts.tip = {...t, format: {...hide, ...t.format}};
    }
    if (Object.keys(channels).length) lineOpts.channels = channels;

    const marks = [];
    marks.push(Plot.rect([{x1: 0, x2: n - 1, y1: 0, y2: 1}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    const tickData = [];
    cols.forEach((_, i) => tk[i].forEach((t) => tickData.push({x: i, x1: i - 0.01 * (n - 1), y: u(i, t), t: fmt[i](t)})));
    marks.push(Plot.ruleX(cols.map((_, i) => ({x: i})), {x: "x", y1: pad / 2, y2: 1 - pad / 2, stroke: "currentColor", strokeOpacity: 0.6}));
    marks.push(Plot.ruleY(tickData, {y: "y", x1: "x1", x2: "x", stroke: "currentColor", strokeOpacity: 0.6}));
    if (pts.length) marks.push(Plot.line(pts, {x: "x", y: "y", z: "k", ...lineOpts}));
    marks.push(Plot.text(tickData, {x: "x", y: "y", text: "t", dx: -5, textAnchor: "end", fontSize: 9, fillOpacity: 0.7, fill: "currentColor"}));
    marks.push(new Names(cols.map(name), {sides: ["top"], onAxes: true, gap: reorder ? 24 : 8}));   // gap: room between two names (the arrows of reordering)

    const cell = size ?? Math.max(90, Math.min(160, Math.floor(600 / n)));
    const half = (t) => Math.min(t.length * 6.4, 110) / 2 + 6;   // the first and the last name are centred on their axis and reach beyond it
    const m = {marginTop: 44, marginRight: Math.max(44, half(name(cols[n - 1])) + (reorder ? 14 : 0)), marginBottom: 20, marginLeft: Math.max(48, half(name(cols[0])) + (reorder ? 14 : 0))};   // only room for the names and the tick labels, the axes use the rest of the width
    if (!axes) marks.push(new TakeAxesAway(m, (w) => marks.marginsFor(w)));
    // the room the names need depends on how they wrap, and that on the width: the margins are worked out again for every width (the first and the last name stand half over their axis; the arrows are on the inner side)
    marks.marginsFor = (W) => {
      let ml = m.marginLeft, mr = m.marginRight, lines = 1;
      for (let pass = 0; pass < 2; pass++) {
        const cw = (W - ml - mr) / (n - 1), wr = cols.map((c) => wrapName(name(c), cw - (reorder ? 24 : 8))), wide = (L) => Math.max(...L.map((t) => t.length)) * 6.4;
        ml = Math.max(24, wide(wr[0]) / 2 + 8); mr = Math.max(24, wide(wr[n - 1]) / 2 + 8); lines = Math.max(...wr.map((L) => L.length));
      }
      return {marginTop: 28 + 12 * (lines - 1) + 6, marginRight: mr, marginBottom: m.marginBottom, marginLeft: ml};
    };
    marks.margins = m; marks.aspect = aspect;
    if (reorder) { marks.rebuild = (a) => paracoords(data, {...o0, attr: a, coordinator: co}); marks.attr = cols; marks.direction = "right"; }
    marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    marks.interact = (svg, st, {source, margins}) => {   // brushing along the axes (a range on an axis; several axes: a row must be in all) and the look of selection and hover
      const mg = margins ?? m;   // the margins of this drawing
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - mg.marginLeft - mg.marginRight, ih = H - mg.marginTop - mg.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      const X = (i) => mg.marginLeft + (i / (n - 1)) * iw, Y = (t) => H - mg.marginBottom - t * ih;   // the internal coordinates (axis i, 0…1) to pixels
      const pyOf = (i, v) => Y(u(i, v)), valAt = (i, py) => ext[i][0] + ((((H - mg.marginBottom - py) / ih) - pad) / (1 - 2 * pad)) * (ext[i][1] - ext[i][0]);
      const clamp = (i, v) => Math.min(ext[i][1], Math.max(ext[i][0], v));
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      svg.append(layer);
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const bands = [], hits = [];
      const bandOf = (i) => {
        const b = st.brushes.get(cols[i]); bands[i].style.display = b ? "" : "none";
        if (b) { bands[i].setAttribute("y", pyOf(i, b[1])); bands[i].setAttribute("height", Math.max(1, pyOf(i, b[0]) - pyOf(i, b[1]))); }
      };
      const commit = () => {
        if (!st.brushes.size) return co.select(source, null);
        const picked = [];
        for (let k = 0; k < rows.length; k++) if ([...st.brushes].every(([c, [lo, hi]]) => { const v = val[cols.indexOf(c)]?.[k]; return v >= lo && v <= hi; })) picked.push(k);
        co.select(source, picked);
      };
      cols.forEach((_, i) => {
        const band = document.createElementNS(NS, "rect"), hit = document.createElementNS(NS, "rect");
        band.setAttribute("x", X(i) - 5); band.setAttribute("width", 10); band.setAttribute("rx", 2); band.setAttribute("fill", "currentColor"); band.setAttribute("fill-opacity", 0.18);
        band.setAttribute("stroke", "currentColor"); band.setAttribute("stroke-opacity", 0.7); band.style.pointerEvents = "none"; band.style.display = "none";
        hit.setAttribute("x", X(i) - 12); hit.setAttribute("width", 24); hit.setAttribute("y", Y(1 - pad / 2)); hit.setAttribute("height", Y(pad / 2) - Y(1 - pad / 2));
        hit.setAttribute("fill", "transparent"); hit.style.cursor = "crosshair"; hit.style.touchAction = "none";
        layer.append(hit, band); bands.push(band); hits.push(hit); bandOf(i);
        const zone = (py) => {   // where on an existing brush the pointer is
          const b = st.brushes.get(cols[i]); if (!b) return "new";
          const top = pyOf(i, b[1]), bottom = pyOf(i, b[0]);
          if (py < top - 4 || py > bottom + 4) return "new";
          return Math.abs(py - top) <= 5 ? "top" : Math.abs(py - bottom) <= 5 ? "bottom" : "move";
        };
        hit.addEventListener("pointermove", (e) => { hit.style.cursor = {new: "crosshair", top: "ns-resize", bottom: "ns-resize", move: "grab"}[zone(toSvg(e).y)]; });
        hit.addEventListener("pointerdown", (e) => {
          if (!co.tiers.select) return;
          e.preventDefault();
          const col = cols[i], start = toSvg(e).y, mode = zone(start), was = st.brushes.get(col)?.slice();
          let moved = false;
          const move = (ev) => {
            const p = toSvg(ev).y; if (Math.abs(p - start) > 2) moved = true;
            const v = clamp(i, valAt(i, p));
            if (mode === "new") { const a = clamp(i, valAt(i, start)); st.brushes.set(col, [Math.min(a, v), Math.max(a, v)]); }
            else if (mode === "top") st.brushes.set(col, [Math.min(v, was[0]), Math.max(v, was[0])]);
            else if (mode === "bottom") st.brushes.set(col, [Math.min(v, was[1]), Math.max(v, was[1])]);
            else { const d = Math.min(ext[i][1] - was[1], Math.max(ext[i][0] - was[0], valAt(i, p) - valAt(i, start))); st.brushes.set(col, [was[0] + d, was[1] + d]); }
            bandOf(i); commit();
          };
          const up = () => {
            window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
            const b = st.brushes.get(col);
            if ((mode === "new" && !moved) || (b && Math.abs(pyOf(i, b[0]) - pyOf(i, b[1])) < 3)) { st.brushes.delete(col); bandOf(i); commit(); }   // a click, or a sliver: the brush goes away
          };
          window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
        });
      });
      // the lines: selected rows keep their colour, the others fade; the row under the pointer (in any chart) is drawn strong
      const paths = [...svg.querySelectorAll('g[aria-label="line"] path')];
      const lines = paths.length === kept.length ? paths : [];
      lines.forEach((p, j) => { p.addEventListener("pointerenter", () => co.setHover([kept[j]])); p.addEventListener("pointerleave", () => co.setHover(null)); });
      const restyle = () => {
        if (st.brushes.size && !co.hasClause(source)) { st.brushes.clear(); cols.forEach((_, i) => bandOf(i)); }   // another chart took the selection over (resolve: "single") or it was cleared
        const sel = co.selection, hov = co.hover;
        lines.forEach((p, j) => {
          const r = kept[j];
          if (!sel && !hov) { p.style.removeProperty("stroke-opacity"); p.style.removeProperty("stroke-width"); return; }
          const on = hov?.has(r), inSel = sel?.has(r);
          if (on) p.style.strokeOpacity = 1; else if (sel) p.style.strokeOpacity = inSel ? 0.8 : 0.06; else p.style.removeProperty("stroke-opacity");   // a hover alone leaves the others as they are
          if (on) p.style.strokeWidth = 3; else if (sel && inSel) p.style.strokeWidth = 1.6; else p.style.removeProperty("stroke-width");
        });
      };
      return {restyle};
    };
    const w = cell * n;
    marks.plotOptions = {x: {axis: null, domain: [0, n - 1]}, y: {axis: null, domain: [0, 1]}, width: w + m.marginLeft + m.marginRight, height: w * aspect + m.marginTop + m.marginBottom, ...m};
    return marks;
  }

  // Lop.star(data, {attr, stroke, fill, tip, …}): a star plot (radar chart), parallel coordinates in a circular layout. The axes of the attributes start at the centre
  // and point outwards like the spokes of a wheel (the first one up, then clockwise), every row is one closed polygon through its values. Everything else is as in
  // Lop.paracoords: the same options (attr, stroke, ticks, labels, tip, channels), brushing along an axis (drag on a spoke), selection and hover through a Coordinator.
  // stroke colours the outlines; fill colours the polygons as well (fillOpacity, default 0.15) and also becomes their stroke unless a stroke is given.
  // size: the width of the circle in pixels. No reordering by dragging the names (yet).
  function star(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "numeric");
    const o0 = o; o = withColor(co, o, "stroke"); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {x: _x, y: _y, coordinator: _co, attr, ticks = 3, size = 420, labels = {}, format = {}, axes = false, channels: userChannels = {}, tip, rings = 2, ...rest} = o;
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    const cols = attr ?? (rows.length ? Object.keys(rows[0]).filter((k) => rows.some((r) => typeof r?.[k] === "number")).slice(0, 6) : []);
    if (!Array.isArray(cols) || cols.length < 3) throw new Error("Lop.star: attr needs at least three columns, for example attr: [\"flipper_length_mm\", \"body_mass_g\", \"culmen_length_mm\"]");
    for (const c of cols) if (!has(c)) throw new Error(`Lop.star: the data has no column "${c}".`);
    const n = cols.length;
    const val = cols.map((c) => rows.map((r) => { const v = r?.[c]; return v == null || v === "" ? NaN : +v; }));
    const ext = val.map((v, k) => { const e = d3.extent(v.filter(Number.isFinite)); if (e[0] === undefined) throw new Error(`Lop.star: column "${cols[k]}" has no numbers.`); return e; });
    const pad = 0.06;   // the smallest value is a little away from the centre, the largest a little inside the end of its spoke
    const u = (k, v) => pad + (1 - 2 * pad) * (ext[k][1] === ext[k][0] ? 0.5 : (v - ext[k][0]) / (ext[k][1] - ext[k][0]));
    const ang = cols.map((_, i) => Math.PI / 2 - (2 * Math.PI * i) / n), cs = ang.map(Math.cos), sn = ang.map(Math.sin);
    const tk = cols.map((_, k) => d3.ticks(ext[k][0], ext[k][1], ticks));
    const fmt = cols.map((c, k) => (format[c] != null ? (typeof format[c] === "function" ? format[c] : d3.format(format[c])) : d3.tickFormat(ext[k][0], ext[k][1], ticks)));
    const name = (c) => labels[c] ?? label(c);

    const pts = [], kept = [];   // a row with a missing value is left out
    for (let k = 0; k < rows.length; k++) if (cols.every((_, i) => Number.isFinite(val[i][k]))) { kept.push(k); cols.forEach((_, i) => { const r = u(i, val[i][k]); pts.push({k, x: r * cs[i], y: r * sn[i]}); }); }

    const wrap = (v) => {
      if (typeof v === "function") return (p) => v(rows[p.k], p.k);
      if (Array.isArray(v) || ArrayBuffer.isView(v)) return (p) => v[p.k];
      if (typeof v === "string" && has(v)) return (p) => rows[p.k][v];
      if (plain(v) && "value" in v) return {...v, value: wrap(v.value)};
      return v;
    };
    const lineOpts = {strokeOpacity: 0.55, strokeWidth: 1.2, curve: "linear-closed", fill: "none"};
    const filled = rest.fill !== undefined && rest.fill !== "none";
    if (filled && rest.stroke === undefined) rest.stroke = rest.fill;
    if (filled && rest.fillOpacity === undefined) rest.fillOpacity = 0.15;
    for (const [k, v] of Object.entries(rest)) lineOpts[k] = CHANNELS.has(k) ? wrap(v) : v;
    if (lineOpts.stroke === undefined) lineOpts.stroke = "currentColor";
    const channels = {};
    for (const [k, v] of Object.entries(userChannels)) channels[k] = wrap(v);
    if (tip) {
      for (const c of cols) channels[c] = (p) => rows[p.k][c];
      const hide = {x: false, y: false, z: false};
      for (const c of cols) if (format[c] != null) hide[c] = format[c];
      for (const k of ["stroke", "fill", "strokeOpacity", "opacity"]) if (typeof rest[k] === "string" && has(rest[k])) { channels[rest[k]] = wrap(rest[k]); hide[k] = false; }
      const t = plain(tip) ? tip : {};
      lineOpts.tip = {...t, format: {...hide, ...t.format}};
    }
    if (Object.keys(channels).length) lineOpts.channels = channels;

    // texts: Plot cannot align every text on its own, so they are grouped by alignment
    const texts = (list, align, base) => {
      const groups = new Map();
      for (const d of list) { const a = align(d), key = JSON.stringify(a); if (!groups.has(key)) groups.set(key, {a, items: []}); groups.get(key).items.push(d); }
      return [...groups.values()].map(({a, items}) => Plot.text(items, {x: "x", y: "y", text: "t", fill: "currentColor", ...base, ...a}));
    };
    const marks = [];
    marks.push(Plot.rect([{x1: -1, x2: 1, y1: -1, y2: 1}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));   // fixes the extent: the circle of radius 1
    const spokes = cols.map((_, i) => ({x1: 0, y1: 0, x2: cs[i], y2: sn[i]}));
    marks.push(Plot.link(spokes, {x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: "currentColor", strokeOpacity: 0.5}));
    const ringLinks = [];
    for (let q = 1; q <= rings; q++) { const r = q / rings; cols.forEach((_, i) => { const j = (i + 1) % n; ringLinks.push({x1: r * cs[i], y1: r * sn[i], x2: r * cs[j], y2: r * sn[j]}); }); }
    if (ringLinks.length) marks.push(Plot.link(ringLinks, {x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: "currentColor", strokeOpacity: 0.15}));
    const tickLinks = [], tickTexts = [];
    cols.forEach((_, i) => tk[i].forEach((t) => {
      const r = u(i, t), h = 0.014;
      tickLinks.push({x1: r * cs[i] + h * sn[i], y1: r * sn[i] - h * cs[i], x2: r * cs[i] - h * sn[i], y2: r * sn[i] + h * cs[i]});
      tickTexts.push({x: r * cs[i], y: r * sn[i], t: fmt[i](t), i});
    }));
    marks.push(Plot.link(tickLinks, {x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: "currentColor", strokeOpacity: 0.6}));
    if (pts.length) marks.push(Plot.line(pts, {x: "x", y: "y", z: "k", ...lineOpts}));
    marks.push(...texts(tickTexts, (d) => ({textAnchor: cs[d.i] < -0.05 ? "end" : "start", dx: cs[d.i] < -0.05 ? -4 : 4, lineAnchor: sn[d.i] >= 0 ? "bottom" : "top", dy: sn[d.i] >= 0 ? -2 : 2}), {fontSize: 8, fillOpacity: 0.7}));
    const side = (i) => (Math.abs(cs[i]) < 0.25 ? (sn[i] > 0 ? "t" : "b") : cs[i] > 0 ? "r" : "l");
    const nameAlign = {r: {textAnchor: "start", dx: 8}, l: {textAnchor: "end", dx: -8}, t: {textAnchor: "middle", lineAnchor: "bottom", dy: -8}, b: {textAnchor: "middle", lineAnchor: "top", dy: 8}};
    marks.push(...texts(cols.map((c, i) => ({x: cs[i], y: sn[i], t: name(c), i})), (d) => nameAlign[side(d.i)], {fontSize: 11, fontWeight: "bold", fillOpacity: 0.75}));

    const wide = (list) => Math.min(Math.max(0, ...list.map((t) => String(t).length)) * 6.6, 140) + 14;
    const sides = (s) => cols.map((c, i) => (side(i) === s ? name(c) : ""));
    const m = {marginTop: 30, marginBottom: 30, marginLeft: Math.max(24, wide(sides("l"))), marginRight: Math.max(24, wide(sides("r")))};
    if (!axes) marks.push(new TakeAxesAway(m));
    marks.margins = m; marks.aspect = 1; marks.fixedAspect = true; marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    marks.interact = (svg, st, {source}) => {   // brushing along a spoke (a range on an axis; several axes: a row must be in all) and the look of selection and hover
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - m.marginLeft - m.marginRight, ih = H - m.marginTop - m.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      const CX = m.marginLeft + iw / 2, CY = m.marginTop + ih / 2, Rp = (iw + ih) / 4;   // the centre; the radius of the circle in pixels
      const PX = (i, t) => [CX + t * cs[i] * (iw / 2), CY - t * sn[i] * (ih / 2)];   // spoke i, distance t from the centre (0…1) to pixels
      const valOf = (i, t) => ext[i][0] + ((t - pad) / (1 - 2 * pad)) * (ext[i][1] - ext[i][0]);
      const clamp = (i, v) => Math.min(ext[i][1], Math.max(ext[i][0], v));
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      svg.append(layer);
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const tAt = (i, e) => { const p = toSvg(e); return ((p.x - CX) / (iw / 2)) * cs[i] + ((CY - p.y) / (ih / 2)) * sn[i]; };   // the pointer, projected on spoke i
      const bands = [];
      const bandOf = (i) => {
        const b = st.brushes.get(cols[i]); bands[i].style.display = b ? "" : "none";
        if (b) { const [x1, y1] = PX(i, u(i, b[0])), [x2, y2] = PX(i, u(i, b[1])); for (const [k, v] of [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2]]) bands[i].setAttribute(k, v); }
      };
      const commit = () => {
        if (!st.brushes.size) return co.select(source, null);
        const picked = [];
        for (let k = 0; k < rows.length; k++) if ([...st.brushes].every(([c, [lo, hi]]) => { const v = val[cols.indexOf(c)]?.[k]; return v >= lo && v <= hi; })) picked.push(k);
        co.select(source, picked);
      };
      cols.forEach((_, i) => {
        const band = document.createElementNS(NS, "line"), hit = document.createElementNS(NS, "line");
        for (const [k, v] of [["stroke", "currentColor"], ["stroke-opacity", 0.22], ["stroke-width", 10], ["stroke-linecap", "round"]]) band.setAttribute(k, v);
        band.style.pointerEvents = "none"; band.style.display = "none";
        const [x1, y1] = PX(i, pad / 2), [x2, y2] = PX(i, 1 - pad / 2);
        for (const [k, v] of [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2], ["stroke", "transparent"], ["stroke-width", 24]]) hit.setAttribute(k, v);
        hit.style.cursor = "crosshair"; hit.style.touchAction = "none";
        layer.append(hit, band); bands.push(band); bandOf(i);
        const zone = (t) => {   // where on an existing brush the pointer is
          const b = st.brushes.get(cols[i]); if (!b) return "new";
          const lo = u(i, b[0]) * Rp, hi = u(i, b[1]) * Rp, d = t * Rp;
          if (d < lo - 4 || d > hi + 4) return "new";
          return Math.abs(d - hi) <= 5 ? "top" : Math.abs(d - lo) <= 5 ? "bottom" : "move";
        };
        hit.addEventListener("pointermove", (e) => { hit.style.cursor = {new: "crosshair", top: "ew-resize", bottom: "ew-resize", move: "grab"}[zone(tAt(i, e))]; });
        hit.addEventListener("pointerdown", (e) => {
          if (!co.tiers.select) return;
          e.preventDefault();
          const col = cols[i], t0 = tAt(i, e), mode = zone(t0), was = st.brushes.get(col)?.slice();
          let moved = false;
          const move = (ev) => {
            const t = tAt(i, ev); if (Math.abs(t - t0) * Rp > 2) moved = true;
            const v = clamp(i, valOf(i, t));
            if (mode === "new") { const a = clamp(i, valOf(i, t0)); st.brushes.set(col, [Math.min(a, v), Math.max(a, v)]); }
            else if (mode === "top") st.brushes.set(col, [Math.min(v, was[0]), Math.max(v, was[0])]);
            else if (mode === "bottom") st.brushes.set(col, [Math.min(v, was[1]), Math.max(v, was[1])]);
            else { const d = Math.min(ext[i][1] - was[1], Math.max(ext[i][0] - was[0], valOf(i, t) - valOf(i, t0))); st.brushes.set(col, [was[0] + d, was[1] + d]); }
            bandOf(i); commit();
          };
          const up = () => {
            window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
            const b = st.brushes.get(col);
            if ((mode === "new" && !moved) || (b && (u(i, b[1]) - u(i, b[0])) * Rp < 3)) { st.brushes.delete(col); bandOf(i); commit(); }   // a click, or a sliver: the brush goes away
          };
          window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
        });
      });
      // the polygons: selected rows keep their colour, the others fade; the row under the pointer (in any chart) is drawn strong
      const paths = [...svg.querySelectorAll('g[aria-label="line"] path')];
      const polys = paths.length === kept.length ? paths : [];
      polys.forEach((p, j) => { p.addEventListener("pointerenter", () => co.setHover([kept[j]])); p.addEventListener("pointerleave", () => co.setHover(null)); });
      const restyle = () => {
        if (st.brushes.size && !co.hasClause(source)) { st.brushes.clear(); cols.forEach((_, i) => bandOf(i)); }   // another chart took the selection over or it was cleared
        const sel = co.selection, hov = co.hover;
        polys.forEach((p, j) => {
          const r = kept[j];
          if (!sel && !hov) { for (const k of ["opacity", "stroke-opacity", "stroke-width"]) p.style.removeProperty(k); return; }
          const on = hov?.has(r), inSel = sel?.has(r);
          if (sel) p.style.opacity = on || inSel ? 1 : 0.07; else p.style.removeProperty("opacity");   // a hover alone leaves the others as they are
          if (on) p.style.strokeOpacity = 1; else if (sel && inSel) p.style.strokeOpacity = 0.85; else p.style.removeProperty("stroke-opacity");
          if (on) p.style.strokeWidth = 3; else if (sel && inSel) p.style.strokeWidth = 1.6; else p.style.removeProperty("stroke-width");
        });
      };
      return {restyle};
    };
    marks.plotOptions = {x: {axis: null, domain: [-1, 1]}, y: {axis: null, domain: [-1, 1]}, width: size + m.marginLeft + m.marginRight, height: size + m.marginTop + m.marginBottom, ...m};
    return marks;
  }

  // Lop.parasets(data, {attr, layout, tip, …}): parallel sets for categorical columns. One bar per category of every attribute (as high as the number of rows),
  // ribbons between the bars of neighbouring attributes (as wide as the number of rows that have both categories). Like Lop.splom: Plot marks in an internal
  // coordinate system (the attributes at x = 0, 1, 2, …; the height 0…1). No colour: the ribbons are grey (colour is kept for interaction).
  // layout: "tree" (default; a ribbon for every path of categories so far) or "layer" (a ribbon for every pair of neighbouring categories).
  // curve: "linear" (straight edges, default, as in Plot's curve option) or "bump" (S-shaped ribbons).
  // ribbonBaseColor, categoryBaseColor (the ribbons, the category rectangles; a CSS colour, default "currentColor"), ribbonSelectionBaseColor, categorySelectionBaseColor
  // (the selected share in them; default: the base colour).
  // fill: "species" (a column) colours by it, as in the other Lop charts (scale, legend). A ribbon or bar whose rows share one value gets its colour (tree layout with the colour
  // attribute first: all ribbons and the top bars); the mixed ones are drawn in the base colours. The selected share has the colour of its ribbon. fill: "steelblue" = a plain colour.
  function parasets(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);   // without a coordinator the chart is its own: selecting works in it alone
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "fill", {columnOnly: true}); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    // fill: a column name colours the ribbons and category rectangles by it (a ribbon or bar whose rows have more than one value of it stays neutral); a CSS colour is a plain colour
    const fillCol = typeof o.fill === "string" && rows.some((r) => r && typeof r === "object" && o.fill in r) ? o.fill : null, plainFill = o.fill != null && !fillCol ? o.fill : "currentColor";
    const {x: _x, y: _y, coordinator: _co, fill: _fill, attr, layout = "tree", reorder = true, fillOpacity = 0.25, tip, labels = {}, order = {}, gap = 0.03, aspect = 0.6, axes = false, labelSize = 10, direction = "down", ribbonBaseColor = plainFill, categoryBaseColor = plainFill, curve = "linear"} = o;   // curve: "linear" (straight edges: a parallelogram between the two bars, default) or "bump" (an S-shaped ribbon)
    const {ribbonSelectionBaseColor = ribbonBaseColor, categorySelectionBaseColor = categoryBaseColor} = o;   // the selected share is drawn in the base colour unless it gets its own
    if (curve !== "bump" && curve !== "linear") throw new Error(`Lop.parasets: curve is "bump" (default) or "linear", not ${JSON.stringify(curve)}`);
    for (const [k, v] of Object.entries({ribbonBaseColor, categoryBaseColor, ribbonSelectionBaseColor, categorySelectionBaseColor})) {
      if (typeof v !== "string" || (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", v))) throw new Error(`Lop.parasets: ${k} takes a colour (a CSS colour such as "steelblue", "#4269d0" or "currentColor"), not ${JSON.stringify(v)}. Colour by a column with fill: "column".`);
    }
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    if (o.fill != null && !fillCol && (typeof o.fill !== "string" || (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", o.fill)))) throw new Error(`Lop.parasets: fill takes a column of the data or a CSS colour, not ${JSON.stringify(o.fill)}.`);
    if (layout !== "tree" && layout !== "layer") throw new Error(`Lop.parasets: layout "${layout}" is unknown. Use "tree" (ribbons follow the whole path, the default) or "layer" (ribbons only between neighbouring attributes).`);
    if (direction !== "down" && direction !== "right") throw new Error(`Lop.parasets: direction "${direction}" is unknown. Use "down" (top down, the default) or "right" (left to right).`);
    const cols = attr;
    if (!Array.isArray(cols) || cols.length < 2) throw new Error("Lop.parasets: attr needs at least two columns, for example attr: [\"class\", \"sex\", \"survived\"]");
    for (const c of cols) if (!has(c)) throw new Error(`Lop.parasets: the data has no column "${c}".`);
    const n = cols.length, name = (c) => labels[c] ?? label(c);
    const cat = (r, c) => { const v = r?.[c]; return v == null || v === "" || (typeof v === "number" && Number.isNaN(v)) ? "unknown" : v; };
    const key = (v) => String(v);

    // the categories of every attribute (ascending, or the order option), and the colour values
    const cats = cols.map((c) => {
      const seen = [...new Map(rows.map((r) => [key(cat(r, c)), cat(r, c)])).values()].sort((p, q) => (p === "unknown") - (q === "unknown") || d3.ascending(p, q));   // ascending, "unknown" last; the order option changes it
      const want = order[c];
      return want ? [...want.filter((v) => seen.some((x) => key(x) === key(v))), ...seen.filter((x) => !want.some((v) => key(v) === key(x)))] : seen;
    });
    const catIndex = cats.map((list) => new Map(list.map((v, i) => [key(v), i])));
    const N = rows.length;
    if (!N) throw new Error("Lop.parasets: the data has no rows.");

    // the bars: from the top, in the order of the categories, with a gap; every attribute is centred, one row is as high everywhere
    const counts = cats.map((list, i) => list.map((v) => rows.filter((r) => key(cat(r, cols[i])) === key(v)).length));
    const maxCats = d3.max(cats, (l) => l.length), unit = (1 - gap * (maxCats - 1)) / N;
    const bar = cols.map((_, i) => {
      const total = N * unit + gap * (cats[i].length - 1);
      let y = (1 + total) / 2;
      return cats[i].map((v, j) => { const top = y, h = counts[i][j] * unit; y -= h + gap; return {i, j, v, top, bottom: top - h, count: counts[i][j]}; });
    });

    // the ribbons between attribute i and i + 1: tree: one for every path of categories so far; layer: one for every pair (category, next category)
    const ribbons = [], tree = layout === "tree", byId = new Map();
    for (let i = 0; i < n - 1; i++) {
      const groups = new Map();
      for (const r of rows) {
        const path = cols.slice(0, i + 2).map((c, k) => catIndex[k].get(key(cat(r, c))));   // categories of the attributes up to i + 1
        const a = path[i], b = path[i + 1], f = tree ? path.slice(0, i).reduce((t, v) => t * maxCats + v, 0) : 0, id = tree ? path.join("|") : a + "|" + b;   // tree: one ribbon for every path; layer: for every pair
        if (!groups.has(id)) groups.set(id, {i, a, b, f, count: 0, path, id: i + ":" + id, vals: new Map()});
        const grp = groups.get(id); grp.count++;
        if (fillCol) grp.vals.set(key(cat(r, fillCol)), cat(r, fillCol));
      }
      const list = [...groups.values()];
      const out = list.slice().sort((p, q) => p.b - q.b || p.f - q.f), inn = list.slice().sort((p, q) => p.a - q.a || p.f - q.f);
      const used = {out: new Map(), inn: new Map()};   // how much of a bar is taken on the way out / on the way in
      if (tree && i > 0) {
        // a path goes on without an offset: the ribbons that leave a bar for the next category divide the slice of the ribbon that arrived (the same path so far) between them
        const taken = new Map();
        for (const g of list.slice().sort((p, q) => p.b - q.b)) {
          const parent = byId.get(i - 1 + ":" + g.path.slice(0, i + 1).join("|")), t = taken.get(parent) ?? 0;
          g.y2a = parent.y2b - t; g.y1a = g.y2a - g.count * unit; taken.set(parent, t + g.count * unit);
        }
      } else for (const g of out) { const t = used.out.get(g.a) ?? 0; g.y2a = bar[i][g.a].top - t; g.y1a = g.y2a - g.count * unit; used.out.set(g.a, t + g.count * unit); }
      for (const g of inn) { const t = used.inn.get(g.b) ?? 0; g.y2b = bar[i + 1][g.b].top - t; g.y1b = g.y2b - g.count * unit; used.inn.set(g.b, t + g.count * unit); }
      ribbons.push(...list); for (const g of list) byId.set(g.id, g);
    }
    for (const g of ribbons) g.fv = fillCol && g.vals.size === 1 ? [...g.vals.values()][0] : null;   // the colour value of a ribbon: its rows' value if they all share one
    for (const list of bar) for (const b of list) {
      const vs = new Map(); if (fillCol) for (const r of rows) if (key(cat(r, cols[b.i])) === key(b.v)) vs.set(key(cat(r, fillCol)), cat(r, fillCol));
      b.fv = vs.size === 1 ? [...vs.values()][0] : null;
    }
    const down = direction !== "right";   // top down (the attributes are rows, the categories run from left to right) or left to right (the attributes are columns)
    const hw = 0.01 * (n - 1), along = (y) => (down ? 1 - y : y);   // half the thickness of a bar; position along a bar (first category at the left when the attributes are rows)
    // coloured by a column: ribbons and bars with one value get the colour channel, the mixed ones are drawn neutral by their own mark (so the scale and legend have no extra entry)
    const mixed = (g) => fillCol && g.fv == null, ptsC = [], ptsG = [];
    ribbons.forEach((g, k) => {
      const pts = mixed(g) ? ptsG : ptsC;
      const text = tree ? `${g.path.map((v, k) => `${name(cols[k])}: ${cats[k][v]}`).join("  →  ")}\n${g.count} of ${N} (${((100 * g.count) / N).toFixed(1)}%)`
        : `${name(cols[g.i])}: ${cats[g.i][g.a]}  →  ${name(cols[g.i + 1])}: ${cats[g.i + 1][g.b]}${tree ? "" : ""}\n${g.count} of ${N} (${((100 * g.count) / N).toFixed(1)}%)`;
      const at = (i, y1, y2, side) => (down
        ? {z: k, x1: along(y2), x2: along(y1), y: n - 1 - i + side * hw, text, fv: ribbons[k].fv}
        : {z: k, x: i - side * hw, y1, y2, text, fv: ribbons[k].fv});
      // down: from the bar of attribute i + 1 (below) up to the bar of attribute i (above), so that the points run upwards
      if (down) pts.push(at(g.i + 1, g.y1b, g.y2b, 1), at(g.i, g.y1a, g.y2a, -1));
      else pts.push(at(g.i, g.y1a, g.y2a, -1), at(g.i + 1, g.y1b, g.y2b, 1));
    });

    const marks = [];
    marks.push(down ? Plot.rect([{x1: 0, x2: 1, y1: 0, y2: n - 1}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"})
      : Plot.rect([{x1: 0, x2: n - 1, y1: 0, y2: 1}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    const area = {z: "z", fill: fillCol ? "fv" : ribbonBaseColor, fillOpacity, stroke: "var(--c-ffffff, white)", strokeWidth: 0.5, ...(down ? {x1: "x1", x2: "x2", y: "y", curve: "bump-y"} : {x: "x", y1: "y1", y2: "y2", curve: "bump-x"})};
    if (tip) { area.title = "text"; area.tip = plain(tip) ? tip : true; }
    for (const [list, cls, fillOf] of [[ptsC, "lop-ribbons", area.fill], [ptsG, "lop-ribbons", ribbonBaseColor]]) {
      if (list.length) { const a = {...area, fill: fillOf, className: cls}; marks.push(down ? Plot.areaX(list, a) : Plot.areaY(list, a)); }
    }
    const bars = bar.flat().map((b) => (down
      ? {x1: along(b.top), x2: along(b.bottom), y1: n - 1 - b.i - hw, y2: n - 1 - b.i + hw, fv: b.fv}
      : {x1: b.i - hw, x2: b.i + hw, y1: b.bottom, y2: b.top, fv: b.fv}));
    const barItems = bar.flat().map((b, k) => ({...bars[k], mixed: mixed(b)}));
    for (const [list, fillOf, opacity] of [[barItems.filter((b) => !b.mixed), fillCol ? "fv" : categoryBaseColor, fillCol ? 0.75 : fillOpacity], [barItems.filter((b) => b.mixed), categoryBaseColor, fillOpacity]]) {   // neutral rectangles are as light as the ribbons
      if (list.length) marks.push(Plot.rect(list, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: fillOf, fillOpacity: opacity, className: "lop-cats"}));
    }
    const ribbonOrder = [...ribbons.keys()].sort((p, q) => mixed(ribbons[p]) - mixed(ribbons[q]) || p - q), barOrder = [...barItems.keys()].sort((p, q) => barItems[p].mixed - barItems[q].mixed || p - q);   // the order the marks draw them in
    const grab = (svg) => {   // the drawn ribbons and bars, in the order of `ribbons` and of bar.flat()
      const areaGs = [...svg.querySelectorAll("g.lop-ribbons")], barGs = [...svg.querySelectorAll("g.lop-cats")];
      const ps = areaGs.flatMap((g) => [...g.querySelectorAll("path")]), rs = barGs.flatMap((g) => [...g.querySelectorAll("rect")]), ribbonPaths = [], barPaths = [];
      if (ps.length === ribbons.length) ribbonOrder.forEach((k, q) => { ribbonPaths[k] = ps[q]; });
      if (rs.length === barItems.length) barOrder.forEach((k, q) => { barPaths[k] = rs[q]; });
      return {areaGs, barGs, ribbonPaths, barPaths};
    };
    // the names of the categories (with a halo in the background colour of the page: LOP's variable for it, white elsewhere)
    const tag = (list, o) => Plot.text(list, {x: "x", y: "y", text: "t", fontSize: labelSize, fill: "currentColor", stroke: "var(--c-ffffff, white)", strokeWidth: 3, ...o});
    const mid = (b) => (b.top + b.bottom) / 2;
    const half = (t) => Math.min(t.length * 6.4, 110) / 2 + 6;
    const wide = (list) => d3.max(list, (b) => String(b.v).length * labelSize * 0.58) + 12;
    let m;
    if (down) {   // the first attribute has its categories above the bars, the others below; the names of the attributes stand at the left of their row
      marks.push(tag(bar[0].map((b) => ({x: along(mid(b)), y: n - 1 + hw, t: String(b.v)})), {textAnchor: "middle", lineAnchor: "bottom", dy: -4}));
      marks.push(tag(bar.slice(1).flat().map((b) => ({x: along(mid(b)), y: n - 1 - b.i - hw, t: String(b.v)})), {textAnchor: "middle", lineAnchor: "top", dy: 4}));
      marks.push(Plot.text(cols.map((c, i) => ({x: 0, y: n - 1 - i, t: name(c)})), {x: "x", y: "y", text: "t", textAnchor: "end", dx: -10, fontWeight: "bold", fontSize: 11, fill: "currentColor", fillOpacity: 0.7, className: "lop-attr"}));
      m = {marginTop: 28, marginRight: 24, marginBottom: 28, marginLeft: Math.min(160, d3.max(cols, (c) => name(c).length) * 6.4 + 18) + (reorder ? 16 : 0)};   // reorder: room for the arrows
    } else {   // the categories of the first attribute at the left of the bars, of the others at the right; the names of the attributes above
      marks.push(tag(bar[0].map((b) => ({x: -hw, y: mid(b), t: String(b.v)})), {textAnchor: "end", dx: -5}));
      marks.push(tag(bar.slice(1).flat().map((b) => ({x: b.i + hw, y: mid(b), t: String(b.v)})), {textAnchor: "start", dx: 5}));
      marks.push(new Names(cols.map(name), {sides: ["top"], onAxes: true}));
      m = {marginTop: 44, marginRight: Math.max(44, half(name(cols[n - 1])) + (reorder ? 14 : 0), wide(bar[n - 1])), marginBottom: 20, marginLeft: Math.max(48, half(name(cols[0])) + (reorder ? 14 : 0), wide(bar[0]))};
    }
    if (!axes) marks.push(new TakeAxesAway(m));
    marks.margins = m; marks.aspect = aspect;
    if (reorder) { marks.rebuild = (a) => parasets(data, {...o0, attr: a, coordinator: co}); marks.attr = cols; marks.direction = down ? "down" : "right"; }
    marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    // Selecting: click a ribbon (all rows on that path of categories) or a bar (all rows with that category); Shift / Ctrl / Cmd adds or takes away; a click on the background clears.
    // Selected rows show as a darker part inside every ribbon and bar they touch (the share of selected rows), the rest of the chart fades. The same for the row(s) under the pointer.
    // The ribbons. Plot draws a ribbon as an area between two copies of a Bézier curve that are shifted sideways; where the ribbon runs diagonally it then looks thinner than at the
    // bars. So the shape is drawn again in pixels: the centre line is one cubic Bézier (the vertical tangent at both bars, like d3's bump curve), the two edges are its parallel
    // offsets (a constant width across the ribbon). A part of a ribbon (the selected share) is a band between two offsets of the same centre line, so it lies inside the ribbon.
    const shaper = (PX) => {
      const pos = (y) => (down ? PX(along(y), 0)[0] : PX(0, y)[1]);   // a place along a bar (the first category at the left / at the top), in pixels
      const offOf = (p, c) => (down ? p - c : c - p);   // the offset from the centre of a slice, to the side the normal points to (to the right / upwards)
      const STEPS = 40;
      const geom = (g) => {
        const fa = down ? PX(0, n - 1 - g.i - hw)[1] : PX(g.i + hw, 0)[0], fb = down ? PX(0, n - 1 - (g.i + 1) + hw)[1] : PX(g.i + 1 - hw, 0)[0], fm = (fa + fb) / 2;
        const ca = (pos(g.y1a) + pos(g.y2a)) / 2, cb = (pos(g.y1b) + pos(g.y2b)) / 2;
        const P = down ? [[ca, fa], [ca, fm], [cb, fm], [cb, fb]] : [[fa, ca], [fm, ca], [fm, cb], [fb, cb]];
        return {P, ca, w: Math.abs(pos(g.y2a) - pos(g.y1a))};
      };
      const band = (P, o0, o1) => {   // the area between the offsets o0 and o1 of the Bézier curve P
        const left = [], right = [];
        for (let k = 0; k <= STEPS; k++) {
          const t = k / STEPS, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
          const x = a * P[0][0] + b * P[1][0] + c * P[2][0] + e * P[3][0], y = a * P[0][1] + b * P[1][1] + c * P[2][1] + e * P[3][1];
          let tx = 3 * (u * u * (P[1][0] - P[0][0]) + 2 * u * t * (P[2][0] - P[1][0]) + t * t * (P[3][0] - P[2][0])), ty = 3 * (u * u * (P[1][1] - P[0][1]) + 2 * u * t * (P[2][1] - P[1][1]) + t * t * (P[3][1] - P[2][1]));
          const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
          const nx = ty, ny = -tx;   // the normal: to the right of the flow (down) / upwards (right)
          left.push([x + nx * o1, y + ny * o1]); right.push([x + nx * o0, y + ny * o0]);
        }
        return "M" + left.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join("L") + "L" + right.reverse().map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join("L") + "Z";
      };
      // straight edges: a parallelogram from the slice on one bar to the slice on the other (the part of the slice from y2 - h to y2 for a share)
      const straight = (g, from, to) => {
        const fa = down ? PX(0, n - 1 - g.i - hw)[1] : PX(g.i + hw, 0)[0], fb = down ? PX(0, n - 1 - (g.i + 1) + hw)[1] : PX(g.i + 1 - hw, 0)[0];
        const a0 = pos(from == null ? g.y1a : g.y2a - to), a1 = pos(from == null ? g.y2a : g.y2a - from), b0 = pos(from == null ? g.y1b : g.y2b - to), b1 = pos(from == null ? g.y2b : g.y2b - from);
        const q = down ? [[a0, fa], [a1, fa], [b1, fb], [b0, fb]] : [[fa, a0], [fa, a1], [fb, b1], [fb, b0]];
        return "M" + q.map((v) => v[0].toFixed(2) + "," + v[1].toFixed(2)).join("L") + "Z";
      };
      return {
        full: (g) => { if (curve === "linear") return straight(g); const {P, w} = geom(g); return band(P, -w / 2, w / 2); },
        // a part of the ribbon: the rows from place `from` to place `to` of its band (counted in rows from the start of the slice)
        part: (g, from, to) => { if (curve === "linear") return straight(g, from * unit, to * unit); const {P, ca} = geom(g); return band(P, offOf(pos(g.y2a - from * unit), ca), offOf(pos(g.y2a - to * unit), ca)); }
      };
    };
    const frame = (svg) => {
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - m.marginLeft - m.marginRight, ih = H - m.marginTop - m.marginBottom;
      const PX = down ? (x, y) => [m.marginLeft + x * iw, H - m.marginBottom - (y / (n - 1)) * ih] : (x, y) => [m.marginLeft + (x / (n - 1)) * iw, H - m.marginBottom - y * ih];
      return {W, H, iw, ih, PX};
    };
    marks.refine = (svg) => {   // a chart that is not drawn by Lop.plot (it has a width of its own): only the shape of the ribbons
      const {iw, ih, PX} = frame(svg), {ribbonPaths} = grab(svg);
      if (!(iw > 0 && ih > 0)) return;
      const sh = shaper(PX);
      ribbonPaths.forEach((p, k) => p.setAttribute("d", sh.full(ribbons[k])));
    };
    marks.interact = (svg, st, {source}) => {
      const {W, H, iw, ih, PX} = frame(svg);
      if (!(iw > 0 && ih > 0)) return null;
      st.items ??= new Map();   // the clicked ribbons and bars, as conditions {attribute: category}: they stay when the order of the attributes changes
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      const {areaGs, barGs, ribbonPaths, barPaths} = grab(svg);
      (barGs[barGs.length - 1] ?? svg).after(layer);
      const sh = shaper(PX);
      ribbonPaths.forEach((p, k) => p.setAttribute("d", sh.full(ribbons[k])));
      const rowKey = (r, c) => key(cat(rows[r], c));
      const matches = (r, cond) => Object.entries(cond).every(([c, v]) => rowKey(r, c) === v);
      const rowsOf = (cond) => { const out = []; for (let r = 0; r < rows.length; r++) if (matches(r, cond)) out.push(r); return out; };
      const ribbonCond = (g) => Object.fromEntries((tree ? g.path.map((v, p) => [cols[p], key(cats[p][v])]) : [[cols[g.i], key(cats[g.i][g.a])], [cols[g.i + 1], key(cats[g.i + 1][g.b])]]));
      const barList = bar.flat(), ribbonId = new Map(ribbons.map((g, k) => [g.id, k]));
      const commit = () => {
        if (!st.items.size) return co.select(source, null);
        const picked = new Set();
        for (let r = 0; r < rows.length; r++) for (const cond of st.items.values()) if (matches(r, cond)) { picked.add(r); break; }
        co.select(source, picked);
      };
      const choose = (id, cond, e) => {
        if (!co.tiers.select) return;
        const add = e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (st.items.has(id)) st.items.delete(id); else st.items.set(id, cond); }
        else if (st.items.size === 1 && st.items.has(id)) st.items.clear();
        else { st.items.clear(); st.items.set(id, cond); }
        commit();
      };
      const wire = (el, id, cond) => {
        el.style.cursor = "pointer";
        el.addEventListener("click", (e) => { e.stopPropagation(); choose(id, cond, e); });
        el.addEventListener("pointerenter", () => co.setHover(rowsOf(cond)));
        el.addEventListener("pointerleave", () => co.setHover(null));
      };
      ribbonPaths.forEach((p, k) => wire(p, "r" + k, ribbonCond(ribbons[k])));
      barPaths.forEach((p, k) => wire(p, "b" + k, {[cols[barList[k].i]]: key(barList[k].v)}));
      svg.addEventListener("click", (e) => { const g = e.target.parentNode; if (co.tiers.select && st.items.size && (e.target === svg || (g?.getAttribute?.("aria-label") === "rect" && g.getAttribute("fill") === "none"))) { st.items.clear(); commit(); } });
      // how many of the rows in a set are in every ribbon and every bar
      // tree: the rows of a ribbon keep their place in its band, in the order of the categories they go on to (the same order in which the ribbons that follow divide
      // the band between them), so a part of a band (the selected rows) lines up with the ribbons before and after it. layer: the selected share is the start of the band.
      let rankOf = null;
      if (tree) {
        const pathOf = rows.map((r) => cols.map((c, k) => catIndex[k].get(key(cat(r, c))))), lists = ribbons.map(() => []);
        pathOf.forEach((p, r) => { for (let i = 0; i < n - 1; i++) { const k = ribbonId.get(i + ":" + p.slice(0, i + 2).join("|")); if (k !== undefined) lists[k].push(r); } });
        rankOf = lists.map((list, k) => {
          const i = ribbons[k].i;
          list.sort((a, b) => { for (let q = i + 2; q < n; q++) if (pathOf[a][q] !== pathOf[b][q]) return pathOf[a][q] - pathOf[b][q]; return a - b; });
          return new Map(list.map((r, j) => [r, j]));
        });
      }
      const countsOf = (set) => {
        const ribbonVals = ribbons.map(() => new Set()), barVals = barList.map(() => new Set());   // the colour values of the selected rows in every ribbon / bar
        const ribbon = new Array(ribbons.length).fill(0), barCount = new Array(barList.length).fill(0), offset = [], places = tree ? ribbons.map(() => []) : null, barPlaces = tree ? barList.map(() => []) : null;
        bar.forEach((list, i) => { offset[i] = barList.indexOf(list[0]); });
        for (const r of set) {
          if (!rows[r]) continue;
          const p = cols.map((c, k) => catIndex[k].get(key(cat(rows[r], c))));
          for (let i = 0; i < n; i++) {
            const bi = offset[i] + p[i]; barCount[bi]++;
            if (fillCol) barVals[bi].add(key(cat(rows[r], fillCol)));
            if (tree) {   // the place of the row in the bar: the ribbon of its path that arrives here (the first layer: leaves), then its place in that ribbon's band
              const k = ribbonId.get(i === 0 ? "0:" + p.slice(0, 2).join("|") : (i - 1) + ":" + p.slice(0, i + 1).join("|"));
              if (k !== undefined) barPlaces[bi].push((barList[bi].top - (i === 0 ? ribbons[k].y2a : ribbons[k].y2b)) / unit + rankOf[k].get(r));
            }
          }
          for (let i = 0; i < n - 1; i++) { const k = ribbonId.get(i + ":" + (tree ? p.slice(0, i + 2).join("|") : p[i] + "|" + p[i + 1])); if (k !== undefined) { ribbon[k]++; if (fillCol) ribbonVals[k].add(key(cat(rows[r], fillCol))); if (tree) places[k].push(rankOf[k].get(r)); } }
        }
        const toRuns = (list) => { const out = []; for (const j of list.sort((a, b) => a - b)) { const last = out[out.length - 1]; if (last && Math.abs(last[1] - j) < 1e-6) last[1] = j + 1; else out.push([j, j + 1]); } return out; };
        const runs = ribbons.map((g, k) => (!ribbon[k] ? [] : tree ? toRuns(places[k]) : [[0, ribbon[k]]]));   // the parts of every ribbon that hold selected rows: [from, to) in rows
        const barRuns = barList.map((b, k) => (!barCount[k] ? [] : tree ? toRuns(barPlaces[k]) : [[0, barCount[k]]]));
        return {ribbon, barCount, runs, barRuns, ribbonVals, barVals};
      };
      const own = (el, fallback) => { const c = fillCol && el?.getAttribute("fill"); return c && c !== "none" ? c : fallback; };
      const colourOfValue = new Map();   // the colour of every value of the colour column (read from the coloured ribbons and bars)
      if (fillCol) { ribbons.forEach((g, k) => { if (g.fv != null && ribbonPaths[k]) colourOfValue.set(key(g.fv), ribbonPaths[k].getAttribute("fill")); }); barList.forEach((b, k) => { if (b.fv != null && barPaths[k]) colourOfValue.set(key(b.fv), barPaths[k].getAttribute("fill")); }); }
      // the colour of a selected share: its own ribbon / bar's colour; a neutral one takes the colour of the selected rows if they all share one value (nothing else flows through it)
      const shade = (el, vals, fallback) => { const c = own(el, fallback); return c === fallback && vals?.size === 1 ? colourOfValue.get([...vals][0]) ?? c : c; };
      const soft = (colour) => (colour === "currentColor" ? 0.6 : 1);   // the neutral (dark) selected share is lighter, so it does not dominate the coloured ones   // coloured by a column: the selected share has the colour of its ribbon / bar
      const paint = (set, strength) => {
        const {ribbon, barCount, runs, barRuns, ribbonVals, barVals} = countsOf(set), mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); layer.append(e); return e; };
        ribbons.forEach((g, k) => {
          if (!ribbon[k]) return;
          const colour = shade(ribbonPaths[k], ribbonVals[k], ribbonSelectionBaseColor);
          for (const [from, to] of runs[k]) mk("path", {d: sh.part(g, from, to), fill: colour, "fill-opacity": strength * soft(colour)});
        });
        barList.forEach((b, k) => {
          if (!barCount[k]) return;
          const colour = shade(barPaths[k], barVals[k], categorySelectionBaseColor);
          for (const [from, to] of barRuns[k]) {
            const [x1, y1] = down ? PX(along(b.top - from * unit), n - 1 - b.i + hw) : PX(b.i - hw, b.top - from * unit), [x2, y2] = down ? PX(along(b.top - to * unit), n - 1 - b.i - hw) : PX(b.i + hw, b.top - to * unit);
            mk("rect", {x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), fill: colour, "fill-opacity": (strength === 1 ? 1 : 0.9) * soft(colour)});
          }
        });
      };
      const restyle = () => {
        if (st.items.size && !co.hasClause(source)) st.items.clear();   // another chart took the selection over, or it was cleared
        const sel = co.selection, hov = co.hover;
        layer.replaceChildren();
        for (const g of areaGs) g.style.fillOpacity = sel ? 0.12 : "";   // a hover alone leaves the ribbons and bars as they are, its rows are drawn over them
        for (const g of barGs) g.style.fillOpacity = sel ? 0.25 : "";
        if (sel) paint(sel, 0.6);
        if (hov) paint(hov, 1);
      };
      return {restyle};
    };
    const w = Math.max(360, 140 * (n - 1));
    marks.plotOptions = {x: {axis: null, domain: down ? [0, 1] : [0, n - 1]}, y: {axis: null, domain: down ? [0, n - 1] : [0, 1]}, width: w + m.marginLeft + m.marginRight, height: w * aspect + m.marginTop + m.marginBottom, ...m};
    return marks;
  }

  // Lop.mosaic(data, {attr, split, fill, gap, aspect, labels, order, tip, …}): a mosaic plot for categorical columns. The area is divided by the first column (one band
  // per category, as wide as the share of rows), every band by the second column, and so on; the tiles at the end are as big as the number of rows with that path of
  // categories. The direction of the divisions alternates (x, y, x, …): split: ["x", "y", "x"] sets it. Like the other Lop charts: Plot marks in an internal coordinate
  // system (the unit square), fills the width of the cell, takes part in a Coordinator.
  // fill: a column colours the tiles by it (a tile whose rows have more than one value stays neutral), or a CSS colour for all. order: {column: [values]} sets the order of the categories.
  // Click a tile (the rows on that path), or the name of a category of the first column (all its rows); Shift / Ctrl / Cmd adds or takes away; a click on the background clears.
  // The tiles are light like the ribbons of parallel sets, with a border in their colour (rounded corners). The selected share shows as a darker part from the bottom of every tile it touches, the rest fades.
  function mosaic(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "fill", {columnOnly: true}); const dyed = o !== o0;
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    const fillCol = typeof o.fill === "string" && has(o.fill) ? o.fill : null, plainFill = o.fill != null && !fillCol ? o.fill : null;
    const {attr: cols, split: splitOpt, gap = 0.012, aspect = 0.75, tip, labels = {}, order = {}, fillOpacity = 0.25, axes = false, labelSize = 10} = o;
    if (plainFill != null && (typeof plainFill !== "string" || (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", plainFill)))) throw new Error(`Lop.mosaic: fill takes a column of the data or a CSS colour, not ${JSON.stringify(o.fill)}.`);
    if (!Array.isArray(cols) || cols.length < 1) throw new Error("Lop.mosaic: attr needs at least one column, for example attr: [\"species\", \"island\", \"sex\"]");
    for (const c of cols) if (!has(c)) throw new Error(`Lop.mosaic: the data has no column "${c}".`);
    const D = cols.length, dirs = cols.map((_, d) => splitOpt?.[d] ?? (d % 2 ? "y" : "x")), name = (c) => labels[c] ?? label(c);
    for (const d of dirs) if (d !== "x" && d !== "y") throw new Error(`Lop.mosaic: split takes "x" or "y" for every column, not ${JSON.stringify(d)}.`);
    const cat = (r, c) => { const v = r?.[c]; return v == null || v === "" || (typeof v === "number" && Number.isNaN(v)) ? "unknown" : v; };
    const key = (v) => String(v), N = rows.length;
    if (!N) throw new Error("Lop.mosaic: the data has no rows.");
    const cats = cols.map((c) => {
      const seen = [...new Map(rows.map((r) => [key(cat(r, c)), cat(r, c)])).values()].sort((p, q) => (p === "unknown") - (q === "unknown") || d3.ascending(p, q));
      const want = order[c];
      return want ? [...want.filter((v) => seen.some((x) => key(x) === key(v))), ...seen.filter((x) => !want.some((v) => key(v) === key(x)))] : seen;
    });
    // the layout: every division leaves a gap between its parts (the bigger the gap, the earlier the division); y units are `aspect` as long on screen as x units
    const tiles = [], top = [], tileOf = new Array(N);
    const build = (idx, rect, d, path) => {
      if (d === D) { for (const r of idx) tileOf[r] = tiles.length; tiles.push({path, ...rect, rows: idx, count: idx.length}); return; }
      const parts = cats[d].map((v, j) => [j, idx.filter((r) => key(cat(rows[r], cols[d])) === key(v))]).filter(([, g]) => g.length);
      const horiz = dirs[d] === "x", g = (gap * (D - d)) / D / (horiz ? 1 : aspect), S = horiz ? rect.x2 - rect.x1 : rect.y2 - rect.y1, avail = S - g * (parts.length - 1);
      let pos = 0;
      for (const [j, sub] of parts) {
        const len = (avail * sub.length) / idx.length;
        const r = horiz ? {x1: rect.x1 + pos, x2: rect.x1 + pos + len, y1: rect.y1, y2: rect.y2} : {x1: rect.x1, x2: rect.x2, y2: rect.y2 - pos, y1: rect.y2 - pos - len};
        if (d === 0) top.push({j, v: cats[0][j], ...r, rows: sub});
        build(sub, r, d + 1, [...path, j]);
        pos += len + g;
      }
    };
    build(rows.map((_, r) => r), {x1: 0, x2: 1, y1: 0, y2: 1}, 0, []);
    const pct = (n) => `${n} of ${N} (${((100 * n) / N).toFixed(1)}%)`;
    for (const t of tiles) {
      const vs = new Map(); if (fillCol) for (const r of t.rows) vs.set(key(cat(rows[r], fillCol)), cat(rows[r], fillCol));
      t.fv = vs.size === 1 ? [...vs.values()][0] : null;
      t.text = `${t.path.map((j, d) => `${name(cols[d])}: ${cats[d][j]}`).join("\n")}\n${pct(t.count)}`;
      t.t = t.path.slice(1).map((j, d) => String(cats[d + 1][j])).join("\n"); t.s = t.path.length > 2 ? String(cats[D - 1][t.path[D - 1]]) : "";   // the names of the categories inside a tile: all of them, one on each line, or only the last
      t.cx = (t.x1 + t.x2) / 2; t.cy = (t.y1 + t.y2) / 2;
    }
    const coloured = fillCol ? tiles.filter((t) => t.fv != null) : [], neutral = fillCol ? tiles.filter((t) => t.fv == null) : tiles;
    const marks = [Plot.rect([{x1: 0, x2: 1, y1: 0, y2: 1}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"})];
    if (coloured.length) marks.push(Plot.rect(coloured, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "fv", fillOpacity, stroke: "fv", strokeWidth: 1.5, rx: 3, className: "lop-tiles"}));
    if (neutral.length) marks.push(Plot.rect(neutral, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: plainFill ?? "currentColor", fillOpacity, stroke: plainFill ?? "currentColor", strokeOpacity: plainFill ? 1 : 0.5, strokeWidth: 1.5, rx: 3, className: "lop-tiles"}));
    if (tip) marks.push(Plot.rect(tiles, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0, title: "text", tip: plain(tip) ? tip : true}));
    const inner = tiles.filter((t) => t.t);
    const lab = {x: "cx", y: "cy", fontSize: labelSize, fill: "currentColor", fillOpacity: 0.85, pointerEvents: "none"}, innerShort = tiles.filter((t) => t.s);
    if (inner.length) marks.push(Plot.text(inner, {...lab, text: "t", className: "lop-mlabels"}));
    if (innerShort.length) marks.push(Plot.text(innerShort, {...lab, text: "s", className: "lop-mshort"}));
    const halo = {fontSize: labelSize + 1, fill: "currentColor", stroke: "var(--c-ffffff, white)", strokeWidth: 3, className: "lop-mcat"};
    const widest = d3.max(top, (b) => String(b.v).length) * 6.4 + 14;
    if (dirs[0] === "x") marks.push(Plot.text(top.map((b) => ({x: (b.x1 + b.x2) / 2, y: 1, t: String(b.v)})), {x: "x", y: "y", text: "t", textAnchor: "middle", lineAnchor: "bottom", dy: -4, ...halo}));
    else marks.push(Plot.text(top.map((b) => ({x: 0, y: (b.y1 + b.y2) / 2, t: String(b.v)})), {x: "x", y: "y", text: "t", textAnchor: "end", dx: -6, ...halo}));
    marks.push(Plot.text([{x: 0, y: 1, t: name(cols[0])}], {x: "x", y: "y", text: "t", textAnchor: dirs[0] === "x" ? "start" : "end", lineAnchor: "bottom", dy: dirs[0] === "x" ? -22 : -4, dx: dirs[0] === "x" ? 0 : -6, fontSize: 11, fontWeight: "bold", fill: "currentColor", fillOpacity: 0.7, className: "lop-attr"}));
    if (D > 1) marks.push(Plot.text([{x: 0, y: 0, t: "divided by " + cols.map((c, d) => `${name(c)} ${dirs[d] === "x" ? "→" : "↓"}`).join("  ")}], {x: "x", y: "y", text: "t", textAnchor: "start", lineAnchor: "top", dy: 8, fontSize: 10, fill: "currentColor", fillOpacity: 0.55}));
    const yNames = dirs[0] === "x" ? cols.filter((_, d) => d > 0 && dirs[d] === "y").map(name).join(" · ") : "";   // the columns that divide the height: their names stand at the left, turned
    if (yNames) marks.push(Plot.text([{x: 0, y: 0.5, t: yNames}], {x: "x", y: "y", text: "t", rotate: -90, textAnchor: "middle", dx: -14, fontSize: 11, fontWeight: "bold", fill: "currentColor", fillOpacity: 0.7, className: "lop-yname"}));
    const m = {marginTop: dirs[0] === "x" ? 44 : 28, marginRight: 10, marginBottom: D > 1 ? 28 : 8, marginLeft: yNames ? 28 : dirs[0] === "y" ? Math.min(170, Math.max(widest, name(cols[0]).length * 6.8 + 14)) : 10};
    if (!axes) marks.push(new TakeAxesAway(m));
    marks.margins = m; marks.aspect = aspect; marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    marks.interact = (svg, st, {source}) => {
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - m.marginLeft - m.marginRight, ih = H - m.marginTop - m.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      st.items ??= new Map();
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      const groups = [...svg.querySelectorAll("g.lop-tiles")];
      (groups.at(-1) ?? svg).after(layer);
      const PX = (x, y) => [m.marginLeft + x * iw, m.marginTop + (1 - y) * ih];
      const colourOf = new Map();   // the colour of every coloured tile, read from the drawn rectangles
      if (coloured.length && groups[0]) [...groups[0].querySelectorAll(":scope > rect")].forEach((e, n) => { if (coloured[n]) colourOf.set(coloured[n], e.getAttribute("fill")); });
      // the names of the categories inside the tiles: all of them where they fit, else the last one, else none
      const full = [...svg.querySelectorAll("g.lop-mlabels text")], short = [...svg.querySelectorAll("g.lop-mshort text")], shortOf = new Map(innerShort.map((t, n) => [t, short[n]]));
      const wide = (txt) => Math.max(...String(txt).split("\n").map((l) => l.length)) * labelSize * 0.56 + 8;
      if (full.length === inner.length && short.length === innerShort.length) inner.forEach((t, n) => {
        const w = (t.x2 - t.x1) * iw, h = (t.y2 - t.y1) * ih, lines = t.t.split("\n").length, big = wide(t.t) <= w && h >= lines * (labelSize + 2) + 2, tiny = t.s && wide(t.s) <= w && h >= labelSize + 4;
        full[n].style.display = big ? "" : "none"; if (shortOf.get(t)) shortOf.get(t).style.display = !big && tiny ? "" : "none";
      });
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const at = (e) => {
        const p = toSvg(e), u = (p.x - m.marginLeft) / iw, v = 1 - (p.y - m.marginTop) / ih;
        const k = tiles.findIndex((t) => u >= t.x1 && u <= t.x2 && v >= t.y1 && v <= t.y2);
        if (k >= 0) return {id: "t" + k, rows: tiles[k].rows};
        const j = dirs[0] === "x" ? (v > 1 && v < 1 + 20 / ih ? top.findIndex((b) => u >= b.x1 && u <= b.x2) : -1) : (u < 0 && u > -(m.marginLeft - 6) / iw ? top.findIndex((b) => v >= b.y1 && v <= b.y2) : -1);
        return j >= 0 ? {id: "c" + j, rows: top[j].rows} : null;
      };
      const commit = () => {
        if (!st.items.size) return co.select(source, null);
        const picked = new Set(); for (const list of st.items.values()) for (const r of list) picked.add(r);
        co.select(source, picked);
      };
      const choose = (id, list, e) => {
        if (!co.tiers.select) return;
        const add = e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (st.items.has(id)) st.items.delete(id); else st.items.set(id, list); }
        else if (st.items.size === 1 && st.items.has(id)) st.items.clear();
        else { st.items.clear(); st.items.set(id, list); }
        commit();
      };
      svg.style.cursor = "default";
      svg.addEventListener("click", (e) => {
        const h = at(e);
        if (h) choose(h.id, h.rows, e);
        else if (co.tiers.select && st.items.size && !e.target.closest('g[aria-label="tip"]')) { st.items.clear(); commit(); }
      });
      let last = "";
      svg.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const h = at(e), id = h?.id ?? "";
        svg.style.cursor = id && co.tiers.select ? "pointer" : "default";
        if (id === last) return; last = id;
        co.setHover(h ? h.rows : null);
      });
      svg.addEventListener("pointerleave", () => { if (last) { last = ""; co.setHover(null); } });
      // the selected share of a tile: a part from its bottom edge, as high as the share of its rows that are in the set
      const paint = (set, strength) => {
        const n = new Array(tiles.length).fill(0);
        for (const r of set) if (tileOf[r] !== undefined) n[tileOf[r]]++;
        tiles.forEach((t, k) => {
          if (!n[k]) return;
          const [xa, ya] = PX(t.x1, t.y1), [xb, yb] = PX(t.x2, t.y2), h = (ya - yb) * (n[k] / t.count), colour = colourOf.get(t), e = document.createElementNS(NS, "rect");
          for (const [a, v] of Object.entries({x: xa, y: ya - h, width: xb - xa, height: h, rx: 3, fill: colour ?? plainFill ?? "currentColor", "fill-opacity": strength * (colour || plainFill ? 1 : 0.6)})) e.setAttribute(a, v);
          layer.append(e);
        });
      };
      const restyle = () => {
        if (st.items.size && !co.hasClause(source)) st.items.clear();
        const sel = co.selection, hov = co.hover;
        layer.replaceChildren();
        for (const g of groups) { g.style.fillOpacity = sel ? 0.12 : ""; g.style.strokeOpacity = sel ? 0.3 : ""; }
        if (sel) paint(sel, 0.9);
        if (hov) paint(hov, 1);
      };
      return {restyle};
    };
    const w = 640;
    marks.plotOptions = {x: {axis: null, domain: [0, 1]}, y: {axis: null, domain: [0, 1]}, width: w + m.marginLeft + m.marginRight, height: w * aspect + m.marginTop + m.marginBottom, ...m};
    return marks;
  }

  // Lop.upset(data, {sets, order, minSize, limit, labels, tip, …}): an UpSet plot (Lex et al. 2014): which combinations of sets the rows belong to. Bars above show how many rows
  // are in exactly one combination of sets (the matrix below marks the sets of it), bars at the left show the size of every set. Like the other Lop charts: Plot marks in an internal
  // coordinate system (one unit = one column = one row of the matrix), fills the width of the cell, takes part in a Coordinator.
  // attr: or instead of sets (never both) one or more categorical columns ["species", "island", "sex"]: every value is a set, every column a group of sets (a row is in one set of each group,
  //   a missing value in none), so the combinations are the paths through the columns. Names of the columns: labels.
  // sets: columns with true / false (or 1 / 0, "yes" / "no") ["rainy", "windy"]; or an object of tests {rainy: (d) => d.precipitation > 0}; or [{name, test}];
  //   or one column that holds a list of set names for every row ("genres": ["Comedy", "Drama"]).
  // order: "size" (the biggest combination first, default), "degree" (the fewest sets first) or "sets" (as the sets are given). minSize: smallest combination shown (default 1),
  // limit: the most combinations shown (default 30). Rows that are in no set are left out.
  // fill: a column (or a function of the row) whose values colour the bars: every bar is stacked by the values of its rows (Plot's colour scale and legend), rows without a value stay neutral.
  //   The dots of a set whose rows all have the same value (e.g. the species rows) get that colour too. Or a plain CSS colour for all bars. The selected share is drawn in the colour of its segment.
  // barBaseColor, barSelectionBaseColor: the bars and the selected share in them (a CSS colour, default "currentColor"; the selected share is drawn darker).
  // Click a bar or anywhere in a column: the rows of that combination; click a set (its name, bar or row): all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  // The sets of an UpSet plot or a burger chart, and what depends only on them (shared by Lop.upset and Lop.burger): the sets (attr: every value of some columns, or sets: tests),
  // the fill values of the rows, the combinations (rows in exactly the same sets) and the rows of every set.
  function analyse(rows, o, who) {
    try {
      const {sets: setsOpt, attr: attrOpt, fill: fillOpt, order = "size", minSize = 1, limit = 30, labels = {}} = o;
      const fillFn = typeof fillOpt === "function" ? fillOpt : typeof fillOpt === "string" && rows.some((r) => r && typeof r === "object" && fillOpt in r) ? (r) => r?.[fillOpt] : null;
      if (fillOpt != null && !fillFn && (typeof fillOpt !== "string" || (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", fillOpt)))) throw new Error(`Lop.upset: fill takes a column of the data, a function of the row or a CSS colour, not ${JSON.stringify(fillOpt)}.`);
      if (!["size", "degree", "sets"].includes(order)) throw new Error(`Lop.upset: order "${order}" is unknown. Use "size" (default), "degree" or "sets".`);
      if (!rows.length) throw new Error("Lop.upset: the data has no rows.");
      const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
      const yes = (v) => v === true || v === 1 || (typeof v === "string" && ["true", "yes", "y", "1"].includes(v.trim().toLowerCase()));
      // the sets: [{name, test(row)}]
      let sets, groupNames = null;
      if (attrOpt != null && setsOpt != null) throw new Error("Lop.upset: give either sets or attr, not both.");
      if (attrOpt != null) {   // categorical columns: every value of a column is a set, every column a group of sets
        const cols = [].concat(attrOpt);
        if (!cols.length || cols.some((c) => typeof c !== "string")) throw new Error('Lop.upset: attr is a list of column names, for example ["species", "island", "sex"]');
        for (const c of cols) if (!has(c)) throw new Error(`Lop.upset: the data has no column "${c}".`);
        groupNames = cols.map((c) => labels[c] ?? label(c));
        sets = cols.flatMap((c, g) => {
          const vals = [...new Set(rows.map((r) => r?.[c]).filter((v) => v != null && v !== "" && !(typeof v === "number" && Number.isNaN(v))))].sort(d3.ascending);
          return vals.map((v) => ({name: String(v), full: `${groupNames[g]}: ${v}`, group: g, test: (r) => r?.[c] === v}));
        });
      } else if (typeof setsOpt === "string") {   // one column with a list of set names for every row
        if (!has(setsOpt)) throw new Error(`Lop.upset: the data has no column "${setsOpt}".`);
        const names = [...new Set(rows.flatMap((r) => [].concat(r?.[setsOpt] ?? []).map(String)))].sort(d3.ascending);
        sets = names.map((name) => ({name, test: (r) => [].concat(r?.[setsOpt] ?? []).map(String).includes(name)}));
      } else if (Array.isArray(setsOpt)) {
        sets = setsOpt.map((c) => {
          if (typeof c === "string") { if (!has(c)) throw new Error(`Lop.upset: the data has no column "${c}".`); return {name: labels[c] ?? label(c), test: (r) => yes(r?.[c])}; }
          if (c && typeof c.test === "function") return {name: String(c.name ?? "set"), test: c.test};
          throw new Error("Lop.upset: sets are column names or {name, test: (row) => true / false}");
        });
      } else if (plain(setsOpt)) {
        sets = Object.entries(setsOpt).map(([name, test]) => { if (typeof test !== "function") throw new Error(`Lop.upset: sets.${name} must be a function (row) => true / false`); return {name, test}; });
      } else throw new Error('Lop.upset needs sets: columns with true / false ["rainy", "windy"], an object of tests {rainy: (d) => d.precipitation > 0}, or the column that lists the sets of every row; or attr: categorical columns ["species", "island"], every value is a set');
      if (sets.length < 2) throw new Error("Lop.upset: at least two sets are needed.");
      sets.forEach((s) => { s.full ??= s.name; s.group ??= 0; });
      const k = sets.length;
      // fill: the rows get the value of a column (or function); the bars are stacked by these values, the rows without a value stay neutral
      const fvRaw = rows.map((r) => (fillFn ? fillFn(r) : null)).map((v) => (v == null || v === "" || (typeof v === "number" && Number.isNaN(v)) ? null : v));
      const fvals = fillFn ? [...new Set(fvRaw.filter((v) => v != null))].sort(d3.ascending) : [], nv = fvals.length, fvIdx = fvRaw.map((v) => (v == null ? nv : fvals.indexOf(v)));   // nv = no value
      const fillLabel = typeof fillOpt === "string" && fillFn ? labels[fillOpt] ?? label(fillOpt) : "fill";
      // every row: the sets it is in; the combinations (rows that are in exactly the same sets)
      const bits = rows.map((r) => sets.map((s) => (s.test(r) ? 1 : 0)));
      const groups = new Map();
      bits.forEach((b, r) => { const key = b.join(""); if (!key.includes("1")) return; if (!groups.has(key)) groups.set(key, {key, in: b.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), rows: []}); groups.get(key).rows.push(r); });
      let combos = [...groups.values()].filter((g) => g.rows.length >= minSize);
      combos.sort((a, b) => (order === "degree" ? a.in.length - b.in.length : order === "sets" ? a.in[0] - b.in[0] || a.in.length - b.in.length : 0) || b.rows.length - a.rows.length || (a.key < b.key ? -1 : 1));
      combos = combos.slice(0, Math.max(1, limit));
      if (!combos.length) throw new Error("Lop.upset: no combination of sets has at least " + minSize + " row(s).");
      const m = combos.length, comboOf = new Map(combos.map((g, i) => [g.key, i]));
      const setRows = sets.map((_, i) => rows.map((_, r) => r).filter((r) => bits[r][i]));
      return {fillFn, sets, groupNames, k, fvals, nv, fvIdx, fillLabel, bits, combos, m, comboOf, setRows};
    } catch (e) { if (e?.message) e.message = e.message.replace(/^Lop\.upset/, who); throw e; }
  }

  function upset(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "fill", {attrOnly: true}); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {x: _x, y: _y, coordinator: _co, sets: setsOpt, attr: attrOpt, fill: fillOpt, order = "size", minSize = 1, limit = 30, labels = {}, tip, axes = false, barBaseColor = typeof fillOpt === "string" && !rows.some((r) => r && typeof r === "object" && fillOpt in r) ? fillOpt : "currentColor", barSelectionBaseColor = barBaseColor, fillOpacity = 0.3} = o;
    for (const [k, v] of Object.entries({barBaseColor, barSelectionBaseColor})) {
      if (typeof v !== "string" || (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", v))) throw new Error(`Lop.upset: ${k} takes a colour (a CSS colour such as "steelblue" or "currentColor"), not ${JSON.stringify(v)}.`);
    }
    const {fillFn, sets, groupNames, k, fvals, nv, fvIdx, fillLabel, bits, combos, m, comboOf, setRows} = analyse(rows, o, "Lop.upset");
    const maxSize = d3.max(combos, (g) => g.rows.length), maxSet = d3.max(setRows, (l) => l.length) || 1;
    // the unit system: columns 0 … m, the matrix rows below 0 (row j between -j - 1 and -j), the bars above 0; the bars of the sets at the left, between -LS and -0.4
    const LS = 4, B = 6, BH = B - 1, x0 = -LS, y0 = -k, wu = LS + m, hu = B + k;
    const text = (g) => `${g.in.map((i) => sets[i].full).join(" + ")}\n${g.rows.length} of ${rows.length} rows (${((100 * g.rows.length) / rows.length).toFixed(1)}%)`;
    const stext = (i) => `${sets[i].full}\n${setRows[i].length} of ${rows.length} rows in the set`;
    const marks = [];
    marks.push(Plot.rect([{x1: x0, x2: m, y1: y0, y2: B}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    marks.push(Plot.rect(sets.map((_, j) => j).filter((j) => (groupNames ? sets[j].group : j) % 2 === 0).map((j) => ({y1: -j - 1, y2: -j})), {x1: x0, x2: m, y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.06}));   // every other row of the matrix
    const per = (list) => { const c = new Array(nv + 1).fill(0); for (const r of list) c[fvIdx[r]]++; return c; };   // rows per fill value (the last: no value)
    const comboCnt = combos.map((g) => per(g.rows)), setCnt = setRows.map(per), comboStart = comboCnt.map((c) => d3.cumsum([0, ...c])), setStart = setCnt.map((c) => d3.cumsum([0, ...c]));
    const sc = (LS - 0.6) / maxSet, vtext = (c, v, total) => (fillFn ? `\n${fillLabel}: ${v < nv ? fvals[v] : "(no value)"}: ${c} of ${total} rows` : "");
    const comboSeg = [], setSeg = [];
    combos.forEach((g, i) => comboCnt[i].forEach((c, v) => { if (c) comboSeg.push({x1: i + 0.2, x2: i + 0.8, y1: (comboStart[i][v] / maxSize) * BH, y2: (comboStart[i][v + 1] / maxSize) * BH, text: text(g) + vtext(c, v, g.rows.length), v: v < nv ? fvals[v] : null}); }));
    sets.forEach((_, j) => setCnt[j].forEach((c, v) => { if (c) setSeg.push({x1: -0.4 - setStart[j][v + 1] * sc, x2: -0.4 - setStart[j][v] * sc, y1: -j - 0.8, y2: -j - 0.2, text: stext(j) + vtext(c, v, setRows[j].length), v: v < nv ? fvals[v] : null}); }));
    const barMarks = (list, cls) => {   // coloured segments first (Plot's colour scale and legend), the rest in the base colour
      const base = {x1: "x1", x2: "x2", y1: "y1", y2: "y2", className: cls};
      if (tip) { base.title = "text"; base.tip = plain(tip) ? tip : true; }
      const col = list.filter((d) => d.v != null), neu = list.filter((d) => d.v == null);
      if (col.length) marks.push(Plot.rect(col, {...base, fill: "v", fillOpacity: 0.6}));
      if (neu.length) marks.push(Plot.rect(neu, {...base, fill: barBaseColor, fillOpacity}));
    };
    barMarks(setSeg, "lop-usets"); barMarks(comboSeg, "lop-ubars");
    marks.push(Plot.text(combos.map((g, i) => ({x: i + 0.5, y: (g.rows.length / maxSize) * BH, t: String(g.rows.length)})), {x: "x", y: "y", text: "t", lineAnchor: "bottom", dy: -2, fontSize: 10, fill: "currentColor", fillOpacity: 0.8}));
    // the matrix: a line through the sets of a combination, a filled circle for every set that is in it, a light one for the others
    const lines = combos.filter((g) => g.in.length > 1).map((g) => ({x1: combos.indexOf(g) + 0.44, x2: combos.indexOf(g) + 0.56, y1: -g.in.at(-1) - 0.5, y2: -g.in[0] - 0.5}));
    if (lines.length) marks.push(Plot.rect(lines, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.85, className: "lop-ulines"}));
    const dots = (list, op, fill = "currentColor", cls = "lop-udots") => list.length && Plot.rect(list, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", rx: "50%", fill, fillOpacity: op, className: cls});
    // with fill: the dots of a set whose rows all have the same fill value (the species rows when species is a column to show) get that colour
    const pure = sets.map((_, j) => { const c = setCnt[j], v = c.findIndex((n) => n > 0); return nv && v >= 0 && v < nv && c.every((n, u) => u === v || !n) ? fvals[v] : null; });
    const all = combos.flatMap((g, i) => sets.map((_, j) => ({x1: i + 0.15, x2: i + 0.85, y1: -j - 0.85, y2: -j - 0.15, inSet: g.in.includes(j), v: pure[j]})));
    for (const d of [dots(all.filter((d) => !d.inSet), 0.1, "currentColor", "lop-uoff"), dots(all.filter((d) => d.inSet && d.v == null), 0.85), dots(all.filter((d) => d.inSet && d.v != null), 0.85, "v")]) if (d) marks.push(d);
    marks.push(Plot.text(sets.map((s, j) => ({x: x0, y: -j - 0.5, t: s.name})), {x: "x", y: "y", text: "t", textAnchor: "end", dx: -8, fontSize: 11, fontWeight: "bold", fill: "currentColor", fillOpacity: 0.75, className: "lop-uattr"}));
    const nameW = d3.max(sets, (s) => s.name.length) * 6.6 + 22, gl = groupNames ? 16 : 0;
    if (groupNames) {   // attr: a thin line between the groups and the name of the column, turned, at the left of the names
      const cuts = sets.map((s, j) => j).filter((j) => j > 0 && sets[j].group !== sets[j - 1].group).map((j) => ({y1: -j - 0.01, y2: -j + 0.01}));
      if (cuts.length) marks.push(Plot.rect(cuts, {x1: x0, x2: m, y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.35}));
      const spans = groupNames.map((t, g) => { const js = sets.map((s, j) => (s.group === g ? j : -1)).filter((j) => j >= 0); return js.length ? {x: x0, y: -(js[0] + js.at(-1) + 1) / 2, t} : null; }).filter(Boolean);
      marks.push(Plot.text(spans, {x: "x", y: "y", text: "t", rotate: -90, textAnchor: "middle", dx: -(nameW + 8), fontSize: 10, fill: "currentColor", fillOpacity: 0.55, className: "lop-ugroup"}));
    }
    marks.push(Plot.text([{x: 0, y: B, t: "↑ rows in exactly this combination of sets"}], {x: "x", y: "y", text: "t", textAnchor: "start", lineAnchor: "top", fontSize: 10, fill: "currentColor", fillOpacity: 0.55}));
    const mm = {marginTop: 8, marginRight: 10, marginBottom: 8, marginLeft: Math.min(180, nameW) + gl};
    if (!axes) marks.push(new TakeAxesAway(mm));
    marks.margins = mm; marks.aspect = hu / wu; marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    // Selecting and highlighting. The pointer position gives the combination (a column) or the set (a row of the matrix, to the left); the selected share is drawn inside the bars.
    marks.interact = (svg, st, {source}) => {
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - mm.marginLeft - mm.marginRight, ih = H - mm.marginTop - mm.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      st.items ??= new Map();   // the picked combinations and sets: id -> rows
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      const ibars = [...svg.querySelectorAll("g.lop-ubars")], sbars = [...svg.querySelectorAll("g.lop-usets")];
      const matrix = [...svg.querySelectorAll("g.lop-udots, g.lop-ulines")];   // the dots and lines that fade when a selection exists
      ([...svg.querySelectorAll("g.lop-ubars, g.lop-udots, g.lop-uoff, g.lop-ulines")].at(-1) ?? svg).after(layer);
      const colourOf = [];   // the colour of every fill value, read from the coloured bars
      if (nv) { const cs = [...svg.querySelectorAll("g.lop-ubars")].find((g) => g.querySelector("rect[fill]")?.getAttribute("fill") !== barBaseColor), segs = comboSeg.filter((d) => d.v != null); if (cs) [...cs.querySelectorAll(":scope > rect")].forEach((e, n) => { if (segs[n]) colourOf[fvals.indexOf(segs[n].v)] = e.getAttribute("fill"); }); }
      const PX = (x, y) => [mm.marginLeft + ((x - x0) / wu) * iw, mm.marginTop + ((B - y) / hu) * ih];
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const at = (e) => {
        const p = toSvg(e);
        if (p.y < mm.marginTop || p.y > H - mm.marginBottom || p.x < 0 || p.x > W) return null;
        const u = x0 + ((p.x - mm.marginLeft) / iw) * wu, v = B - ((p.y - mm.marginTop) / ih) * hu;
        if (u >= 0 && u < m) return {i: Math.floor(u)};
        if (u < 0 && v < 0 && v >= -k) return {j: Math.floor(-v)};
        return null;
      };
      const commit = () => {
        if (!st.items.size) return co.select(source, null);
        const picked = new Set(); for (const list of st.items.values()) for (const r of list) picked.add(r);
        co.select(source, picked);
      };
      const choose = (id, list, e) => {
        if (!co.tiers.select) return;
        const add = e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (st.items.has(id)) st.items.delete(id); else st.items.set(id, list); }
        else if (st.items.size === 1 && st.items.has(id)) st.items.clear();
        else { st.items.clear(); st.items.set(id, list); }
        commit();
      };
      svg.style.cursor = "default";
      svg.addEventListener("click", (e) => {
        const h = at(e);
        if (h?.i != null) choose("i" + h.i, combos[h.i].rows, e);
        else if (h?.j != null) choose("s" + h.j, setRows[h.j], e);
        else if (co.tiers.select && st.items.size && !e.target.closest('g[aria-label="tip"]')) { st.items.clear(); commit(); }
      });
      let last = "";
      svg.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const h = at(e), id = h?.i != null ? "i" + h.i : h?.j != null ? "s" + h.j : "";
        svg.style.cursor = id ? "pointer" : "default";
        if (id === last) return; last = id;
        co.setHover(h?.i != null ? combos[h.i].rows : h?.j != null ? setRows[h.j] : null);
      });
      svg.addEventListener("pointerleave", () => { if (last) { last = ""; co.setHover(null); } });
      // how many of the rows in a set are in every combination and every set
      const paint = (set, strength) => {
        const ic = combos.map(() => new Array(nv + 1).fill(0)), sc2 = sets.map(() => new Array(nv + 1).fill(0));
        for (const r of set) { if (!bits[r]) continue; const i = comboOf.get(bits[r].join("")), v = fvIdx[r]; if (i !== undefined) ic[i][v]++; bits[r].forEach((x, j) => { if (x) sc2[j][v]++; }); }
        const mk = (attrs) => { const e = document.createElementNS(NS, "rect"); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); layer.append(e); };
        for (let v = 0; v <= nv; v++) {
          const coloured = v < nv && colourOf[v], colour = coloured || barSelectionBaseColor, soft = coloured || colour !== "currentColor" ? 1 : 0.6;   // the neutral (dark) selected share is lighter
          combos.forEach((g, i) => {
            if (!ic[i][v]) return;
            const [xa, ya] = PX(i + 0.2, ((comboStart[i][v] + ic[i][v]) / maxSize) * BH), [xb, yb] = PX(i + 0.8, (comboStart[i][v] / maxSize) * BH);
            mk({x: xa, y: ya, width: xb - xa, height: yb - ya, fill: colour, "fill-opacity": strength * soft});
          });
          sets.forEach((_, j) => {
            if (!sc2[j][v]) return;
            const [xa, ya] = PX(-0.4 - (setStart[j][v] + sc2[j][v]) * sc, -j - 0.2), [xb, yb] = PX(-0.4 - setStart[j][v] * sc, -j - 0.8);
            mk({x: xa, y: ya, width: xb - xa, height: yb - ya, fill: colour, "fill-opacity": strength * soft});
          });
        }
      };
      // the whole column of a combination that holds selected or hovered rows lights up: its line and its dots at full strength, the others fade
      const light = (sets_) => {
        const cols = new Set();
        for (const set of sets_) for (const r of set) { if (!bits[r]) continue; const i = comboOf.get(bits[r].join("")); if (i !== undefined) cols.add(i); }
        const mk = (name, attrs) => { const e = document.createElementNS(NS, name); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); layer.append(e); };
        for (const i of cols) {
          const g = combos[i];
          if (g.in.length > 1) { const [xa, ya] = PX(i + 0.44, -g.in[0] - 0.5), [xb, yb] = PX(i + 0.56, -g.in.at(-1) - 0.5); mk("rect", {x: xa, y: ya, width: xb - xa, height: yb - ya, fill: "currentColor", "fill-opacity": 0.85}); }
          for (const j of g.in) {
            const [xa, ya] = PX(i + 0.15, -j - 0.15), [xb, yb] = PX(i + 0.85, -j - 0.85), c = pure[j] != null ? colourOf[fvals.indexOf(pure[j])] : null;
            mk("rect", {x: xa, y: ya, width: xb - xa, height: yb - ya, rx: (xb - xa) / 2, fill: c ?? "currentColor", "fill-opacity": 0.85});
          }
        }
      };
      const restyle = () => {
        if (st.items.size && !co.hasClause(source)) st.items.clear();   // another chart took the selection over, or it was cleared
        const sel = co.selection, hov = co.hover;
        layer.replaceChildren();
        for (const g of matrix) g.style.fillOpacity = sel ? 0.3 : hov ? 0.45 : "";
        if (sel || hov) light([sel, hov].filter(Boolean));
        for (const g of [...ibars, ...sbars]) g.style.fillOpacity = sel ? 0.12 : "";
        if (sel) paint(sel, 0.6);
        if (hov) paint(hov, 1);
      };
      return {restyle};
    };
    const w = Math.max(360, 22 * wu);
    marks.plotOptions = {x: {axis: null, domain: [x0, m]}, y: {axis: null, domain: [y0, B]}, width: w + mm.marginLeft + mm.marginRight, height: (w * hu) / wu + mm.marginTop + mm.marginBottom, ...mm};
    return marks;
  }

  // Lop.burger(data, {sets | attr, fill, order, minSize, limit, labels, tip, …}): a burger chart (Riehmann et al. 2025): which combinations of sets the rows belong to. Every column is a
  // combination (the rows that are in exactly these sets), as wide as the number of its rows; its layers, one for every set it contains, are joined by a skewer and rounded at the top
  // and the bottom like the buns of a burger. The sets are rows, as in an UpSet plot, and the same options define them (and the same code):
  // sets: columns with true / false, an object of tests {rainy: (d) => d.precipitation > 0}, [{name, test}] or one column that lists the sets of every row; or instead (never both)
  // attr: categorical columns ["species", "island", "sex"]: every value is a set, every column a group of sets. order, minSize, limit, labels as in Lop.upset.
  // The layers are coloured by their set (Plot's colour scale and legend). fill: a column (or function of the row): the layers of a set whose rows all have the same value (the species sets) get that colour, the others stay light grey (the same as the dots in Lop.upset).
  // Or a plain CSS colour for all layers. Click a column: the rows of that combination; click a set (its name): all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  // The selected share is drawn from the left edge of every layer, in its colour.
  let clipCount = 0;
  function burger(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "fill", {attrOnly: true}); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {tip, axes = false, fillOpacity = 0.85, fill: fillOpt} = o;
    const {fillFn, sets, groupNames, k, fvals, nv, fvIdx, fillLabel, combos, m, comboOf, bits, setRows} = analyse(rows, o, "Lop.burger");
    const plainFill = fillOpt != null && !fillFn ? fillOpt : null, bySet = !fillFn && !plainFill;
    // the unit system (one unit is the same on screen in x and y): column widths add up to T, the sets are rows RH high, the counts above
    const T = 100, GAP = 0.8, WMIN = 1, RH = 5, PAD = 0.5, Bt = 3.6, x0 = 0, hu = k * RH + Bt;
    const total = d3.sum(combos, (g) => g.rows.length), ws = combos.map((g) => Math.max(WMIN, (T * g.rows.length) / total)), xs = [];
    let X = 0; ws.forEach((w) => { xs.push(X); X += w + GAP; }); X -= GAP;
    const wu = X, rowTop = (j) => -j * RH, y1Of = (j) => -(j + 1) * RH + PAD, y2Of = (j) => -j * RH - PAD;
    const text = (g) => `${g.in.map((i) => sets[i].full).join(" + ")}\n${g.rows.length} of ${rows.length} rows (${((100 * g.rows.length) / rows.length).toFixed(1)}%)`;
    const per = (list) => { const c = new Array(nv + 1).fill(0); for (const r of list) c[fvIdx[r]]++; return c; };   // rows per fill value (the last: no value)
    const comboCnt = combos.map((g) => per(g.rows));
    // with fill: only the layers of a set whose rows all have the same fill value (e.g. the species sets) get that colour, as the dots in Lop.upset; the others stay light grey
    const pure = setRows.map((list) => { const c = per(list), v = c.findIndex((n) => n > 0); return nv && v >= 0 && v < nv && c.every((n, u) => u === v || !n) ? fvals[v] : null; });
    // the layers: one shape for every (combination, set in it, fill value), rounded at the outer corners
    const series = [];
    combos.forEach((g, i) => g.in.forEach((j) => {
      const vs = comboCnt[i].map((c, v) => (c ? v : -1)).filter((v) => v >= 0);
      let xa = xs[i];
      vs.forEach((v, n) => {
        const w = (ws[i] * comboCnt[i][v]) / g.rows.length, up = j === g.in[0], down = j === g.in.at(-1);
        const colour = plainFill ? null : fillFn ? pure[j] : sets[j].name;
        series.push({id: series.length, i, j, v, x: xa, w, y1: y1Of(j), y2: y2Of(j), tl: up && n === 0, tr: up && n === vs.length - 1, bl: down && n === 0, br: down && n === vs.length - 1, c: colour, cnt: comboCnt[i][v],
          text: text(g) + (fillFn ? `\n${sets[j].full}\n${fillLabel}: ${v < nv ? fvals[v] : "(no value)"}: ${comboCnt[i][v]} of ${g.rows.length} rows` : `\n${sets[j].full}`)});
        xa += w;
      });
    }));
    const outline = (d) => {   // the corners of a layer as points: quarter circles (units are square), clockwise from the top left
      const r = Math.min(1.8, d.w / 2, (d.y2 - d.y1) / 2), x1 = d.x, x2 = d.x + d.w, pts = [], P = Math.PI;
      const corner = (on, cx, cy, a0, a1, px, py) => { if (!on) return pts.push([px, py]); for (let t = 0; t <= 4; t++) { const a = a0 + (a1 - a0) * (t / 4); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
      corner(d.tl, x1 + r, d.y2 - r, P, P / 2, x1, d.y2);
      corner(d.tr, x2 - r, d.y2 - r, P / 2, 0, x2, d.y2);
      corner(d.br, x2 - r, d.y1 + r, 0, -P / 2, x2, d.y1);
      corner(d.bl, x1 + r, d.y1 + r, -P / 2, -P, x1, d.y1);
      return pts;
    };
    const shapes = (list) => list.flatMap((d) => outline(d).map(([x, y]) => ({x, y, id: d.id, c: d.c})));
    const marks = [];
    marks.push(Plot.rect([{x1: x0, x2: X, y1: -k * RH, y2: Bt}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    const bands = sets.map((s, j) => ({y1: y1Of(j) - PAD + 0.1, y2: y2Of(j) + PAD - 0.1, c: bySet ? s.name : null, g: groupNames ? s.group : j}));   // a toned-down row for every set
    if (bySet) marks.push(Plot.rect(bands, {x1: x0, x2: X, y1: "y1", y2: "y2", fill: "c", fillOpacity: 0.12, rx: 3}));
    else marks.push(Plot.rect(bands.filter((b) => b.g % 2 === 0), {x1: x0, x2: X, y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.06, rx: 3}));
    const line = (list, fill, op) => list.length && Plot.line(shapes(list), {x: "x", y: "y", z: "id", fill, stroke: "none", fillOpacity: op, className: "lop-bl"});
    const col = series.filter((d) => d.c != null), neu = series.filter((d) => d.c == null);
    for (const d of [line(col, "c", fillOpacity), line(neu, plainFill ?? "currentColor", plainFill ? fillOpacity : 0.18)]) if (d) marks.push(d);
    const skew = combos.map((g, i) => ({x1: xs[i] + ws[i] / 2 - 0.14, x2: xs[i] + ws[i] / 2 + 0.14, y1: y1Of(g.in.at(-1)) + (RH - 2 * PAD) / 2, y2: y2Of(g.in[0]) - (RH - 2 * PAD) / 2, n: g.in.length})).filter((d) => d.n > 1);
    if (skew.length) marks.push(Plot.rect(skew, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.7}));
    marks.push(Plot.text(combos.map((g, i) => ({x: xs[i] + ws[i] / 2, y: 0.2, t: String(g.rows.length)})).filter((d, i) => ws[i] >= 3.2), {x: "x", y: "y", text: "t", lineAnchor: "bottom", fontSize: 10, fill: "currentColor", fillOpacity: 0.7}));
    if (tip) marks.push(Plot.rect(series.map((d) => ({x1: d.x, x2: d.x + d.w, y1: d.y1, y2: d.y2, text: d.text})), {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0, title: "text", tip: plain(tip) ? tip : true}));
    const nameW = d3.max(sets, (s) => s.name.length) * 6.6 + 22, gl = groupNames ? 16 : 0;
    if (groupNames) {   // attr: a thin line between the groups and the name of the column, turned, at the left of the names
      const cuts = sets.map((s, j) => j).filter((j) => j > 0 && sets[j].group !== sets[j - 1].group).map((j) => ({y1: rowTop(j) - 0.05, y2: rowTop(j) + 0.05}));
      if (cuts.length) marks.push(Plot.rect(cuts, {x1: x0, x2: X, y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.35}));
      const spans = groupNames.map((t, g) => { const js = sets.map((s, j) => (s.group === g ? j : -1)).filter((j) => j >= 0); return js.length ? {x: x0, y: (rowTop(js[0]) + rowTop(js.at(-1)) - RH) / 2, t} : null; }).filter(Boolean);
      marks.push(Plot.text(spans, {x: "x", y: "y", text: "t", rotate: -90, textAnchor: "middle", dx: -(nameW + 8), fontSize: 10, fill: "currentColor", fillOpacity: 0.55, className: "lop-bgroup"}));
    }
    marks.push(Plot.text(sets.map((s, j) => ({x: x0, y: rowTop(j) - RH / 2, t: s.name})), {x: "x", y: "y", text: "t", textAnchor: "end", dx: -8, fontSize: 11, fontWeight: "bold", fill: "currentColor", fillOpacity: 0.75, className: "lop-uattr"}));
    const mm = {marginTop: 8, marginRight: 10, marginBottom: 8, marginLeft: Math.min(180, nameW) + gl};
    if (!axes) marks.push(new TakeAxesAway(mm));
    marks.margins = mm; marks.aspect = hu / wu; marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    marks.interact = (svg, st, {source}) => {
      const W = +svg.getAttribute("width"), H = +svg.getAttribute("height"), iw = W - mm.marginLeft - mm.marginRight, ih = H - mm.marginTop - mm.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      st.items ??= new Map();
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      const groups = [...svg.querySelectorAll("g.lop-bl")];
      (groups.at(-1) ?? svg).after(layer);
      const colourOf = new Map();   // the colour of every layer shape, read from the drawn paths (the coloured ones come first)
      if (col.length && groups[0]) [...groups[0].querySelectorAll(":scope > path")].forEach((e, n) => { if (col[n]) colourOf.set(col[n].id, e.getAttribute("fill")); });
      const PX = (x, y) => [mm.marginLeft + ((x - x0) / wu) * iw, mm.marginTop + ((Bt - y) / hu) * ih];
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const at = (e) => {
        const p = toSvg(e);
        if (p.y < mm.marginTop || p.y > H - mm.marginBottom || p.x < 0 || p.x > W) return null;
        const u = x0 + ((p.x - mm.marginLeft) / iw) * wu, v = Bt - ((p.y - mm.marginTop) / ih) * hu;
        if (u >= 0) { const i = xs.findIndex((x, n) => u >= x - GAP / 2 && u < x + ws[n] + GAP / 2); return i >= 0 ? {i} : null; }
        if (v < 0 && v >= -k * RH) return {j: Math.floor(-v / RH)};
        return null;
      };
      const commit = () => {
        if (!st.items.size) return co.select(source, null);
        const picked = new Set(); for (const list of st.items.values()) for (const r of list) picked.add(r);
        co.select(source, picked);
      };
      const choose = (id, list, e) => {
        if (!co.tiers.select) return;
        const add = e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (st.items.has(id)) st.items.delete(id); else st.items.set(id, list); }
        else if (st.items.size === 1 && st.items.has(id)) st.items.clear();
        else { st.items.clear(); st.items.set(id, list); }
        commit();
      };
      svg.style.cursor = "default";
      svg.addEventListener("click", (e) => {
        const h = at(e);
        if (h?.i != null) choose("i" + h.i, combos[h.i].rows, e);
        else if (h?.j != null) choose("s" + h.j, setRows[h.j], e);
        else if (co.tiers.select && st.items.size && !e.target.closest('g[aria-label="tip"]')) { st.items.clear(); commit(); }
      });
      let last = "";
      svg.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const h = at(e), id = h?.i != null ? "i" + h.i : h?.j != null ? "s" + h.j : "";
        svg.style.cursor = id ? "pointer" : "default";
        if (id === last) return; last = id;
        co.setHover(h?.i != null ? combos[h.i].rows : h?.j != null ? setRows[h.j] : null);
      });
      svg.addEventListener("pointerleave", () => { if (last) { last = ""; co.setHover(null); } });
      // the selected share of every layer shape: from its left edge, as wide as the share of its rows that are in the set of rows
      const paint = (set, strength) => {
        const ic = combos.map(() => new Array(nv + 1).fill(0));
        for (const r of set) { if (!bits[r]) continue; const i = comboOf.get(bits[r].join("")); if (i !== undefined) ic[i][fvIdx[r]]++; }
        for (const d of series) {
          const n = ic[d.i][d.v]; if (!n) continue;
          // the layer keeps its rounded shape: its outline, cut off at the selected share
          const [xa, ya] = PX(d.x, d.y2), [xb, yb] = PX(d.x + (d.w * n) / d.cnt, d.y1), e = document.createElementNS(NS, "path");
          for (const [a, v] of Object.entries({d: "M" + outline(d).map(([x, y]) => PX(x, y).join(",")).join("L") + "Z", fill: colourOf.get(d.id) ?? (plainFill ?? "currentColor"), "fill-opacity": strength * (colourOf.has(d.id) || plainFill ? 1 : 0.6)})) e.setAttribute(a, v);
          if (n < d.cnt) {
            const cp = document.createElementNS(NS, "clipPath"), r = document.createElementNS(NS, "rect"), cid = "lop-bclip-" + ++clipCount;
            cp.setAttribute("id", cid); for (const [a, v] of Object.entries({x: xa, y: ya, width: xb - xa, height: yb - ya})) r.setAttribute(a, v);
            cp.append(r); layer.append(cp); e.setAttribute("clip-path", `url(#${cid})`);
          }
          layer.append(e);
        }
      };
      const restyle = () => {
        if (st.items.size && !co.hasClause(source)) st.items.clear();
        const sel = co.selection, hov = co.hover;
        layer.replaceChildren();
        for (const g of groups) { g.style.fillOpacity = sel ? 0.12 : ""; g.style.strokeOpacity = sel ? 0.3 : ""; }
        if (sel) paint(sel, 0.9);
        if (hov) paint(hov, 1);
      };
      return {restyle};
    };
    const w = 900;
    marks.plotOptions = {x: {axis: null, domain: [x0, X]}, y: {axis: null, domain: [-k * RH, Bt]}, ...(bySet ? {color: {domain: sets.map((s) => s.name)}} : {}), width: w + mm.marginLeft + mm.marginRight, height: (w * hu) / wu + mm.marginTop + mm.marginBottom, ...mm};
    return marks;
  }

  // Lop.linear(data, {sets | attr, fill, order, minSize, limit, title, labels, tip, …}): a linear diagram (Chapman et al.; Rodgers et al.): every row is an element, drawn as one narrow column, and every
  // set is a line (a row of the diagram). Where an element belongs to a set, the line of that set is drawn through its column. The elements are ordered by their combination of sets, so that
  // elements in the same sets stand side by side and the lines become long runs. The sets are given as in Lop.upset and Lop.burger (the same code): sets (tests, columns with true / false, or a column
  // that lists the sets of a row) or attr (categorical columns: every value is a set). Rows that are in no set are left out.
  // order: how the combinations follow each other: "pattern" (default: by the first set, then the next, so that the first sets get the longest runs), "size", "degree" or "sets".
  // fill: a column (or function) colours the elements (a run ends where the value changes), a CSS colour or nothing (every set gets a colour of Plot's colour scale).
  // title: a column or a function of the row: the name of an element. With up to 100 elements the names stand under the columns, and the tooltip lists them.
  // Click a run: its rows; click a column (anywhere): the elements of that combination; click the name of a set: all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  function linear(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "fill", {attrOnly: true}); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {tip, axes = false, fillOpacity = 0.85, fill: fillOpt, order = "pattern", title: titleOpt} = o;
    if (!["pattern", "size", "degree", "sets"].includes(order)) throw new Error(`Lop.linear: order "${order}" is unknown. Use "pattern" (default), "size", "degree" or "sets".`);
    if (titleOpt != null && typeof titleOpt !== "function" && !(typeof titleOpt === "string" && rows.some((r) => r && typeof r === "object" && titleOpt in r))) throw new Error("Lop.linear: title is a column of the data or a function of the row");
    const {fillFn, sets, groupNames, k, fvals, nv, fvIdx, fillLabel, combos: combos0, bits, setRows} = analyse(rows, {...o, order: "size", limit: o.limit ?? Infinity}, "Lop.linear");
    const plainFill = fillOpt != null && !fillFn ? fillOpt : null, bySet = !fillFn && !plainFill;
    const titleFn = titleOpt == null ? co.title : typeof titleOpt === "function" ? titleOpt : (r) => r?.[titleOpt];
    const combos = [...combos0].sort((a, b) => (order === "pattern" ? (a.key < b.key ? 1 : -1) : order === "degree" ? a.in.length - b.in.length || b.rows.length - a.rows.length : order === "sets" ? a.in[0] - b.in[0] || a.in.length - b.in.length : b.rows.length - a.rows.length) || (a.key < b.key ? -1 : 1));
    // the elements in the order of the columns: by combination, inside it by fill value; comboAt: the combination of a column
    const elems = [], comboAt = [];
    combos.forEach((g, i) => { for (const r of [...g.rows].sort((a, b) => fvIdx[a] - fvIdx[b])) { elems.push({r, i, v: fvIdx[r]}); comboAt.push(i); } });
    const N = elems.length;
    const colour = (j, v) => (plainFill ? null : fillFn ? (v < nv ? fvals[v] : null) : sets[j].name);   // null: neutral grey
    // the runs: neighbouring elements in a set (with the same fill value)
    const runsOf = (member) => {
      const out = [];
      sets.forEach((_, j) => {
        let s = null;
        for (let e = 0; e <= N; e++) {
          const ok = e < N && elems[e].v !== undefined && bits[elems[e].r][j] && member(elems[e].r);
          if (s !== null && (!ok || elems[e].v !== elems[s].v)) { out.push({j, v: elems[s].v, x1: s, x2: e}); s = null; }
          if (ok && s === null) s = e;
        }
      });
      return out;
    };
    const runs = runsOf(() => true).map((d, id) => ({...d, id, c: colour(d.j, d.v), n: d.x2 - d.x1}));
    const runAt = sets.map(() => new Int32Array(N).fill(-1));
    for (const d of runs) for (let e = d.x1; e < d.x2; e++) runAt[d.j][e] = d.id;
    const rowsOfRun = (d) => elems.slice(d.x1, d.x2).map((e) => e.r);
    const names = (d) => (titleFn && d.n <= 6 ? "\n" + rowsOfRun(d).map((r) => String(titleFn(rows[r]) ?? "")).join(", ") : "");
    const text = (d) => `${sets[d.j].full}${fillFn ? `\n${fillLabel}: ${d.v < nv ? fvals[d.v] : "(no value)"}` : ""}\n${d.n} of ${rows.length} rows in this run${names(d)}`;
    const labelled = !!titleFn && N <= 100;
    const T = 0.25, H = 0.5;   // the line of a set is H of its row high, in the middle
    const y1Of = (j) => -j - T - H, y2Of = (j) => -j - T, rowTop = (j) => -j;
    const marks = [];
    marks.push(Plot.rect([{x1: 0, x2: N, y1: -k, y2: 0}], {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "none", stroke: "none"}));
    marks.push(Plot.rect(sets.map((s, j) => ({y1: -j - 1, y2: -j, g: groupNames ? s.group : j, c: bySet ? s.name : null})).filter((b) => bySet || b.g % 2 === 0), {x1: 0, x2: N, y1: "y1", y2: "y2", fill: bySet ? "c" : "currentColor", fillOpacity: bySet ? 0.1 : 0.06}));
    const draw = (list, fill, op) => list.length && Plot.rect(list.map((d) => ({x1: d.x1, x2: d.x2, y1: y1Of(d.j), y2: y2Of(d.j), c: d.c})), {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill, fillOpacity: op, className: "lop-lr"});
    const col = runs.filter((d) => d.c != null), neu = runs.filter((d) => d.c == null);
    for (const d of [draw(col, "c", fillOpacity), draw(neu, plainFill ?? "currentColor", plainFill ? fillOpacity : 0.18)]) if (d) marks.push(d);
    if (tip) marks.push(Plot.rect(runs.map((d) => ({x1: d.x1, x2: d.x2, y1: y1Of(d.j), y2: y2Of(d.j), text: text(d)})), {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0, title: "text", tip: plain(tip) ? tip : true}));
    if (labelled) marks.push(Plot.text(elems.map((e, n) => ({x: n + 0.5, t: String(titleFn(rows[e.r]) ?? "")})), {x: "x", y: -k, text: "t", rotate: -90, textAnchor: "end", dy: 8, fontSize: 8, fill: "currentColor", fillOpacity: 0.8}));
    const nameW = d3.max(sets, (s) => s.name.length) * 6.6 + 22, gl = groupNames ? 16 : 0;
    if (groupNames) {   // attr: a thin line between the groups and the name of the column, turned, at the left of the names
      const cuts = sets.map((s, j) => j).filter((j) => j > 0 && sets[j].group !== sets[j - 1].group).map((j) => ({y1: rowTop(j) - 0.02, y2: rowTop(j) + 0.02}));
      if (cuts.length) marks.push(Plot.rect(cuts, {x1: 0, x2: N, y1: "y1", y2: "y2", fill: "currentColor", fillOpacity: 0.35}));
      const spans = groupNames.map((t, g) => { const js = sets.map((s, j) => (s.group === g ? j : -1)).filter((j) => j >= 0); return js.length ? {x: 0, y: (rowTop(js[0]) + rowTop(js.at(-1)) - 1) / 2, t} : null; }).filter(Boolean);
      marks.push(Plot.text(spans, {x: "x", y: "y", text: "t", rotate: -90, textAnchor: "middle", dx: -(nameW + 8), fontSize: 10, fill: "currentColor", fillOpacity: 0.55, className: "lop-bgroup"}));
    }
    marks.push(Plot.text(sets.map((s, j) => ({x: 0, y: rowTop(j) - 0.5, t: s.name})), {x: "x", y: "y", text: "t", textAnchor: "end", dx: -8, fontSize: 11, fontWeight: "bold", fill: "currentColor", fillOpacity: 0.75, className: "lop-uattr"}));
    const mm = {marginTop: 8, marginRight: 10, marginBottom: labelled ? Math.min(120, d3.max(elems, (e) => String(titleFn(rows[e.r]) ?? "").length) * 4.8 + 16) : 8, marginLeft: Math.min(180, nameW) + gl};
    if (!axes) marks.push(new TakeAxesAway(mm));
    marks.margins = mm; marks.aspect = Math.max(0.08, k * 0.028); marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null;
    marks.interact = (svg, st, {source}) => {
      const W = +svg.getAttribute("width"), H0 = +svg.getAttribute("height"), iw = W - mm.marginLeft - mm.marginRight, ih = H0 - mm.marginTop - mm.marginBottom;
      if (!(iw > 0 && ih > 0)) return null;
      st.items ??= new Map();
      const NS = "http://www.w3.org/2000/svg", layer = document.createElementNS(NS, "g");
      layer.style.pointerEvents = "none";
      const groups = [...svg.querySelectorAll("g.lop-lr")];
      (groups.at(-1) ?? svg).after(layer);
      const fills = new Map();   // the colour of a line, by set and fill value, read from the drawn rectangles (the coloured ones come first)
      if (col.length && groups[0]) [...groups[0].querySelectorAll(":scope > rect")].forEach((e, n) => { if (col[n]) fills.set(col[n].j + "|" + col[n].v, e.getAttribute("fill")); });
      const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const at = (e) => {
        const p = toSvg(e);
        if (p.y < mm.marginTop || p.y > H0 - mm.marginBottom || p.x < 0 || p.x > W) return null;
        const j = Math.min(k - 1, Math.floor(((p.y - mm.marginTop) / ih) * k)), u = ((p.x - mm.marginLeft) / iw) * N;
        if (u < 0) return p.x < mm.marginLeft ? {j} : null;
        if (u >= N) return null;
        const id = runAt[j][Math.floor(u)];
        return id >= 0 ? {run: id} : {i: comboAt[Math.floor(u)]};
      };
      const commit = () => {
        if (!st.items.size) return co.select(source, null);
        const picked = new Set(); for (const list of st.items.values()) for (const r of list) picked.add(r);
        co.select(source, picked);
      };
      const choose = (id, list, e) => {
        if (!co.tiers.select) return;
        const add = e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (st.items.has(id)) st.items.delete(id); else st.items.set(id, list); }
        else if (st.items.size === 1 && st.items.has(id)) st.items.clear();
        else { st.items.clear(); st.items.set(id, list); }
        commit();
      };
      const listOf = (h) => (h?.run != null ? rowsOfRun(runs[h.run]) : h?.i != null ? combos[h.i].rows : h?.j != null ? setRows[h.j] : null), idOf = (h) => (h?.run != null ? "r" + h.run : h?.i != null ? "i" + h.i : h?.j != null ? "s" + h.j : "");
      svg.style.cursor = "default";
      svg.addEventListener("click", (e) => {
        const h = at(e);
        if (h) choose(idOf(h), listOf(h), e);
        else if (co.tiers.select && st.items.size && !e.target.closest('g[aria-label="tip"]')) { st.items.clear(); commit(); }
      });
      let last = "";
      svg.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const h = at(e), id = idOf(h);
        svg.style.cursor = id ? "pointer" : "default";
        if (id === last) return; last = id;
        co.setHover(listOf(h));
      });
      svg.addEventListener("pointerleave", () => { if (last) { last = ""; co.setHover(null); } });
      const paint = (set, strength) => {   // the selected elements: their runs in full strength over the faded lines
        for (const d of runsOf((r) => set.has(r))) {
          const c = fills.get(d.j + "|" + d.v), e = document.createElementNS(NS, "rect");
          const x1 = mm.marginLeft + (d.x1 / N) * iw, x2 = mm.marginLeft + (d.x2 / N) * iw, y1 = mm.marginTop + ((d.j + T) / k) * ih;
          for (const [a, v] of Object.entries({x: x1, y: y1, width: Math.max(0.6, x2 - x1), height: (H / k) * ih, fill: c ?? plainFill ?? "currentColor", "fill-opacity": strength * (c || plainFill ? 1 : 0.6)})) e.setAttribute(a, v);
          layer.append(e);
        }
      };
      const restyle = () => {
        if (st.items.size && !co.hasClause(source)) st.items.clear();
        const sel = co.selection, hov = co.hover;
        layer.replaceChildren();
        for (const g of groups) g.style.fillOpacity = sel ? 0.3 : "";   // the elements that are not selected stay visible as pale colour (0.12 vanished on the grey rows for blue and green)
        if (sel) paint(sel, 0.9);
        if (hov) paint(hov, 1);
      };
      return {restyle};
    };
    const w = 900;
    marks.plotOptions = {x: {axis: null, domain: [0, N]}, y: {axis: null, domain: [-k, 0]}, ...(bySet ? {color: {domain: sets.map((s) => s.name)}} : {}), width: w + mm.marginLeft + mm.marginRight, height: w * marks.aspect + mm.marginTop + mm.marginBottom, ...mm};
    return marks;
  }

  // Plot.plot with the settings the Lop marks bring along; what you write yourself wins.
  // A matrix is square, as a whole and in every cell: from a width of your own the height follows, and without a width the plot fills the space of its cell
  // and is laid out again when that space changes.
  const plotOf = Plot.plot.__orig ?? Plot.plot;
  const layoutOf = (list) => { for (const x of [list].flat()) if (Array.isArray(x)) { if (x.margins) return x; const r = layoutOf(x); if (r) return r; } };
  const findMark = (marks, key) => { for (const x of [marks].flat()) if (Array.isArray(x)) { if (x[key]) return x; const r = findMark(x, key); if (r) return r; } };
  const findRebuild = (marks) => findMark(marks, "rebuild");
  const substitute = (list, from, to) => (list === from ? to : Array.isArray(list) ? list.map((m) => substitute(m, from, to)) : list);

  // Reordering. enhance() makes the names of the attributes draggable and adds small arrows (move one place back / forward) to a rendered chart.
  // The texts of a name carry data-k (Names) or are the children of g.lop-attr (parasets, top down). It returns the middle of every name and a way to move one.
  // hooks: start(k, pointerPosition) when a name is grabbed, step(k, ±1) when an arrow is clicked.
  function enhance(svg, dir, hooks) {
    const hs = new Map(), add = (k, e) => hs.set(k, [...(hs.get(k) ?? []), e]);
    svg.querySelectorAll("[data-k]").forEach((e) => add(+e.getAttribute("data-k"), e));
    svg.querySelectorAll("g.lop-attr text").forEach((e, k) => add(k, e));
    if (hs.size < 2) return null;
    const vert = dir === "down", ks = [...hs.keys()], sc = svg.getScreenCTM?.() ?? {a: 1, d: 1, e: svg.getBoundingClientRect().left, f: svg.getBoundingClientRect().top};   // screen position of the drawing: if the page scales it, positions are converted back to its own units
    const ux = (x) => (x - sc.e) / sc.a, uy = (y) => (y - sc.f) / sc.d;
    const box = (k) => { const rs = hs.get(k).map((e) => e.getBoundingClientRect()); return {l: Math.min(...rs.map((r) => r.left)), r: Math.max(...rs.map((r) => r.right)), t: Math.min(...rs.map((r) => r.top)), b: Math.max(...rs.map((r) => r.bottom))}; };
    const centers = ks.map((k) => { const x = box(k); return vert ? (x.t + x.b) / 2 : (x.l + x.r) / 2; });
    const NS = "http://www.w3.org/2000/svg", arrows = document.createElementNS(NS, "g");
    arrows.setAttribute("font-size", 10); arrows.setAttribute("text-anchor", "middle"); arrows.setAttribute("fill", "currentColor");
    const arrow = (ch, x, y, k, step) => {
      const t = document.createElementNS(NS, "text");
      t.textContent = ch; t.setAttribute("x", x); t.setAttribute("y", y); t.setAttribute("dominant-baseline", "central"); t.setAttribute("fill-opacity", 0.35); t.style.cursor = "pointer";
      t.addEventListener("pointerenter", () => t.setAttribute("fill-opacity", 1)); t.addEventListener("pointerleave", () => t.setAttribute("fill-opacity", 0.35));
      t.addEventListener("click", () => hooks.step(k, step)); arrows.append(t);
    };
    const edge = ux(Math.min(...ks.map((k) => box(k).l)));   // the arrows of a column of names stand in one line
    for (const k of ks) {
      const x = box(k), l = ux(x.l), r = ux(x.r), cy = uy((x.t + x.b) / 2);
      if (vert) { if (k > 0) arrow("▲", edge - 10, cy - 6, k, -1); if (k < ks.length - 1) arrow("▼", edge - 10, cy + 6, k, 1); }
      else { if (k > 0) arrow("◀", l - 10, cy, k, -1); if (k < ks.length - 1) arrow("▶", r + 10, cy, k, 1); }
      for (const el of hs.get(k)) {
        el.style.cursor = "grab"; el.style.touchAction = "none"; el.style.userSelect = "none";
        el.addEventListener("pointerdown", (ev) => { ev.preventDefault(); hooks.start(k, vert ? ev.clientY : ev.clientX); });
      }
    }
    svg.append(arrows);
    // the dragged name follows the pointer (d pixels from its place) and is shown in full strength
    const home = new Map(), shift = (k, d) => hs.get(k)?.forEach((t) => { if (!home.has(t)) home.set(t, t.getAttribute("transform") ?? ""); const o = home.get(t);   // the original place: shift is called again on every move, the offsets must not add up
      const u = vert ? d / sc.d : d / sc.a; t.setAttribute("transform", `translate(${vert ? 0 : u},${vert ? u : 0}) ${o}`); t.style.opacity = 1; t.style.fill = "#2563eb"; t.style.cursor = "grabbing"; });
    return {centers, shift};
  }

  // Lop.highlight(co, mark): makes a plain Plot mark take part in a Coordinator. The mark must draw one element per row of co.data (dot, text, tick, rule, link,
  // rect / bar, cell, image …): in a selection of any chart the selected rows stay as they are and the others fade, the row under the pointer is drawn strong
  // (and tells the other charts). Returns the mark itself.   Plot.dot(co.data, {x: "a", y: "b"})  ->  Lop.highlight(co, Plot.dot(co.data, {x: "a", y: "b"}))
  function highlight(co, mark) {
    if (!co?.isCoordinator) throw new Error("Lop.highlight(co, mark): the first argument must be a Coordinator, made with Coordinator(data)");
    if (!mark || typeof mark.render !== "function") throw new Error("Lop.highlight(co, mark): the second argument must be a Plot mark, for example Plot.dot(co.data, {…})");
    if (mark.data && mark.data.length !== co.data.length) throw new Error(`Lop.highlight: the mark has ${mark.data.length} rows, the coordinator ${co.data.length}. Give the mark co.data.`);
    const render = mark.render;
    mark.render = function (index, scales, values, dimensions, context) {
      const g = render.apply(this, arguments);
      const els = g ? [...g.children] : [];
      if (!els.length || els.length !== index.length) return g;   // not one element per row (a line, an area …): nothing to highlight
      const rowOf = new Map(els.map((e, q) => [e, index[q]])), radius = new Map(els.map((e) => [e, e.tagName === "circle" ? e.getAttribute("r") : null]));
      const brushing = () => g.ownerSVGElement?.hasAttribute("data-brushing");
      const elOf = (t) => { while (t && t.parentNode !== g) t = t.parentNode; return rowOf.has(t) ? t : null; };
      g.addEventListener("pointerover", (e) => { const t = elOf(e.target); if (t && !brushing()) co.setHover([rowOf.get(t)]); });
      g.addEventListener("pointerout", (e) => { if (elOf(e.target) && !brushing()) co.setHover(null); });
      const restyle = () => {
        const sel = co.selection, hov = co.hover;
        for (const e of els) {
          const r = rowOf.get(e), big = radius.get(e);
          if (!sel && !hov) { e.style.removeProperty("opacity"); e.style.removeProperty("stroke"); e.style.removeProperty("stroke-width"); if (big != null) e.setAttribute("r", big); continue; }
          const on = hov?.has(r);
          if (on || (sel && sel.has(r))) e.style.opacity = 1; else if (sel) e.style.opacity = 0.06; else e.style.removeProperty("opacity");   // a hover alone leaves the others as they are
          if (on) { e.style.stroke = "currentColor"; e.style.strokeWidth = 1.5; if (big != null) e.setAttribute("r", big * 1.8); }
          else { e.style.removeProperty("stroke"); e.style.removeProperty("stroke-width"); if (big != null) e.setAttribute("r", big); }
        }
      };
      co.subscribe(restyle, g);
      restyle();
      return g;
    };
    return mark;
  }

  // Lop.brush(co, {x, y}): a brush for a plain Plot chart, as a mark to put last in the marks. Drag a rectangle (x and y), a band across the chart (only x or only y):
  // the rows whose x / y values (a column name or a function (d, i) => value) lie inside are the selection of this chart; drag inside the rectangle to move it, click to take it away.
  // The marks that draw the rows (Plot.dot …) must use the same scales; Lop.highlight(co, …) makes them show the selection.
  class Brush extends Plot.Mark {
    constructor(co, o) { super([0], {}, {}, {}); this.co = co; this.o = o; this.box = null; }   // box: the brush as fractions of the plot area, it survives a redraw of the chart
    render(index, scales, channels, dimensions, context) {
      const {co, o} = this, doc = context?.document ?? document, NS = "http://www.w3.org/2000/svg", rows = co.data;
      const {width: W, height: H, marginTop: mt, marginRight: mr, marginBottom: mb, marginLeft: ml} = dimensions, iw = W - ml - mr, ih = H - mt - mb;
      const get = (f) => (typeof f === "function" ? f : (d) => d?.[f]);
      const fx = o.x != null ? get(o.x) : null, fy = o.y != null ? get(o.y) : null;
      if ((fx && !scales.x) || (fy && !scales.y)) throw new Error("Lop.brush: the chart has no " + (fx && !scales.x ? "x" : "y") + " scale (a mark with that channel must be in the chart)");
      const where = (sc, f) => rows.map((d, k) => { const v = f(d, k); if (v == null || v !== v) return NaN; const q = sc(v); const bw = typeof sc.bandwidth === "function" ? sc.bandwidth() : sc.bandwidth; return +q + (bw ? bw / 2 : 0); });
      let xs = null, ys = null;   // the place of every row, when it is first needed
      const g = doc.createElementNS(NS, "g");
      g.style.pointerEvents = "none";
      const style = doc.createElementNS(NS, "style"); style.textContent = 'svg[data-brushing] g[aria-label="tip"] { display: none }'; g.append(style);
      const rect = doc.createElementNS(NS, "rect");
      rect.setAttribute("fill", "currentColor"); rect.setAttribute("fill-opacity", 0.12); rect.setAttribute("stroke", "currentColor"); rect.setAttribute("stroke-opacity", 0.7); rect.style.display = "none";
      g.append(rect);
      const draw = () => {
        const b = this.box; rect.style.display = b ? "" : "none";
        if (!b) return;
        rect.setAttribute("x", ml + b.x[0] * iw); rect.setAttribute("width", Math.max(1, (b.x[1] - b.x[0]) * iw));
        rect.setAttribute("y", mt + b.y[0] * ih); rect.setAttribute("height", Math.max(1, (b.y[1] - b.y[0]) * ih));
      };
      const commit = () => {
        const b = this.box;
        if (!b) return co.select(this, null);
        if (fx && !xs) xs = where(scales.x, fx);
        if (fy && !ys) ys = where(scales.y, fy);
        const x0 = ml + b.x[0] * iw, x1 = ml + b.x[1] * iw, y0 = mt + b.y[0] * ih, y1 = mt + b.y[1] * ih, picked = [];
        for (let k = 0; k < rows.length; k++) if ((!fx || (xs[k] >= x0 && xs[k] <= x1)) && (!fy || (ys[k] >= y0 && ys[k] <= y1))) picked.push(k);
        co.select(this, picked);
      };
      const restyle = () => { if (this.box && !co.hasClause(this)) { this.box = null; draw(); } };   // another chart took the selection over, or it was cleared
      co.subscribe(restyle, g);
      queueMicrotask(() => {
        const svg = g.ownerSVGElement;
        if (!svg) return;
        svg.style.userSelect = "none"; svg.style.webkitUserSelect = "none"; svg.addEventListener("selectstart", (e) => e.preventDefault());   // dragging must not select the texts of the chart
        const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
        const unit = (q) => [Math.min(1, Math.max(0, (q.x - ml) / iw)), Math.min(1, Math.max(0, (q.y - mt) / ih))];
        svg.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 || !co.tiers.select) return;
          const p = toSvg(e), [u0, v0] = unit(p);
          if (p.x < ml || p.x > W - mr || p.y < mt || p.y > H - mb) return;
          e.preventDefault(); e.stopImmediatePropagation();   // Plot's own handlers (tooltip, pinning it) do not see this press
          svg.setAttribute("data-brushing", "");
          const b0 = this.box, inside = b0 && u0 >= b0.x[0] && u0 <= b0.x[1] && v0 >= b0.y[0] && v0 <= b0.y[1], was = b0 && {x: b0.x.slice(), y: b0.y.slice()};
          let moved = false;
          const move = (ev) => {
            ev.stopImmediatePropagation();
            const q = toSvg(ev), [u1, v1] = unit(q);
            if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 3) moved = true;
            if (inside) {
              const dx = fx ? Math.min(1 - was.x[1], Math.max(-was.x[0], u1 - u0)) : 0, dy = fy ? Math.min(1 - was.y[1], Math.max(-was.y[0], v1 - v0)) : 0;
              this.box = {x: [was.x[0] + dx, was.x[1] + dx], y: [was.y[0] + dy, was.y[1] + dy]};
            } else this.box = {x: fx ? [Math.min(u0, u1), Math.max(u0, u1)] : [0, 1], y: fy ? [Math.min(v0, v1), Math.max(v0, v1)] : [0, 1]};
            draw(); commit();
          };
          const up = () => {
            window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
            svg.removeAttribute("data-brushing");
            if (!moved) { this.box = null; draw(); commit(); }   // a click: the brush goes away
          };
          window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
        }, true);   // capture: before the handlers of Plot's tooltip on the same chart
      });
      draw();
      return g;
    }
  }
  const brush = (co, o = {}) => {
    if (!co?.isCoordinator) throw new Error("Lop.brush(co, {x, y}): the first argument must be a Coordinator, made with Coordinator(data)");
    if (o.x == null && o.y == null) throw new Error("Lop.brush(co, {x, y}): give x, y or both (a column name or a function)");
    return new Brush(co, o);
  };

  // Lop.line(data, {x, y, z, stroke, brush, tip, …}): a line chart that takes part in a Coordinator. It is a mark like Plot.line, so everything of Plot.line works (stroke, curve, marker, tip,
  // title, strokeWidth, sort …): the data are the rows, x and y a column, a function (d, i) or an array. z (or a stroke given as a column) makes one line for every value: several series.
  // Rows of a series must be in the order of x, as for Plot.line (or use sort: {channel: "x"}).
  // With a Coordinator (co instead of the data): the point near the pointer is the hovered row (and its line is drawn strong in every chart that shows it), and the rows that other
  // charts (or the table) have selected stay drawn in full strength while the rest of the lines fades; single selected rows get a dot. The chart itself brushes with a band across
  // the x axis (brush: "x", the default; "xy" a rectangle, "y" a band across y, false none): the rows inside are the selection of this chart, as in Lop.brush.
  // Without a Coordinator the chart brings its own: brushing and hover work in this chart alone.
  function line(data, o = {}) {
    const co = o.coordinator ?? (data?.isCoordinator ? data : null) ?? Coordinator(data);
    const rows = Array.from(o.coordinator?.data ?? (data?.isCoordinator ? data.data : data) ?? []);
    o = withDefaults(co, o, "categorical");
    const o0 = o; o = withColor(co, o, "stroke"); const dyed = o !== o0;   // the colour of the Coordinator (dye), when the chart has none of its own
    const {x, y, z, coordinator: _co, brush: brushMode = "x", ...rest} = o;
    if (x == null || y == null) throw new Error("Lop.line: give x and y, for example Lop.line(data, {x: \"date\", y: \"close\"})");
    if (!["x", "y", "xy", false, null].includes(brushMode)) throw new Error(`Lop.line: brush is "x", "y", "xy" or false, not "${brushMode}"`);
    const has = (key) => rows.some((r) => r && typeof r === "object" && key in r);
    const fn = (v) => (typeof v === "function" ? v : Array.isArray(v) || ArrayBuffer.isView(v) ? (d, k) => v[k] : typeof v === "string" && has(v) ? (d) => d?.[v] : plain(v) && "value" in v ? fn(v.value) : null);
    const keyFn = fn(z !== undefined ? z : rest.stroke);   // which line a row belongs to (none: one line)
    for (const [k, v] of Object.entries({x, y})) if (typeof v === "string" && !has(v)) throw new Error(`Lop.line: the data has no column "${v}" for ${k}.`);
    const brushOf = (v) => (typeof v === "string" ? v : fn(v));
    const CURVES = {linear: d3.curveLinear, step: d3.curveStep, "step-before": d3.curveStepBefore, "step-after": d3.curveStepAfter, basis: d3.curveBasis, cardinal: d3.curveCardinal, "catmull-rom": d3.curveCatmullRom, "monotone-x": d3.curveMonotoneX, "monotone-y": d3.curveMonotoneY, natural: d3.curveNatural, bump: d3.curveBumpX, "bump-x": d3.curveBumpX, "bump-y": d3.curveBumpY};
    const curve = typeof rest.curve === "string" ? CURVES[rest.curve] ?? d3.curveLinear : d3.curveLinear;
    const mark = Plot.line(rows, {x, y, ...(z !== undefined ? {z} : {}), ...rest});
    const render = mark.render;
    mark.render = function (index, scales, values) {
      const g = render.apply(this, arguments), NS = "http://www.w3.org/2000/svg", doc = g?.ownerDocument ?? document;
      const X = values.x, Y = values.y;
      if (!g || !X || !Y) return g;
      const ok = (i) => Number.isFinite(X[i]) && Number.isFinite(Y[i]);
      const groups = new Map();   // the lines in the order Plot draws them, with the rows of each
      for (const i of index) { const key = keyFn ? keyFn(rows[i], i) : null; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
      const paths = [...g.querySelectorAll(":scope > path")], series = paths.length === groups.size ? [...groups.values()] : [];
      const seriesOf = new Map(); series.forEach((s, j) => s.forEach((i) => seriesOf.set(i, j)));
      const layer = doc.createElementNS(NS, "g"); layer.style.pointerEvents = "none"; g.append(layer);
      const mk = d3.line().x((i) => X[i]).y((i) => Y[i]).curve(curve);
      const restyle = () => {
        const sel = co.selection, hov = co.hover, hot = new Set();
        if (hov) for (const i of hov) if (seriesOf.has(i)) hot.add(seriesOf.get(i));
        paths.forEach((p, j) => {
          if (sel) p.style.strokeOpacity = hot.has(j) ? 0.35 : 0.12; else if (hot.has(j)) p.style.strokeOpacity = 1; else p.style.removeProperty("stroke-opacity");
          if (hot.has(j)) p.style.strokeWidth = 2.5; else p.style.removeProperty("stroke-width");
        });
        layer.replaceChildren();
        const dot = (i, r, w) => { const c = doc.createElementNS(NS, "circle"); c.setAttribute("cx", X[i]); c.setAttribute("cy", Y[i]); c.setAttribute("r", r); c.setAttribute("fill", colorOf(i)); c.setAttribute("stroke", "currentColor"); c.setAttribute("stroke-width", w); layer.append(c); };
        const colorOf = (i) => { const p = paths[seriesOf.get(i)]; return p?.getAttribute("stroke") ?? g.getAttribute("stroke") ?? "currentColor"; };
        if (sel) series.forEach((s, j) => {   // the selected rows of a line: runs of neighbours as a strong line, a single row as a dot
          let run = [];
          const flush = () => {
            if (run.length > 1) { const p = doc.createElementNS(NS, "path"); p.setAttribute("d", mk(run)); p.setAttribute("fill", "none"); p.setAttribute("stroke", colorOf(run[0])); p.setAttribute("stroke-width", 2); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); layer.append(p); }
            else if (run.length === 1) dot(run[0], 3, 0);
            run = [];
          };
          for (const i of s) { if (ok(i) && sel.has(i)) run.push(i); else flush(); }
          flush();
        });
        if (hov) { let n = 0; for (const i of hov) if (seriesOf.has(i) && ok(i) && n++ < 200) dot(i, 4.5, 1.5); }
      };
      co.subscribe(restyle, g);
      restyle();
      queueMicrotask(() => {   // the pointer: the row nearest to it (within 14 px) is the hovered row
        const svg = g.ownerSVGElement;
        if (!svg || !co.tiers.highlight) return;
        let mine = null;
        const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
        const set = (r) => { if (r !== mine) { mine = r; co.setHover(r == null ? null : [r]); } };
        svg.addEventListener("pointermove", (e) => {
          if (svg.hasAttribute("data-brushing")) return;
          const p = toSvg(e); let best = null, bd = 14 * 14;
          for (const i of index) if (ok(i)) { const d = (X[i] - p.x) ** 2 + (Y[i] - p.y) ** 2; if (d < bd) { bd = d; best = i; } }
          set(best);
        });
        svg.addEventListener("pointerleave", () => { if (!svg.hasAttribute("data-brushing")) set(null); });
      });
      if (co.tiers.select) queueMicrotask(() => { const svg = g.ownerSVGElement; if (svg && !svg.__lopLine) { svg.__lopLine = true; svg.addEventListener("dblclick", (e) => { if (emptySpace(svg, e.target)) co.clear(); }); } });   // a double click in an empty space takes every selection away
      return g;
    };
    const marks = [mark];
    if (brushMode) marks.push(brush(co, {...(brushMode.includes("x") ? {x: brushOf(x)} : {}), ...(brushMode.includes("y") ? {y: brushOf(y)} : {})}));
    marks.coordinator = co; marks.dyeScale = dyed ? co.dyeScale : null; marks.plotOptions = {};
    return marks;
  }

  // Is this element empty space in a Lop chart: the picture itself, or something that only makes a background (an outline without fill, a faint band or an empty slot)?
  const emptySpace = (svg, t) => {
    if (t === svg) return true;
    if (!(t instanceof SVGElement) || t.closest("[data-k], g[aria-label='text'], .lop-uattr, .lop-ugroup")) return false;   // names and labels are not empty space
    const cs = getComputedStyle(t), none = (c) => !c || c === "none" || c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);
    if (t.style.cursor) return false;   // the zones that brush or pick (axis, cell) carry a cursor
    if (t.tagName === "rect") { const fo = +(t.getAttribute("fill-opacity") ?? cs.fillOpacity ?? 1); return none(cs.fill) || fo <= 0.12; }
    return false;
  };

  function plot(options = {}) {
    const target = findRebuild(options.marks);
    let attr = target?.attr, active = target;
    // everything that depends on the marks (the Lop marks bring plot options and a layout along)
    const setup = (marks) => {
      const found = collect(marks ?? []);
      let defaults = {};
      for (const d of found) defaults = merge(defaults, d);
      const opts = merge(defaults, {...options, marks}), lay = layoutOf(marks), m = lay?.margins;
      const dd = findMark(marks, "dyeScale")?.dyeScale;   // the colour scale of the Coordinator's dye (domain, range, legend …): the same in every chart, what the plot says itself wins
      if (dd) opts.color = {...dd, ...opts.color};
      if (found.length && options.grid === true) delete opts.grid;   // the scales of a matrix are internal: its grid is the grid option of Lop.splom
      // the size for a total width w: without a height of your own the aspect of the chart gives it (1 for the matrix); with a height of your own that height is used,
      // and for the matrix, which stays square, it is the largest size that fits (the matrix gets narrower than the cell)
      const fit = (w) => {
        if (!m) return options.height != null ? {width: w, height: options.height} : {width: w};
        const mg = lay.marginsFor?.(w) ?? m, own = lay.marginsFor ? mg : {};   // a chart whose margins depend on the width gives them with the size
        const aspect = lay.aspect ?? 1, iw = w - mg.marginLeft - mg.marginRight, vert = mg.marginTop + mg.marginBottom;
        if (options.height == null) return {width: w, height: iw * aspect + vert, ...own};
        if (!lay.fixedAspect) return {width: w, height: options.height, ...own};
        const side = Math.max(1, Math.min(iw, (options.height - vert) / aspect));
        return {width: side + mg.marginLeft + mg.marginRight, height: side * aspect + vert, ...own};
      };
      return {found, opts, fit};
    };
    let current = options.marks, S = setup(current);   // current: the marks as they are now (the Lop mark is replaced by a rebuilt one after every change of order)
    if (options.width != null) {
      const el = plotOf.call(Plot, {...S.opts, ...S.fit(options.width)});
      findMark(current, "refine")?.refine(el.tagName === "svg" ? el : el.querySelector(":scope > svg") ?? el.querySelector("svg") ?? el);
      return el;
    }
    if (!S.found.length || typeof ResizeObserver === "undefined") return plotOf.call(Plot, S.opts);
    const box = document.createElement("div");
    box.style.width = "100%";
    let last = 0;
    let drag = null, view = null, ix = null, unsub = null;
    const shared = {brushes: new Map()};   // what the interaction keeps between two drawings (the brushes, by name of the attribute)   // drag: the attribute that is held (its place k) and the pointer position
    const reorderTo = (k, j) => {
      const next = attr.slice(); next.splice(j, 0, ...next.splice(k, 1));
      const rebuilt = active.rebuild(next);
      current = substitute(current, active, rebuilt); S = setup(current);
      const before = attr; attr = next; active = rebuilt;
      box.value = next; box.dispatchEvent(new CustomEvent("input", {bubbles: true, detail: {lopAttr: next, from: before}}));   // detail: so that LOP can write the new order into the code
      draw();
    };
    const pointerAt = (e) => (active.direction === "down" ? e.clientY : e.clientX);
    const onMove = (e) => {
      if (!drag) return;
      drag.pos = pointerAt(e);
      const c = view.centers, j = c.reduce((best, v, i) => (Math.abs(v - drag.pos) < Math.abs(c[best] - drag.pos) ? i : best), 0);
      if (j !== drag.k) { const k = drag.k; drag.k = j; reorderTo(k, j); }   // the layers swap while you drag
      else view.shift(drag.k, drag.pos - c[drag.k]);
    };
    const onEnd = () => { drag = null; window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onEnd); window.removeEventListener("pointercancel", onEnd); draw(); };
    const draw = () => {
      const f = S.fit(last), svg = plotOf.call(Plot, {...S.opts, ...f});
      box.replaceChildren(svg);   // in one step: the old picture is replaced by the new one, there is no empty frame in between
      view = active ? enhance(svg.tagName === "svg" ? svg : svg.querySelector(":scope > svg") ?? svg.querySelector("svg") ?? svg, active.direction, {
        start: (k, pos) => { drag = {k, pos}; window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onEnd); window.addEventListener("pointercancel", onEnd); },
        step: (k, d) => reorderTo(k, k + d)
      }) : null;
      if (view && drag) view.shift(drag.k, drag.pos - view.centers[drag.k]);
      const plotSvg = svg.tagName === "svg" ? svg : svg.querySelector(":scope > svg") ?? svg.querySelector("svg") ?? svg;
      const lm = findMark(current, "interact");
      ix = lm ? lm.interact(plotSvg, shared, {source: box, margins: f.marginLeft != null ? f : null}) : null;
      if (ix) { plotSvg.style.userSelect = "none"; plotSvg.style.webkitUserSelect = "none"; plotSvg.addEventListener("selectstart", (e) => e.preventDefault()); }   // dragging in a chart must not select its texts (tick labels, tooltip)
      ix?.restyle();
      const dco = findMark(current, "coordinator")?.coordinator;
      if (ix && dco) plotSvg.addEventListener("dblclick", (e) => { if (dco.tiers.select && emptySpace(plotSvg, e.target)) dco.clear(); });   // a double click in an empty space of a chart takes every selection away
    };
    if (attr) box.value = attr;
    new ResizeObserver(() => {
      const w = Math.floor(box.clientWidth);
      if (!w || w === last) return;
      last = w;
      const co = findMark(current, "coordinator")?.coordinator;
      if (co && !unsub) unsub = co.subscribe(() => ix?.restyle(), box);   // charts of one coordinator redraw their highlighting when another one changes it
      draw();
    }).observe(box);
    return box;
  }
  // A plain Plot.plot({marks: [Lop.splom(…)]} does the same as Lop.plot: Plot.plot hands such a plot over (every other plot is untouched)
  try {
    const hand = function (options) { return collect(options?.marks ?? []).length ? plot(options) : plotOf.call(Plot, options); };
    hand.__orig = plotOf;
    Plot.plot = hand;
  } catch {}

  return {splom, paracoords, pcp: paracoords, star, line, parasets, mosaic, upset, burger, linear, highlight, brush, plot, Coordinator};
}
