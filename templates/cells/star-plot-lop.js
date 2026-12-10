// Star plot (Lop) — Parallel coordinates in a circular layout, drawn with Plot's own marks
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // Lop.star is a mark like Plot.line: colour scale, legend, tooltip and stroke work as in any Plot chart. The axes of the attributes are the spokes of a wheel
  // (the first one up, then clockwise); every row is a closed polygon through its values. Options:
  //   attr      the columns to show, at least three (default: the numeric columns)
  //   ticks, rings (circles between the centre and the end of the spokes, default 2), size (width of the circle in pixels, default 420), labels ({column: "name to show"})
  //   stroke    colours the outlines by a column or a colour; fill also colours the polygons (fillOpacity, default 0.15); strokeOpacity, strokeWidth, title, tip
  // Brushing: drag on a spoke; drag the band to move it, its ends to resize it, click to remove it. With a Coordinator (co instead of penguins) the other charts follow.
  // A row with a missing value in one of the attributes is left out.
  display(Plot.plot({
    title: "Star plot",
    color: {legend: true, range: ["orange", "grey", "green"]},
    marks: [Lop.star(penguins, {attr: ["culmen_length_mm", "culmen_depth_mm", "flipper_length_mm", "body_mass_g"], stroke: "species", tip: true})]
  }));
}
