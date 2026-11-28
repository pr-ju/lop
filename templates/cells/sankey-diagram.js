// Sankey diagram — Flows between categories
import {sankey, sankeyLinkHorizontal} from "npm:d3-sankey@0.12";

{
  // Penguins — generated sample in the style of the Palmer Station data (replace with your own data)
  const penguins = (() => {
    const random = d3.randomLcg(7), normal = (mu, sigma) => d3.randomNormal.source(random)(mu, sigma)();
    const species = [
      ["Adelie", ["Torgersen", "Biscoe", "Dream"], 38.8, 18.3, 190, 3700],
      ["Chinstrap", ["Dream"], 48.8, 18.4, 196, 3730],
      ["Gentoo", ["Biscoe"], 47.5, 15.0, 217, 5080]
    ];
    return species.flatMap(([name, islands, bill, depth, flipper, mass]) => d3.range(30).map((i) => ({
      species: name,
      island: islands[i % islands.length],
      bill_length_mm: +normal(bill, 2.8).toFixed(1),
      bill_depth_mm: +normal(depth, 1.1).toFixed(1),
      flipper_length_mm: Math.round(normal(flipper, 6)),
      body_mass_g: Math.round(normal(mass, 400) / 25) * 25,
      sex: i % 2 ? "Female" : "Male"
    })));
  })();

  const flows = (a, b) => [...d3.rollup(penguins, (v) => v.length, (d) => d[a], (d) => d[b])].flatMap(([source, m]) => [...m].map(([target, value]) => ({source, target, value})));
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
