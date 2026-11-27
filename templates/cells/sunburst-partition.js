// Sunburst partition — Radial hierarchy with D3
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

  const root = d3.partition().size([2 * Math.PI, 200])(d3.hierarchy(hierarchy).sum((d) => d.value || 0));
  const arc = d3.arc().startAngle((d) => d.x0).endAngle((d) => d.x1).innerRadius((d) => d.y0).outerRadius((d) => d.y1);
  const svg = d3.create("svg").attr("viewBox", [-220, -220, 440, 440]).attr("width", 440).attr("height", 440).style("max-width", "100%").style("height", "auto");
  svg.selectAll("path").data(root.descendants().filter((d) => d.depth)).join("path")
    .attr("d", arc).attr("fill", (d) => d3.schemeTableau10[d.depth % 10]).attr("stroke", "white")
    .append("title").text((d) => d.ancestors().map((a) => a.data.name).reverse().join(" / "));
  display(svg.node());
}
