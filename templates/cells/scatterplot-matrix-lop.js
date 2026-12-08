// Scatterplot matrix (Lop) — All pairs of measurements, drawn with Plot's own marks
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // Lop.splom is a mark like Plot.dot: colour scale, legend, tooltip, fill and stroke work as in any Plot chart. Options:
  //   attr      the columns to show; the first one is at the left and at the bottom (default: the numeric columns)
  //   parts     "all", "lower" (below the diagonal), "upper", or an array of "lower", "upper", "diagonal", "corr" (correlations instead of the upper half)
  //   diagonal  "none", "dot", "hist" or "density" (stacked / one curve per fill value)
  //   grid, ticks, size (width of a cell), labels ({column: "name to show"}), and like Plot.dot: fill, stroke, r, title, tip
  // Width: the matrix uses the width of the cell and stays square. A height in Plot.plot({height: 500, …}) is a limit: the matrix gets as large as fits.
  // The matrix has its own scales: use only Lop.splom in the marks, and Plot.plot (or Lop.plot) lays it out square in the space of the cell.
  display(Plot.plot({
    title: "Scatterplot matrix",
    grid: true,
    color: {legend: true, range: ["orange", "grey", "green"]},
    marks: [Lop.splom(penguins, {attr: ["flipper_length_mm", "culmen_length_mm", "culmen_depth_mm", "body_mass_g"], fill: "species", tip: true, diagonal: "dot"})]
  }));
}
