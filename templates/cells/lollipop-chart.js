// Lollipop chart — Values per category as dots on sticks
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  const counts = d3.rollups(olympians, (v) => v.length, (d) => d.nationality).map(([nationality, n]) => ({nationality, n})).sort((a, b) => d3.descending(a.n, b.n)).slice(0, 15);

  display(Plot.plot({
    title: "Lollipop chart: athletes per nation (the 15 biggest)",
    marginLeft: 50,
    x: {grid: true, label: "athletes →"},
    y: {domain: counts.map((d) => d.nationality), label: null},
    marks: [Plot.ruleY(counts, {y: "nationality", x1: 0, x2: "n"}), Plot.dot(counts, {x: "n", y: "nationality", r: 5, fill: "currentColor", tip: true})]
  }));
}
