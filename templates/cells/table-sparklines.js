// Table with sparklines — A table with a small trend line in each row
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  // one row per pizza: its category, its total revenue and its revenue per month
  const rows = d3.rollups(pizza, (v) => ({
    category: v[0].category,
    total: d3.sum(v, (d) => d.revenue),
    trend: d3.rollups(v, (m) => d3.sum(m, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date)).sort((a, b) => a[0] - b[0]).map((d) => d[1])
  }), (d) => d.name).map(([name, r]) => ({name, ...r}));

  // a tiny line chart without axes; the dot marks the last value
  const sparkline = (values) => Plot.plot({
    width: 150, height: 28, margin: 2, axis: null,
    y: {domain: [0, d3.max(values) * 1.05]},
    marks: [Plot.lineY(values, {stroke: "steelblue", strokeWidth: 1.5}), Plot.dot([values.length - 1], {x: (i) => i, y: (i) => values[i], r: 2.5, fill: "steelblue", stroke: "none"})]
  });

  display(Inputs.table(rows, {
    columns: ["name", "category", "total", "trend"],
    header: {total: "Total revenue", trend: "Monthly revenue"},
    format: {total: d3.format(",.0f"), trend: sparkline},
    width: {name: 190, trend: 170},
    sort: "total",
    reverse: true
  }));
}
