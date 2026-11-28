// Arrow chart — Connected pairs of values
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  // one arrow per model year: from the average of the year before to the average of this year
  const byYear = d3.rollups(cars, (v) => ({power: d3.mean(v, (d) => d["power (hp)"]), mpg: d3.mean(v, (d) => d["economy (mpg)"])}), (d) => d.year).sort((a, b) => d3.ascending(a[0], b[0]));
  const steps = byYear.slice(1).map(([year, d], i) => ({year: 1900 + year, x1: byYear[i][1].power, y1: byYear[i][1].mpg, x2: d.power, y2: d.mpg}));

  display(Plot.plot({
    title: "Arrow chart: average power and fuel economy, year by year",
    grid: true,
    inset: 10,
    x: {label: "power (hp) →"},
    y: {label: "↑ economy (mpg)"},
    color: {legend: true, scheme: "viridis", label: "model year"},
    marks: [Plot.arrow(steps, {x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: "year", strokeWidth: 2, tip: true})]
  }));
}
