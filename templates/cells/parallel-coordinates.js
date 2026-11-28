// Parallel coordinates — Many measurements as lines across axes
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  const dims = ["culmen_length_mm", "culmen_depth_mm", "flipper_length_mm", "body_mass_g"];
  const width = 700, height = 340, m = {top: 34, right: 60, bottom: 14, left: 60};
  const x = d3.scalePoint(dims, [m.left, width - m.right]);
  const y = new Map(dims.map((k) => [k, d3.scaleLinear(d3.extent(rows, (d) => d[k]), [height - m.bottom, m.top])]));
  const species = [...new Set(rows.map((d) => d.species))], color = d3.scaleOrdinal(species, d3.schemeTableau10);
  const line = d3.line().x(([k]) => x(k)).y(([k, v]) => y.get(k)(v));
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("g").attr("fill", "none").attr("stroke-width", 1.2).attr("stroke-opacity", 0.5).selectAll("path").data(rows).join("path")
    .attr("stroke", (d) => color(d.species)).attr("d", (d) => line(dims.map((k) => [k, d[k]]))).append("title").text((d) => d.species);
  svg.selectAll("g.axis").data(dims).join("g").attr("class", "axis").attr("transform", (k) => `translate(${x(k)},0)`)
    .each(function (k) { d3.select(this).call(d3.axisLeft(y.get(k)).ticks(5)); })
    .call((g) => g.append("text").attr("y", 16).attr("text-anchor", "middle").attr("fill", "currentColor").attr("font-weight", "bold").text((k) => k.replace(/_/g, " ")));
  display(Plot.legend({color: {domain: species, range: color.range()}}));
  display(svg.node());
}
