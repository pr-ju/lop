// Parallel coordinates (Lop) — Many measurements as lines across axes, drawn with Plot's own marks
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // Lop.paracoords is a mark like Plot.line: colour scale, legend, tooltip and stroke work as in any Plot chart. Options:
  //   attr      the columns to show, from left to right (default: the numeric columns)
  //   ticks, aspect (height / width of the chart, default 0.5), size (width of an axis step), labels ({column: "name to show"})
  //   like Plot.line: stroke (or fill), strokeOpacity, strokeWidth, curve, title, tip
  // Width: the chart uses the width of the cell. Height: Plot.plot({height: 400, …}) as in Plot, or aspect (height / width) for a height that follows the width.
  // A row with a missing value in one of the attributes is left out.
  // The chart has its own scales: use only Lop.paracoords in the marks, and Plot.plot (or Lop.plot) lays it out in the space of the cell.
  display(Plot.plot({
    title: "Parallel coordinates",
    color: {legend: true, range: ["orange", "grey", "green"]},
    marks: [Lop.paracoords(penguins, {attr: ["culmen_length_mm", "culmen_depth_mm", "flipper_length_mm", "body_mass_g"], stroke: "species", tip: true})]
  }));
}
