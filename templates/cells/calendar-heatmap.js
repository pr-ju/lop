// Calendar heatmap — One cell per day, in weeks and weekdays
{
  // Daily values — generated sample for the year 2025 (replace with your own data)
  const random = d3.randomLcg(8);
  const days = d3.utcDays(new Date("2025-01-01"), new Date("2026-01-01")).map((date) => ({date, value: Math.round(Math.max(0, 8 + 6 * Math.sin(date.getUTCMonth() / 2) + (random() - 0.4) * 14))}));
  const week = (date) => d3.utcMonday.count(d3.utcYear(date), date);
  const months = d3.utcMonths(new Date("2025-01-01"), new Date("2026-01-01")), monthWeek = months.map(week);

  display(Plot.plot({
    title: "Calendar heatmap: activity per day, 2025",
    width: 900,
    height: 190,
    marginLeft: 30,
    padding: 0.1,
    x: {type: "band", domain: d3.range(53), axis: "top", ticks: monthWeek, tickFormat: (w) => months[monthWeek.indexOf(w)].toLocaleString("en", {month: "short", timeZone: "UTC"}), label: null},
    y: {type: "band", domain: [1, 2, 3, 4, 5, 6, 0], tickFormat: (d) => "SMTWTFS"[d], label: null},
    color: {scheme: "greens", legend: true, label: "value"},
    marks: [Plot.cell(days, {x: (d) => week(d.date), y: (d) => d.date.getUTCDay(), fill: "value", inset: 0.5, tip: true, title: (d) => `${d.date.toISOString().slice(0, 10)}: ${d.value}`})]
  }));
}
