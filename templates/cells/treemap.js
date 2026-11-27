// Treemap — Nested hierarchy with D3
{
  // Hierarchy — small sample tree (replace with your own data)
  const hierarchy = {
    name: "Notebook",
    children: [
      {name: "Data", children: [{name: "Tables", value: 4}, {name: "Files", value: 4}]},
      {name: "Plots", children: [{name: "Statistical", value: 12}, {name: "Maps", value: 1}, {name: "Networks", value: 8}]},
      {name: "Inputs", children: [{name: "Controls", value: 13}, {name: "Text", value: 10}]}
    ]
  };

  const root = d3.treemap().size([500, 300]).padding(2)(d3.hierarchy(hierarchy).sum((d) => d.value || 0));
  const svg = d3.create("svg").attr("viewBox", [0, 0, 500, 300]).attr("width", 500).attr("height", 300).style("max-width", "100%").style("height", "auto");
  svg.selectAll("rect").data(root.leaves()).join("rect")
    .attr("x", (d) => d.x0).attr("y", (d) => d.y0)
    .attr("width", (d) => d.x1 - d.x0).attr("height", (d) => d.y1 - d.y0).attr("fill", "#6b8afd");
  svg.selectAll("text").data(root.leaves()).join("text")
    .attr("x", (d) => d.x0 + 5).attr("y", (d) => d.y0 + 16).attr("font-size", 11).attr("fill", "white").text((d) => d.data.name);
  display(svg.node());
}
