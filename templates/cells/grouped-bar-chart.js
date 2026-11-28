// Grouped bar chart — Counts per category, side by side
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    title: "Grouped bar chart: penguins per island and species",
    x: {axis: null},
    fx: {label: null},
    y: {grid: true},
    color: {legend: true},
    marks: [Plot.barY(penguins, Plot.groupX({y: "count"}, {x: "species", fx: "island", fill: "species", tip: true})), Plot.ruleY([0])]
  }));
}
