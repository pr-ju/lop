// UpSet plot (Lop) — Which combinations of sets the rows belong to, as a matrix with bars, drawn with Plot's own marks
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed); here the days of Seattle
  // Lop.upset is a mark like Plot.areaY, and it takes part in a Coordinator like the other Lop Charts. Options:
  //   sets      (or attr, never both) what the sets are: an object of tests {rainy: (d) => d.precipitation > 0}, or columns with true / false (["a", "b"]),
  //             or [{name, test}], or one column that holds the list of set names of every row
  //   attr      instead of sets (never both): categorical columns; every value is a set, every column a group of sets, and a row is in one set of each group
  //   fill      a column (or a function of the row) that colours the bars: every bar is stacked by the values of its rows, with Plot's colour scale and legend;
  //             or a plain CSS colour. The selected share is drawn in the colour of its segment.
  //   order     "size" (biggest combination first, default), "degree" (fewest sets first) or "sets" (as given)
  //   minSize   smallest combination shown (default 1); limit: the most combinations shown (default 30)
  //   labels    {column: "name to show"}; tip: true for tooltips
  //   barBaseColor, barSelectionBaseColor    the bars and the selected share in them (a CSS colour, default "currentColor")
  // Click a bar or a column: the rows of that combination; click a set (name, bar or row): all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  // Give a Coordinator instead of the data (const co = Coordinator(days)) and other charts and the Data table show the selection.
  const days = weather.filter((d) => d.location === "Seattle");
  display(Plot.plot({
    title: "UpSet plot: days in Seattle",
    marks: [Lop.upset(days, {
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

  // The same with categorical columns: every value of island and sex is a set (the combinations are the paths through the columns), and the bars are stacked by species
  display(Plot.plot({
    title: "UpSet plot: penguins, coloured by species",
    color: {legend: true},
    marks: [Lop.upset(penguins, {attr: ["island", "sex"], fill: "species", tip: true})]
  }));
}
