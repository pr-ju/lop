// Burger chart (Lop) — Which combinations of sets the rows belong to, as layered columns as wide as they are big, drawn with Plot's own marks
// After: P. Riehmann, D. Kiesel, J. König and B. Froehlich: Burger Charts: A Quantitative Display of Set Intersections. EuroVis 2025 (short paper).
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed); here the days of Seattle
  // Lop.burger is a mark like Plot.areaY, and it takes part in a Coordinator like the other Lop Charts. The sets are defined as in Lop.upset (and by the same code). Options:
  //   sets      what the sets are: an object of tests {rainy: (d) => d.precipitation > 0}, or columns with true / false (["a", "b"]),
  //             or [{name, test}], or one column that holds the list of set names of every row
  //   attr      instead of sets (never both): categorical columns; every value is a set, every column a group of sets, and a row is in one set of each group
  //   fill      a column (or a function of the row): the layers of a set whose rows all have the same value (e.g. the species) get that colour, the others stay light grey;
  //             or a plain CSS colour. Without fill, the layers are coloured by their set, with Plot's colour scale (color: {legend: true} shows them)
  //   order     "size" (biggest combination first, default), "degree" (fewest sets first) or "sets" (as given)
  //   minSize   smallest combination shown (default 1); limit: the most combinations shown (default 30)
  //   labels    {column: "name to show"}; tip: true for tooltips
  // Click a column: the rows of that combination; click a set name: all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  // Give a Coordinator instead of the data (const co = Coordinator(days)) and other charts and the Data table show the selection (drawn from the left edge of every layer).
  const days = weather.filter((d) => d.location === "Seattle");
  display(Plot.plot({
    title: "Burger chart: days in Seattle",
    color: {legend: true},
    marks: [Lop.burger(days, {
      sets: {
        rainy: (d) => d.precipitation > 0,
        windy: (d) => d.wind >= 4,
        warm: (d) => d.temp_max >= 20,
        cold: (d) => d.temp_min <= 3,
        sunny: (d) => d.weather === "sun"
      },
      tip: true
    })]
  }));

  // The same with categorical columns: every value of species, island and sex is a set; the species layers are coloured, the others light grey
  display(Plot.plot({
    title: "Burger chart: penguins",
    color: {legend: true},
    marks: [Lop.burger(penguins, {attr: ["species", "island", "sex"], fill: "species", tip: true})]
  }));
}
