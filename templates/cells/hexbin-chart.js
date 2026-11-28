// Hexbin chart — Distribution as hexagonal bins
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Hexbin chart: power and fuel economy",
    color: {legend: true, scheme: "blues"},
    marks: [Plot.dot(cars, Plot.hexbin({fill: "count", r: "count"}, {x: "power (hp)", y: "economy (mpg)", binWidth: 24}))]
  }));
}
