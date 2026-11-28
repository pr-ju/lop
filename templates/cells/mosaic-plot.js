// Mosaic plot — Two categorical dimensions as rectangles whose areas are the counts
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // column widths = the share of each island; inside a column, the heights = the share of each species on that island
  const xKey = "island", yKey = "species";
  const xs = d3.rollups(penguins, (v) => v.length, (d) => d[xKey]).sort((a, b) => d3.descending(a[1], b[1])), ys = [...new Set(penguins.map((d) => d[yKey]))];
  const rects = [], columns = [];
  let x0 = 0;
  for (const [x, nx] of xs) {
    let y0 = 0;
    for (const y of ys) {
      const n = penguins.filter((d) => d[xKey] === x && d[yKey] === y).length;
      if (n) { rects.push({[xKey]: x, [yKey]: y, n, x1: x0, x2: x0 + nx / penguins.length, y1: y0, y2: y0 + n / nx}); y0 += n / nx; }
    }
    columns.push({name: `${x} (${nx})`, x: x0 + nx / penguins.length / 2});
    x0 += nx / penguins.length;
  }

  display(Plot.plot({
    title: `Mosaic plot: ${yKey} within ${xKey}`,
    marginTop: 34,
    x: {domain: [0, 1], axis: null},
    y: {percent: true, label: `↑ share of ${yKey} within the ${xKey}`},
    color: {domain: ys, legend: true},
    marks: [
      Plot.rect(rects, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: yKey, inset: 1, tip: true, title: (d) => `${d[xKey]} · ${d[yKey]}: ${d.n} penguins`}),
      Plot.text(rects, {x: (d) => (d.x1 + d.x2) / 2, y: (d) => (d.y1 + d.y2) / 2, text: "n", fill: "white", fontWeight: "bold"}),
      Plot.text(columns, {x: "x", y: 1, text: "name", dy: -10, frameAnchor: "top"})
    ]
  }));
}
