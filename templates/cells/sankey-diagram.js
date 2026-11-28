// Sankey diagram — Flows between categories
import {sankey, sankeyLinkHorizontal} from "npm:d3-sankey@0.12";

{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.map((d) => ({...d, sex: d.sex ?? "unknown"}));   // some penguins have no recorded sex
  const flows = (a, b) => [...d3.rollup(rows, (v) => v.length, (d) => d[a], (d) => d[b])].flatMap(([source, m]) => [...m].map(([target, value]) => ({source, target, value})));
  const links = [...flows("island", "species"), ...flows("species", "sex")];
  const nodes = Array.from(new Set(links.flatMap((l) => [l.source, l.target])), (name) => ({name}));
  const width = 600, height = 320;
  const graph = sankey().nodeId((d) => d.name).nodeWidth(14).nodePadding(12).extent([[1, 5], [width - 70, height - 5]])({nodes, links: links.map((d) => ({...d}))});
  const color = d3.scaleOrdinal(d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  svg.append("g").attr("fill", "none").attr("stroke-opacity", 0.4).selectAll("path").data(graph.links).join("path")
    .attr("d", sankeyLinkHorizontal()).attr("stroke", (d) => color(d.source.name)).attr("stroke-width", (d) => Math.max(1, d.width)).append("title").text((d) => `${d.source.name} → ${d.target.name}: ${d.value}`);
  svg.append("g").selectAll("rect").data(graph.nodes).join("rect").attr("x", (d) => d.x0).attr("y", (d) => d.y0).attr("width", (d) => d.x1 - d.x0).attr("height", (d) => d.y1 - d.y0).attr("fill", (d) => color(d.name)).append("title").text((d) => `${d.name}: ${d.value}`);
  svg.append("g").selectAll("text").data(graph.nodes).join("text").attr("x", (d) => d.x1 + 6).attr("y", (d) => (d.y0 + d.y1) / 2).attr("dy", "0.35em").attr("paint-order", "stroke").attr("stroke", "white").attr("stroke-width", 3).text((d) => d.name);
  display(svg.node());
}
