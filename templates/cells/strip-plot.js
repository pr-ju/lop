// Strip plot — Every value as a dot, jittered per group
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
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
