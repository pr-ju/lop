// Circle packing — Nested hierarchy with D3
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

  const root = d3.pack().size([500, 350]).padding(3)(d3.hierarchy(hierarchy).sum((d) => d.value || 0));
  const svg = d3.create("svg").attr("viewBox", [0, 0, 500, 350]).attr("width", 500).attr("height", 350).style("max-width", "100%").style("height", "auto");
  svg.selectAll("circle").data(root.descendants()).join("circle")
    .attr("cx", (d) => d.x).attr("cy", (d) => d.y).attr("r", (d) => d.r)
    .attr("fill", (d) => (d.children ? "#e6e6e6" : "#6b8afd")).attr("stroke", "white");
  svg.selectAll("text").data(root.leaves()).join("text")
    .attr("x", (d) => d.x).attr("y", (d) => d.y).attr("text-anchor", "middle").attr("dy", "0.35em").attr("font-size", 10).text((d) => d.data.name);
  display(svg.node());
}
