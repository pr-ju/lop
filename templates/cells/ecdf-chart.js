// ECDF chart — Cumulative share of values per group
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

  const points = d3.groups(penguins, (d) => d.species).flatMap(([species, rows]) => {
    const values = rows.map((d) => d.body_mass_g).sort(d3.ascending);
    return values.map((value, i) => ({species, value, p: (i + 1) / values.length}));
  });

  display(Plot.plot({
    title: "ECDF: body mass per species",
    grid: true,
    x: {label: "body mass (g) →"},
    y: {label: "↑ share of penguins", percent: true},
    color: {legend: true},
    marks: [Plot.line(points, {x: "value", y: "p", stroke: "species", curve: "step-after", tip: true}), Plot.ruleY([0])]
  }));
}
