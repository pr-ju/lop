// Horizontal bar chart — Values by category as bars
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Horizontal bar chart: athletes per sport",
    marginLeft: 100,
    y: {label: null},
    marks: [Plot.barX(olympians, Plot.groupY({x: "count"}, {y: "sport", sort: {y: "-x"}, tip: true})), Plot.ruleX([0])]
  }));
}
