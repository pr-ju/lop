// Scatterplot matrix — All pairs of measurements at a glance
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

  const cols = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"];
  const size = 130, pad = 14, n = cols.length;
  const x = cols.map((c) => d3.scaleLinear(d3.extent(penguins, (d) => d[c]), [pad, size - pad]));
  const y = x.map((s) => s.copy().range([size - pad, pad]));
  const color = d3.scaleOrdinal(["Adelie", "Chinstrap", "Gentoo"], d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, size * n, size * n]).attr("width", size * n).attr("height", size * n).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  for (const [i, j] of d3.cross(d3.range(n), d3.range(n))) {
    const g = svg.append("g").attr("transform", `translate(${i * size},${j * size})`);
    g.append("rect").attr("x", 0.5).attr("y", 0.5).attr("width", size - 1).attr("height", size - 1).attr("fill", "none").attr("stroke", "#ccc");
    if (i === j) { g.append("text").attr("x", size / 2).attr("y", size / 2).attr("text-anchor", "middle").attr("font-size", 11).text(cols[i]); continue; }
    g.selectAll("circle").data(penguins).join("circle").attr("cx", (d) => x[i](d[cols[i]])).attr("cy", (d) => y[j](d[cols[j]])).attr("r", 2.2).attr("fill", (d) => color(d.species)).attr("fill-opacity", 0.7);
  }
  display(Plot.legend({color: {domain: color.domain(), range: color.range()}}));
  display(svg.node());
}
