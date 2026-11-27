// Icicle partition — Left-to-right hierarchy with D3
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

  const root = d3.partition().size([500, 250])(d3.hierarchy(hierarchy).sum((d) => d.value || 0));
  const svg = d3.create("svg").attr("viewBox", [0, 0, 500, 250]).attr("width", 500).attr("height", 250).style("max-width", "100%").style("height", "auto");
  svg.selectAll("rect").data(root.descendants()).join("rect")
    .attr("x", (d) => d.y0).attr("y", (d) => d.x0)
    .attr("width", (d) => d.y1 - d.y0).attr("height", (d) => d.x1 - d.x0)
    .attr("fill", (d) => d3.schemeTableau10[d.depth % 10]).attr("stroke", "white");
  svg.selectAll("text").data(root.descendants()).join("text")
    .attr("x", (d) => d.y0 + 4).attr("y", (d) => (d.x0 + d.x1) / 2).attr("dy", "0.35em").attr("font-size", 10).attr("fill", "white").text((d) => d.data.name);
  display(svg.node());
}
