// Calendar heatmap — One cell per day, in weeks and weekdays
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const year = 2021;
  const days = d3.rollups(pizza.filter((d) => d.order_date.getUTCFullYear() === year), (v) => d3.sum(v, (d) => d.revenue), (d) => +d.order_date).map(([t, value]) => ({date: new Date(t), value}));
  const week = (date) => d3.utcMonday.count(d3.utcYear(date), date);
  const months = d3.utcMonths(new Date(`${year}-01-01`), new Date(`${year + 1}-01-01`)), monthWeek = months.map(week);

  display(Plot.plot({
    title: `Calendar heatmap: pizza revenue per day, ${year}`,
    width: 900,
    height: 190,
    marginLeft: 30,
    padding: 0.1,
    x: {type: "band", domain: d3.range(53), axis: "top", ticks: monthWeek, tickFormat: (w) => months[monthWeek.indexOf(w)].toLocaleString("en", {month: "short", timeZone: "UTC"}), label: null},
    y: {type: "band", domain: [1, 2, 3, 4, 5, 6, 0], tickFormat: (d) => "SMTWTFS"[d], label: null},
    color: {scheme: "greens", legend: true, label: "revenue"},
    marks: [Plot.cell(days, {x: (d) => week(d.date), y: (d) => d.date.getUTCDay(), fill: "value", inset: 0.5, tip: true, title: (d) => `${d.date.toISOString().slice(0, 10)}: ${d3.format(",.0f")(d.value)}`})]
  }));
}
