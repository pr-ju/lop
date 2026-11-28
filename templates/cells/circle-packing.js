// Circle packing — Nested hierarchy with D3
{
  // flare: the Notebook Kit built-in sample dataset (the class hierarchy of the Flare visualization toolkit; no data cell needed)
  const hierarchy = d3.stratify().path((d) => d.name.replace(/\./g, "/"))(flare);   // "flare.vis.operator.Operator" -> "flare/vis/operator/Operator"
  const label = (d) => d.data.name.split(".").pop();

  const root = d3.pack().size([600, 600]).padding(3)(hierarchy.copy().sum((d) => d.size || 0));
  const svg = d3.create("svg").attr("viewBox", [0, 0, 600, 600]).attr("width", 600).attr("height", 600).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.selectAll("circle").data(root.descendants()).join("circle")
    .attr("cx", (d) => d.x).attr("cy", (d) => d.y).attr("r", (d) => d.r)
    .attr("fill", (d) => (d.children ? "#e6e6e6" : "#6b8afd")).attr("stroke", "white")
    .append("title").text((d) => `${d.data.name}${d.value ? ": " + d3.format(",")(d.value) : ""}`);
  svg.selectAll("text").data(root.leaves().filter((d) => d.r > 22)).join("text")
    .attr("x", (d) => d.x).attr("y", (d) => d.y).attr("text-anchor", "middle").attr("dy", "0.35em").attr("font-size", 9).attr("pointer-events", "none").text((d) => label(d).slice(0, Math.floor(d.r / 3.2)));
  display(svg.node());
}
