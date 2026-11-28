// Multi-series line chart — Multiple values over time as lines
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const rows = d3.flatRollup(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date), (d) => d.category).map(([t, category, revenue]) => ({date: new Date(t), category, revenue})).sort((a, b) => a.date - b.date);

  display(Plot.plot({
    title: "Multi-series line chart: pizza revenue per month and category",
    color: {legend: true},
    y: {grid: true},
    marks: [Plot.lineY(rows, {x: "date", y: "revenue", stroke: "category", tip: true})]
  }));
}
