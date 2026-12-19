---
title: "6. The Data table"
nav_order: 7
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 6. The Data table
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

`DataTable` turns an array of objects into an interactive table that looks and behaves like Observable's data table cell. It is a **function** available in every JavaScript cell, not a separate cell type:

```js
display(DataTable(rows, options));
```

`rows` is the data: an array of objects, any iterable, or an object with a `toArray()` method. `options` is an optional object whose keys are all described below. The easiest way to start is the **Data table** entry in the [Add cell menu](the-add-cell-menu.html). It inserts a cell with the penguins data and an options object in which every option is listed with a comment.

```js
display(DataTable(
  penguins,   // a built-in sample dataset; or your own data, e.g. await FileAttachment("data.csv").csv({typed: true})
  {
    name: "pens",
    derive: {ratio: "row.bill_length_mm / row.bill_depth_mm"},
    sort: [{col: "body_mass_g", dir: "desc"}],
    height: 400
  }
));
```

## What you see

<img src="screenshots/data-table.png" alt="The Data table with profile charts, a filter and the toolbar" width="100%">

The table is laid out like the original, from top to bottom:

1. **The table.** A row-number column on the left, then one column per field. Each column header has two lines (the name, then the type) and a **profile chart** that summarises that column (see below).
2. **The footer**, with the row count and a search field.
3. **The toolbar**, with the variable name, the data source, the *Filter*, *Columns*, *Sort* and *Slice* tabs, a **+** button and **Save**.

The toolbar can be collapsed with the small chevron in the top-left corner of the table, or hidden completely with the `toolbar: false` option.

## Column types

Every column has a type, which decides how it is formatted, summarised, filtered and sorted. It is **detected automatically** by looking at up to 2,000 non-empty values: if all of them are numbers the type is `number`, or `integer` if every value in the column is a whole number. Likewise, `date` for JavaScript `Date`s, `boolean`, `string`, and `object` for nested values. Mixed columns count as `string`. You can override the type in the small menu under a column name, or with the `types` option.

| Type | Displayed as |
|---|---|
| `number`, `integer` | Right-aligned with thousands separators and up to three decimals (`12,345.678`). Columns whose name ends in `year`, `id`, `zip` or `code` are shown as plain digits, so a year is never written `2,026`. |
| `date` | `YYYY-MM-DD`, with `HH:MM` added when the value has a time of day. |
| `boolean` | `TRUE` / `FALSE`. |
| `string` | As text. |
| `object` | The JSON text, shortened to 80 characters. |

Missing or invalid values (`null`, `undefined`, `NaN`, an unparseable date) are shown as empty cells and are counted separately in the profile chart.

## The profile charts

The chart above a column depends on its contents:

- **Numbers and dates: a histogram.** Bin widths are "nice" numbers (1, 2 or 5 times a power of ten) with about 16 bars. Integer columns that span at most 41 values get one bar per value. Dates use 14 bars with short axis labels (`Mon 26`, `Oct 26`, `Oct 2026`) chosen to fit the time span. The minimum and maximum are shown underneath.
- **Text, booleans and other categories: a stacked bar.** Each category is a segment as wide as its share of the rows. The most frequent value is described under the column name as "N rows (P%)", and moving the mouse over a segment shows the numbers for that category. At most 120 categories get their own segment; the rest are grouped as "others". A grey ∅ segment stands for missing values.
- **A single repeated value** shows "all values: …".
- **All values different** (for example an id column) shows "N unique values".
- **Object columns** show "N objects". A column without any valid value shows "no valid values".

The charts always describe the rows that survive the *filters* and the search, so they update as you narrow the data down. **Hovering over a table row** shows where that row falls in every chart: in category charts the row's segment is highlighted and named under the chart, and in histograms a thin marker appears at the row's exact value with that value in blue underneath (the minimum and maximum stay visible).

## Selecting values in the charts

The charts are interactive:

- **Click a segment** of a category chart to select that value. **Ctrl/Cmd-click** to add more segments to the selection.
- **Click a bar** of a histogram, or **drag across several bars**, to select a range. Click a single selected bar again to clear it.
- **Click the ∅ mark** to select the missing values.

**Linked charts.** While something is selected, every chart shows how much of each bar or segment is still in the result: the bar keeps its light base (all rows) and a darker **fill rises from its bottom**, as high as the share of that bar's rows that are selected. A segment that is completely selected is filled completely; one with no selected rows has no fill. Hover a bar to see the numbers in its tooltip. Selections in different columns combine (a row must match all of them), and the fills show the combined result. The selected segments and bars are marked with a short dark line along their top edge. The fills disappear when the selection is cleared. While something is selected, a small **Reset** button appears in the footer, to the left of the row count; it clears all selections at once (the ✕ in a column header clears one).

A selection narrows the table right away, but it is *pending*: it is not part of the filters yet. A small ✕ in the column header clears it. Press **Save** to turn all pending selections into real filters (`is in …` for categories, a pair of `>=` / `<` conditions for ranges, `is null` for missing values); the Filter tab opens so you can see them.

<img src="screenshots/data-table-selection.png" alt="Gentoo selected in the species chart: the table is narrowed, the hovered row is marked in every chart, and Save is ready" width="100%">

## The toolbar

**Variable name.** The field at the left. The name you type is written into your code as the `name` option; see [Naming a table](#naming-a-table-and-using-its-rows).

**Data source.** The dropdown beside it offers two kinds of sources:

- **Cells**: the notebook variables that currently hold an array of objects.
- **File attachments**: every `.csv`, `.tsv` and `.json` file found in `files/` or next to the notebooks (two folder levels deep).

Choosing one *rewrites the first argument* of `DataTable(…)` in your cell, to the variable name or to `await FileAttachment("x.csv").csv({typed: true})` (`.tsv(…)` and `.json()` for those file types), and the cell runs again.

**Filter.** Each row is *column – operator – value*. An empty row at the bottom adds the next filter. The available operators depend on the column type:

| Type | Operators |
|---|---|
| `string` | `is`, `is not`, `contains`, `does not contain`, `is in`, `is not in`, `is null`, `is not null` |
| `number`, `integer` | `=`, `≠`, `<`, `>`, `<=`, `>=`, `is in`, `is not in`, `is null`, `is not null` |
| `date` | `is before`, `is after`, `is on or before`, `is on or after`, `is null`, `is not null` |
| `boolean` | `=`, `≠`, `is null`, `is not null` |

`is in` and `is not in` take a comma-separated list (`A, B, C`). Dates are written `YYYY-MM-DD`. The `is null` operators need no value. All filters must match (they are combined with *and*).

**Columns.** A checkbox for every column. Hovering a row reveals **only**, which shows that single column. **Show all** brings everything back. Derived columns appear in the same list.

**Sort.** One row per sort key: a column and *Ascending* or *Descending*. Several keys are applied in order, each one breaking the ties of the previous one. The same sort can be set from the headers (next section).

**Slice.** Two numbers, *Start* and *End*: show rows from *Start* (included) up to *End* (excluded) of the filtered and sorted rows. **By default all rows are shown** (`slice: [0, Infinity]`); the table only draws the rows that are on screen, so a table with many thousand rows scrolls smoothly, and the scroll bar has the length of all rows. Type an *End* number to limit the table to the first rows. The row-number column starts at the slice start. The slice is applied after filtering and sorting, so `sort` plus `slice: [0, 10]` gives a top-10 list.

The count on each tab (for example "Filter 2") tells you how many filters, visible columns or sort keys are active.

**Save.** In a table made with `DataTable(…)`, **Save** writes the current state into your code (see below). It is greyed out while there is nothing to save.

**Export.** The **Export** button next to **Save** downloads the table as a CSV file, named after the table's `name` (or `table.csv`). Where **Save** writes into the notebook, **Export** is external and writes nothing back. The file contains what you currently see, with all of these applied: the visible columns in table order (columns you excluded are left out, and derived columns are included with their computed values), every row that passes the filters, the search and the chart selections, in the current sort order. The slice is *not* applied, because it only limits what is shown, so the file contains all matching rows. Values are written as plain text without number formatting: numbers with full precision, dates as `YYYY-MM-DD` (with `HH:MM` when there is a time), booleans as `true`/`false`, nested objects as JSON, missing values as empty fields. Fields with commas, quotes or line breaks are quoted as usual, lines end with CRLF, and the file is UTF-8 without a byte order mark.

## Headers: sorting, resizing and types

- **Sort arrows.** The small ▲▼ icon in front of a column name sorts by that column. Click once for ascending, again for descending, a third time to remove the sort. A plain click sorts by that column alone. **Shift-click** adds the column to the existing sort as a tie-breaker, flips it, or removes it. The arrows are the same sort the *Sort* tab shows, and they appear in the `sort` option when you press Save.
- **Resize.** Drag the right edge of a header. The widths of the columns you resized are saved in the `widths` option.
- **Type.** The small drop-down under the column name overrides the detected type.

## The footer and search

The footer shows how many rows there are. When filters or a selection narrow the data it reads "123 of 4,567 rows", and when a slice limits it further, "· showing 500". Next to it is a **search field** that keeps only rows in which any *visible* column contains the text (case-insensitive). The search is a viewing aid, like a selection: it is not saved.

## Derived columns

The **+** button (in the toolbar of a `DataTable(…)` cell) adds a new column computed from the others. It opens an editor strip with a **name** field and an **expression** field:

- The expression is JavaScript that is evaluated *once per row*. It can use `row` (also available as `d`), the row number `index`, and the **names of other cells' variables**.
- **▶** previews the result, and the strip reports errors (an empty or duplicate name, a syntax error) in place.
- **?** opens a searchable list of ready-made examples. It starts with the basics (reference another cell's value, reference a column, row number, currency to number, extract text before or after a character …), followed by the groups *String operations* (uppercase, trim, slice, contains …), *Numbers* (sum, ratio, percent, round …), *Dates* (year, month, weekday, days between …) and *Conditions* (if/else, three groups, default for missing values …). Click one to paste it, with `COLUMN` pre-selected so you can type the real column name over it.
- **Done** adds the column. It is stored in your code in the `derive` option as an expression string.
- Expression columns have a `{}` button in their header that reopens the editor. There you can change the expression or rename and **Delete** the column.

<img src="screenshots/derived-column.png" alt="The derived-column editor with the examples list" width="100%">

The same columns can be written by hand. `derive` accepts both forms:

```js
{
  derive: {
    gediff: (d) => d.guessed - d.expected,        // a callback (row, index) => value
    ratio:  "row.guessed / row.expected"          // an expression string
  }
}
```

Callbacks are kept exactly as you wrote them but can only be edited in the code. Expression strings can also be edited in the table.

## Settings live in your code

A `DataTable(…)` cell has no hidden state. Everything you set in the toolbar is stored as *options in the cell's own source*. When you press **Save**, LOP patches the options object of the call: it updates `filters`, `sort`, `columns`, `slice`, `types` and `widths`; **+**, the name field and the source drop-down update `derive`, `name` and the first argument. Everything else in your cell, including comments, layout options, your own derive callbacks and surrounding code, is left untouched. The result is a notebook whose table opens in the state you left it in, and whose settings you can read and change by hand.

## Naming a table and using its rows

`name: "pens"` (or the name field in the toolbar) registers a **notebook variable** called `pens`. It always holds the rows that are currently *shown*: the data with its derived columns, after filters, selections, search, sort and slice. Other cells can use it like any other variable, and it appears in autocomplete:

```js
Plot.dot(pens, {x: "bill_length_mm", y: "body_mass_g"}).plot()
```

When you filter the table, the chart follows. Without a `name`, the element returned by `DataTable(…)` still carries the shown rows in its `value` property and fires an `input` event whenever they change.

## Options reference

All options are optional. Sizes are in pixels (a number is taken as px; a CSS string such as `"2rem"` is passed through).

**Data and starting state**

| Option | Default | Description |
|---|---|---|
| `name` | none | Variable name under which the shown rows are available to other cells. |
| `derive` | none | Extra columns: `{columnName: (row, index) => value}` or `{columnName: "expression"}`. Anything else raises an error that names the column. |
| `filters` | `[]` | Starting filters: `[{col, op, value}]`, for example `{col: "group", op: "is", value: "A"}`. Operators are listed [above](#the-toolbar). Filters on unknown columns are ignored. |
| `sort` | `[]` | `[{col, dir}]`, with `dir` being `"asc"` or `"desc"`. Several entries act as tie-breakers, in order. |
| `columns` | all | Array of column names to show, in the order of the data. Derived columns you add in the toolbar are appended. |
| `slice` | `[0, Infinity]` | `[from, to]`: rows from `from` (included) up to `to` (excluded). `null` or `Infinity` for `to` means "to the end". |
| `types` | detected | Overrides the detected type per column, for example `{id: "string"}`. Values: `"string"`, `"number"`, `"integer"`, `"date"`, `"boolean"`, `"object"`. |
| `widths` | `{}` | Column widths in px, for example `{group: 200}`. They are limited by `minColumnWidth` and `maxColumnWidth`. |
| `toolbar` | `true` | `false` hides the toolbar (Filter, Columns, Sort, Slice, Save, **+**) and shows only the table and its footer. |

**Layout and appearance**

| Option | Default | Description |
|---|---|---|
| `height` | `620` | Maximum height of the table body. Longer tables scroll inside it. |
| `rowHeight` | `20` | Height of one table row. |
| `lineHeight` | the row height | Line-height *factor* of the cell text. |
| `profileHeight` | `30` | Height of the profile charts in the column headers. |
| `columnWidth` | `150` | Default column width. |
| `minColumnWidth` | `70` | Narrowest a column may be, also when dragging. |
| `maxColumnWidth` | unlimited | Widest a column may be, also when dragging. |
| `indexColumnWidth` | `44` | Width of the row-number column. |
| `rootFontSize` | `13` | Font size of the cells and headers. |
| `columnLabelFontSize` | `13` | Font size of the column names. |
| `color` | `#333` | Text colour of the cells. |
| `fontFamily` | A system sans-serif stack that includes Inter | CSS font family of the whole table. |


## Statistics: `Stats(data, options)`

`Stats` describes the numeric columns of a table: one row per column (and per group), one field per measure. Add it from the Add cell menu (Tables → **Basic statistics**) or write it in a JavaScript cell:

```js
display(Stats(penguins, {
  columns: ["culmen_length_mm", "body_mass_g"],   // default: every numeric column
  by: "species",                                  // one group per value (optional)
  measures: ["n", "missing", "mean", "sd", "median"],
  digits: 2,                                      // decimals shown (default 3)
  name: "summary"                                 // the result rows become the variable `summary`
}))
```

Measures: `n` (values that count), `missing`, `unique`, `sum`, `mean`, `se` (standard error), `sd` and `variance` (n − 1), `cv` (sd / mean), `min`, `q1`, `median`, `q3`, `max`, `range`, `iqr`. The default is `n, missing, mean, sd, min, median, max`. Missing values (`null`, `NaN`, empty text) are left out of every measure and counted under `missing`. For a text column only `n`, `missing` and `unique` have a value. The element's value (and the variable given by `name`) is the plain array of result rows, so other cells can use it, for example in a Plot.

Below the table is a toolbar like the Data table's: the **name** field (`name`), the **data** button (choose a cell with rows or a file from `files/`; this writes the data argument into the code), and the buttons **Columns**, **Group by** and **Measures**, which open lists to tick. The table recalculates at once; **Save** writes `columns`, `by` and `measures` into the options in your code (comments and everything else you wrote stay). Choosing other data clears `columns` and `by`, since those columns may not exist there.

## Linked Charts and Coordinated Interactions (the Coordinator)

Several charts and a Data table of the same dataset can work together: select rows in one, and they show in all the others. This is done by a **Coordinator**, an object that holds the shared state: which rows are selected and which row is under the pointer. It is available in every cell, next to `DataTable` and `Stats`.

```js
const co = Coordinator(penguins);        // one Coordinator for one dataset
```

Give `co` instead of the data to the charts and to the table. The charts are the **Lop Charts**. You find them in Add cell → *More examples*: the *(Lop)* versions of *Parallel coordinates*, *Star plot*, *Parallel sets*, *Mosaic plot*, *UpSet plot* and *Burger chart* and *Linear diagram* under *Multivariate and flow*, of *Scatterplot matrix* under *Basic charts* and of *Line chart* under *Time and sequence*. They are built from Plot's own marks, so the colour scale, legend and tooltips work as in any Plot chart.

```js
display(Plot.plot({color: {legend: true}, marks: [Lop.paracoords(co, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]}));
display(Plot.plot({color: {legend: true}, marks: [Lop.splom(co, {attr: ["culmen_length_mm", "flipper_length_mm"], fill: "species"})]}));
display(Plot.plot({marks: [Lop.parasets(co, {attr: ["species", "island", "sex"], fill: "species"})]}));
display(DataTable(co));
```

**What you can do**

- **Hover:** the row under the pointer is drawn strong in every chart and marked in the table. Nothing else fades; only the hovered rows change.
- **Brush** (parallel coordinates, scatterplot matrix and line chart): drag on an axis, draw a rectangle in a cell, or drag a band across the time axis of a line chart. Drag the band or rectangle to move it, drag its edges to resize it (axes), click to remove it. Rows outside the selection fade in every chart; the table marks the selected rows and its summary charts show the selected share of every bin and category.
- **Pick** (parallel sets, mosaic plot): click a ribbon or a tile (a path of categories), or a category bar or name; Shift, Ctrl or Cmd adds or removes it, a click on the background clears. The selected share is drawn inside every ribbon and bar it touches.
- **Table:** click a row to select it; *Selected only* in the toolbar shows just the selected rows.
- **Reorder:** drag an attribute name or use its arrows; the selections stay.
- **Reset:** a double click on an empty space of any Lop chart clears every selection of the Coordinator, in all charts and in the table. (`co.clear()` does the same from code.) A single click on an axis, in a cell or on the background still takes away only that chart's own selection.

**Combining the selections.** When several charts hold a selection, the option `resolve` decides how they combine: `Coordinator(penguins, {resolve: "intersect"})` (the default, AND: a row must be in every selection), `"union"` (OR: a row in any selection counts) or `"single"` (the latest selection replaces the others). Picking a row in the table always replaces the other selections.

**Tiers.** Coordination has two tiers that can be switched off: `highlight` (the row under the pointer) and `select` (brushing and picking). Both are on by default; `Coordinator(penguins, {highlight: false})` switches the first one off, and the charts then do not offer it. A third tier, `filter`, is planned and not built yet.

**One colour for all charts: `dye`.** `Coordinator(penguins, {dye: "species"})` gives every Lop chart that has no `fill` or `stroke` of its own the same colouring, and the same colours, even if a chart shows only some of the values (`colorBy` is the same option under another name: colour by a column). Each chart applies it to its own channel: as `stroke` in parallel coordinates and the star plot, as `fill` in the others. A `fill` or `stroke` written in a chart wins over it. It takes what Plot's `fill` takes: a column name, a function of the row `(d) => …`, an array with one value per row, a CSS colour, or `{value, scale}` (`scale: null`: the values are colours themselves, not categories for the colour scale). In the set charts it applies to the `attr` form only (with `sets` as tests the layers keep the colours of their sets), and parallel sets and the diagonal of the scatterplot matrix colour by a column. **`dyeScale`** holds the options of the colour scale for all of them, as in a Plot `color` scale, all optional: `domain` (the values and their order; by default the sorted values), `range` or `scheme` (the colours), `legend` (a legend in every dyed chart) and the rest of Plot's colour options. A `color` written in a plot itself wins, key by key.

```js
const co = Coordinator(penguins, {
  dye: "species",
  dyeScale: {domain: ["Gentoo", "Adelie", "Chinstrap"], range: ["darkorange", "slateblue", "seagreen"], legend: true}
});
```

Plain Plot charts use the dye with `fill: co.dye` (a Plot channel with the column name as its label, so the legend and tooltips say "species") and take the scale with `color: co.dyeScale`:

```js
const co = Coordinator(penguins, {dye: "species"});
display(Plot.plot({marks: [Lop.paracoords(co, {attr: ["flipper_length_mm", "body_mass_g"]})]}));   // coloured by species, no stroke needed
display(Plot.plot({color: {...co.dyeScale, legend: true}, marks: [Plot.dot(co.data, {x: "culmen_length_mm", y: "flipper_length_mm", fill: co.dye})]}));
```

**More settings for all charts.** Like `dye`, these are defaults: the Coordinator holds them once, every Lop chart uses them, and an option written in a chart wins (for `labels` and `format` key by key).

| Option | Meaning |
|---|---|
| `labels` | `{culmen_length_mm: "Bill length"}`: the names of columns in the charts. |
| `format` | `{body_mass_g: ",.0f"}`: number formats (a d3 format string or a function) for tick labels and tooltips of the numeric charts. |
| `tip` | `tip: true` for every chart that does not say otherwise (`tip: false` in a chart switches it off there). |
| `title` | A column or a function `(d) => …` that gives a row its name in tooltips. In a plain Plot chart: `title: co.title`. |
| `attr` | The default columns of the charts that have none: a list for the numeric charts (scatterplot matrix, parallel coordinates, star plot), or `{numeric: [...], categorical: [...]}` to give the categorical charts (parallel sets, mosaic plot, UpSet, burger with `attr`) theirs. |
| `where` | `(d) => …`: only these rows exist for all charts and the table. A chart cannot bring the others back; give it the data instead of `co` (then it is not linked). |

**Plain Plot charts.** Any chart made with `Plot.plot` can join in. `Lop.highlight(co, mark)` wraps a mark that draws one element per row of `co.data` (dot, tick, text, rule, bar, cell, …): it shows the selection, the hovered row, and tells the other charts about the hover. `Lop.brush(co, {x, y})` is a mark that goes last in the chart: drag a rectangle (or give only `x` or only `y` for a band).

```js
display(Plot.plot({
  grid: true,
  marks: [
    Lop.highlight(co, Plot.dot(co.data, {x: "culmen_length_mm", y: "flipper_length_mm", fill: "species"})),
    Lop.brush(co, {x: "culmen_length_mm", y: "flipper_length_mm"})
  ]
}));
```

**Parallel sets options.** `attr` (the categorical columns, top to bottom), `layout` (`"tree"`, default: a ribbon for every path of categories so far; `"layer"`: a ribbon for every pair of neighbouring categories), `direction` (`"down"` or `"right"`), `curve` (`"linear"`, straight ribbons, default, or `"bump"`, S-shaped ones), `gap`, `aspect`, `labels`, `order`, `fillOpacity`, `tip`. **Colour:** `fill: "species"` colours the ribbons and category bars by a column, as in the other charts. A ribbon or bar has a colour when all its rows share one value of the column (with `layout: "tree"` and the colour column first, that is every ribbon); the others stay neutral. `fill: "steelblue"` gives one plain colour. The base colours can also be set with `ribbonBaseColor` and `categoryBaseColor`, the colours of the selected share with `ribbonSelectionBaseColor` and `categorySelectionBaseColor`. Without a column to colour by, a selected share takes the colour of the selected rows if they all share one value.

**Using the selection in other cells.** `co.selected` holds the selected rows (an empty array when nothing is selected). Listen to the Coordinator to react to changes (the detail is `"selection"` or `"hover"`):

```js
const selectedRows = Generators.observe((notify) => {
  notify(co.selected);
  const f = (e) => { if (e.detail === "selection") notify(co.selected); };
  co.addEventListener("input", f);
  return () => co.removeEventListener("input", f);
});
```

Other members: `co.data` (the rows), `co.selection` (the selected row indices as a `Set`, or `null`), `co.hover`, `co.select(source, indices)`, `co.setHover(indices)` and `co.clear()`.
