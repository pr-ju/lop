// Moving average line chart — Values over time as smoothed lines
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const monthly = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date)).map(([t, revenue]) => ({date: new Date(t), revenue})).sort((a, b) => a.date - b.date);
  const smoothed = monthly.map((d, i) => ({date: d.date, revenue: d3.mean(monthly.slice(Math.max(0, i - 2), i + 1), (m) => m.revenue)}));

  display(Plot.plot({
    title: "Moving average line chart (3 months)",
    y: {grid: true},
    marks: [
      Plot.lineY(monthly, {x: "date", y: "revenue", strokeOpacity: 0.3}),
      Plot.lineY(smoothed, {x: "date", y: "revenue", strokeWidth: 2.5, tip: true})
    ]
  }));
}
