// Treemap — Nested hierarchy with D3
{
  // flare: the Notebook Kit built-in sample dataset (the class hierarchy of the Flare visualization toolkit; no data cell needed)
  const hierarchy = d3.stratify().path((d) => d.name.replace(/\./g, "/"))(flare);   // "flare.vis.operator.Operator" -> "flare/vis/operator/Operator"
  const label = (d) => d.data.name.split(".").pop();

  const root = d3.treemap().size([640, 400]).tile(d3.treemapSquarify).padding(1)(hierarchy.copy().sum((d) => d.size || 0).sort((a, b) => b.value - a.value));
  const group = (d) => d.ancestors().reverse()[1]?.data.name;   // the package a leaf belongs to
  const color = d3.scaleOrdinal(d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, 640, 400]).attr("width", 640).attr("height", 400).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  const leaf = svg.selectAll("g").data(root.leaves()).join("g").attr("transform", (d) => `translate(${d.x0},${d.y0})`);
  leaf.append("rect").attr("width", (d) => d.x1 - d.x0).attr("height", (d) => d.y1 - d.y0).attr("fill", (d) => color(group(d)))
    .append("title").text((d) => `${d.data.name}: ${d3.format(",")(d.value)}`);
  leaf.filter((d) => d.x1 - d.x0 > 46 && d.y1 - d.y0 > 14).append("text").attr("x", 4).attr("y", 12).attr("font-size", 10).attr("fill", "white").attr("pointer-events", "none").text((d) => label(d).slice(0, Math.floor((d.x1 - d.x0) / 6)));
  display(svg.node());
}
