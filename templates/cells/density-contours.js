// Density contours — Density estimates for point clouds
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Density contours: power and fuel economy",
    color: {legend: true},
    marks: [
      Plot.density(cars, {x: "power (hp)", y: "economy (mpg)", stroke: "density"}),
      Plot.dot(cars, {x: "power (hp)", y: "economy (mpg)", r: 1.5, fill: "currentColor"})
    ]
  }));
}
