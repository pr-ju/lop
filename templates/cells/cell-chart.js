// Cell chart — Values on two categories as colored cells
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  const age = (d) => (new Date("2016-08-05") - d.date_of_birth) / (365.25 * 864e5);   // age at the opening of the Games
  const top = (key, n) => d3.rollups(olympians, (v) => v.length, (d) => d[key]).sort((a, b) => d3.descending(a[1], b[1])).slice(0, n).map((d) => d[0]);
  const nations = top("nationality", 12), sports = top("sport", 8);
  const rows = olympians.filter((d) => nations.includes(d.nationality) && sports.includes(d.sport));

  display(Plot.plot({
    title: "Cell chart: mean age of the athletes of the 12 biggest nations in the 8 biggest sports",
    color: {legend: true, scheme: "blues", label: "age"},
    marginLeft: 80,
    x: {domain: nations, label: null},
    y: {domain: sports, label: null},
    marks: [Plot.cell(rows, Plot.group({fill: "mean"}, {x: "nationality", y: "sport", fill: age, tip: true, inset: 0.5}))]
  }));
}
