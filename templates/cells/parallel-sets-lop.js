// Parallel sets (Lop) — Categories as bars, with ribbons for the combinations, drawn with Plot's own marks
{
  // titanic: LOP's sample dataset of the 2,201 people on board (class, sex, age, survived; no data cell needed)
  // Lop.parasets is a mark like Plot.areaY: tooltip and the rest work as in any Plot chart. Options:
  //   attr      the categorical columns, from left to right
  //   layout    "tree" (default: a ribbon for every path of categories so far) or "layer" (a ribbon for every pair of neighbouring categories)
  //   order     the order of the categories: {class: ["Crew", "3rd", "2nd", "1st"]}; otherwise ascending
  //   direction "down" (top down, the default: one row per attribute) or "right" (left to right: one column per attribute)
  //   gap, aspect (height / width, default 0.6), labels ({column: "name to show"}), fillOpacity, tip
  //   curve     "linear" (straight edges, default) or "bump" (S-shaped ribbons)
  //   fill: "species"   colour by a column (tree layout with that attribute first: every ribbon has one colour, mixed ribbons stay neutral), or a plain CSS colour
  //   ribbonBaseColor, categoryBaseColor    the colours of the ribbons and of the category rectangles (a CSS colour, default "currentColor")
  //   ribbonSelectionBaseColor, categorySelectionBaseColor    the colours of the selected share in them (default: the base colour)
  // Width: the chart uses the width of the cell. Height: Plot.plot({height: 400, …}) as in Plot, or aspect.
  // The chart has its own scales: use only Lop.parasets in the marks, and Plot.plot (or Lop.plot) lays it out in the space of the cell.
  display(Plot.plot({
    title: "Parallel sets",
    marks: [Lop.parasets(titanic, {attr: ["class", "sex", "age", "survived"], tip: true})]
  }));
}
