// Line chart (Lop) — Values over time as lines, drawn with Plot's own marks, with hover and a brush across the time axis
{
  // weather: the Notebook Kit's built-in sample dataset (daily weather in Seattle and New York, 2012 to 2015; no data cell needed)
  // Lop.line is a mark like Plot.line, and it takes part in a Coordinator like the other Lop Charts. Options:
  //   x, y      a column, a function (d, i) or an array; the rows of a line must be in the order of x (or use sort: {channel: "x"})
  //   z         a column: one line for every value (a stroke given as a column does the same)
  //   brush     "x" (default: a band across the time axis), "xy" (a rectangle), "y" or false
  //   like Plot.line: stroke, strokeWidth, curve, marker, title, tip
  // Brush: drag across the chart; drag the band to move it, click to remove it. Double click in an empty space clears every selection.
  // Hover: the point near the pointer is the hovered row, its line is drawn strong. Selected rows stay strong, the rest of the lines fades.
  // Give a Coordinator instead of the data (const co = Coordinator(weather)) and the other charts and the Data table follow.
  const co = Coordinator(weather, {dye: "location"});
  display(Plot.plot({
    title: "Line chart: daily maximum temperature",
    color: {legend: true},
    y: {grid: true, label: "temp_max (°C)"},
    marks: [Lop.line(co, {x: "date", y: "temp_max", tip: true})]
  }));
  // a second chart of the same rows: brush a period in one, and it is selected in the other
  display(Plot.plot({
    title: "Line chart: wind",
    y: {grid: true},
    marks: [Lop.line(co, {x: "date", y: "wind", strokeWidth: 1})]
  }));
}
