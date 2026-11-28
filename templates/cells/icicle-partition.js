// Icicle partition — Left-to-right hierarchy with D3
{
  // flare: the Notebook Kit built-in sample dataset (the class hierarchy of the Flare visualization toolkit; no data cell needed)
  const hierarchy = d3.stratify().path((d) => d.name.replace(/\./g, "/"))(flare);   // "flare.vis.operator.Operator" -> "flare/vis/operator/Operator"
  const label = (d) => d.data.name.split(".").pop();

  const root = d3.partition().size([420, 600])(hierarchy.copy().sum((d) => d.size || 0));
  const svg = d3.create("svg").attr("viewBox", [0, 0, 600, 420]).attr("width", 600).attr("height", 420).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  const cell = svg.selectAll("g").data(root.descendants()).join("g").attr("transform", (d) => `translate(${d.y0},${d.x0})`);
  cell.append("rect").attr("width", (d) => d.y1 - d.y0).attr("height", (d) => d.x1 - d.x0).attr("fill", (d) => d3.schemeTableau10[d.depth % 10]).attr("stroke", "white")
    .append("title").text((d) => `${d.data.name}: ${d3.format(",")(d.value)}`);
  cell.filter((d) => d.x1 - d.x0 > 11).append("text").attr("x", 4).attr("y", (d) => (d.x1 - d.x0) / 2).attr("dy", "0.35em").attr("font-size", 10).attr("fill", "white").attr("pointer-events", "none").text(label);
  display(svg.node());
}
