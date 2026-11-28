// Linear regression — Best-fit line with confidence band
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Linear regression: fuel economy against power",
    grid: true,
    marks: [
      Plot.dot(cars, {x: "power (hp)", y: "economy (mpg)"}),
      Plot.linearRegressionY(cars, {x: "power (hp)", y: "economy (mpg)", stroke: "red"})
    ]
  }));
}
