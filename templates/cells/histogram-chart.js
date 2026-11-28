// Histogram chart — Quantitative distribution as bars
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Histogram chart: fuel economy",
    x: {label: "economy (mpg) →"},
    marks: [Plot.rectY(cars, Plot.binX({y: "count"}, {x: "economy (mpg)", tip: true})), Plot.ruleY([0])]
  }));
}
