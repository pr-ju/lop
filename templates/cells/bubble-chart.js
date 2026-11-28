// Bubble chart — Scatterplot with a third value as size
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    title: "Bubble chart: flipper and culmen length, size = body mass",
    grid: true,
    inset: 10,
    r: {range: [2, 12]},
    color: {legend: true},
    marks: [Plot.dot(penguins, {x: "flipper_length_mm", y: "culmen_length_mm", r: "body_mass_g", fill: "species", stroke: "species", fillOpacity: 0.4, tip: true})]
  }));
}
