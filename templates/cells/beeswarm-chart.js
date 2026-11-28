// Beeswarm chart — Distribution as dodged dots
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  const cylinders = (d) => `${d.cylinders} cylinders`;

  display(Plot.plot({
    title: "Beeswarm chart: fuel economy of the car models",
    height: 260,
    x: {label: "economy (mpg) →"},
    marks: [Plot.dot(cars, Plot.dodgeY({x: "economy (mpg)", r: 3.5, fill: cylinders}))],
    color: {legend: true}
  }));
}
