// Scatterplot chart — Correlation or distribution as dots
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    title: "Scatterplot chart",
    color: {legend: true},
    grid: true,
    marks: [Plot.dot(penguins, {x: "flipper_length_mm", y: "body_mass_g", fill: "species", tip: true})]
  }));
}
