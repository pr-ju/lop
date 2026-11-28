// Force-directed graph — Node-link diagram with D3
{
  // miserables: the Notebook Kit's built-in sample dataset (co-appearances of the characters of Les Misérables; no data cell needed)
  const ns = miserables.nodes.map((d) => ({...d})), ls = miserables.links.map((d) => ({...d}));   // the simulation changes its input, so it gets copies
  d3.forceSimulation(ns)
    .force("link", d3.forceLink(ls).id((d) => d.id).distance(40))
    .force("charge", d3.forceManyBody().strength(-60))
    .force("center", d3.forceCenter(300, 260))
    .stop().tick(300);
  const color = d3.scaleOrdinal(d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, 600, 520]).attr("width", 600).attr("height", 520).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("g").attr("stroke", "#999").attr("stroke-opacity", 0.6).selectAll("line").data(ls).join("line")
    .attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y).attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y).attr("stroke-width", (d) => Math.sqrt(d.value));
  svg.append("g").attr("stroke", "white").selectAll("circle").data(ns).join("circle").attr("cx", (d) => d.x).attr("cy", (d) => d.y).attr("r", 5).attr("fill", (d) => color(d.group))
    .append("title").text((d) => d.id);
  display(svg.node());
}
