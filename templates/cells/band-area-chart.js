// Band area chart — Values over time as filled areas
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  // the revenue of every day, then per month: lowest, highest and mean day
  const daily = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => +d.order_date).map(([t, revenue]) => ({date: new Date(t), revenue}));
  const monthly = d3.rollups(daily, (v) => ({low: d3.min(v, (d) => d.revenue), high: d3.max(v, (d) => d.revenue), mean: d3.mean(v, (d) => d.revenue)}), (d) => +d3.utcMonth(d.date))
    .map(([t, v]) => ({date: new Date(t), ...v})).sort((a, b) => a.date - b.date);

  display(Plot.plot({
    title: "Band area chart: lowest, mean and highest daily revenue per month",
    y: {grid: true, label: "daily revenue"},
    marks: [
      Plot.areaY(monthly, {x: "date", y1: "low", y2: "high", fillOpacity: 0.3}),
      Plot.lineY(monthly, {x: "date", y: "mean", tip: true})
    ]
  }));
}
