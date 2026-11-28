// Bar chart — Values by category as bars
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Plot.plot({
    title: "Bar chart: athletes per sport",
    marginBottom: 80,
    x: {tickRotate: -45, label: null},
    marks: [Plot.barY(olympians, Plot.groupX({y: "count"}, {x: "sport", sort: {x: "-y"}, tip: true})), Plot.ruleY([0])]
  }));
}
