// Scatterplot matrix — All pairs of measurements at a glance
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // the numeric columns of the data, whatever they are called (the Palmer penguins: culmen length and depth, flipper length, body mass)
  const cols = Object.keys(penguins[0]).filter((k) => penguins.some((d) => typeof d[k] === "number"));
  // what the diagonal cells show: "scatterplot" (a variable against itself, the points lie on a line) or "histogram" (its distribution, stacked by species)
  const diagonal = "scatterplot";

  const size = 130, pad = 14, n = cols.length, margin = {top: 24, right: 70, bottom: 24, left: 70};
  const x = cols.map((c) => d3.scaleLinear(d3.extent(penguins, (d) => d[c]), [pad, size - pad]));
  const y = x.map((s) => s.copy().range([size - pad, pad]));
  const species = [...new Set(penguins.map((d) => d.species))], color = d3.scaleOrdinal(species, d3.schemeTableau10);
  const label = (k) => k.replace(/_/g, " ");
  const W = size * n + margin.left + margin.right, H = size * n + margin.top + margin.bottom;
  const svg = d3.create("svg").attr("viewBox", [-margin.left, -margin.top, W, H]).attr("width", W).attr("height", H).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  // the variable names stand outside, on all four sides. Column i shows variable i; the rows run from the bottom up, so the diagonal runs from bottom left to top right
  const text = (t, tx, ty, rotate = 0) => svg.append("text").attr("transform", `translate(${tx},${ty}) rotate(${rotate})`).attr("text-anchor", "middle").attr("font-size", 11).attr("font-weight", "bold").text(t);
  cols.forEach((c, i) => {
    text(label(c), i * size + size / 2, -8); text(label(c), i * size + size / 2, size * n + 17);
    const r = (n - 1 - i) * size + size / 2;
    text(label(c), -10, r, -90); text(label(c), size * n + 18, r, 90);
  });
  for (const [i, j] of d3.cross(d3.range(n), d3.range(n))) {
    const g = svg.append("g").attr("transform", `translate(${i * size},${(n - 1 - j) * size})`);
    g.append("rect").attr("x", 0.5).attr("y", 0.5).attr("width", size - 1).attr("height", size - 1).attr("fill", "none").attr("stroke", "#ccc");
    if (i === j && diagonal === "histogram") {
      const bins = d3.bin().domain(x[i].domain()).thresholds(12).value((d) => d[cols[i]])(penguins);
      const h = d3.scaleLinear([0, d3.max(bins, (b) => b.length)], [size - pad, pad]);
      for (const b of bins) {
        let base = size - pad;
        for (const sp of species) {
          const k = b.filter((d) => d.species === sp).length, hh = (size - pad) - h(k);
          if (k) g.append("rect").attr("x", x[i](b.x0) + 0.5).attr("width", Math.max(0, x[i](b.x1) - x[i](b.x0) - 1)).attr("y", base - hh).attr("height", hh).attr("fill", color(sp)).attr("fill-opacity", 0.85);
          base -= hh;
        }
      }
      continue;
    }
    g.selectAll("circle").data(penguins.filter((d) => Number.isFinite(d[cols[i]]) && Number.isFinite(d[cols[j]]))).join("circle").attr("cx", (d) => x[i](d[cols[i]])).attr("cy", (d) => y[j](d[cols[j]])).attr("r", 2.2).attr("fill", (d) => color(d.species)).attr("fill-opacity", 0.7);
  }
  display(Plot.legend({color: {domain: color.domain(), range: color.range()}}));
  display(svg.node());
}
