// Heatmap — Correlation matrix as colored cells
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
  const pearson = (a, b) => {
    const ma = d3.mean(penguins, (d) => d[a]), mb = d3.mean(penguins, (d) => d[b]);
    return d3.sum(penguins, (d) => (d[a] - ma) * (d[b] - mb)) / Math.sqrt(d3.sum(penguins, (d) => (d[a] - ma) ** 2) * d3.sum(penguins, (d) => (d[b] - mb) ** 2));
  };
  const cells = d3.cross(cols, cols).map(([a, b]) => ({a, b, r: pearson(a, b)}));

  display(Plot.plot({
    title: "Heatmap: correlation of the measurements",
    padding: 0,
    marginLeft: 110,
    marginBottom: 50,
    aspectRatio: 1,
    x: {domain: cols, label: null, tickRotate: -25},
    y: {domain: cols, label: null},
    color: {type: "diverging", domain: [-1, 1], scheme: "rdbu", legend: true, label: "correlation"},
    marks: [
      Plot.cell(cells, {x: "a", y: "b", fill: "r", inset: 0.5, tip: true}),
      Plot.text(cells, {x: "a", y: "b", text: (d) => d.r.toFixed(2), fill: (d) => (Math.abs(d.r) > 0.6 ? "white" : "black")})
    ]
  }));
}
