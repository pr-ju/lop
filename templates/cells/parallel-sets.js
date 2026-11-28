// Parallel sets — Categorical dimensions as bars, with ribbons for the combinations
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

  // the dimensions, left to right (try other categorical columns, or add one)
  const keys = ["island", "species", "sex"];

  // one node per category of each dimension; between neighbouring dimensions one ribbon per combination of the categories so far,
  // so a ribbon keeps its color and its width all the way from the first dimension
  const nodes = [], index = new Map();
  const order = (k) => [...new Set(penguins.map((d) => d[k]))];
  const meanNext = (name) => d3.mean(penguins.filter((d) => d[keys[0]] === name), (d) => order(keys[1]).indexOf(d[keys[1]]));
  const categories = keys.map((k, i) => (i === 0 ? order(k).sort((a, b) => d3.ascending(meanNext(a), meanNext(b))) : order(k)));   // the first dimension is ordered by where its ribbons go, which avoids crossings
  keys.forEach((k, i) => categories[i].forEach((name) => { index.set(JSON.stringify([k, name]), nodes.length); nodes.push({name, dimension: k}); }));
  const paths = new Map();
  for (let i = 1; i < keys.length; i++) for (const d of penguins) {
    const names = keys.slice(0, i + 1).map((k) => d[k]), id = JSON.stringify(names);
    const link = paths.get(id);
    if (link) link.value++;
    else paths.set(id, {source: index.get(JSON.stringify([keys[i - 1], d[keys[i - 1]]])), target: index.get(JSON.stringify([keys[i], d[keys[i]]])), names, value: 1});
  }

  // stack the ribbons in the order of the categories, so that ribbons of the same path stay side by side and cross as little as possible
  const rank = (path) => path.map((name, i) => index.get(JSON.stringify([keys[i], name])));
  const links = [...paths.values()].sort((a, b) => d3.ascending(a.target, b.target) || d3.ascending(rank(a.names).join(), rank(b.names).join()) || d3.ascending(a.source, b.source));

  const width = 620, height = 340, top = 24;
  const graph = sankey().nodeSort(null).linkSort(null).nodeWidth(10).nodePadding(22).extent([[1, top], [width - 70, height - 5]])({nodes, links});
  const color = d3.scaleOrdinal(d3.schemeTableau10);   // ribbons are colored by the first dimension
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  svg.append("g").attr("fill", "none").attr("stroke-opacity", 0.55).selectAll("path").data(graph.links).join("path")
    .attr("d", sankeyLinkHorizontal()).attr("stroke", (d) => color(d.names[0])).attr("stroke-width", (d) => Math.max(1, d.width))
    .append("title").text((d) => `${d.names.join(" → ")}: ${d.value}`);
  svg.append("g").selectAll("rect").data(graph.nodes).join("rect").attr("x", (d) => d.x0).attr("y", (d) => d.y0).attr("width", (d) => d.x1 - d.x0).attr("height", (d) => d.y1 - d.y0).attr("fill", "#444")
    .append("title").text((d) => `${d.name}: ${d.value}`);
  svg.append("g").selectAll("text").data(graph.nodes).join("text").attr("x", (d) => d.x1 + 6).attr("y", (d) => (d.y0 + d.y1) / 2).attr("dy", "0.35em")
    .attr("paint-order", "stroke").attr("stroke", "white").attr("stroke-width", 3).text((d) => d.name);
  svg.append("g").attr("font-weight", "bold").selectAll("text").data(keys).join("text").attr("x", (k) => graph.nodes.find((n) => n.dimension === k).x0).attr("y", 12).text((k) => k);
  display(svg.node());
}
