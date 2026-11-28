// Slope chart — Change between two points in time
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  // revenue of the 8 best-selling pizzas in 2020 and in 2022
  const revenue = (year, name) => d3.sum(pizza, (d) => (d.order_date.getUTCFullYear() === year && d.name === name ? d.revenue : 0));
  const best = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => d.name).sort((a, b) => d3.descending(a[1], b[1])).slice(0, 8).map((d) => d[0]);
  const data = best.map((name) => ({name, a: revenue(2020, name), b: revenue(2022, name)})).map((d) => ({...d, trend: d.b > d.a ? "up" : "down"}));
  const rows = data.flatMap((d) => [{...d, year: 2020, value: d.a}, {...d, year: 2022, value: d.b}]);

  display(Plot.plot({
    title: "Slope chart: revenue of the 8 best-selling pizzas, 2020 vs 2022",
    width: 900,
    marginLeft: 260,
    marginRight: 260,
    height: 400,
    x: {domain: [2020, 2022], ticks: [2020, 2022], tickFormat: "d", axis: "top", label: null, padding: 0},
    y: {axis: null},
    color: {domain: ["up", "down"], range: ["#2a9d5c", "#d14b4b"]},
    marks: [
      Plot.line(rows, {x: "year", y: "value", z: "name", stroke: "trend", strokeWidth: 2}),
      Plot.dot(rows, {x: "year", y: "value", fill: "trend"}),
      Plot.text(rows.filter((d) => d.year === 2020), {x: "year", y: "value", text: (d) => `${d.name} ${d3.format(",.0f")(d.value)}`, textAnchor: "end", dx: -8}),
      Plot.text(rows.filter((d) => d.year === 2022), {x: "year", y: "value", text: (d) => `${d3.format(",.0f")(d.value)} ${d.name}`, textAnchor: "start", dx: 8})
    ]
  }));
}
