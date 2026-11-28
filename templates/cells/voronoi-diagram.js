// Voronoi diagram — Delaunay partition by closest point
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Voronoi diagram: power and fuel economy",
    marks: [
      Plot.voronoi(cars, {x: "power (hp)", y: "economy (mpg)", stroke: "currentColor", strokeOpacity: 0.3}),
      Plot.dot(cars, {x: "power (hp)", y: "economy (mpg)", r: 2.5})
    ]
  }));
}
