// Stacked bar chart — Parts of a total per category
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    title: "Stacked bar chart: penguins per island",
    // for a 100% stacked bar chart add  offset: "normalize"  to the bar options and use  y: {percent: true}
    y: {grid: true},
    color: {legend: true},
    marks: [Plot.barY(penguins, Plot.groupX({y: "count"}, {x: "island", fill: "species", tip: true})), Plot.ruleY([0])]
  }));
}
