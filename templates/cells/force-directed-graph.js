// Force-directed graph — Node-link diagram with D3
{
  // Network — small sample graph (replace with your own data)
  const nodes = ["JavaScript", "Data", "Plot", "D3", "Inputs", "Text"].map((id) => ({id}));
  const links = [["JavaScript", "Data"], ["Data", "Plot"], ["Plot", "D3"], ["JavaScript", "Inputs"], ["JavaScript", "Text"]]
    .map(([source, target]) => ({source, target}));

  const ns = nodes.map((d) => ({...d})), ls = links.map((d) => ({...d}));
  d3.forceSimulation(ns)
    .force("link", d3.forceLink(ls).id((d) => d.id).distance(80))
    .force("charge", d3.forceManyBody().strength(-150))
    .force("center", d3.forceCenter(250, 160))
    .stop().tick(200);
  const svg = d3.create("svg").attr("viewBox", [0, 0, 500, 320]).attr("width", 500).attr("height", 320).style("max-width", "100%").style("height", "auto");
  svg.selectAll("line").data(ls).join("line")
    .attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y).attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y).attr("stroke", "#999");
  svg.selectAll("circle").data(ns).join("circle").attr("cx", (d) => d.x).attr("cy", (d) => d.y).attr("r", 12).attr("fill", "#6574cd");
  svg.selectAll("text").data(ns).join("text").attr("x", (d) => d.x + 15).attr("y", (d) => d.y + 4).text((d) => d.id);
  display(svg.node());
}
