// Stacked area chart — Values over time as filled areas
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const rows = d3.flatRollup(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date), (d) => d.category).map(([t, category, revenue]) => ({date: new Date(t), category, revenue})).sort((a, b) => a.date - b.date);

  display(Plot.plot({
    title: "Stacked area chart: pizza revenue per month and category",
    color: {legend: true},
    y: {grid: true},
    marks: [Plot.areaY(rows, {x: "date", y: "revenue", fill: "category", tip: true}), Plot.ruleY([0])]
  }));
}
