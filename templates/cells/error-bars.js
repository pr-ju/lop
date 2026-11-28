// Error bars — Means with 95% confidence intervals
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

  const stats = d3.rollups(penguins, (v) => {
    const mean = d3.mean(v, (d) => d.body_mass_g), se = d3.deviation(v, (d) => d.body_mass_g) / Math.sqrt(v.length);
    return {mean, lo: mean - 1.96 * se, hi: mean + 1.96 * se};
  }, (d) => d.species).map(([species, s]) => ({species, ...s}));

  display(Plot.plot({
    title: "Error bars: mean body mass with 95% confidence interval",
    marginLeft: 60,
    inset: 20,
    x: {label: null},
    y: {grid: true, label: "↑ body mass (g)"},
    marks: [
      Plot.ruleX(stats, {x: "species", y1: "lo", y2: "hi", strokeWidth: 2}),
      Plot.tickY(stats, {x: "species", y: "lo", strokeWidth: 2}),
      Plot.tickY(stats, {x: "species", y: "hi", strokeWidth: 2}),
      Plot.dot(stats, {x: "species", y: "mean", r: 5, fill: "white", stroke: "currentColor", strokeWidth: 2, tip: true})
    ]
  }));
}
