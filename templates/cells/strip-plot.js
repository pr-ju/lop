// Strip plot — Every value as a dot, jittered per group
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

  const random = d3.randomLcg(4), species = [...new Set(penguins.map((d) => d.species))];
  const dots = penguins.map((d) => ({...d, row: species.indexOf(d.species) + (random() - 0.5) * 0.6}));

  display(Plot.plot({
    title: "Strip plot: body mass per species",
    height: 260,
    marginLeft: 80,
    x: {grid: true, label: "body mass (g) →"},
    y: {domain: [-0.5, species.length - 0.5], ticks: d3.range(species.length), tickFormat: (i) => species[i], label: null},
    color: {domain: species},
    marks: [Plot.dot(dots, {x: "body_mass_g", y: "row", fill: "species", fillOpacity: 0.7, r: 3, tip: true, title: (d) => `${d.species}: ${d.body_mass_g} g`})]
  }));
}
