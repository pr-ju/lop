// Violin plot — Distribution shapes per group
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

  const kde = (values, bandwidth, thresholds) => thresholds.map((t) => [t, d3.mean(values, (v) => Math.exp(-0.5 * ((t - v) / bandwidth) ** 2) / (bandwidth * Math.sqrt(2 * Math.PI)))]);
  const width = 560, height = 340, m = {top: 20, right: 20, bottom: 30, left: 55};
  const groups = d3.groups(penguins, (d) => d.species).map(([species, rows]) => ({species, values: rows.map((d) => d.body_mass_g)}));
  const [lo, hi] = d3.extent(penguins, (d) => d.body_mass_g);
  const y = d3.scaleLinear([lo - 600, hi + 600], [height - m.bottom, m.top]).nice();   // room for the tails of the distributions
  const x = d3.scaleBand(groups.map((g) => g.species), [m.left, width - m.right]).padding(0.1);
  const color = d3.scaleOrdinal(x.domain(), d3.schemeTableau10);
  const grid = d3.ticks(...y.domain(), 60);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y)).call((g) => g.append("text").attr("x", 4).attr("y", 12).attr("fill", "currentColor").attr("text-anchor", "start").text("↑ body mass (g)"));
  svg.append("g").attr("transform", `translate(0,${height - m.bottom})`).call(d3.axisBottom(x));
  for (const g of groups) {
    const dens = kde(g.values, d3.deviation(g.values) * g.values.length ** -0.2, grid);
    const w = d3.scaleLinear([0, d3.max(dens, (d) => d[1])], [0, x.bandwidth() / 2]), c = x(g.species) + x.bandwidth() / 2;
    svg.append("path").datum(dens).attr("fill", color(g.species)).attr("fill-opacity", 0.6).attr("stroke", color(g.species)).attr("d", d3.area().x0((d) => c - w(d[1])).x1((d) => c + w(d[1])).y((d) => y(d[0])).curve(d3.curveBasis));
    svg.append("line").attr("x1", c - 12).attr("x2", c + 12).attr("y1", y(d3.median(g.values))).attr("y2", y(d3.median(g.values))).attr("stroke", "black").attr("stroke-width", 2);
  }
  display(svg.node());
}
