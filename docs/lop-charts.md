---
title: "5. Lop Charts"
nav_order: 6
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 5. Lop Charts
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

## The idea

Observable Plot has marks for dots, lines, bars and areas, but not for charts that need a layout of their own: a matrix of scatterplots, lines through several parallel axes, ribbons between categories, a matrix of dots for the combinations of sets. **Lop** adds such charts, and they are built from Plot's own marks. A Lop chart is not a separate drawing but a **mark**, like `Plot.dot`: a function that takes the data and gives back a list of marks, which goes into the `marks` of an ordinary `Plot.plot`. So the colour scale and the legend, the `fill` and `stroke` channels, tooltips, titles and all other plot options work as in any other Plot chart, and a Lop chart sits in the same notebook, theme and layout as the rest.

Inside the chart the marks are drawn in a coordinate system of their own (one unit is a cell of a matrix, a column of an UpSet plot), and the mark switches the axes of the plot off and sets the size the layout needs. `Lop.plot` is `Plot.plot` with those settings already applied.

Because the marks are ordinary Plot marks, the charts can also *react*. Give a **Coordinator** instead of the data and the chart takes part in a shared selection and highlighting with the other Lop charts and the Data table; see [Linked Charts and Coordinated Interactions](the-data-table.html#linked-charts-and-coordinated-interactions-the-coordinator). Without a Coordinator every chart still works alone: brushing, picking and hovering are there, but only in that chart.

## Using a Lop chart

```js
display(Plot.plot({
  color: {legend: true},
  marks: [Lop.paracoords(penguins, {attr: ["flipper_length_mm", "culmen_length_mm", "body_mass_g"], stroke: "species"})]
}));
```

- The first argument is the data (an array of objects), or a Coordinator made from it.
- The second argument is an object of options. `attr` lists the columns to show. `fill` (or `stroke` for lines) colours by a column or takes a CSS colour. `tip: true` adds tooltips.
- Everything else is plain Plot: `color: {legend: true}`, `title`, `width`, and so on. Without a width of its own the chart fills the width of its cell.
- Attributes can be reordered by dragging their names (or with their arrows); the new order is written back into the cell's code.
- Add cell → *More examples* has a ready-to-run entry for each chart. The code is in `lop-marks.js`; `createLop(Plot, d3)` gives it the libraries of the notebook.

## The charts

| Chart | Shows | Main options |
|---|---|---|
| `Lop.splom` (scatterplot matrix) | Every pair of numeric columns as a scatterplot; brush a cell to select rows in all cells. | `attr`, `fill`, `parts` (`"all"`, `"lower"`, `"upper"`, `"diagonal"`, `"corr"`), `diagonal` (`"none"`, `"dot"`, `"hist"`, `"density"`), `grid`, `ticks`, `tip` |
| `Lop.paracoords` (parallel coordinates, also `Lop.pcp`) | One line per row across several numeric axes; brush an axis to select. | `attr`, `stroke`, `ticks`, `aspect`, `reorder`, `tip` |
| `Lop.star` (star plot) | Parallel coordinates in a circular layout: the attributes are spokes, every row a closed polygon; drag on a spoke to brush. | `attr` (at least three), `stroke`, `fill`, `ticks`, `rings`, `size`, `tip` |
| `Lop.line` (line chart) | Values along an ordered axis, usually time; one line per series (`z`). Hover marks the row near the pointer, a band across the x axis brushes a period. | `x`, `y`, `z`, `stroke`, `brush` (`"x"`, `"y"`, `"xy"`, `false`), `curve`, `marker`, `tip` |
| `Lop.parasets` (parallel sets) | Categories as bars and ribbons for the paths of rows through them. | `attr`, `fill`, `layout` (`"tree"`, `"layer"`), `direction`, `curve`, `gap`, `order`, `tip` |
| `Lop.mosaic` (mosaic plot) | Categorical columns as nested rectangles: the first divides the area into bands, the next divides every band, and a tile is as big as the number of rows on its path. | `attr`, `split` (`"x"` or `"y"` for every column), `fill`, `order`, `gap`, `aspect`, `labels`, `tip` |
| `Lop.upset` (UpSet plot) | The combinations of sets as a matrix of dots, with bars for the size of every combination and of every set. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |
| `Lop.linear` (linear diagram) | The elements (rows) as narrow columns and every set as a line, drawn where the element is in the set; the columns are ordered so that the lines become long runs. | `sets` or `attr`, `fill`, `order` (`"pattern"`, `"size"`, `"degree"`, `"sets"`), `title`, `minSize`, `limit`, `tip` |
| `Lop.burger` (burger chart) | The same combinations as layered columns, as wide as the combination is big, one layer for every set in it. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |

Besides the charts there are two helpers for plain Plot charts, `Lop.highlight(co, mark)` and `Lop.brush(co, {x, y})` (see the Coordinator below), and `Lop.plot`, which is `Plot.plot` with the settings the Lop marks need.

## Set charts: UpSet plot and burger chart

`Lop.upset`, `Lop.burger` and `Lop.linear` show which combinations of sets the rows belong to: the UpSet plot as a matrix of dots with bars, the burger chart as columns as wide as the combination is big, with one layer for every set in it, and the linear diagram as one narrow column for every row and a line for every set. All three take the sets in one of two ways (never both in the same chart):

```js
// sets: every set is a test (or a true / false column, or a column that lists the sets of a row)
Lop.upset(days, {sets: {rainy: (d) => d.precipitation > 0, windy: (d) => d.wind >= 4, warm: (d) => d.temp_max >= 20}})

// attr: categorical columns; every value is a set, every column a group of sets
Lop.burger(penguins, {attr: ["species", "island", "sex"], fill: "species"})
```

With `attr` the sets are grouped by column, so the combinations are the paths through the columns. `fill` colours by a column: the bars of the UpSet plot are stacked by its values, and the sets whose rows all share one value (here the species) get that colour in the dots and the layers, while the others stay light grey; without `fill` the burger layers are coloured by their set. `order` ("size", "degree" or "sets"), `minSize`, `limit` and `tip` work in both. The linear diagram takes them too, with two differences: `fill` colours every element (a run ends where the value changes), and `order` also knows `"pattern"`, its default, which sorts the columns by the first set, then the next, so that the first lines are the longest. `title` (a column or a function) names the elements under the columns and in the tooltips. Click a combination or a set (Shift / Ctrl / Cmd adds or takes away): with a Coordinator, the whole column of every combination that holds selected or hovered rows lights up, the others fade, and the share of selected rows shows inside the bars and layers.

<img src="screenshots/lop-upset.png" alt="An UpSet plot of the penguins' species, island and sex, coloured by species; one combination is selected: its column lights up and the others fade" width="49%"> <img src="screenshots/lop-burger.png" alt="A burger chart of the same penguins with the same combination selected: its layers are dark, the others pale" width="49%">
