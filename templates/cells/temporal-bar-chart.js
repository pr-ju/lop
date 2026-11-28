// Temporal bar chart — Values over time as rects
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  display(Plot.plot({
    title: "Temporal bar chart: pizza revenue per month",
    y: {grid: true},
    marks: [Plot.rectY(pizza, Plot.binX({y: "sum"}, {x: "order_date", y: "revenue", thresholds: "month", tip: true})), Plot.ruleY([0])]
  }));
}
