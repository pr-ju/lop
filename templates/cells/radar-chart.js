// Radar chart — Several measurements per group on spokes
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

  const dims = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"];
  const range = new Map(dims.map((k) => [k, d3.extent(penguins, (d) => d[k])]));   // every axis runs from the smallest to the largest value of its measurement
  const groups = d3.groups(penguins, (d) => d.species).map(([species, rows]) => ({species, values: dims.map((k) => (d3.mean(rows, (d) => d[k]) - range.get(k)[0]) / (range.get(k)[1] - range.get(k)[0]))}));
  const size = 420, r = 125, angle = (i) => (i / dims.length) * 2 * Math.PI - Math.PI / 2;
  const point = (i, v) => [Math.cos(angle(i)) * r * v, Math.sin(angle(i)) * r * v];
  const color = d3.scaleOrdinal(groups.map((g) => g.species), d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [-size / 2, -size / 2, size, size]).attr("width", size).attr("height", size).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 11);
  for (const t of [0.25, 0.5, 0.75, 1]) svg.append("polygon").attr("points", dims.map((_, i) => point(i, t)).join(" ")).attr("fill", "none").attr("stroke", "#ddd");
  dims.forEach((k, i) => {
    const [px, py] = point(i, 1);
    svg.append("line").attr("x2", px).attr("y2", py).attr("stroke", "#ccc");
    svg.append("text").attr("x", point(i, 1.12)[0]).attr("y", point(i, 1.12)[1]).attr("text-anchor", "middle").attr("dominant-baseline", "middle").text(k.replace(/_/g, " "));
  });
  for (const g of groups) svg.append("polygon").attr("points", g.values.map((v, i) => point(i, v)).join(" ")).attr("fill", color(g.species)).attr("fill-opacity", 0.25).attr("stroke", color(g.species)).attr("stroke-width", 2).append("title").text(g.species);
  display(Plot.legend({color: {domain: color.domain(), range: color.range()}}));
  display(svg.node());
}
