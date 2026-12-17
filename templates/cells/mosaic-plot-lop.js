// Mosaic plot (Lop) — Categorical columns as nested rectangles whose areas are the counts, drawn with Plot's own marks
{
  // titanic: LOP's sample dataset of the 2,201 people on board (class, sex, age, survived; no data cell needed)
  // Lop.mosaic is a mark like Plot.areaY, and it takes part in a Coordinator like the other Lop Charts. Options:
  //   attr      the categorical columns: the first divides the area into bands, the next divides every band, and so on; a tile is as big as the number of rows on its path
  //   split     the direction of every division, e.g. ["x", "y", "x"]; by default they alternate (x, y, x, …)
  //   fill      a column colours the tiles by it (a tile whose rows have more than one value stays neutral), or a plain CSS colour
  //   order     the order of the categories: {class: ["Crew", "3rd", "2nd", "1st"]}; otherwise ascending
  //   gap, aspect (height / width, default 0.75), labels ({column: "name to show"}), fillOpacity, tip
  // Click a tile (the rows on that path) or the name of a category of the first column (all its rows); Shift / Ctrl / Cmd adds or takes away; a click on the background clears.
  // Width: the chart uses the width of the cell. Height: Plot.plot({height: 400, …}) as in Plot, or aspect.
  // The chart has its own scales: use only Lop.mosaic in the marks, and Plot.plot (or Lop.plot) lays it out in the space of the cell.
  display(Plot.plot({
    title: "Mosaic plot: who survived the Titanic?",
    color: {legend: true},
    marks: [Lop.mosaic(titanic, {attr: ["survived", "class", "sex"], fill: "survived", tip: true})]
  }));
}
