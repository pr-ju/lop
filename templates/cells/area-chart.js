// Area chart — Values over time as filled areas
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const monthly = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date)).map(([t, revenue]) => ({date: new Date(t), revenue})).sort((a, b) => a.date - b.date);

  display(Plot.plot({
    title: "Area chart: pizza revenue per month",
    y: {grid: true},
    marks: [
      Plot.areaY(monthly, {x: "date", y: "revenue", fillOpacity: 0.4}),
      Plot.lineY(monthly, {x: "date", y: "revenue", tip: true}),
      Plot.ruleY([0])
    ]
  }));
}
