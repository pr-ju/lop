// Heatmap — Correlation matrix as colored cells
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  const cols = ["culmen_length_mm", "culmen_depth_mm", "flipper_length_mm", "body_mass_g"];
  const pearson = (a, b) => {
    const ma = d3.mean(rows, (d) => d[a]), mb = d3.mean(rows, (d) => d[b]);
    return d3.sum(rows, (d) => (d[a] - ma) * (d[b] - mb)) / Math.sqrt(d3.sum(rows, (d) => (d[a] - ma) ** 2) * d3.sum(rows, (d) => (d[b] - mb) ** 2));
  };
  const cells = d3.cross(cols, cols).map(([a, b]) => ({a, b, r: pearson(a, b)}));

  display(Plot.plot({
    title: "Heatmap: correlation of the measurements",
    padding: 0,
    marginLeft: 110,
    marginBottom: 50,
    aspectRatio: 1,
    x: {domain: cols, label: null, tickRotate: -25},
    y: {domain: cols, label: null},
    color: {type: "diverging", domain: [-1, 1], scheme: "rdbu", legend: true, label: "correlation"},
    marks: [
      Plot.cell(cells, {x: "a", y: "b", fill: "r", inset: 0.5, tip: true}),
      Plot.text(cells, {x: "a", y: "b", text: (d) => d.r.toFixed(2), fill: (d) => (Math.abs(d.r) > 0.6 ? "white" : "black")})
    ]
  }));
}
