// Slope chart — Change between two points in time
{
  // Medals per sport — generated sample (replace with your own data)
  const data = [["Athletics", 42, 55], ["Swimming", 38, 34], ["Rowing", 20, 27], ["Gymnastics", 25, 19], ["Cycling", 14, 22], ["Judo", 12, 11]]
    .map(([name, a, b]) => ({name, a, b, trend: b > a ? "up" : "down"}));
  const rows = data.flatMap((d) => [{...d, year: 2012, value: d.a}, {...d, year: 2016, value: d.b}]);

  display(Plot.plot({
    title: "Slope chart: medals per sport, 2012 vs 2016",
    marginLeft: 100,
    marginRight: 100,
    height: 380,
    x: {domain: [2012, 2016], ticks: [2012, 2016], tickFormat: "d", axis: "top", label: null, padding: 0},
    y: {axis: null},
    color: {domain: ["up", "down"], range: ["#2a9d5c", "#d14b4b"]},
    marks: [
      Plot.line(rows, {x: "year", y: "value", z: "name", stroke: "trend", strokeWidth: 2}),
      Plot.dot(rows, {x: "year", y: "value", fill: "trend"}),
      Plot.text(rows.filter((d) => d.year === 2012), {x: "year", y: "value", text: (d) => `${d.name} ${d.value}`, textAnchor: "end", dx: -8}),
      Plot.text(rows.filter((d) => d.year === 2016), {x: "year", y: "value", text: (d) => `${d.value} ${d.name}`, textAnchor: "start", dx: 8})
    ]
  }));
}
