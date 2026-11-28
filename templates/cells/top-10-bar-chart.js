// Top 10 bar chart — Largest categories as ranked bars
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  const top = d3.rollups(olympians, (v) => v.length, (d) => d.nationality)
    .map(([nationality, athletes]) => ({nationality, athletes}))
    .sort((a, b) => d3.descending(a.athletes, b.athletes))
    .slice(0, 10);

  display(Plot.plot({
    title: "Top 10 bar chart: athletes per nation",
    marginLeft: 60,
    x: {grid: true},
    y: {label: null},
    marks: [Plot.barX(top, {x: "athletes", y: "nationality", sort: {y: "-x"}, tip: true}), Plot.ruleX([0])]
  }));
}
