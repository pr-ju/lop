// Error bars — Means with 95% confidence intervals
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  const stats = d3.rollups(rows, (v) => {
    const mean = d3.mean(v, (d) => d.body_mass_g), se = d3.deviation(v, (d) => d.body_mass_g) / Math.sqrt(v.length);
    return {mean, lo: mean - 1.96 * se, hi: mean + 1.96 * se};
  }, (d) => d.species).map(([species, s]) => ({species, ...s}));

  display(Plot.plot({
    title: "Error bars: mean body mass with 95% confidence interval",
    marginLeft: 60,
    inset: 20,
    x: {label: null},
    y: {grid: true, label: "↑ body mass (g)"},
    marks: [
      Plot.ruleX(stats, {x: "species", y1: "lo", y2: "hi", strokeWidth: 2}),
      Plot.tickY(stats, {x: "species", y: "lo", strokeWidth: 2}),
      Plot.tickY(stats, {x: "species", y: "hi", strokeWidth: 2}),
      Plot.dot(stats, {x: "species", y: "mean", r: 5, fill: "white", stroke: "currentColor", strokeWidth: 2, tip: true})
    ]
  }));
}
