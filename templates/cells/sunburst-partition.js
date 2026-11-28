// Sunburst partition — Radial hierarchy with D3
{
  // flare: the Notebook Kit built-in sample dataset (the class hierarchy of the Flare visualization toolkit; no data cell needed)
  const hierarchy = d3.stratify().path((d) => d.name.replace(/\./g, "/"))(flare);   // "flare.vis.operator.Operator" -> "flare/vis/operator/Operator"
  const label = (d) => d.data.name.split(".").pop();

  const root = d3.partition().size([2 * Math.PI, 250])(hierarchy.copy().sum((d) => d.size || 0));
  const arc = d3.arc().startAngle((d) => d.x0).endAngle((d) => d.x1).innerRadius((d) => d.y0).outerRadius((d) => d.y1);
  const group = (d) => d.ancestors().reverse()[1]?.data.name;   // the package a node belongs to (the first level below the root)
  const color = d3.scaleOrdinal(d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [-270, -270, 540, 540]).attr("width", 540).attr("height", 540).style("max-width", "100%").style("height", "auto");
  svg.selectAll("path").data(root.descendants().filter((d) => d.depth)).join("path")
    .attr("d", arc).attr("fill", (d) => color(group(d))).attr("fill-opacity", (d) => 1 - 0.12 * (d.depth - 1)).attr("stroke", "white")
    .append("title").text((d) => `${d.data.name}: ${d3.format(",")(d.value)}`);
  display(svg.node());
}
