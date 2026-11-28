// Ridgeline plot — Overlapping distributions per group
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  const kde = (values, bandwidth, thresholds) => thresholds.map((t) => [t, d3.mean(values, (v) => Math.exp(-0.5 * ((t - v) / bandwidth) ** 2) / (bandwidth * Math.sqrt(2 * Math.PI)))]);
  const width = 560, step = 70, m = {top: 110, right: 20, bottom: 30, left: 80};
  const groups = d3.groups(rows, (d) => d.species).map(([species, rows]) => ({species, values: rows.map((d) => d.flipper_length_mm)}));
  const height = m.top + m.bottom + step * (groups.length - 1);
  const x = d3.scaleLinear(d3.extent(rows, (d) => d.flipper_length_mm), [m.left, width - m.right]).nice();
  const grid = d3.ticks(...x.domain(), 80);
  const dens = groups.map((g) => kde(g.values, d3.deviation(g.values) * g.values.length ** -0.2 * 1.2, grid));
  const y = d3.scalePoint(groups.map((g) => g.species), [m.top, height - m.bottom]);
  const z = d3.scaleLinear([0, d3.max(dens.flat(), (d) => d[1])], [0, -step * 1.6]);
  const color = d3.scaleOrdinal(y.domain(), d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("g").attr("transform", `translate(0,${height - m.bottom})`).call(d3.axisBottom(x)).call((g) => g.append("text").attr("x", width - m.right).attr("y", 28).attr("fill", "currentColor").attr("text-anchor", "end").text("flipper length (mm) →"));
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).tickSize(0).tickPadding(8)).call((g) => g.select(".domain").remove());
  groups.forEach((g, i) => {
    svg.append("path").datum(dens[i]).attr("transform", `translate(0,${y(g.species)})`).attr("fill", color(g.species)).attr("fill-opacity", 0.7).attr("stroke", "white").attr("d", d3.area().x((d) => x(d[0])).y0(0).y1((d) => z(d[1])).curve(d3.curveBasis));
  });
  display(svg.node());
}
