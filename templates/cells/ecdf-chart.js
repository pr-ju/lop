// ECDF chart — Cumulative share of values per group
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  const points = d3.groups(rows, (d) => d.species).flatMap(([species, rows]) => {
    const values = rows.map((d) => d.body_mass_g).sort(d3.ascending);
    return values.map((value, i) => ({species, value, p: (i + 1) / values.length}));
  });

  display(Plot.plot({
    title: "ECDF: body mass per species",
    grid: true,
    x: {label: "body mass (g) →"},
    y: {label: "↑ share of penguins", percent: true},
    color: {legend: true},
    marks: [Plot.line(points, {x: "value", y: "p", stroke: "species", curve: "step-after", tip: true}), Plot.ruleY([0])]
  }));
}
