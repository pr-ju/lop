// Tick chart — Quantitative distributions as lines
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  const cylinders = (d) => `${d.cylinders} cylinders`;

  display(Plot.plot({
    title: "Tick chart: fuel economy of the car models",
    color: {legend: true},
    x: {label: "economy (mpg) →"},
    marks: [Plot.tickX(cars, {x: "economy (mpg)", stroke: cylinders})]
  }));
}
