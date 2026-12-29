---
title: "Intro and Features"
nav_order: 1
permalink: /
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

<p align="center">
  <picture>
    <img alt="LOP: Local Observable Plot" src="assets/logo-light.png" width="420">
  </picture>
</p>

LOP is a local notebook environment for the Observable Notebook Kit format. It brings back many of the workflows that made earlier versions of Observable so effective for learning, analysis, prototyping and data exploration.

LOP is made for teaching and research, where it offers an easy start into Visual Data Analytics. It edits Notebook Kit files (`.onb.html`) on your own computer, so your notebooks and data stay local. Beginners get a **visually and interactively guided** way to explore data, while experts can work in code with all the regular features of the Observable libraries.

LOP is **not affiliated with Observable, Inc.** Rather than replacing the official online editor, it adds features that the official libraries lack, such as **full-width cells**, **side-by-side cells** and a **bin for deleted cells**. It also brings back two tools of classic Observable that the Notebook Kit no longer offers: the **Data Table** and the **example chart menu**. If the official libraries add similar features later, LOP will try to adopt them.

LOP is compatible with the Observable ecosystem: it stores notebooks in the standard HTML format of the Notebook Kit and Observable Desktop. You can version, diff, copy, rename, share and edit the files with ordinary tools, and no account, database or proprietary storage sits between you and your work.

> **Not supported yet.** LOP reads these parts of the Notebook Kit format and keeps them when it saves a notebook, but it does not run them:
>
> - **SQL cells** (`application/sql` and `application/sql+view`, with the `database` attribute)
> - **Data loader cells** of the `node` type. The `r` and `python` types run when you switch on R or Python (see [Data Integration with R and Python](data-integration-with-r-and-python.html)).
>
> LOP runs these cells as JavaScript, so they fail with an error or do nothing. Because they stay unchanged in the file, you can still open such a notebook in LOP, edit it elsewhere and open it again.
>
> The `readonly` attribute of the `<notebook>` element is **only partly supported**. The browser version hides the controls that change a notebook, but keyboard shortcuts still work, and nothing stops another tool from changing the file. See [Readonly notebooks](a-tour-of-the-editor.html#readonly-notebooks) and [Known limitations](known-limitations.html).


<img src="screenshots/overview.png" alt="A notebook in LOP: an input, two charts side by side and a Data table" width="100%">

## Designed for exploration

Some parts of the interface deliberately differ from Observable to make exploratory work faster, so that you can try things out quickly and see the results at once. Examples include:

- cells that use the full width of the window
- cells side by side, in rows whose widths you can adjust
- fewer steps for common cell operations
- one switch that shows or hides the code of all cells
- built-in tools for exploring data
- the Stage, which shows one cell big over the page, and the Edit Stage, where you change its code right there
- a large catalogue of templates
- optional course material, with slides, videos and notebooks for every lecture
- optional R and Python cells that share one session per notebook with the JavaScript (`--rlang`, `--python`)

## Visual overviews of all charts and templates

LOP comes with a large catalogue of ready-to-run examples, so you can start from working code instead of a blank cell and a search through the documentation. The catalogue covers charts, maps and network diagrams, D3 graphics, tables and basic statistics, inputs, text elements, sample datasets, data files, imports and utilities. Each example is self-contained, editable and written for learning, so it serves as a starting point for real work rather than as a static example.

You can browse the catalogue in two ways, and both show an icon for every example. The **Add cell menu** opens from the **+** between two cells. It is a compact list with a filter field, and it inserts the example at that spot. The **Chart Collection** gives you the full picture. It shows all examples at once in a wide panel across the window, sorted **by topic** in several columns: *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and more, next to the tables, inputs and data tools. That way you see at a glance which charts exist for which kind of data, and a click on an example inserts it. Both the menu sections and the topics are defined in `templates/menu.json`, where you can change them. See [The Add cell menu](the-add-cell-menu.html) and [The Chart Collection](the-add-cell-menu.html#the-chart-collection).

<img src="screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

## Data Table

A large part of analytical work happens before the final chart exists. For this phase LOP has a new **Data table**, inspired by the Data Table of classic Observable. It combines:

- filtering and sorting,
- profiling with summary charts for every column,
- derived columns,
- inspection of the data,
- reactive output that other cells can use.

The table keeps no hidden state. Its settings are written back into the cell's code, so the notebook itself remains a complete and readable record of the analysis.

The **Basic statistics** cell (`Stats(data, options)`, Add cell → Tables) complements the table. For the numeric columns it shows count, missing values, mean, standard deviation, median and quartiles, either for all the data or per group. See [Statistics](the-data-table.html#statistics-statsdata-options).

## Lop Charts

**Lop** extends [Observable Plot](https://observablehq.com/plot/) with chart types that are essential for teaching and visual analytics: the scatterplot matrix (`Lop.splom`), parallel coordinates (`Lop.paracoords`), the star plot (`Lop.star`), the line chart (`Lop.line`), parallel sets (`Lop.parasets`), the mosaic plot (`Lop.mosaic`), the UpSet plot (`Lop.upset`) and the burger chart (`Lop.burger`) and the linear diagram (`Lop.linear`). Each one is not a separate drawing but a **mark**, like `Plot.dot` or `Plot.line`, that goes into the `marks` of an ordinary `Plot.plot`. As a result, the colour scale and legend, tooltips, the `fill` and `stroke` channels, titles and the other plot options work as in any Plot chart, and a Lop chart fits into the same notebook, theme and layout as the rest.

```js
Plot.plot({color: {legend: true}, marks: [Lop.paracoords(penguins, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]})
```

Each mark brings the plot settings it needs, such as hidden axes or the size of a matrix (`Lop.plot` is `Plot.plot` with these settings). You can reorder the attributes by dragging their names. Add cell → *More examples* has a ready-to-run entry for each chart, marked *(Lop)*. The code is in `lop-marks.js`, and `createLop(Plot, d3)` passes it the libraries of the notebook.

[Lop Charts](lop-charts.html) describes all nine charts, their options and the two ways to give the sets of the set charts. The Lop charts are also the basis for linked charts: if you pass a Coordinator to a Lop mark instead of the data, the chart takes part in a shared selection.

## Linked Charts and Coordinated Interactions

Charts and the Data table of one dataset can work together through a **Coordinator**, which holds their shared state. You can brush rows in parallel coordinates or a scatterplot matrix, click a ribbon or category in parallel sets, or click a row in the table. The selection then shows in every chart and in the summary charts of the table. The row under the pointer is highlighted everywhere, and the charts can be coloured by a column. Plain `Plot.plot` charts can join in through two helpers, `Lop.highlight` and `Lop.brush`. The options of the Coordinator decide how selections combine (AND, OR, or the latest wins) and which interactions are on. See [Linked Charts and Coordinated Interactions](the-data-table.html#linked-charts-and-coordinated-interactions-the-coordinator).

<img src="screenshots/linked-charts-options.png" alt="Parallel coordinates, a scatterplot matrix and a Data table sharing one selection made with a Coordinator, whose code cell with its colour and other static options is shown: a brush on an axis selects rows in all of them" width="100%">

## Stage and Edit Stage

The **Stage** shows the output of one cell in a big frame over the page, where charts use the full width and tall ones scroll. To open it, press **Space** while the mouse is over a cell. The output on the Stage is the real one, not a picture, so charts, tables and inputs stay interactive. If you brush a Lop chart on the Stage, for example, the other charts and the Data table follow.

When you open the code with **‹›**, the Stage becomes the **Edit Stage**. The cell's code, and its console if you like, appear below the output, and every run (▶ or Shift+Enter) updates the output above. Because you are editing the cell's own code, your changes stay in the cell when you close the Edit Stage. While the code is open, only the **✕** closes it. The toolbar of the frame also offers the cell type and, for Markdown cells, the text layout. See [Cells and their gutter](a-tour-of-the-editor.html#cells-and-their-gutter).

<img src="screenshots/quick-look-code.png" alt="The Edit Stage: a chart with the code area and the console open below it" width="100%">

## Data Integration with R and Python

Optional R and Python cells run next to your JavaScript cells, in one session per notebook and language. That way, R or pandas can prepare and model the data, while Plot, the Data table and the Lop charts show it. JavaScript connects the languages. One call brings a result (a table, a value or a plot) into JavaScript, for example `await R.csv("cars")` or `await Py.json("x")`, and `R.set` and `Py.set` send JavaScript data back. You can write plain R or Python cells, hybrid cells that mix the language with JavaScript, or `R` and `Py` templates inside JavaScript cells. The printed output is coloured, with p-values green or red by significance, which makes statistics output easy to read. A result can also be shown as a real table with `R.table` or `Py.table`, for example the coefficients of a linear model. Both languages are off by default. You switch them on when you start the server (`npm run start:all`) or in the settings of the VS Code extension. See [Data Integration with R and Python](data-integration-with-r-and-python.html).

## Course Material

If you teach with LOP, you can put the material of a course into a `courses/` folder: a content file lists the lectures, and a **Course** button gives your students one panel with the slides, videos, exercises, readings and notebooks of every lecture. The button appears only if the folder holds a course. See [Course Material](course-material.html).

## VS Code extension

The project also contains a VS Code extension, so you can edit Notebook Kit files in VS Code as well (see [Using it in VS Code](using-it-in-vs-code.html)). It is not yet on the VS Code Marketplace, but you can install it from source. It deliberately does not use VS Code's own notebook API, so that it can offer the features described above.

## Status and feedback

The source code of LOP is public, and LOP is free for noncommercial use (see [License](license.html)). It is a side project, mainly for teaching information visualization, and it is still at an early stage of development. Feedback and bug reports are welcome as GitHub issues, although replies may take a while. If you would like to contribute or discuss future features, please contact the author via GitHub.


## Contents

1. [Quick start](quick-start.html)
2. [A tour of the editor](a-tour-of-the-editor.html)
3. [How cells work](how-cells-work.html)
4. [The Add cell menu](the-add-cell-menu.html)
5. [Lop Charts](lop-charts.html)
6. [The Data table](the-data-table.html)
7. [Customising the template catalogue](customising-the-template-catalogue.html)
8. [Data Integration with R and Python](data-integration-with-r-and-python.html)
9. [Course Material](course-material.html)
10. [The notebook file format](the-notebook-file-format.html)
11. [Configuration](configuration.html)
12. [HTTP API](http-api.html)
13. [Using it in VS Code](using-it-in-vs-code.html)
14. [Project layout](project-layout.html)
15. [Known limitations](known-limitations.html)

---
