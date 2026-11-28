// Weighted top 10 bar chart — Group and sort categories by value
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const top = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => d.name)
    .map(([name, revenue]) => ({name, revenue}))
    .sort((a, b) => d3.descending(a.revenue, b.revenue))
    .slice(0, 10);

  display(Plot.plot({
    title: "Weighted top 10 bar chart: pizzas by total revenue",
    marginLeft: 190,
    x: {grid: true},
    y: {label: null},
    marks: [Plot.barX(top, {x: "revenue", y: "name", sort: {y: "-x"}, tip: true}), Plot.ruleX([0])]
  }));
}
