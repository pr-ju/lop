// Burger chart — Set intersections as stacked layers, the width is the size
// After: P. Riehmann, D. Kiesel, J. König and B. Froehlich: Burger Charts: A Quantitative Display of Set Intersections. EuroVis 2025 (short paper).
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed)
  // elements: the days of Seattle; sets: days that were rainy, windy, warm, cold or sunny
  const sets = [
    {name: "rainy", test: (d) => d.precipitation > 0},
    {name: "windy", test: (d) => d.wind >= 4},
    {name: "warm", test: (d) => d.temp_max >= 20},
    {name: "cold", test: (d) => d.temp_min <= 3},
    {name: "sunny", test: (d) => d.weather === "sun"}
  ];
  const days = weather.filter((d) => d.location === "Seattle");

  // an intersection = the days that are in exactly the same sets; the biggest ones, ordered by size from left to right
  const count = d3.rollup(days, (v) => v.length, (d) => sets.map((s) => (s.test(d) ? 1 : 0)).join(""));
  const intersections = [...count].filter(([key]) => key.includes("1")).map(([key, size]) => ({key, size, rows: [...key].map((c, i) => (c === "1" ? i : -1)).filter((i) => i >= 0)}))
    .sort((a, b) => d3.descending(a.size, b.size)).slice(0, 20);

  const rowH = 30, gap = 4, left = 90, top = 28, W = 640, perDay = W / d3.sum(intersections, (d) => d.size), colGap = 4;
  const color = d3.scaleOrdinal(sets.map((s) => s.name), d3.schemeTableau10), y = (i) => top + i * (rowH + gap);
  let x = left; for (const d of intersections) { d.w = Math.max(7, d.size * perDay); d.x = x; x += d.w + colGap; }
  const width = x + 10, height = y(sets.length) + 8;
  const rounded = (x, y, w, h, up, down) => {   // a layer, rounded at the top and/or the bottom like the buns of a burger
    const t = up ? Math.min(10, w / 2, h / 2) : 0, b = down ? Math.min(10, w / 2, h / 2) : 0;
    return `M${x + t},${y}H${x + w - t}${t ? `A${t},${t} 0 0 1 ${x + w},${y + t}` : ""}V${y + h - b}${b ? `A${b},${b} 0 0 1 ${x + w - b},${y + h}` : ""}H${x + b}${b ? `A${b},${b} 0 0 1 ${x},${y + h - b}` : ""}V${y + t}${t ? `A${t},${t} 0 0 1 ${x + t},${y}` : ""}Z`;
  };

  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  sets.forEach((s, i) => {   // one toned-down row per set, with its name and its number of days
    svg.append("rect").attr("x", left - 4).attr("y", y(i)).attr("width", width - left - 6).attr("height", rowH).attr("rx", 6).attr("fill", color(s.name)).attr("fill-opacity", 0.12);
    svg.append("text").attr("x", left - 12).attr("y", y(i) + rowH / 2).attr("dy", "0.35em").attr("text-anchor", "end").attr("font-weight", "bold").attr("fill", color(s.name)).text(s.name);
  });
  for (const d of intersections) {
    const g = svg.append("g");
    g.append("title").text(`${d.rows.map((i) => sets[i].name).join(" + ")}: ${d.size} days`);
    const first = d.rows[0], last = d.rows.at(-1);
    g.append("line").attr("x1", d.x + d.w / 2).attr("x2", d.x + d.w / 2).attr("y1", y(first) + rowH / 2).attr("y2", y(last) + rowH / 2).attr("stroke", "#444").attr("stroke-width", 2);   // the skewer through the layers
    for (const i of d.rows) g.append("path").attr("d", rounded(d.x, y(i), d.w, rowH, i === first, i === last)).attr("fill", color(sets[i].name)).attr("stroke", "white").attr("stroke-width", 1);
    if (d.w >= 22) svg.append("text").attr("x", d.x + d.w / 2).attr("y", top - 8).attr("text-anchor", "middle").attr("font-size", 10).attr("fill", "#666").text(d.size);
  }
  display(svg.node());
}
