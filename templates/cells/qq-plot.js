// Q–Q plot — Do the values follow a normal distribution?
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  // inverse of the normal distribution function (Abramowitz & Stegun 26.2.23)
  const qnorm = (p) => {
    const q = p < 0.5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q));
    const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
    return p < 0.5 ? -z : z;
  };
  const values = rows.filter((d) => d.species === "Adelie").map((d) => d.body_mass_g).sort(d3.ascending);
  const mu = d3.mean(values), sigma = d3.deviation(values);
  const points = values.map((v, i) => ({theoretical: qnorm((i + 0.5) / values.length), sample: v}));

  display(Plot.plot({
    title: "Q–Q plot: Adelie body mass against the normal distribution",
    grid: true,
    inset: 10,
    x: {label: "theoretical quantiles →"},
    y: {label: "↑ sample quantiles (g)"},
    marks: [
      Plot.line([{x: -2.5, y: mu - 2.5 * sigma}, {x: 2.5, y: mu + 2.5 * sigma}], {x: "x", y: "y", stroke: "#999"}),
      Plot.dot(points, {x: "theoretical", y: "sample", tip: true})
    ]
  }));
}
