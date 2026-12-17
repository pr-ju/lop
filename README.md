<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img alt="LOP: Local Observable Plot" src="assets/logo-light.png" width="420">
  </picture>
</p>

# LOP: Local Observable Plot

LOP is a local notebook environment that combines the modern Observable Notebook Kit format with many of the workflows that made earlier versions of Observable especially effective for learning, analysis, prototyping and data exploration.

LOP is meant for teaching and research and provides a low-threshold entry point for Visual Data Analytics. It edits Observable Notebook Kit files (`.onb.html` or `.onb`) and runs on your own machine, so notebooks and data stay local. It is made for beginners as well as experts: beginners get a more **visually and interactively guided** approach to data exploration, while experts can still focus on code-based work with all the regular library features available from Observable.

LOP is **not affiliated with Observable, Inc.** and is not a replacement for the official online editor. However, it provides some new features that are not included in the official Observable libraries, such as **full-width cells**, **side-by-side cells** and a **deleted cells bin**, as well as replacements for the abandoned **Data Table** and **Example Chart Menu/Library**. If the official libraries add similar features later, LOP will try to adopt those instead.

It is compatible with the Observable ecosystem. Notebooks are stored in the standard Notebook Kit HTML format used by Observable Notebook Kit and Observable Desktop. They can be version-controlled, diffed, copied, renamed, shared and edited with ordinary tools. There is no account system, database or proprietary storage layer sitting between you and your work.

> **Not supported yet.** These parts of the Notebook Kit format are read and kept when LOP saves a notebook, but LOP does not run or apply them:
>
> - **SQL cells** (`application/sql` and `application/sql+view`, with the `database` attribute)
> - **Data loader cells**: the `node`, `python` and `r` cell types, and the `output` and `format` attributes
>
> The `readonly` attribute of the `<notebook>` element is **only partly supported**: the browser version hides the controls that change a notebook, but keyboard shortcuts still work and nothing stops another tool from changing the file. See [Readonly notebooks](#readonly-notebooks).
>
> LOP treats the cells above as JavaScript, so they fail with an error or do nothing when run. In the file they stay exactly as they are, so a notebook that uses them can still be opened here, edited elsewhere and opened again. See [Known limitations](#14-known-limitations).


<img src="docs/screenshots/overview.png" alt="A notebook in LOP: an input, two charts side by side and a Data table" width="100%">

### Designed for exploration

Several parts of the UI deliberately differ from Observable where those changes make exploratory work faster or reduce friction. The interface prioritizes rapid iteration, experimentation and visual feedback. Examples include:

- Using the entire width of a notebook
- Cells that can sit side by side in rows of adjustable width
- Streamlined cell operations
- A global code toggle
- Integrated data exploration tools
- The Stage: one cell big over the page, and the Edit Stage to change its code right there
- A large built-in template catalogue
- Optional R cells that share one R session with the notebook's JavaScript (switched on with `--rlang`), and the same for Python with pandas and matplotlib (`--python`)

### Add Cell Menu

LOP includes a large catalogue of ready-to-run notebook components. Instead of starting from a blank cell and a documentation search, you can insert working examples for:

- charts,
- maps,
- network diagrams,
- D3 visualizations,
- inputs,
- text layouts,
- sample datasets,
- imports and utilities.

Templates are designed to be self-contained, editable and educational. They serve as starting points for real work rather than static examples.

### Chart Collection

The **Chart Collection** is a wide panel across the window that sorts all the examples **by topic**, in several columns: *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and more, next to the tables, inputs and data tools. Where the Add cell menu is a long list, the collection is for browsing: you see at a glance which charts exist for which kind of data. Click an example to insert it, filter by words, open and close topics, and change the topics in `templates/menu.json`. See [The Chart Collection](#the-chart-collection).

<img src="docs/screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

### Data Table

A large part of analytical work happens before the final visualization exists. LOP includes a new DataTable component inspired by the classic Observable Data Table experience. It combines:

- filtering,
- sorting,
- profiling,
- column summaries,
- derived columns,
- data inspection,
- reactive outputs.

Unlike many visual table tools, DataTable has no hidden state. Changes can be written back into notebook code, allowing the notebook itself to remain the complete and readable representation of the analysis.

The **Basic statistics** cell (`Stats(data, options)`, in the Add cell menu under Tables) goes with it: count, missing values, mean, standard deviation, median and quartiles of the numeric columns, for the whole data or per group. See [Statistics](#statistics-statsdata-options).

### Lop Charts

**Lop** (`Lop.splom`, `Lop.paracoords`, `Lop.star`, `Lop.parasets`, `Lop.upset`, `Lop.burger`) extends [Observable Plot](https://observablehq.com/plot/) with chart types that Plot does not provide directly, but are essential both for teaching and visual analytics : a scatterplot matrix, parallel coordinates, a star plot, parallel sets, an UpSet plot and a burger chart. They are not separate drawings; each one is a **mark**, like `Plot.dot` or `Plot.line`, that goes into the `marks` of an ordinary `Plot.plot`. So the colour scale and legend, tooltips, `fill` and `stroke` channels, titles and the other plot options work as in any Plot chart, and a Lop Chart can sit in the same notebook, theme and layout as the rest.

```js
Plot.plot({color: {legend: true}, marks: [Lop.paracoords(penguins, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]})
```

The marks bring along the plot settings they need (no axes, the size of a matrix; `Lop.plot` is `Plot.plot` with those settings) and let you reorder the attributes by dragging their names. Add cell → *More examples* has a ready-to-run entry for each (*Scatterplot matrix (Lop)*, *Parallel coordinates (Lop)*, *Star plot (Lop)*, *Parallel sets (Lop)*, *UpSet plot (Lop)*, *Burger chart (Lop)*). The code is in `lop-marks.js`; `createLop(Plot, d3)` gives it the libraries of the notebook.

All six charts, their options and the two ways to give the sets of the set charts are described in [Lop Charts](#5-lop-charts) below the contents.

Lop is also the base for the coordination below: hand a Coordinator instead of the data to a Lop mark and the chart takes part in the shared selection. The Lop Charts, their options and how to interact with them are described in [Linked Charts and Coordinated Interactions (the Coordinator)](#linked-charts-and-coordinated-interactions-the-coordinator) in the chapter on the Data table.

### Linked Charts and Coordinated Interactions

Charts and the Data table of one dataset can work together. One **Coordinator** holds the shared state: brush rows in parallel coordinates or a scatterplot matrix, click a ribbon or category in parallel sets, or click a row in the table, and the selection shows in every chart and in the summary charts of the table. The row under the pointer is highlighted everywhere, and the charts can be coloured by a column. Plain `Plot.plot` charts can join in with two helpers, `Lop.highlight` and `Lop.brush`. How selections combine (AND, OR, latest wins) and which interactions are on are options of the Coordinator. See [Linked Charts and Coordinated Interactions](#linked-charts-and-coordinated-interactions-the-coordinator).

<img src="docs/screenshots/linked-charts-options.png" alt="Parallel coordinates, a scatterplot matrix and a Data table sharing one selection made with a Coordinator, whose code cell with its colour and other static options is shown: a brush on an axis selects rows in all of them" width="100%">

### Stage and Edit Stage

Press **Space** over a cell and its output opens on the **Stage**, a big frame over the page: charts use the full width, tall ones scroll. The output is the real one, not a picture: charts, tables and inputs stay interactive, so you can brush a Lop Chart on the Stage and the other charts and the Data table follow. Open the code with **‹›** and the Stage becomes the **Edit Stage**: the cell's code and, if you like, its console appear below the output, and every run (▶ or Shift+Enter) updates the output above. The code you type is the cell's own code, so it is in the cell when you close the Edit Stage with **✕** (the only way to close it while you edit). The toolbar of the frame also has the cell type and, for Markdown cells, the text layout. See [Cells and their gutter](#cells-and-their-gutter).

<img src="docs/screenshots/quick-look-code.png" alt="The Edit Stage: a chart with the code area and the console open below it" width="100%">

### Data Integration with R and Python

Optional R and Python cells run next to your JavaScript cells, in one session per notebook and language. Their results (tables, values, plots) come into JavaScript with one call, for example `await R.csv("cars")` or `await Py.json("x")`, and JavaScript data goes back with `R.set` and `Py.set`. What R and Python print is coloured, with p-values green or red by significance, so statistics output reads at a glance. So R or pandas can prepare or model the data while Plot, the Data table and the Lop charts show it, and JavaScript is the meeting point of the two languages. There are plain cells, hybrid cells that mix the language with JavaScript, and `R` / `Py` templates inside JavaScript cells. Both are off by default (`npm run start:all`, or the settings in the VS Code extension); see [Data Integration with R and Python](#8-data-integration-with-r-and-python).

### VS Code extension

The project also provides code for a VS Code extension that lets you edit Notebook Kit files in VS Code (see [Using it in VS Code](#12-using-it-in-vs-code)). The extension is not yet published on the VS Code Marketplace, but it can be installed from source. Deliberately, it does not use the official VS Code notebook API, so that it can provide the new features described above.

### Status and feedback

LOP is open source and free for noncommercial use (see [License](#license)). It is a side project, mainly for InfoVis teaching, and still in an early stage of development. Feedback and bug reports are welcome as GitHub issues. If you are interested in contributing or discussing future features, please contact the author via GitHub. Please forgive slow replies to issues.



## Contents

1. [Quick start](#1-quick-start)
2. [A tour of the editor](#2-a-tour-of-the-editor)
3. [How cells work](#3-how-cells-work)
4. [The Add cell menu](#4-the-add-cell-menu)
5. [Lop Charts](#5-lop-charts)
6. [The Data table](#6-the-data-table)
7. [Customising the template catalogue](#7-customising-the-template-catalogue)
8. [Data Integration with R and Python](#8-data-integration-with-r-and-python)
9. [The notebook file format](#9-the-notebook-file-format)
10. [Configuration](#10-configuration)
11. [HTTP API](#11-http-api)
12. [Using it in VS Code](#12-using-it-in-vs-code)
13. [Project layout](#13-project-layout)
14. [Known limitations](#14-known-limitations)

---

## 1. Quick start

**Requirements**

- Node.js **20.19 or newer**.
- An internet connection. The Observable runtime and standard library are loaded in the browser from the jsDelivr CDN, and so is anything you import with `npm:`.

**Install and run**

```sh
npm install
npm start
```

Open <http://127.0.0.1:3000> in your browser.

**What happens on the first start.** The server creates a `notebooks/` folder and a `files/` folder next to `server.js`. The repository ships a first notebook, `notebooks/hello.onb.html` ("Hello LOP"), a short tour with examples: open it first. More example notebooks ship with it: `notebooks/penguin-explorer.onb.html` (a data table, a scatterplot, a histogram with a bins slider and a scatterplot matrix over the built-in `penguins` data), and `notebooks/R_in_LOP.onb.html` (R in LOP: the three ways to write R, with plots and tables; it needs the `--rlang` flag and R, see [R](#r-optional)), and `notebooks/Python_in_LOP.onb.html` (the same for Python; it needs `--python` and the Python environment, see [Python](#python-optional)).  If `notebooks/` contains no notebook at all, the server writes a small `hello.html` instead. That sample notebook has a Markdown heading, a slider (`view(Inputs.range(…))`) whose value is the number of bars in a Plot bar chart in the next cell, a LaTeX formula, and a button that increments a counter kept in a `Mutable` variable. It is worth opening once: it shows that changing the slider re-runs only the cells that depend on it.

> **A word on security.** A notebook cell is arbitrary JavaScript, and the server can read and write files in its folders. For that reason it only listens on `127.0.0.1`. Do not change `HOST` to expose it to a network, and only open notebooks you trust.

## 2. A tour of the editor

### The header

| Control | What it does |
|---|---|
| **Notebooks** (book icon) | Opens a list of the notebooks in the notebooks folder. Click one to open it, or choose **+ New notebook**. Hover a row and click its **✕** to delete that notebook: the first click turns the button into a red **Delete?** (it disarms after three seconds or when the pointer leaves the row), the second click removes the file. The deletion is permanent. If you delete the notebook you are in, the editor switches to another one, or creates an empty `Untitled` notebook if none is left. |
| **Add Example Chart** | Opens the chart and example chooser (the same menu as the **+ Example Chart** button in the bars between cells) and inserts the chosen cell after the cell you last clicked or typed in, or at the end of the notebook if you have not touched a cell yet. |
| **Chart Collection** (board icon) | Opens a wide menu with several columns that sorts the examples by topic: *Add Data*, *Sample Data*, *Tables*, *Basic Graphics*, *UI Elements*, *Text Elements*, *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and *Misc*. An example can appear under several topics. Click a topic's heading to close or open it (the header has **Expand all** and **Collapse all**; *Text Elements* starts closed, what you open or close is remembered, and while you filter, every topic with a match is open). A click (or **Enter** after filtering) inserts it where **Add Example Chart** would; **Esc** closes the menu. The topics are the `lecture` list in `templates/menu.json`. |
| **Add Data File** | Choose one or more files (CSV, TSV, JSON, Excel, XML, images, …). They are copied into the `files/` folder (an existing file is never overwritten: `x.csv` becomes `x-2.csv`). CSV, TSV and JSON files appear as a **Data table** cell; Excel (`.xlsx`), XML and image files as a code cell that reads them; other files only get a message with the `FileAttachment("name")` line to use. The cell goes after the cell you last clicked in, or at the end. The **+ Data File** button in the bars between cells does the same at that place. |
| **Fork** (copy icon) | Makes a copy of the notebook and opens it, with the cursor in the title field so you can rename it right away. The copy's title is the old title plus ` Fork` (`Pre Post Lecture Fork`; `Fork 2`, `Fork 3`, … if that already exists). Its file name follows the title rules above and is a `.onb` notebook: `Pre_Post_Lecture_Fork.onb.html`. The copy is a plain file copy, so nothing else is shared with the original. |
| **Search** | Searches the *source code* of every cell (case-insensitive). See below. |
| **Title field** (centred) | The title of the notebook. It is stored as typed in the file's `<title>` and shown in the browser tab; spaces and most characters are fine. These are not accepted: `/ \ : * ? " < > | # %` and the dot `.` (the `.html` extension is added to the file name automatically). A refused character never enters the title; it flashes in red in the field, where it was typed, and a small bubble below names it (for example “/” is not allowed in a title). The same applies to pasted text. When you finish editing (leave the field or press Enter), the notebook's **file is renamed** to match. The file name is made from the title: spaces and any character other than letters, digits, `_` and `-` become `_` (repeated `_` collapse, and `_` and `-` at the start and end are dropped), so `Penguin study (v2)` becomes `Penguin_study_v2.html`. A notebook whose file name ends in `.onb` (every fork does) keeps that ending: `Penguin_study_v2.onb.html`. The name is at most 100 characters. If a notebook with that name already exists, the file keeps its name and a message says so. |
| **Status** | A small ring with a symbol inside: a check mark when saved, a turning arc while a save is pending (`Saving…`), a red exclamation mark if something failed. Edits are saved automatically a moment after you stop typing. In VS Code the status is not shown, because VS Code's own editor shows what is saved. |
| **Export ▾** | Previews the notebook as a clean page in a new tab or window, or downloads it as one HTML file. See [Exporting and previewing](#exporting-and-previewing). |
| **Run all** (fast-forward icon) | Runs every cell. |
| **Code** (`<>` icon) | Opens the code of every cell. If any cell is open, it closes them all instead. |
| **View** (sliders icon) | A small panel with the settings of the page, remembered in this browser: **Theme** (Light, the default; Dark; Auto, which follows the system; in VS Code the page always follows the VS Code theme), **Cell Marker** (**Always**: the grey line at the left of every closed cell; **On hover**: no line until the pointer is over the cell; a blue line for open code stays in both), **Toolbar** (**Auto**: labels while they fit, icons when the window is narrow; **Icons + text**; **Icons**), and **Text size** (**A−** and **A+** change the base size of the text in Markdown cells in steps of 1 px, between 10 and 32 px; the headings, lists and code in them follow in proportion; the middle button shows the size and resets it to 16 px). Esc or a click outside closes it. |
| **Outline** | Slides a panel in from the right edge that lists **every cell** of the notebook in order. The panel lies *over* the notebook, so the cells underneath keep their width. Headings (Markdown `#` headings and HTML `<h1>`–`<h6>`) are shown as text, indented by level. Every other cell is shown under the heading it belongs to, with a badge naming its kind, and a one-line preview (a leading `//` comment if there is one, otherwise the first line). Every entry starts with the number of its cell. Badges: `MD`, `HTML`, `TeX`, `DOT`, `OJS` (classic Observable JavaScript cells), `JS` (plain code), `Chart` (uses Plot, D3, SVG, canvas, Mermaid), `Table` (`DataTable`, `Stats`), `Input` (`view(...)` and `Inputs.…`), `Data` (`FileAttachment`, `fetch`, `d3.csv`, …) and `Import`. Click an entry to scroll to it; the entry you are reading is marked, and the list updates while you type. Close it with **✕** or by clicking **Outline** again. |

At the very end of a notebook, below a thin line, are the **Deleted cells** button and, at the right end of that line, a small rabbit with "LOP - Local Observable Plot" (decoration only, not part of the notebook file):

- **Deleted cells:** Unfolds a list, right below the button, with every cell you deleted from this notebook, newest first: when it was deleted, which position it had, and its code. **Restore** puts the cell back at its old position (or at the end if the notebook got shorter) and runs it; the small **✕** removes it from the list for good, and **Delete all** (top right of the list, two clicks like deleting a cell: the first arms it) empties the whole list. Entries older than **30 days** are removed for real: a few seconds after a notebook is shown (never while it opens) the page asks the server to check, and the server does so at most once every 6 hours. The list is kept in a file (`notebooks/.trash/<notebook>.json`, the last 200 cells), so it survives a reload and later sessions; renaming the notebook moves it along. The button, the ✕ in the list's title or Esc closes it again. In the VS Code version the list is kept in the workspace's `.vscode/lop/trash/` and entries older than 30 days are removed for real.

<img src="docs/screenshots/deleted-cells.png" alt="The list of deleted cells with Restore buttons" width="640">

**Search.** When you type into the search field, every cell whose code contains the text gets an **orange left border** while its code is closed, and the number of matching cells is shown beside the field. Open a matching cell (its border turns blue as usual) and the matched words are highlighted in orange inside the code. Searching never opens or closes a cell for you and never changes what is saved. Press **Esc** in the field, or empty it, to clear everything.

<img src="docs/screenshots/search.png" alt="Searching for “bins”: matching cells get an orange border, the matches in an open cell are highlighted" width="100%">

#### Header controls in action

**Outline.** The panel slides in from the right and lists every cell with its kind and a one-line preview. Click an entry to jump to that cell:

<img src="docs/screenshots/outline.png" alt="The Outline panel lists every cell of the notebook" width="560">

**View.** The sliders button opens the settings of the page: Theme, Cell Marker, Toolbar and Text size.

<img src="docs/screenshots/view-panel.png" alt="The View panel: theme, cell marker, toolbar and text size" width="320">

### Cells and their gutter

Move the mouse into the left margin of a cell and a column of small buttons appears, the first one 15 px from the window's edge. Next to the cell are the everyday buttons. Two more buttons open a **second level**, to the left of them: **⋯** opens the *cell tools*, the four-way arrow below it opens the *layout tools*. Only one second level is open at a time, and they share the same space: clicking the button of the other level closes the open one and opens the other, clicking the same button closes it.

<img src="docs/screenshots/cell-gutter.png" alt="The gutter of a cell with the cell tools open (left) and with the layout tools open (right)" width="100%">

| Button | Where | Action |
|---|---|---|
| ▶ | next to the cell | Run this cell. |
| ‹› | next to the cell | Show or hide this cell's code. (Clicking the thin line to the left of the cell does the same.) |
| ⋯ | next to the cell | Open or close the **cell tools**. Only one cell has a second level open at a time; that cell keeps its buttons showing while the mouse is elsewhere, and they are drawn above the neighbouring cells' buttons so the buttons can always be reached. |
| Four-way arrow | next to the cell | Open or close the **layout tools** of this cell. |
| Four arrows pointing outwards | cell tools | The **Stage**: the output big, and with ‹› the **Edit Stage** (see below). |
| Eye icon | cell tools | Hide or show the cell's *output* (it is saved as the `hidden` attribute). |
| Type badge (`JS`, `MD`, `HTML`, …) | cell tools | Click to change the cell's type. |
| Two columns icon | cell tools | **Text layout** of a Markdown cell: width of the text and number of columns (Markdown cells only, see below). The icon is blue while a layout is set. |
| Console icon (a small terminal) | cell tools | Turn the cell's **console** on or off (JavaScript cells only, see below). |
| ✕ | cell tools | Delete the cell. The first click arms the button: it turns red with "Click again to delete this cell" and the cell's left border turns red too; moving the mouse away (or 3 seconds) cancels. The second click deletes. |
| ↑ ↓ | layout tools | Move the cell **up or down by rows**. A cell alone in its row jumps over the whole row above or below. A cell inside a row of several cells leaves it into a row of its own, above or below that row. Greyed out for a cell alone in the first (↑) or last (↓) row. |
| ← → | layout tools | Move the cell **left or right inside its row**: it swaps places with its neighbour, and each keeps its width. Greyed out at the ends of the row, and for a cell that is alone in its row. |
| Merge icon, arrow up | layout tools | Put this cell **side by side** with the row above (see below). Greyed out in the first row. |
| Merge icon, arrow down | layout tools | The same with the row below: the cell joins it at its start. Greyed out in the last row. |

**Stage and Edit Stage.** Press **Space** while the mouse is over a cell (and you are not typing in a field), or **Alt+Space** while you edit its code, or click the Stage button, and the output of that cell opens on the **Stage**, a big frame over the page, about 95% of the width and height. Charts always use the full width of the frame, however tall they are; a tall chart scrolls vertically instead of shrinking. Tables and other HTML scroll inside it too. **Esc**, **Space**, a click outside the frame or the ✕ closes it. The frame shows a *copy* of the output, so inputs, sliders and other controls in it do not work, and a tooltip that was showing is left out; cells without output do nothing.

<img src="docs/screenshots/quick-look-code.png" alt="The Edit Stage with the code area and the console open below the chart" width="100%">

The title bar of the frame says **Stage**, or **Edit Stage** while the code area is open, followed by the cell number. Left of it is a small toolbar, left of the cell's name, with the same kind of buttons as the cell gutter:

| Button | What it does |
|---|---|
| **▶** Run | Runs the cell. The output in the frame follows every run. |
| **‹›** Code | Opens the cell's code in an editor **below** the output, so you can change the cell and see the result without leaving the frame. This is the **Edit Stage** (the programming mode): while the code is open, a click outside the frame, **Esc** and **Space** no longer close the Stage (Space and Esc belong to the editor), and only the **✕** on the right does. **Shift+Enter** runs the cell and stays in the frame. It is the cell's own editor (highlighting, completion, saving), moved into the frame: when you close the Edit Stage it goes back into the cell with everything you typed. |
| **Console** | Shows the cell's console (see *Console of a cell* below) below the output (and under the code). It is only there for JavaScript and TypeScript cells. Turning it on runs the cell again. |
| **Type** (`JS`, `MD`, …) | The cell type menu, as in the gutter. The toolbar follows the new type. Not shown for Data tables. |
| **Text layout** | For Markdown cells only: the width and columns menu (see *Text layout* below); the text in the frame changes while you drag the slider. |


**Console of a cell.** `console.log` and its relatives normally only write to the browser's developer tools, which a notebook user rarely has open (and in VS Code they are hidden). Turn the console button on for a cell and a **Console** strip appears under its output; the cell is run again, with a `console` of its own. The strip shows what *this* cell logs, one row per call: `log`, `info`, `debug` (grey), `warn` (yellow) and `error` (red), objects and arrays as expandable trees, `%s %d %f` placeholders, `count`, `time` / `timeEnd`, `group` / `groupEnd` (indented), `assert`, `table` (as a tree) and `clear`. An error of the cell is added as a line as well. The messages are still sent to the browser's console too. Each run starts with an empty strip, and **Clear** empties it by hand. Turning the button off removes the strip from the page; the cell keeps running as before and is not run again. The state is not saved in the file. Cells that use `import.meta` cannot get their own console; their messages reach the browser's console only (the strip says so).

<img src="docs/screenshots/cell-console.png" alt="A cell with the console turned on: the Console strip with three messages sits under the chart, the console button is highlighted in the cell tools of the gutter" width="100%">

**Undo a deletion.** After a cell is deleted a message "Cell N deleted · **Undo**" appears at the bottom left for 12 seconds. Besides its button, **Cmd/Ctrl+Z** (when the cursor is not inside a text field) restores the most recently deleted cell at its old position, and again for the one before, up to 50 cells. The Undo button and Cmd/Ctrl+Z know the cells deleted since the page was opened; older deletions are in **Deleted cells** (the button at the end of the notebook, see above), which also survives reloads. In the VS Code version the editor's own **Edit ▸ Undo** (Cmd+Z) brings a deleted cell back as well, because deleting a cell is an ordinary edit of the file.

**Cells side by side.** A cell can have a **width** (a percentage, the `width` attribute in the file: `<script id="2" type="module" width="50">`). A cell without a width, or with 100, has a row of its own, as always. Cells with a width are placed next to each other, left to right, until their widths add up to 100; a cell that does not fit starts the next row. A row of 100 is full.

<img src="docs/screenshots/side-by-side.png" alt="Three cells side by side (34 / 33 / 33), with the layout tools of the middle cell open in the gap" width="100%">

- **Merge:** the merge buttons of the layout tools move the cell into the row above (or, with the other button, into the row below), and all cells of that row get the same width: two cells 50 / 50, three 34 / 33 / 33, then 25 each, up to six per row. If the cell was in the middle of its own row it jumps to the end of the row above; the cells it leaves share its width.
- **Resize:** hover a cell's left border where it touches the cell before it: the pointer becomes ↔. Drag it to move the line between the two cells; their total stays the same (minimum 10% each). A click on that border without dragging still shows or hides the code.
- **Space between cells:** every cell keeps a strip of 90 px at its left for its buttons, so in a row the buttons of the second cell appear in the gap between the two cells. Equal widths give equal content.
- **Tidying:** when a cell is deleted, moved or merged, a lone cell goes back to full width and a row that no longer adds up to 100 is scaled to 100. Undo after a delete puts the row back as it was. A new cell is always added below a row, never into it, and the "add" bar sits below the last cell of each row.
- **Not covered:** the page's `width` (for charts) is still the width of the whole notebook, not of the cell, so give a chart in a narrow cell an explicit width. A standalone HTML export keeps the layout (side by side above 700 px, stacked below).

**Text layout of Markdown cells.** A Markdown cell can be as wide as the page, which makes long lines hard to read. The **Text layout** button in the cell tools (the columns icon, Markdown cells only) opens a small menu:

- **Width:** a slider and an entry field for the width of the text block in characters per line (`ch`, so it grows and shrinks with the *Text size* setting). The slider runs from 20 to 125 and its right end is **Full**, the default: the text fills the cell. You can type an absolute value into the field instead (20 to 125; leave it empty for Full). The text block sits at the left of the cell; the cell itself keeps its width, so side-by-side rows are not affected.
- **Columns:** 1 to 4. The text flows from column to column like in a newspaper. Headings of levels 1 to 3 run across all columns, and code blocks, tables, quotes, figures, images and list items are not split between two columns.

The cell updates while you move the slider, without running again. Nothing about the layout is shown in the editor: you keep editing the plain Markdown.

*How it is saved.* As soon as a width or columns are set, the file contains the Markdown inside a `<div>`; with Full width and one column the `<div>` is removed again:

```html
<script id="3" type="text/markdown">
    <div class="lop-text" style="max-width:65ch;column-count:2;column-gap:2.5em">

    # A heading

    Text …

    </div>
</script>
```

Anyone who opens the file elsewhere just sees Markdown inside a styled block, and the settings are plain CSS you can also edit by hand (the blank lines around the Markdown are required). LOP recognises only a `<div>` with `class="lop-text"` as its own wrapper; any other `<div>` you write in a cell is left alone. The runtime's Markdown does not read Markdown inside an HTML block, so LOP renders the inner text alone and puts the style on the result; the exported HTML page does the same and has the column rules. A cell that is changed to another type keeps the `<div>` in its text and loses the layout settings.

A cell's code is **open** or **closed**. A closed cell shows only its output. If it has no output yet, it shows the first line of its code in grey. An open cell has a blue left border. Whether a cell is open is saved in the file as the `pinned` attribute, so a notebook reopens exactly as you left it.

### Light and dark

<img src="docs/screenshots/overview-dark.png" alt="The same notebook in the dark theme" width="100%">

The page follows the **browser's setting** (`prefers-color-scheme`): with a dark system theme the whole editor is dark, and it switches live when the system does, without a reload. In **VS Code** it follows the VS Code theme instead: the page takes the editor's own background and text colours, so it matches any theme (dark, light, high contrast), and it changes when you switch themes.

- Charts drawn with Plot, the inspector's object output, Inputs, KaTeX and the Data table all follow the theme. Plot's default marks use the text colour (light on dark); give a mark an explicit `fill` to choose its own.
- Libraries that draw their own white background (Vega-Lite, Mermaid, Graphviz) keep it.
- **For developers:** every colour in `index.html`'s stylesheet and in the Data table's stylesheet is written `var(--c-rrggbb, #rrggbb)`: the light value is the fallback, and `:root.dark` redefines each `--c-…` with a dark value. A new colour written plainly (`#abc`) stays the same in dark mode; write it as `var(--c-aabbcc, #abc)` and add a dark value to the `:root.dark` block to make it follow the theme. In VS Code (`:root.vst`) the greys are mixed from `--vscode-editor-background` and `--vscode-editor-foreground`. The exported HTML pages stay light.

### Adding cells

Between any two cells (and above the first and below the last) there is a thin bar with **+**, **+ Code**, **+ Markdown** and **+ HTML**. The last three insert an empty cell of that type at once. The **+** button opens the [Add cell menu](#4-the-add-cell-menu).

### Keyboard shortcuts

The shortcuts follow [Observable's](https://observablehq.github.io/documentation/misc/keyboard-shortcuts); only the features that are LOP's own have keys of their own (marked *LOP*). **Mod** is Cmd on a Mac and Ctrl elsewhere. Browsers keep some keys for themselves (for example Cmd-1 / 2 / 3 switch browser tabs in Chrome); inside VS Code the editor may do the same.

**In a cell's code**

| Keys | Action |
|---|---|
| **Shift-Enter** | Run the current cell and move to the next one (a new JavaScript cell is created if you are on the last cell). |
| **Mod-Enter** | Insert a new JavaScript cell **below** (**Shift-Mod-Enter**: above). |
| **Alt-Enter** | Split the cell at the caret: the text after it goes into a new cell below (**Alt-Shift-Enter**: the caret stays in the upper cell). |
| **Alt-Backspace** | At the very start of a cell: merge it into the cell above (same type only; Undo brings the cell back). |
| **Ctrl-Alt-D** | At the very end of a cell: merge the cell below into it. |
| **Mod-1 / Mod-2 / Mod-3** | Change the cell to JavaScript / Markdown / HTML. |
| **Mod-,** | Show or hide the cell's output. |
| **Mod-/** | Comment or uncomment the selected lines (JavaScript cells). |
| **Mod-Alt-K** | *LOP:* with the caret inside a colour (`"royalblue"`, `"#4269d0"`, `"rgb(…)"`) open the browser's colour chooser; the colour you pick replaces the text (as a hex colour) when the chooser is closed. One undo step. |
| **Ctrl-Shift-↑ / ↓** | Move the cell up or down by rows. |
| **Alt-Shift-↑ / ↓** | Put the caret into the cell above / below. |
| **Mod-S** | Run the current cell (the one with the caret, or the one on the Stage) and save. In the browser the file is written at once and the browser's “Save page as…” dialog does not open; in VS Code the key saves the file as usual. |
| **Ctrl-Space** | Open the autocomplete list (it also opens by itself while you type). |
| **↑ / ↓**, **Tab** or **Enter** | Move through and accept an autocomplete suggestion. |
| **Tab** | Without a suggestion list: insert two spaces. |
| **Enter** | Insert a newline and keep the indentation (one level deeper after `{`, `[` or `(`). |
| **Esc** | Close the autocomplete list or a menu; in an editor, leave the cell and **select** it. |
| **Alt+Space** | *LOP:* the Stage for the cell you are editing. |

**Cell selection** (press **Esc** in a cell; click anywhere to leave it)

| Keys | Action |
|---|---|
| **J** / **K** (or ↓ / ↑) | Select the next / previous cell. |
| **Enter** | Go into the selected cell (puts the caret in it). |
| **Shift-Enter** | Run the selected cell. |
| **O** / **Shift-O** (or **Mod-Enter** / **Shift-Mod-Enter**) | Insert a cell below / above. |
| **D** (or **Alt-Backspace**) | Delete the cell (Undo below). |
| **,** | Show or hide its output. |
| **Alt-↑ / ↓** | Move the cell up or down. |
| **Esc** | Clear the selection. |

**Anywhere on the page**

| Keys | Action |
|---|---|
| **/** | Put the caret into the search field (when no cell is focused or selected). |
| **Mod-Z** | Undo a deleted cell (not while typing in a field, where it undoes the typing). |
| **Space** | *LOP:* the Stage: the output of the cell under the mouse in a big frame. Space or Esc closes it (not while the Edit Stage's code area is open: then only the ✕ does). |

### Editing aids

The code editor highlights syntax and completes names. Completion knows every name declared in *any* cell of the notebook, the Observable standard library, and the usual JavaScript globals. Highlighting colours names that other cells define, so you can see at a glance which identifiers are notebook variables.

### Errors in a cell

When a cell fails, three things show it:

- **The cell** gets a dark red line at its left edge, and its output shows the error message.
- **A banner** above the notebook lists the different errors once, with the numbers of the cells that have them. Click its ✗ to hide it; it comes back when the set of errors changes. Fixing or deleting the cell clears banner and line.
- **The place in the code** is marked for JavaScript cells: under the message the output says *Line 3, column 15* with a **Show in code** link, and in the code the failing line has a pink background and the exact token a darker one with a wavy red underline. The link opens the code of the cell and puts the cursor on the token.

The place is the first of these that applies: for a **syntax error** the token the compiler stopped at; for an error **thrown while the cell runs**, the top-most call in this cell's own code (an error inside a function that another cell defines points at the call in the cell that failed, not into the other cell); for **`x is not defined`**, the first use of `x`. The marks disappear as soon as you edit the cell, and when it runs without an error. Cells of other types (Markdown, HTML, …) only show the message.

### Exporting and previewing

The **Export ▾** menu in the header turns the notebook into a page for readers instead of authors. It has three entries:

- **Preview in a new tab** and **Preview in a new window** open the page right away, so you can check how the notebook looks to someone who only reads it.
- **Download as HTML file** saves the same page as `<notebook name>.html`. This file is self-contained: you can send it to someone, put it on a web server, or open it from disk.

The notebook is saved first, so the page always shows the current state. What the page contains:

- **Only results and controls.** Every visualization, table, Markdown/HTML/TeX block and input (sliders, selects, buttons, …) is there, and the inputs still drive the cells that depend on them. Cells that produce *no output*, such as helper code and plain definitions like `const x = 42`, are hidden completely.
- **No editor chrome.** There is no header, no gutter with buttons, no **+** bars, no code, and no coloured line at the left of the cells. Cells whose output you hid with the eye button stay hidden. Errors are shown, so a broken cell is not silently dropped.
- **Data tables** can still be filtered, sorted, searched and sliced, their columns can be chosen, and the **Export** button downloads the current table as CSV, so readers can take the data with them. The controls that edit code (name field, data source, **+** and **Save**) are removed.
- **Data files.** A downloaded file *embeds* every data file that a cell reads with `FileAttachment("…")` (when the name is a literal string), so it works without the server. The preview reads the files from the running server instead, so it opens faster.

The page loads the Observable runtime, the standard library and any `npm:` imports from the CDN when it is opened, so the viewer needs an internet connection. Everything else is in the file.

### Readonly notebooks

A notebook whose `<notebook>` tag has the `readonly` attribute (`<notebook theme="air" readonly>`, as defined by the Notebook Kit format) opens in a mode for reading and running, which is useful for lecture material you hand out. Add or remove the word in the file; the page checks it when it opens the notebook.

- **Marked:** a violet **READ ONLY** label sits in the header, in the place of the *Saved* label (nothing is saved).
- **Still works:** *Run all*, the ‹› button, *Stage*, the cell console, search, the outline, the View menu, export, *Fork* (it makes an editable copy), and sorting and filtering in a Data table.
- **Hidden:** the `+` rows between cells, *Example Chart*, *Chart Collection*, *Add Data File*, *Deleted cells*, the ✕ buttons in the notebook list, and in the cell gutter the layout tools, the cell type, *hide output* and *delete*. In a Data table the *Save*, column **+** and source buttons are hidden.
- **Locked:** the title and the text of every cell. The code can be selected and copied, but not typed into.

This is a first version, and it only hides things:

- Keyboard shortcuts that change the notebook still work, for example Cmd/Ctrl+Enter (insert a cell) and the delete, split, merge and move shortcuts.
- The server does not refuse a change that comes from another tool, so the file itself is not protected. Use the file system's permissions for that.
- The VS Code extension has not been checked for it.

## 3. How cells work

### Cell types

| `type` attribute | Badge | Contents |
|---|---|---|
| `module` (the default) | JS | JavaScript, evaluated with the Notebook Kit rules described below. |
| `text/markdown` | MD | Markdown. `${…}` interpolation of notebook variables works. |
| `text/html` | HTML | HTML, with `${…}` interpolation. |
| `application/x-tex` | TeX | A TeX formula, typeset as a block. |
| `text/vnd.graphviz` | DOT | A Graphviz diagram written in DOT. |
| `text/x-typescript` | TS | TypeScript: the same as a JavaScript cell, with type annotations allowed. The types are removed, not checked. See [TypeScript cells](#typescript-cells). |
| `text/x-r` | R | An R cell (the Notebook Kit's own type); with the `#JSHR>` first line an R JS Hybrid (badge HR). Only with `node server.js --rlang`; see [R](#r-optional). |
| `text/x-python` | Python | A Python cell (the Notebook Kit's own type); with the `#JSHR>` first line a Python JS Hybrid (badge HP). Only with `node server.js --python`; see [Python](#python-optional). |
| `application/vnd.observable.javascript` | OJS | Classic Observable JavaScript, such as `name = expression`. See [Known limitations](#14-known-limitations). |
| `application/x-datatable` | DT | The legacy stand-alone Data table cell. It is kept only so that older notebooks still open. New tables are made with `DataTable(…)` in a JS cell. |

Markdown and HTML cells render when you leave them. Use the cell's ‹› button to show their source again.

### JavaScript cells

A JavaScript cell is the body of an ES module. The rules that matter in day-to-day use:

- **Variables are shared and reactive.** Top-level `const`, `let`, `function` and `class` declarations become *notebook variables*. Other cells can use them, in any order. When a variable changes, every cell that uses it runs again automatically.
- **Showing results.** Call `display(value)`. The value of the last expression is *not* shown on its own.
- **Inputs.** `const n = view(Inputs.range([1, 20]))` shows the input and makes its current value the variable `n`.
- **State.** `const count = Mutable(0)` creates a variable that the *declaring* cell can assign with `count.value = 1`. Other cells see each new value.
- **Blocks.** A cell that only contains a `{ … }` block keeps its local variables private. This is why the sample-chart templates are wrapped in braces: they do not leak names such as `penguins` into your notebook.
- **Standard library.** `d3`, `Plot`, `Inputs`, `htl`, `html`, `md`, `tex`, `mermaid`, `require`, `Generators`, `width` and the rest of the Observable standard library are available without importing. `width` follows the width of the cell column.

### TypeScript cells

A **TS** cell (`type="text/x-typescript"`; choose *TypeScript* in the cell's type menu) is a JavaScript cell in which you may write TypeScript syntax: type annotations, `interface` and `type` declarations, generics, `as` and `satisfies`, the non-null `!` and `import type`. Everything else works as described for [JavaScript cells](#javascript-cells): variables are shared with the other cells (a JS cell can use a name from a TS cell and the other way round), `display()` shows results, `npm:` imports work, and the cell has a console.

LOP uses the Notebook Kit's own TypeScript mode for this, which **removes the types** and runs what is left. There is no TypeScript compiler in LOP, so:

- **Types are not checked.** `const s: string = 42` runs without a message, and the editor shows no type errors and offers no completion based on types.
- **Syntax that produces code is not supported:** `enum`, `namespace` and constructor parameter properties (`constructor(public x: number)`) give the error *unsupported syntax*. Use a `const` object, a plain object or an ordinary field instead.
- **Positions:** a syntax error is marked in the code like in a JavaScript cell. For an error that happens while the cell runs, the message does not point to a place in the code.
- The editor colours TypeScript keywords (`interface`, `type`, `as`, the type names `string`, `number`, …), but it is the JavaScript highlighter, so complex type expressions look plain.

**R and Python cells** (types `text/x-r` and `text/x-python`) are described in [Data Integration with R and Python](#8-data-integration-with-r-and-python).

### Files and imports

- **`FileAttachment("data.csv")`** reads a file and offers `.csv()`, `.tsv()`, `.json()`, `.text()`, `.blob()`, `.arrayBuffer()`, `.image()`, `.xml()`, `.html()`, `.xlsx()` and `.url()`. Pass `{typed: true}` to `.csv()` or `.tsv()` to get numbers and dates instead of strings. `.xlsx()` returns a workbook with `.sheetNames` and `.sheet(nameOrIndex, {headers: true})` (rows as objects, or arrays with `headers: false`). A full `https://…` address is fetched as it is. Local names are looked up in the `files/` folder first, then next to the notebooks, then in subfolders of both. The notebook `.html` files themselves are never served.
- **`import`** declarations are rewritten so that they work in the browser:
  - `import * as d3array from "npm:d3-array"` loads from jsDelivr (`/+esm`); a bare name such as `"d3-array"` is treated the same way. Packages that jsDelivr cannot bundle fall back to esm.sh.
  - `jsr:` specifiers load through esm.sh, and `https://…` URLs are used unchanged.
  - Relative paths such as `"./helpers.js"` load a local module from `files/`. `npm:` imports inside such modules work as well.
- **`await require("pkg@version")`** loads a legacy (UMD) library from npm.

## 4. The Add cell menu

The **+** button on the bar between two cells opens the Add cell menu. It is modelled on the menu of the same name in Observable: a compact panel with a filter field at the top and a list of cell types below, grouped into labelled sections. Each entry has an icon, a name and a one-line description.

### Using the menu

<img src="docs/screenshots/add-cell-menu.png" alt="The Add cell menu with its filter field and sections" width="360">

- **Open it** with the **+** button of the bar where the new cell should go. A second click on the same **+** closes it again. The menu opens below the button, or above it when there is more room there.
- **Add an example chart type** with the blue text button **+ Example Chart** in the bar (next to **+ Code**). It opens the same menu, already scrolled down to the *Plot* section; every other entry is one scroll away. Filtering, keyboard use and what happens on a choice are identical. While it is open the button is highlighted.
- **More examples:** the entry *More examples* (before *Inputs*) opens a second menu to the right of the main one, with 42 further chart types in five groups: *Basic charts* (grouped and stacked bars, heatmap, pie/donut, lollipop, bubble, scatterplot matrix (D3 and Lop), KPI cards), *Distribution and statistics* (violin, ridgeline, strip, ECDF, Q–Q, error bars), *Time and sequence* (calendar heatmap, slope chart, streamgraph, rose chart, candlestick, Gantt), *Multivariate and flow* (parallel coordinates and parallel sets (each D3 and Lop), mosaic plot, linear diagram, burger chart and UpSet plot (each D3 and Lop), Venn and Euler diagram, dendrogram, radar, Sankey, chord, adjacency matrix, waffle) and *Maps* (choropleth, symbol map). Hover the entry, click it, or press **→** or **Enter** on it to open the second menu; **↑ / ↓** move in it, **←** or **Esc** go back. Entries drawn with D3 instead of Plot carry a grey **D3** badge and the Lop Charts a grey **Lop** badge (in both menus; the entry names in the templates still end in “(Lop)”). While you filter, the matching entries of the second menu are listed in the main menu under *More examples: …*. The Sankey diagram and the two maps load d3-sankey, topojson-client and the world-atlas map data from the internet (jsDelivr) when they run.
- **Filter it** by typing. Every word you type must appear somewhere in an entry's name, description, section title or id, so `bar` finds all the bar charts and `time line` finds the line charts that mention time. The first match is selected automatically.
- **Choose an entry** with the mouse, or move the selection with **↑ / ↓** and press **Enter**.
- **Close it** with **Esc**, by clicking outside, by scrolling the page, or by resizing the window.

### What a choice does

The new cell is inserted exactly where the **+** was clicked, and its type is set from the template. A few details make the generated cells pleasant to work with:

- **Templates run immediately** so that you see a result right away. Four entries are inserted but *not* run, because they need something from you first: *SQL query*, *File attachment*, *Cloud file* and *Import notebook*.
- **Templates use the built-in sample datasets.** The Notebook Kit provides 12 sample datasets as ready-made variables (`penguins`, `cars`, `olympians`, `pizza`, `aapl`, `flare`, `miserables`, …; see *Sample data* below), so a template needs no data cell and no file: it simply uses the variable. The datasets are real data. In the browser version they are loaded from the internet the first time a cell uses one; the VS Code extension has them built in and needs no connection. Replace the variable with your own data to adapt an example. A few examples use small hand-made data, which the catalogue mentions (Gantt chart, Symbol map, Mermaid, Graphviz).
- **No name clashes.** Input templates declare a variable such as `checkbox`. If a cell with that name already exists, the new one is called `checkbox2`, then `checkbox3`, and so on.
- **The Data table is inserted with its code closed**, so you see the table first. Every other JavaScript template is inserted with its code open.
- **Edits to the catalogue are picked up without a restart**: the templates are read from disk every time the menu opens (see [Customising the template catalogue](#7-customising-the-template-catalogue)).

### The Chart Collection

The **Chart Collection** button in the header (next to **Add Example Chart**) opens a second kind of menu for the same examples: a wide panel across the window, with the examples sorted **by topic** in several columns. Where the Add cell menu is a long list in the order of the catalogue, the Chart Collection is meant for browsing: you see at a glance which charts exist for which kind of data.

<img src="docs/screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

- **Topics:** *Add Data*, *Sample Data*, *Tables*, *Basic Graphics*, *UI Elements*, *Text Elements*, *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and *Misc*. One example can stand under several topics: the Chord diagram is under *Set-Based* and under *Node-Link and Graphs*, for example. Entries drawn with D3 instead of Plot carry the grey **D3** badge.
- **Insert an example** by clicking it. It is inserted after the cell you last worked in, or at the end of the notebook, exactly like with **Add Example Chart**, and the menu closes. What a choice does is described above.
- **Open and close topics** by clicking their heading. **Expand all** and **Collapse all** in the header open or close every topic. *Text Elements* starts closed; what you open or close yourself is remembered in the browser. The number on the right of a heading is the number of its examples.
- **Filter** with the field at the top right. Every word must appear in an example's name, description, topic or id, and while you filter every topic with a match is open. **↑ / ↓** move through the matches and **Enter** inserts the selected one.
- **Close** the menu with the ✕, with **Esc**, or by clicking outside.
- **Change the topics** in the `lecture` list of `templates/menu.json` (see [Customising the template catalogue](#7-customising-the-template-catalogue)): a topic has a title, a list of entry ids, and optionally `"collapsed": true` to start closed.

### The catalogue

The main menu has 87 entries in 12 sections; the entry *More examples* opens a second menu with 37 more, in five groups.

#### Basic cells

| Entry | Inserts |
|---|---|
| JavaScript | An empty JavaScript cell. |
| Markdown | An empty Markdown cell. |
| HTML | An empty HTML cell. |

#### Data

| Entry | Inserts |
|---|---|
| SQL query | A JavaScript cell that loads `penguins` into a DuckDB client and queries it with SQL. It needs the DuckDB client of the standard library; there is no database connection in this app. Not run automatically. |
| File attachment | `await FileAttachment("data.csv").csv({typed: true})` shown in a table. Put `data.csv` into `files/` and run the cell. Not run automatically. |
| Image file | Opens a file dialog for one or more pictures (PNG, JPEG, GIF, SVG, WebP). Each is copied into `files/images/` (an existing file is never overwritten: `sketch.png` becomes `sketch-2.png`) and gets a JavaScript cell: `display(await FileAttachment("images/sketch.png").image());`. The `await` is needed: `.image()` returns a promise, and `display` alone would show `Promise {}`. |
| Cloud file | A `d3.csv(url, d3.autoType)` example with a placeholder link, as a replacement for Google/Microsoft file pickers, which are not available locally. Not run automatically. |
| Fetch from URL | A `fetch()` of a public JSON API (the latest Observable Plot releases from GitHub) shown in a table. Needs internet. |

#### Tables

| Entry | Inserts |
|---|---|
| Data table | A `DataTable(data, options)` cell with a fully commented options object. See [The Data table](#6-the-data-table). |
| Basic statistics | A `Stats(data, options)` cell: mean, median, standard deviation… per column and group. See [Statistics](#statistics-statsdata-options). |
| JavaScript table | `Inputs.table(cars)` with a few columns: a plain sortable table without profile charts. |
| Table with sparklines | `Inputs.table(rows)` over the Pizza Paradise sales with a `trend` column whose `format` function draws a small Plot line per row (a sparkline with a dot on the last value). |
| Markdown table | A small pipe table in a Markdown cell. |
| HTML table | A hand-written `<table>` in an HTML cell. |

#### Plot

All of these use [Observable Plot](https://observablehq.com/plot/) with the built-in sample datasets (`penguins`, `cars`, `olympians`, `pizza`).

| Entry | Shows |
|---|---|
| Chart | A quick plot with `Plot.auto`, which chooses the mark for you. |
| Area chart | Values over time as a filled area. |
| Band area chart | A filled band between two series. |
| Stacked area chart | Several series stacked as areas. |
| Arrow chart | Connected pairs of values as arrows. |
| Bar chart | Values by category as vertical bars. |
| Horizontal bar chart | The same with horizontal bars. |
| Temporal bar chart | Values over time as bars (rects). |
| Box plot | Quantitative distributions as boxes. |
| Cell chart | Values on two categories as coloured cells. |
| Faceted chart | Small multiples. |
| Histogram chart | A quantitative distribution as binned bars. |
| Line chart | Values over time as a line. |
| Moving average line chart | A smoothed line over time. |
| Multi-series line chart | Several values over time as lines. |
| Scatterplot chart | Correlation or distribution as dots. |
| Tick chart | A quantitative distribution as short lines. |
| Top 10 bar chart | The largest categories as ranked bars. |
| Weighted top 10 bar chart | Categories grouped and sorted by a summed value. |
| Hexbin chart | A distribution as hexagonal bins. |
| Beeswarm chart | A distribution as dodged dots. |
| Linear regression | A best-fit line with a confidence band. |
| Voronoi diagram | A Delaunay/Voronoi partition by closest point. |
| Density contours | Density estimates for a point cloud. |

#### Maps

| Entry | Shows |
|---|---|
| Interactive map | A point map of three cities drawn with Plot's Mercator projection. (The menu text says "Leaflet", but the shipped template uses Plot; replace it with Leaflet if you need a tiled, zoomable map.) |

#### Trees and networks

| Entry | Shows |
|---|---|
| Tidy tree | The first two levels of the Flare toolkit's package hierarchy (`flare`) as a tree diagram, drawn with Plot. |
| Circle packing | The Flare hierarchy (`flare`) as packed circles (D3). |
| Icicle partition | The Flare hierarchy as a left-to-right partition (D3). |
| Sunburst partition | The Flare hierarchy as a radial partition (D3). |
| Treemap | The Flare hierarchy as nested rectangles (D3). |
| Force-directed graph | The characters of *Les Misérables* and their co-appearances (`miserables`), laid out by a force simulation (D3). |
| Graphviz | A node-link diagram written in DOT (a *DOT* cell). |
| Mermaid | A diagram written with Mermaid's text syntax. |

#### More examples

One entry, *More examples*, which opens a second menu with 37 further chart types in five groups (see [Using the menu](#using-the-menu)). Entries marked **D3** are drawn with D3 instead of Plot and carry a grey **D3** badge in the menu. Every template uses a built-in sample dataset (`penguins`, `pizza`, `olympians`, `aapl`, `miserables`, `flare`, …) and runs at once; replace the variable with your own data.

**Basic charts**

| Entry | Shows |
|---|---|
| Grouped bar chart | Penguins per island, one bar per species side by side (Plot, with `fx` facets). |
| Stacked bar chart | Penguins per island, stacked by species. The comment shows how to make it a 100% chart. |
| Heatmap | The correlation matrix of the four penguin measurements as colored cells with the values written in. |
| Pie / donut chart (D3) | Penguins per species as a pie with a legend. Setting `innerRadius` makes it a donut. |
| Lollipop chart | Athletes per nation (the 15 biggest), as dots on sticks. |
| Bubble chart | Flipper and bill length with body mass as the size of the dots, colored by species. |
| Scatterplot matrix (Lop) | The same four measurements as a Lop Chart (`Lop.splom`): a mark in an ordinary `Plot.plot`, so the colour scale, legend and tooltips work as in any Plot chart; brush a cell to select rows in the other charts (Coordinator). |
| Scatterplot matrix (D3) | All pairs of the four measurements, colored by species. It uses the notebook's `penguins` variable (the Penguins sample cell is inserted first if there is none). The variable names stand on all four sides and the diagonal runs from bottom left to top right. A flag at the top of the cell sets what the diagonal cells show: `"scatterplot"` (default, a variable against itself) or `"histogram"` (its distribution, stacked by species). |
| KPI cards | A row of big-number cards from the Pizza Paradise sales: the latest value, the change against the previous month (green up, red down) and a small sparkline. |

**Distribution and statistics**

| Entry | Shows |
|---|---|
| Violin plot (D3) | Body mass per species as mirrored density shapes with a median bar. |
| Ridgeline plot (D3) | Flipper length per species as overlapping density curves. |
| Strip plot | Body mass per species, every penguin as a jittered dot. |
| ECDF chart | The cumulative share of penguins by body mass, one step line per species. |
| Q–Q plot | Adelie body mass against a normal distribution, with the reference line. |
| Error bars | Mean body mass per species with its 95% confidence interval. |

**Time and sequence**

| Entry | Shows |
|---|---|
| Calendar heatmap | The pizza revenue of every day of 2021 in columns of weeks and rows of weekdays, with month labels. |
| Slope chart | The revenue of the 8 best-selling pizzas in 2020 and 2022, green for up and red for down. |
| Streamgraph | The monthly pizza revenue per category as stacked areas around a moving center. |
| Rose chart (D3) | A *Nightingale rose*: one wedge per month with the precipitation in Seattle (2012 to 2015), stacked by weather type (`weather`). The *area* of a wedge, not its length, is proportional to the value (a square-root radius scale), so large values are not exaggerated. |
| Candlestick chart | Open, high, low and close of the Apple share (`aapl`) in the first quarter of 2017. |
| Gantt chart | An invented project plan as bars on a timeline, colored by team (hand-made data). |

**Multivariate and flow**

| Entry | Shows |
|---|---|
| Parallel coordinates (Lop) | The four measurements as axes with one line per penguin (`Lop.paracoords`), coloured by species with Plot's colour scale; brush axes, drag the names to reorder them. |
| Parallel coordinates (D3) | The four measurements as axes with one line per penguin. |
| Star plot (Lop) | The same four measurements as spokes of a wheel with one closed polygon per penguin (`Lop.star`), coloured by species; brush a spoke to select rows in the other charts (Coordinator). |
| Parallel sets (Lop) | Island, species and sex as three bars with a ribbon for every combination (`Lop.parasets`), optionally coloured by a column (`fill: "species"`); click a ribbon or a category to select rows. |
| Parallel sets (D3) | Island, species and sex as three bars; a ribbon for every combination, colored by the first dimension, with the first dimension ordered to avoid crossings. Uses `d3-sankey`, loaded from the internet. |
| Mosaic plot | Species within island: column widths are the island shares, heights the species shares inside, so every rectangle's area is its count. Written in Plot. |
| Linear diagram | Sets as lines (a *linear diagram*): the nations that sent athletes to seven sports (`olympians`). Every sport is a line, every nation a column; a line is drawn where the nation is in the set, and the nations are ordered by their pattern of memberships so that the lines are long. Written in Plot. |
| Burger chart (Lop) | The combinations of sets as layered columns as wide as they are big (`Lop.burger`): the rainy, windy, warm, cold and sunny days in Seattle, with the sets given as tests, plus the same chart for the penguins' species, island and sex (`attr`). See *Set charts* under Lop Charts. |
| Burger chart (D3) | Set intersections as stacked layers, after Riehmann, Kiesel, König and Froehlich, *Burger Charts: A Quantitative Display of Set Intersections* (EuroVis 2025). Every set is a horizontal row; every intersection is a column (the days of Seattle that fall in exactly the same sets: rainy, windy, warm, cold, sunny, from `weather`) whose width is its size. The layers of the contributing sets are stacked in the colors of their sets, a skewer bridges the sets that do not contribute, and the top and bottom layers are rounded like the buns. The columns are ordered by size. |
| UpSet plot (Lop) | The same sets as a matrix of dots with bars (`Lop.upset`), for tests (`sets`) or for the values of categorical columns (`attr`), optionally coloured by a column (`fill`). See *Set charts* under Lop Charts. |
| UpSet plot (D3) | The same sets as the burger chart (rainy, windy, warm, cold and sunny days in Seattle, `weather`) after Lex et al., *UpSet: Visualization of Intersecting Sets* (2014): the combinations of sets as a matrix of dots, the number of days in each combination as bars above it, the size of every set as a bar to the left. |
| Venn diagram (D3) | Three sets (rainy, windy and cold days) as equal circles, with the number of days in each of the seven regions and outside the circles. |
| Euler diagram (D3) | The same three sets as circles whose areas are proportional to the sizes of the sets. The overlap of every two circles is exact; the area where all three meet is only approximate. |
| Dendrogram (D3) | Hierarchical clustering (average linkage) of 18 penguins on their standardized measurements, with a label that names the measures. |
| Radar chart (D3) | The mean of each measurement per species on spokes. |
| Sankey diagram (D3) | Flows from island to species to sex. Uses `d3-sankey`, loaded from the internet. |
| Chord diagram (D3) | The strength of the connections between the character groups of *Les Misérables* (`miserables`). |
| Adjacency matrix | The co-appearances of the characters of *Les Misérables* (`miserables`) as a grid, colored by group. |
| Waffle chart | Penguins per species as 100 squares. |

**Maps**

| Entry | Shows |
|---|---|
| Choropleth map | World countries colored by their area, computed from their shapes (replace it with your own numbers). Loads `topojson-client` and the world-atlas map data from the internet. |
| Symbol map | Cities as circles sized by population on a world map (a few cities with rounded populations, entered by hand). Same libraries and map data. |

#### Inputs

Each of these is a `const x = view(Inputs.…)` cell, so the chosen value becomes a notebook variable that other cells can use.

| Entry | Lets the reader |
|---|---|
| Button | Do something on click. |
| Checkbox | Choose one or many from a list. |
| Color | Choose a colour. |
| Date | Choose a date from a calendar. |
| File | Choose a local file. |
| Radio | Choose one from a list. |
| Range | Choose a number with a slider. |
| Search | Run a full-text search over tabular data (`Inputs.search`). |
| Select | Choose one from a dropdown. |
| Text | Type a single line of text. |
| Textarea | Type several lines of text. |
| Toggle | Switch something on or off. |
| Form | Combine several inputs into one object (`Inputs.form`). |

#### Text

These insert Markdown, HTML or TeX cells.

| Entry | Inserts |
|---|---|
| Heading 1, Heading 2, Heading 3 | A Markdown headline of that level. |
| Bulleted list, Numbered list | A Markdown list. |
| Blockquote | An indented quotation. |
| Image | An HTML `<figure>` with an example drawing and a comment that shows how to use your own picture from `files/`. |
| Code block | A fenced code block. |
| Horizontal rule | A section divider (`---`). |
| Mathematical formula | A TeX cell with an integral as an example. |

#### Graphics

| Entry | Shows |
|---|---|
| D3 starter | Scales, axes, margins and a line: a typical starting point for D3 charts. |
| SVG | A hand-written SVG graphic. |
| Canvas | Drawing on an HTML canvas. |

#### Sample data

The Notebook Kit provides these 12 datasets as ready-made variables, in every notebook and without any import (see [its system guide](https://observablehq.github.io/notebook-kit/system-guide)). They are real data, from the npm package `@observablehq/sample-datasets`, and are loaded from the internet the first time a cell uses one. Each entry inserts a cell that shows the variable in a [Data table](#6-the-data-table); the other templates use the variables directly.

| Entry | Variable | Rows and columns |
|---|---|---|
| Penguins | `penguins` | 344 penguins of the Palmer Archipelago: species, island, culmen length and depth, flipper length, body mass, sex. |
| Olympians | `olympians` | 11,538 athletes of the 2016 Olympic Games: name, nationality, sex, date of birth, height, weight, sport, gold, silver, bronze. |
| Cars | `cars` | 406 car models, 1970 to 1982: name, economy (mpg), cylinders, displacement, power, weight, 0-60 mph, year. |
| Pizza Paradise | `pizza` | 29,853 order lines of a pizza shop, 2020 to 2022: order date, day of week, category, name, price, orders, revenue. |
| AAPL stock prices | `aapl` | 1,260 trading days of the Apple share: open, high, low, close, volume. |
| Alphabet | `alphabet` | The relative frequency of the 26 letters in English text. |
| City wages | `citywages` | 195 US metro areas: population and wage inequality in 1980 and 2015. |
| Diamonds | `diamonds` | 53,940 diamonds: carat, cut, color, clarity, depth, table, price, size. |
| Flare | `flare` | The class hierarchy of the Flare visualization toolkit: 252 packages and classes with a name and a size. |
| Industries | `industries` | Unemployed people per industry (14 industries) and month. |
| Les Misérables | `miserables` | A network: an object with the lists `nodes` (77 characters) and `links` (254 co-appearances). |
| Weather | `weather` | 2,922 days of weather in Seattle and New York: precipitation, temperatures, wind, weather type. |

#### Imports

| Entry | Inserts |
|---|---|
| Import notebook | Comments only. Importing from other Observable notebooks is not supported here; the comments show how to import your own module from `files/` instead. Not run automatically. |
| Import library | `import * as d3array from "npm:d3-array"` followed by a use of it. |
| Require library | `const stats = await require("simple-statistics@7")` for legacy libraries. |

## 5. Lop Charts

### The idea

Observable Plot has marks for dots, lines, bars and areas, but not for charts that need a layout of their own: a matrix of scatterplots, lines through several parallel axes, ribbons between categories, a matrix of dots for the combinations of sets. **Lop** adds such charts, and they are built from Plot's own marks. A Lop chart is not a separate drawing but a **mark**, like `Plot.dot`: a function that takes the data and gives back a list of marks, which goes into the `marks` of an ordinary `Plot.plot`. So the colour scale and the legend, the `fill` and `stroke` channels, tooltips, titles and all other plot options work as in any other Plot chart, and a Lop chart sits in the same notebook, theme and layout as the rest.

Inside the chart the marks are drawn in a coordinate system of their own (one unit is a cell of a matrix, a column of an UpSet plot), and the mark switches the axes of the plot off and sets the size the layout needs. `Lop.plot` is `Plot.plot` with those settings already applied.

Because the marks are ordinary Plot marks, the charts can also *react*. Give a **Coordinator** instead of the data and the chart takes part in a shared selection and highlighting with the other Lop charts and the Data table; see [Linked Charts and Coordinated Interactions](#linked-charts-and-coordinated-interactions-the-coordinator). Without a Coordinator every chart still works alone: brushing, picking and hovering are there, but only in that chart.

### Using a Lop chart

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

### The charts

| Chart | Shows | Main options |
|---|---|---|
| `Lop.splom` (scatterplot matrix) | Every pair of numeric columns as a scatterplot; brush a cell to select rows in all cells. | `attr`, `fill`, `parts` (`"all"`, `"lower"`, `"upper"`, `"diagonal"`, `"corr"`), `diagonal` (`"none"`, `"dot"`, `"hist"`, `"density"`), `grid`, `ticks`, `tip` |
| `Lop.paracoords` (parallel coordinates, also `Lop.pcp`) | One line per row across several numeric axes; brush an axis to select. | `attr`, `stroke`, `ticks`, `aspect`, `reorder`, `tip` |
| `Lop.star` (star plot) | Parallel coordinates in a circular layout: the attributes are spokes, every row a closed polygon; drag on a spoke to brush. | `attr` (at least three), `stroke`, `fill`, `ticks`, `rings`, `size`, `tip` |
| `Lop.parasets` (parallel sets) | Categories as bars and ribbons for the paths of rows through them. | `attr`, `fill`, `layout` (`"tree"`, `"layer"`), `direction`, `curve`, `gap`, `order`, `tip` |
| `Lop.upset` (UpSet plot) | The combinations of sets as a matrix of dots, with bars for the size of every combination and of every set. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |
| `Lop.burger` (burger chart) | The same combinations as layered columns, as wide as the combination is big, one layer for every set in it. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |

Besides the charts there are two helpers for plain Plot charts, `Lop.highlight(co, mark)` and `Lop.brush(co, {x, y})` (see the Coordinator below), and `Lop.plot`, which is `Plot.plot` with the settings the Lop marks need.

### Set charts: UpSet plot and burger chart

`Lop.upset` and `Lop.burger` show which combinations of sets the rows belong to: the UpSet plot as a matrix of dots with bars, the burger chart as columns as wide as the combination is big, with one layer for every set in it. Both take the sets in one of two ways (never both in the same chart):

```js
// sets: every set is a test (or a true / false column, or a column that lists the sets of a row)
Lop.upset(days, {sets: {rainy: (d) => d.precipitation > 0, windy: (d) => d.wind >= 4, warm: (d) => d.temp_max >= 20}})

// attr: categorical columns; every value is a set, every column a group of sets
Lop.burger(penguins, {attr: ["species", "island", "sex"], fill: "species"})
```

With `attr` the sets are grouped by column, so the combinations are the paths through the columns. `fill` colours by a column: the bars of the UpSet plot are stacked by its values, and the sets whose rows all share one value (here the species) get that colour in the dots and the layers, while the others stay light grey; without `fill` the burger layers are coloured by their set. `order` ("size", "degree" or "sets"), `minSize`, `limit` and `tip` work in both. Click a combination or a set (Shift / Ctrl / Cmd adds or takes away): with a Coordinator, the whole column of every combination that holds selected or hovered rows lights up, the others fade, and the share of selected rows shows inside the bars and layers.

<img src="docs/screenshots/lop-upset.png" alt="An UpSet plot of the penguins' species, island and sex, coloured by species; one combination is selected: its column lights up and the others fade" width="49%"> <img src="docs/screenshots/lop-burger.png" alt="A burger chart of the same penguins with the same combination selected: its layers are dark, the others pale" width="49%">

## 6. The Data table

`DataTable` turns an array of objects into an interactive table that looks and behaves like Observable's data table cell. It is a **function** available in every JavaScript cell, not a separate cell type:

```js
display(DataTable(rows, options));
```

`rows` is the data: an array of objects, any iterable, or an object with a `toArray()` method. `options` is an optional object whose keys are all described below. The easiest way to start is the **Data table** entry in the [Add cell menu](#4-the-add-cell-menu). It inserts a cell with the penguins data and an options object in which every option is listed with a comment.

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

### What you see

<img src="docs/screenshots/data-table.png" alt="The Data table with profile charts, a filter and the toolbar" width="100%">

The table is laid out like the original, from top to bottom:

1. **The table.** A row-number column on the left, then one column per field. Each column header has two lines (the name, then the type) and a **profile chart** that summarises that column (see below).
2. **The footer**, with the row count and a search field.
3. **The toolbar**, with the variable name, the data source, the *Filter*, *Columns*, *Sort* and *Slice* tabs, a **+** button and **Save**.

The toolbar can be collapsed with the small chevron in the top-left corner of the table, or hidden completely with the `toolbar: false` option.

### Column types

Every column has a type, which decides how it is formatted, summarised, filtered and sorted. It is **detected automatically** by looking at up to 2,000 non-empty values: if all of them are numbers the type is `number`, or `integer` if every value in the column is a whole number. Likewise, `date` for JavaScript `Date`s, `boolean`, `string`, and `object` for nested values. Mixed columns count as `string`. You can override the type in the small menu under a column name, or with the `types` option.

| Type | Displayed as |
|---|---|
| `number`, `integer` | Right-aligned with thousands separators and up to three decimals (`12,345.678`). Columns whose name ends in `year`, `id`, `zip` or `code` are shown as plain digits, so a year is never written `2,026`. |
| `date` | `YYYY-MM-DD`, with `HH:MM` added when the value has a time of day. |
| `boolean` | `TRUE` / `FALSE`. |
| `string` | As text. |
| `object` | The JSON text, shortened to 80 characters. |

Missing or invalid values (`null`, `undefined`, `NaN`, an unparseable date) are shown as empty cells and are counted separately in the profile chart.

### The profile charts

The chart above a column depends on its contents:

- **Numbers and dates: a histogram.** Bin widths are "nice" numbers (1, 2 or 5 times a power of ten) with about 16 bars. Integer columns that span at most 41 values get one bar per value. Dates use 14 bars with short axis labels (`Mon 26`, `Oct 26`, `Oct 2026`) chosen to fit the time span. The minimum and maximum are shown underneath.
- **Text, booleans and other categories: a stacked bar.** Each category is a segment as wide as its share of the rows. The most frequent value is described under the column name as "N rows (P%)", and moving the mouse over a segment shows the numbers for that category. At most 120 categories get their own segment; the rest are grouped as "others". A grey ∅ segment stands for missing values.
- **A single repeated value** shows "all values: …".
- **All values different** (for example an id column) shows "N unique values".
- **Object columns** show "N objects". A column without any valid value shows "no valid values".

The charts always describe the rows that survive the *filters* and the search, so they update as you narrow the data down. **Hovering over a table row** shows where that row falls in every chart: in category charts the row's segment is highlighted and named under the chart, and in histograms a thin marker appears at the row's exact value with that value in blue underneath (the minimum and maximum stay visible).

### Selecting values in the charts

The charts are interactive:

- **Click a segment** of a category chart to select that value. **Ctrl/Cmd-click** to add more segments to the selection.
- **Click a bar** of a histogram, or **drag across several bars**, to select a range. Click a single selected bar again to clear it.
- **Click the ∅ mark** to select the missing values.

**Linked charts.** While something is selected, every chart shows how much of each bar or segment is still in the result: the bar keeps its light base (all rows) and a darker **fill rises from its bottom**, as high as the share of that bar's rows that are selected. A segment that is completely selected is filled completely; one with no selected rows has no fill. Hover a bar to see the numbers in its tooltip. Selections in different columns combine (a row must match all of them), and the fills show the combined result. The selected segments and bars are marked with a short dark line along their top edge. The fills disappear when the selection is cleared. While something is selected, a small **Reset** button appears in the footer, to the left of the row count; it clears all selections at once (the ✕ in a column header clears one).

A selection narrows the table right away, but it is *pending*: it is not part of the filters yet. A small ✕ in the column header clears it. Press **Save** to turn all pending selections into real filters (`is in …` for categories, a pair of `>=` / `<` conditions for ranges, `is null` for missing values); the Filter tab opens so you can see them.

<img src="docs/screenshots/data-table-selection.png" alt="Gentoo selected in the species chart: the table is narrowed, the hovered row is marked in every chart, and Save is ready" width="100%">

### The toolbar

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

**Export.** The **Export** button next to **Save** downloads the table as a CSV file, named after the table's `name` (or `table.csv`). Where **Save** writes into the notebook, **Export** is external and writes nothing back. The file contains what you currently see, with all of these applied: the visible columns in table order (columns you excluded are left out, and derived columns are included with their computed values), every row that passes the filters, the search and the chart selections, in the current sort order. The slice is *not* applied: it limits what is shown (by default the first 1,000 rows), so the file contains all matching rows. Values are written as plain text without number formatting: numbers with full precision, dates as `YYYY-MM-DD` (with `HH:MM` when there is a time), booleans as `true`/`false`, nested objects as JSON, missing values as empty fields. Fields with commas, quotes or line breaks are quoted as usual, lines end with CRLF, and the file is UTF-8 without a byte order mark.

### Headers: sorting, resizing and types

- **Sort arrows.** The small ▲▼ icon in front of a column name sorts by that column. Click once for ascending, again for descending, a third time to remove the sort. A plain click sorts by that column alone. **Shift-click** adds the column to the existing sort as a tie-breaker, flips it, or removes it. The arrows are the same sort the *Sort* tab shows, and they appear in the `sort` option when you press Save.
- **Resize.** Drag the right edge of a header. The widths of the columns you resized are saved in the `widths` option.
- **Type.** The small drop-down under the column name overrides the detected type.

### The footer and search

The footer shows how many rows there are. When filters or a selection narrow the data it reads "123 of 4,567 rows", and when a slice limits it further, "· showing 500". Next to it is a **search field** that keeps only rows in which any *visible* column contains the text (case-insensitive). The search is a viewing aid, like a selection: it is not saved.

### Derived columns

The **+** button (in the toolbar of a `DataTable(…)` cell) adds a new column computed from the others. It opens an editor strip with a **name** field and an **expression** field:

- The expression is JavaScript that is evaluated *once per row*. It can use `row` (also available as `d`), the row number `index`, and the **names of other cells' variables**.
- **▶** previews the result, and the strip reports errors (an empty or duplicate name, a syntax error) in place.
- **?** opens a searchable list of ready-made examples. It starts with the basics (reference another cell's value, reference a column, row number, currency to number, extract text before or after a character …), followed by the groups *String operations* (uppercase, trim, slice, contains …), *Numbers* (sum, ratio, percent, round …), *Dates* (year, month, weekday, days between …) and *Conditions* (if/else, three groups, default for missing values …). Click one to paste it, with `COLUMN` pre-selected so you can type the real column name over it.
- **Done** adds the column. It is stored in your code in the `derive` option as an expression string.
- Expression columns have a `{}` button in their header that reopens the editor. There you can change the expression or rename and **Delete** the column.

<img src="docs/screenshots/derived-column.png" alt="The derived-column editor with the examples list" width="100%">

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

### Settings live in your code

A `DataTable(…)` cell has no hidden state. Everything you set in the toolbar is stored as *options in the cell's own source*. When you press **Save**, LOP patches the options object of the call: it updates `filters`, `sort`, `columns`, `slice`, `types` and `widths`; **+**, the name field and the source drop-down update `derive`, `name` and the first argument. Everything else in your cell, including comments, layout options, your own derive callbacks and surrounding code, is left untouched. The result is a notebook whose table opens in the state you left it in, and whose settings you can read and change by hand.

### Naming a table and using its rows

`name: "pens"` (or the name field in the toolbar) registers a **notebook variable** called `pens`. It always holds the rows that are currently *shown*: the data with its derived columns, after filters, selections, search, sort and slice. Other cells can use it like any other variable, and it appears in autocomplete:

```js
Plot.dot(pens, {x: "bill_length_mm", y: "body_mass_g"}).plot()
```

When you filter the table, the chart follows. Without a `name`, the element returned by `DataTable(…)` still carries the shown rows in its `value` property and fires an `input` event whenever they change.

### Options reference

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


### Statistics: `Stats(data, options)`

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

### Linked Charts and Coordinated Interactions (the Coordinator)

Several charts and a Data table of the same dataset can work together: select rows in one, and they show in all the others. This is done by a **Coordinator**, an object that holds the shared state: which rows are selected and which row is under the pointer. It is available in every cell, next to `DataTable` and `Stats`.

```js
const co = Coordinator(penguins);        // one Coordinator for one dataset
```

Give `co` instead of the data to the charts and to the table. The charts are the **Lop Charts** (Add cell → *More examples* → *Multivariate and flow*: *Parallel coordinates (Lop)*, *Star plot (Lop)*, *Parallel sets (Lop)*, *UpSet plot (Lop)* and *Burger chart (Lop)* under *Set-Based*, and *Scatterplot matrix (Lop)* under *Basic charts*). They are built from Plot's own marks, so the colour scale, legend and tooltips work as in any Plot chart.

```js
display(Plot.plot({color: {legend: true}, marks: [Lop.paracoords(co, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]}));
display(Plot.plot({color: {legend: true}, marks: [Lop.splom(co, {attr: ["culmen_length_mm", "flipper_length_mm"], fill: "species"})]}));
display(Plot.plot({marks: [Lop.parasets(co, {attr: ["species", "island", "sex"], fill: "species"})]}));
display(DataTable(co));
```

**What you can do**

- **Hover:** the row under the pointer is drawn strong in every chart and marked in the table. Nothing else fades; only the hovered rows change.
- **Brush** (parallel coordinates and scatterplot matrix): drag on an axis or draw a rectangle in a cell. Drag the band or rectangle to move it, drag its edges to resize it (axes), click to remove it. Rows outside the selection fade in every chart; the table marks the selected rows and its summary charts show the selected share of every bin and category.
- **Pick** (parallel sets): click a ribbon (a path of categories) or a category bar; Shift, Ctrl or Cmd adds or removes it, a click on the background clears. The selected share is drawn inside every ribbon and bar it touches.
- **Table:** click a row to select it; *Selected only* in the toolbar shows just the selected rows.
- **Reorder:** drag an attribute name or use its arrows; the selections stay.
- **Reset:** a double click on an empty space of any Lop chart clears every selection of the Coordinator, in all charts and in the table. (`co.clear()` does the same from code.) A single click on an axis, in a cell or on the background still takes away only that chart's own selection.

**Combining the selections.** When several charts hold a selection, the option `resolve` decides how they combine: `Coordinator(penguins, {resolve: "intersect"})` (the default, AND: a row must be in every selection), `"union"` (OR: a row in any selection counts) or `"single"` (the latest selection replaces the others). Picking a row in the table always replaces the other selections.

**Tiers.** Coordination has two tiers that can be switched off: `highlight` (the row under the pointer) and `select` (brushing and picking). Both are on by default: `Coordinator(penguins, {highlight: false})`. With a tier off, the charts do not offer it. A third tier, `filter`, is planned and not built yet.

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
| `attr` | The default columns of the charts that have none: a list for the numeric charts (scatterplot matrix, parallel coordinates, star plot), or `{numeric: [...], categorical: [...]}` to give the categorical charts (parallel sets, UpSet, burger with `attr`) theirs. |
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

## 7. Customising the template catalogue

The Add cell menu is data, not code. Everything lives in the `templates/` folder, and the server reads it again every time the menu opens, so you can edit, add and remove entries while the server is running. Just close and reopen the menu.

```
templates/
├── menu.json            sections and entries
├── cells/<id>.<ext>     the source of each entry
├── icons/<id>.svg       the icon of each entry
└── datasets/<name>.js   optional shared data (see below)
```

**`menu.json`** is an object with a list of `sections`. Each section has a `title` (an empty title is allowed for the first section) and a list of `items`:

```json
{
  "sections": [
    {
      "title": "Plot",
      "items": [
        {"id": "bar-chart", "name": "Bar chart", "description": "Values by category as bars", "type": "module"}
      ]
    }
  ]
}
```

The optional top-level `lecture` list drives the **Chart Collection** button: it is a list of topics, each with a `title` and `items`, a list of entry ids, and optionally `"collapsed": true` to show the topic closed at first. An id may appear under several topics; unknown ids are ignored.

A section may carry a `submenu` instead of `items`: a list of groups, each with a `title` and `items` (same fields as below). It appears as one entry that opens a second menu to the right of the main one. The shipped *More examples* section does this.

| Item field | Meaning |
|---|---|
| `id` | Required. Letters, digits, `_` and `-` only. It names the files `cells/<id>.<ext>` and `icons/<id>.svg`. |
| `name` | The title shown in the menu. |
| `description` | The small grey text beside it. Entries without a description are drawn as plain, one-line "basic" entries. |
| `type` | The cell type to insert (see [Cell types](#cell-types)). |
| `d3` | Set to `true` to show a grey **D3** badge beside the name: the template is drawn with D3 instead of Plot. |
| `run` | Set to `false` if the cell needs your input first. It is inserted but not run. |

The extension of the source file follows the type: `module` → `.js`, `text/markdown` → `.md`, `text/html` → `.html`, `application/x-tex` → `.tex`, `text/vnd.graphviz` → `.dot`, `application/x-datatable` → `.json`. An entry whose source file is missing or empty inserts an empty cell of that type.

#### Adding a template step by step

This is how a new example gets into the Add cell menu and into the Chart Collection. The example is a *Rose chart* with the id `rose-chart`.

1. **Write the cell** as `templates/cells/rose-chart.js` (the extension follows the cell type, see above). Develop it first in a scratch notebook, then copy it. The conventions of the shipped templates:
   - The first line is `// Rose chart — Cyclical values as wedges of different lengths`: name, a dash, a short description. The menu does not read it, but it is what the inserted cell shows first.
   - If the cell cites a method or a paper, put an `// After: authors, title, venue, year` line under it.
   - Wrap the code in a `{ … }` block, so that the names it declares (`const data = …`) stay local and cannot clash with the notebook's other cells.
   - Use a [built-in sample dataset](#sample-data) (`penguins`, `weather`, `pizza`, …) as a plain variable: no data cell, no file. Say which one in a comment (`// weather: the Notebook Kit's built-in sample dataset`). Real data has gaps (missing values, `NaN`), so filter them where they would break the code.
   - End with `display(…)` of the chart (Plot, or the SVG node of a D3 chart).
   - A library that is not part of the standard library is imported at the top of the cell, before the block: `import {sankey} from "npm:d3-sankey@0.12";`.
2. **Draw an icon** as `templates/icons/rose-chart.svg` (optional; without it the entry has no symbol). Copy an existing icon and change its drawing: `viewBox="0 0 50 50"`, a light rounded square (`#f3f3f3`) as the background, and the drawing in grey (`#6b6b6b`) with a 2 px stroke and round caps.
3. **Add the entry to `menu.json`**, to the `items` of a section (for example *Plot*) or to a group of the *More examples* `submenu`:

   ```json
   {"id": "rose-chart", "name": "Rose chart", "description": "Cyclical values as wedges, area = value", "type": "module", "d3": true}
   ```

   The `id` must match the file names. `d3` is only for charts drawn with D3 instead of Plot. The `description` is the grey line beside the name and is also searched by the filter.
4. **Add the id to the Chart Collection**: put `"rose-chart"` into the `items` of one or more topics of the `lecture` list. A new topic is a new object in that list; `"collapsed": true` makes it start closed. An entry that is in no topic is still in the Add cell menu.
5. **Try it.** The server reads `templates/` again whenever a menu opens, so close and reopen the menu, choose the entry, and check that the cell runs and that the chart reads well at the default cell width. No restart is needed.
6. **Ship it.** In this repository, add a row for the entry to the catalogue tables of this README (and keep the counts in [Using the menu](#using-the-menu) right). The VS Code extension copies `templates/` when it is built (`npm run package` in `vscode/`), so a new template reaches the extension with the next build.


**Shared sample data (optional).** `menu.json` may also contain a `datasets` object, and items may list the names they `needs`. LOP then inserts the dataset cell in front of the template if no cell defines that name yet. The shipped catalogue does not use it: its templates use the Notebook Kit's built-in sample datasets.

---

## 8. Data Integration with R and Python

R and Python cells are optional. They run on your computer in one session per notebook and per language, next to the JavaScript cells, and can hand their results (tables, values, plots) to JavaScript. Both are **off by default**: switch them on with `--rlang` and `--python` when you start the server, or with the settings `lop.r.enabled` and `lop.python.enabled` in the VS Code extension (see [Using it in VS Code](#12-using-it-in-vs-code)). The cell types are listed in [Cell types](#cell-types). Both languages offer the same three ways to write code (a plain cell, a JS Hybrid cell with JavaScript in it, and a template inside a JavaScript cell) and the same methods for the results; the sections below describe them.

### R (optional)

R is **off by default**. Start the server with the flag `--rlang`:

```sh
node server.js --rlang          # or: npm run start:r
                                # or: npm start -- --rlang
```

The notebook `notebooks/R_in_LOP.onb.html` shows everything below with running examples. The server looks for `Rscript` (set `RSCRIPT=/path/to/Rscript` to name another one) and prints `R 4.x enabled`. If R is not installed it says so, and R stays off. With R on, three entries appear in the Add cell menu (the toolbar's *Add cell* and the **+** between the rows), after HTML: **R**, **R JS Hybrid** and **R in JavaScript**. They are not in the cell type menu and not in the *Add Example Chart* menu. The VS Code extension offers R with its own settings (see above).

**One R session per notebook.** All R code of a notebook runs in the same R process: variables, loaded packages and models stay from cell to cell, as in a Jupyter notebook. The session starts when the first R code runs (a notebook that never uses R never starts R) and stops after 60 minutes without use, when the server stops, or with the **↻ Restart R** button of an R cell (then run the cells again). R's working directory is the folder of the notebook, so `read.csv("data.csv")` finds a file beside it.

There are three ways to write R. They share the session and can be mixed.

**1. An R cell** (type `text/x-r`, badge *R*): write R, and nothing else. What R prints and the plots it draws are shown under the cell, as in the R console. No settings.

What R and Python print is **coloured** (the text itself is not changed, so copying it gives the same text): table headers in black above grey values, row numbers and `[1]` muted, `NA` / `NaN` / `None` pink, negative numbers red, `TRUE` green and `FALSE` red, strings green, names of tests and corrections (Friedman, Wilcoxon, ANOVA, Greenhouse-Geisser, Shapiro-Wilk, Holm, …) blue. For statistics output the **p-values** are coloured by significance: below 0.05 green, otherwise red. That applies to a column called `p`, `p.adj`, `p.value` or `Pr(>F)` and to text like `p = 0.012`. The significance stars of an ANOVA row take the colour of the p-value of that row, and `yes` / `no` in a column called `significant` are green / red. LOP finds the columns by the place of their headers. A colouring that goes wrong changes only a colour, never the text.

**2. An R JS Hybrid cell** (badge *HR*; Add cell → **R JS Hybrid**): R and JavaScript in one cell. A line `# JavaScript ----` switches to JavaScript, a line `# R ----` switches back, and the two can alternate:

```r
cars <- head(mtcars[, c("mpg", "cyl", "hp", "wt")], 12)
plot(mpg ~ wt, data = cars)

# JavaScript ----
const cars_r = await R.csv("cars");          // an R variable as an array of objects
display(await R.image());                    // the plot the R code drew
display(Inputs.table(cars_r));

# R ----
r2 <- summary(lm(mpg ~ wt, data = mtcars))$r.squared
# JavaScript ----
display("R squared: " + (await R.json("r2")).toFixed(2));
```

You do not have to type the section line: at the start of a line, `#js` (or `#js>`, `#javascript`) offers **`# JavaScript ----`** and `#r` offers **`# R ----`**; Tab or Enter completes the line and moves to the next one, Esc closes the popup. A line you type yourself may be in any case and spacing, for example `#js ----`; it needs the four dashes at the end. A normal comment such as `# javascript is fun` is left alone.

The JavaScript is ordinary JavaScript (`const` makes notebook variables, `display` shows things). The cell runs from top to bottom, and the whole cell runs again when a JavaScript variable it uses changes. **In a hybrid cell JavaScript is in charge:** nothing from R is shown by itself, you `display` what you want (`display(await R.show())` shows what R printed and plotted). The editor colours each part as R or JavaScript. The cell type menu switches a cell between *R* and *R JS Hybrid*; going back to *R* keeps the JavaScript lines as comments.

**In the file** a hybrid cell is an ordinary `text/x-r` cell. Its first line is `#JSHR> R and JavaScript in one cell (LOP)` and every JavaScript line starts with `#JS> ` (a blank one with `#JS>`), so to R, RStudio and the Notebook Kit it is all comments: the R part runs there unchanged. LOP hides the first line and the prefixes in the editor. A `text/x-r` cell without the `#JSHR>` line is a plain R cell, and `#JS>` lines in it are only comments. This is how a Markdown cell with a text layout is saved too: a standard cell with a wrapper that only LOP reads.

**3. R in a JavaScript cell** (Add cell → **R in JavaScript**). An `R` template literal runs R code; the method after it says what you want back. The R code is coloured as R in the editor.

```js
const cars = await R`
  cars <- head(mtcars[, c("mpg", "cyl", "hp", "wt")], 12)
  cars
`.csv();
const m = await R`mean(mtcars$mpg[mtcars$cyl == ${n}])`.json();
```

A hole (dollar sign and braces) inserts a number, text, boolean, date, array or plain object as R code (rows become a `data.frame`). For more than a few values use `R.set`, below.

**What you can get back** (as methods of `R` for the notebook's session, or of an `R` template for that code alone):

| Call | Result |
|---|---|
| `R.csv("name")`, `R.tsv("name")` | The R variable `name` (a data frame, matrix, table or vector) as an array of objects, numbers and dates typed. |
| `R.json("name")`, `R.get("name")` | Any R value as JavaScript data: a data frame as an array of rows, a list as an object (named) or array, a vector as an array, one value as itself. Written without packages. |
| `R.text()` | What R printed. |
| `R.image()`, `R.images()` | The plot (or all plots) the R code drew, as `<img>` elements (SVG). `R.image()` throws if nothing was drawn. |
| `R.show()` | What R printed and drew, as one element to `display`. |
| ``R`code`.csv()``, ``.tsv()``, ``.json()``, ``.get()``, ``.text()``, ``.image()``, ``.images()``, ``.show()`` | The same for one piece of code. `.csv()`, `.tsv()`, `.json()` and `.get()` take the value of its last expression (or a variable name as the argument). Each call runs the code once. |

**Sending data into R.** `R.set("name", value)` makes the variable `name` in the R session from a JavaScript value, the counterpart of `R.csv("name")`. The data travels in the request, so a large table is fine, and any JavaScript cell can read from one language and set into the other.

```js
const pens = await Py.csv("df");                  // Python -> JavaScript
await R.set("pens", pens);                        // JavaScript -> R
await R`summary(lm(mass ~ flipper, data = pens))`.show();
```

| JavaScript value | In R |
|---|---|
| array of objects (rows) | `data.frame` (a column of numbers, text, booleans or dates; missing values and `null` become `NA`) |
| array of numbers, text or booleans | vector |
| plain object | named `list` |
| number, text, boolean | a single value |
| `Date` | `POSIXct` (UTC) |
| `null`, `undefined` | `NA` in a table, otherwise `NULL` |

A text that only looks like a date stays text. A column that mixes numbers and text is refused with a message.

In an R JS Hybrid cell, and in a JavaScript cell that uses `R`, `R.image()` and `R.text()` are the plot and the printed text of **that cell's own** latest R code. In any JavaScript cell `R.csv("name")` reads a variable from the session, even if the R code that made it is in another cell.

**Order.** Cells that use R and are run together (Run all, opening a notebook) run one after the other in the order of the notebook; the cell after must wait for the one before it to finish. A cell that uses a variable of another cell runs when that value is there. Running one cell again runs only that cell, so the session holds what the cells have done so far: restart R when in doubt.

**The Notebook Kit's own R cells** (`<script type="text/x-r" format="csv" output="df">`) are understood as well, so that Kit notebooks open: the code's stdout is the value of the cell, read as its `format` (`text`, `csv`, `tsv`, `json`, `html`, `xml`, `svg`, `png`, `jpeg`, `gif`, `webp`, `blob`, `buffer`), and `output` also makes it a notebook variable. LOP never needs these attributes. The Kit itself runs each R cell as a separate `Rscript -` when it builds a page, with no shared session and without the JavaScript lines.

**Limits and safety.** JavaScript values go into R with `R.set` or as `${…}` holes. A value that is not a table (a model object) must be converted before `.csv()`, for example with `as.data.frame()`. Exported pages do not run R. R runs with your rights, and the server only accepts the request from its own page on `127.0.0.1` or `localhost`. Open only notebooks you trust.

### Python (optional)

Python works like R, with the same three ways to write it. It is **off by default** and runs in an environment of its own, so nothing is installed into your system Python. Set it up once, then start the server with `--python`:

```sh
npm run setup:python            # once: makes .venv-lop (in the project folder) with pandas, matplotlib and numpy
node server.js --python         # or: npm run start:py
                                # or: npm start -- --python
node server.js --rlang --python # both languages: npm run start:all
```

`npm run setup:python` needs Python 3.9 or newer on the computer (`python3`) and a network connection; it installs binary packages only (about 200 MB) and can be run again to update them. `.venv-lop` is ignored by git and can be deleted at any time. If the environment is missing, the server says so and Python stays off. If a package is missing in it, the server names it, and the cells work except for what needs it: `pandas` for data frames, `matplotlib` for plots.

The notebook `notebooks/Python_in_LOP.onb.html` shows everything below with running examples.

**One Python session per notebook** (started when its first Python code runs, stopped after an hour without use, with the *Restart* button of a Python cell, or when the server stops). Variables and imports stay from cell to cell. The session runs in the folder of the notebook, so modules next to it can be imported.

- **A Python cell** (type `text/x-python`, badge *Py*; Add cell → **Python**): what it prints is shown, and so is the value of its last expression (as in Jupyter, unless the line ends with `;`), and every matplotlib figure it draws.
- **A Python JS Hybrid cell** (badge *HP*; Add cell → **Python JS Hybrid**): Python and JavaScript in one cell, written exactly like the R JS Hybrid: `# JavaScript ----` switches to JavaScript, `# Python ----` switches back (`#js` and `#py` offer the section lines). In the file it is a `text/x-python` cell whose first line is `#JSHR> Python and JavaScript in one cell (LOP)` and whose JavaScript lines start with `#JS> `, so that Python and the Notebook Kit see only comments.
- **Python in a JavaScript cell** (Add cell → **Python in JavaScript**): a `Py` template runs Python code, the method after it says what you want back. The code is coloured as Python, and a template written with indentation works.

```js
const cars = await Py`
  import pandas as pd
  pd.DataFrame({"x": range(1, 9), "y": [2, 3, 5, 4, 8, 9, 7, 12]})
`.csv();
const squares = await Py`[i * i for i in range(${n})]`.json();
```

A hole (dollar sign and braces) inserts a number, text, boolean, `null` (as `None`), a date, an array or a plain object of them as Python code, so a list of objects becomes a list of dicts.

**Sending data into Python:** `Py.set("name", value)` makes the variable `name` in the Python session from a JavaScript value, with the same rules as `R.set` (above): rows become a **list of dicts**, an object a `dict`, an array a `list`, a `Date` a `datetime` (UTC), `null` `None`. For a pandas DataFrame add the option: `Py.set("df", rows, {as: "dataframe"})`.

**What you can get back** is the same as for R, with `Py` instead of `R`: `Py.csv("df")`, `Py.tsv("df")`, `Py.json("name")`, `Py.get("name")`, `Py.text()`, `Py.image()`, `Py.images()`, `Py.show()`, and the same methods on a template (`.csv()` takes the value of the last expression, or of the last assignment, or a variable name). `csv`/`tsv` accept a pandas DataFrame or Series (a named index, as after `groupby`, becomes a column), a list of dicts, a dict of lists, a list of lists, a numpy array or a list of values. `json` also takes dicts, lists, numpy values and dates; `NaN`, `NaT` and `None` become `null`. Plots are written as SVG. Order, `${…}` holes, the Notebook Kit's own cells with `format` and `output`, and the limits are as described for [R](#r-optional); a Python error shows its last line (the error) first and the rest of the traceback below it.

**Safety.** As with R, Python runs with your rights, the server only accepts requests from its own page, and exported pages do not run Python.

---

## 9. The notebook file format

A notebook is a plain HTML file. Cells are `<script>` elements inside `<notebook>`:

```html
<!doctype html>
<notebook theme="air">
  <title>Hello, notebook</title>
  <script id="1" type="text/markdown">
    # Hello, notebook
  </script>
  <script id="2" type="module" pinned>
    const n = view(Inputs.range([1, 20], {label: "Bars", value: 8}));
  </script>
</notebook>
```

- `type` is the cell type; it defaults to `module`.
- `pinned` means the cell's code is open in the editor.
- `hidden` means the cell's output is hidden.
- `width` is a percentage between 1 and 99: the cell's share of a row, so that cells can sit side by side (`width="50"` twice is two half-width cells). No `width`, or 100, means a row of its own. Cells with a width are placed left to right in file order until their widths add up to 100; the next one starts a new row. See *Cells side by side* in section 2.
- Any other attribute on a cell is read and written back unchanged.
- A Markdown cell with a Text layout is saved as the Markdown inside a `<div class="lop-text" style="…">` (see [Cells and their gutter](#cells-and-their-gutter)); it is part of the cell's text, not an attribute.
- The `theme` of `<notebook>` is preserved.
- A literal `</script>` inside a cell's source is escaped when saving and restored when loading. Cell sources are indented by four spaces in the file and unindented on load.
- Notebook names are the file names without `.html`. They may not contain slashes or start with a dot.

## 10. Configuration

Everything is configured through environment variables, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | The port to listen on. |
| `HOST` | `127.0.0.1` | The address to bind. Keep it local; see the security note in [Quick start](#1-quick-start). |
| `NOTEBOOKS` | `./notebooks` | The folder with the notebook `.html` files. |
| `FILES` | `./files` | The folder for data files and local modules used by `FileAttachment` and `import`. |
| `TEMPLATES` | `./templates` | The folder with the Add cell menu catalogue. |
| `RSCRIPT` | `Rscript` | The R to use for R cells (only with the `--rlang` flag; see [R](#r-optional)). |

Two command-line flags: **`--rlang`** (`node server.js --rlang`) switches the R cells on (if R is installed), **`--python`** switches the Python cells on (after `npm run setup:python`). They can be combined.

```sh
NOTEBOOKS=~/analysis FILES=~/analysis/data PORT=4000 npm start
```

## 11. HTTP API

The page talks to the server through a small JSON API. You do not need it for normal use, but it is handy for scripts and tests.

| Request | Purpose |
|---|---|
| `GET /` | The editor page. |
| `GET /editor.js`, `/datatable.js`, `/dtcode.js` | The front-end modules. |
| `GET /api/notebooks` | A list of `{name, title}` for every notebook in the project folder and its subfolders. A name is the path without `.html`: `intro`, or `lectures/week1/intro` (write `/` as `%2F` in a URL). |
| `GET /api/tree` | The project folder as a flat list `{root, entries: [{path, kind}]}`; `kind` is `dir`, `notebook` (a `.html` file) or `file`. Names that start with a dot and `node_modules` are left out. |
| `POST /api/tree` | Change the tree. Body `{op: "mkdir", path}`, `{op: "rename", from, to}` (also moves; a notebook's deleted cells go with it) or `{op: "delete", path}` (a file, or an empty folder). Paths are relative to the project folder and use the `.html` file names. |
| `GET /api/notebooks/:name` | One notebook as `{title, theme, cells}`. |
| `PUT /api/notebooks/:name` | Write a notebook from `{title, cells}`. Creates it if it does not exist. The notebook's `theme` and other attributes (such as `readonly`) stay as they are in the file. |
| `DELETE /api/notebooks/:name` | Delete a notebook. |
| `POST /api/notebooks/:name/fork` | Copy a notebook as `<title> Fork` (file `<Title>_Fork.onb`); returns `{name, title}` of the copy. |
| `GET /api/notebooks/:name/trash` | The deleted cells of a notebook, newest first: `[{id, at, index, cell: {type, value, pinned, open, hidden, attrs}}]`. |
| `POST /api/notebooks/:name/trash` | Keep a deleted cell: body `{cell, index}`; returns `{id}`. |
| `DELETE /api/notebooks/:name/trash/:id` | Remove one entry (after it was restored, or forgotten). |
| `DELETE /api/notebooks/:name/trash` | Remove all entries of the notebook (the **Delete all** button). |
| `POST /api/trash/prune` | Remove deleted cells older than 30 days from every notebook's list (at most once every 6 hours; the page asks for it a few seconds after a notebook is shown). Returns `{removed, checked}`. |
| `POST /api/notebooks/:name/rename` | Rename a notebook's file. Body: `{"to": "new name"}`. Answers 409 if the name is taken. |
| `POST /api/r/run` | Run R code in the notebook's R session (only with `--rlang`, only from the server's own page). Body `{nb, code, raw?, want?, name?}`; answers `{ok, text, images, data?, out?, err}`: printed text, plots as SVG, and with `want` `csv`/`tsv`/`json` the variable `name` (default: the last value) serialised, with `raw` stdout as base64. |
| `POST /api/r/restart` | Stop the notebook's R session. Body `{nb}`; answers `{stopped}`. |
| `POST /api/py/run`, `POST /api/py/restart` | The same for the notebook's Python session (only with `--python`). |
| `POST /api/transpile` | Compile one cell with Notebook Kit's `transpile()`. The result is a generated ES module that the page then loads, so `import.meta` and relative URLs work inside cells. |
| `GET /api/files` | The `.csv`, `.tsv` and `.json` files that the Data table's source menu offers. |
| `POST /api/files` | Add a data file to the `files/` folder: body `{name, data}` with the file content as base64. With `dir` (a folder of the project, `"."` for the project folder itself) it goes there instead. Never overwrites (`x.csv` becomes `x-2.csv`); returns the stored name. |
| `GET /api/templates` | The catalogue of the Add cell menu. |
| `GET /api/export/:name` | The notebook as a stand-alone page (the preview). With `?download=1` the data files are embedded and the page is sent as a file. |
| `GET /files/<path>` | A data file or local module for `FileAttachment` and `import`. With `?nb=<notebook name>` the folder of that notebook is searched first. |

## 12. Using it in VS Code

The editor also exists as a VS Code extension (folder `vscode/`). It opens files that end in **`.onb.html`** or **`.onb`** in the same notebook editor, inside an editor tab; every other `.html` file opens as usual. There is no server: the page and the extension talk by messages, and the extension answers them with the same code (`core.js`) that `server.js` uses.

<img src="docs/screenshots/vscode_extension_light.png" alt="The LOP notebook editor inside VS Code, light theme" width="100%">

<img src="docs/screenshots/vscode_extension_dark.png" alt="The same notebook in VS Code with a dark theme" width="100%">

**Build and install**

```sh
npm install                 # once, in the project root
cd vscode && npm install    # once: the test tooling
npm run package             # builds vscode/lop-0.1.10.vsix
```

Then *Extensions → … → Install from VSIX…*. For development, open the `vscode/` folder in VS Code and press F5.

**Opening a notebook.** The extension is the default editor for `*.onb.html` and `*.onb` files: double-click one. *Reopen Editor With… → Text Editor* always shows the raw file. To be asked every time instead, set `"priority": "option"` in `vscode/package.json` and rebuild. Existing `.html` notebooks need `.onb` in their name (`hello.html` → `hello.onb.html`) to be offered the editor.

**How it differs from the browser version**

| | Browser (`npm start`) | VS Code |
|---|---|---|
| Opening, renaming, deleting, listing notebooks | ☰ Notebooks, the title field | VS Code's Explorer and tabs. The ☰ button is hidden and the title field is only a title. |
| Saving | Autosave to the file | Edits go into the VS Code document (dirty marker, **Cmd/Ctrl+S**, auto save, undo/redo, Source Control diff). Saving first collects what the page has not sent yet. |
| Fork | Copy next to the original, renamed with the title | Same copy, opened in a new tab. |
| Data table **Export** (CSV) | Browser download | A *Save As* dialog. |
| Page **Export** | Hidden button | Command **LOP: Export as HTML Page…** |
| Editing the file elsewhere | – | Changes from the text editor, undo/redo or git appear in the notebook after a moment. |
| R and Python cells | Flags `--rlang` and `--python` | Settings `lop.r.enabled` and `lop.python.enabled` (and `lop.r.path`, `lop.python.path`), plus the commands *Check R*, *Check Python environment* and *Set up Python environment*; see [vscode/README.md](vscode/README.md#r-and-python-cells-optional). |
| Data folder | `FILES` | Setting `lop.filesFolder` (default `files`, relative to the workspace folder); the notebook's own folder is searched too. |

**Commands:** *New LOP Notebook*, *Export as HTML Page…*, *Show Log* (errors from the page are written there), *Check R*, *Check Python environment*, *Set up Python environment*.

**Worth knowing.** The extension is switched off in untrusted workspaces, because cells are programs. The runtime, the editor, the page font (Poppins) and the standard library's packages (d3, Plot, Inputs, htl, lodash, Arquero, Arrow, topojson, KaTeX, Graphviz, Mermaid, Vega / Vega-Lite, SQLite, Leaflet, JSZip, ExcelJS) are bundled, so notebooks that use only these work offline. Still loaded from the CDN, so they need a connection: `npm:` / `jsr:` imports, your own `require("package")` calls for other packages, and DuckDB. A local module in `files/` is loaded as it is: an `npm:` import *inside* it is not rewritten. In the VS Code version the notebook keeps its light look in every colour theme.

**Tests.** `cd vscode && npm test` starts a real VS Code with a temporary profile and checks, among others: rendering (chart, input, `FileAttachment`, a local module, the Data table), CSV export, edits, saving, undo and redo, changes from outside, fork, *New Notebook* and *Export as HTML*. `node test/shots.mjs <folder>` writes screenshots of the window in a light and a dark theme.

## 13. Project layout

| File or folder | Purpose |
|---|---|
| `server.js` | The HTTP server: static routes, file and module serving; the API itself comes from `core.js`. |
| `session.js` | The language sessions of `--rlang` and `--python`: one process per notebook, requests one after the other, plots collected as SVG. Only the server uses it. |
| `rlang.js`, `pylang.js` | The driver scripts (and serialisers) of the R and the Python process. `pylang.js` also finds the Python environment `.venv-lop`. |
| `tools/setup-python.mjs` | `npm run setup:python`: makes `.venv-lop` and installs pandas, matplotlib and numpy into it. |
| `core.js` | What the page asks of "the other side", independent of how it is reached: the API routes, cell compilation, data files, templates, fork. Used by `server.js` and by the VS Code extension. |
| `tools/libs.mjs` | Downloads the page's libraries (runtime, d3, Plot, …) for offline use; the extension's build uses it. |
| `vscode/` | The VS Code extension ([Using it in VS Code](#12-using-it-in-vs-code)): `src/extension.js`, `build.mjs`, tests. Its `dist/` and `media/` folders are build output. |
| `index.html` | The entire user interface: cells, gutter, Add cell menu, runtime, search, saving. |
| `datatable.js` | The Data table: type detection, profile charts, selections, toolbar, derived columns and `DataTable()` and `Stats()`. |
| `dtcode.js` | Rewrites the options and first argument of a `DataTable(…)` call in a cell's source while preserving the rest of the code and its comments. |
| `editor.js` | Syntax highlighting and completion sources. Pure logic with no DOM, so it can be tested in Node. |
| `export.js`, `exportclient.js` | Build the stand-alone page for **Export**: `export.js` compiles the cells and writes the HTML, `exportclient.js` is the small runtime that is inlined into it. |
| `format.js` | Reads and writes the Notebook Kit HTML format. |
| `ojs.js` | Converts classic Observable JavaScript cells to the Notebook Kit syntax. |
| `imports.js` | Rewrites `import` declarations (`npm:`, `jsr:`, URLs, local modules). |
| `templates/` | The Add cell menu catalogue ([Customising the template catalogue](#7-customising-the-template-catalogue)). |
| `notebooks/` | Your notebooks. Created on first start. |
| `files/` | Your data files and local modules. Created on first start. |

## 14. Known limitations

- **Classic `viewof` and `mutable` cells** are not supported. Rewrite them as `const x = view(Inputs.…)` and `const x = Mutable(…)` in a JavaScript cell.
- **Importing from other Observable notebooks** (`import … from "@user/notebook"`) is not supported. Use an `npm:` import, or put a module into `files/`.
- **Not supported yet (Notebook Kit format):** **SQL cells** (`application/sql`, `application/sql+view`, `database`) and **data loader cells** of the `node` type (the `r` type works with `--rlang`, see [R](#r-optional), the `python` type with `--python`, see [Python](#python-optional)). They are read and written back unchanged, but LOP runs them as JavaScript, so they fail or do nothing. There is no *Convert to SQL* either, and the *SQL query* template only provides sample data. Google and Microsoft cloud-file pickers are not available.
- **TypeScript cells** only have their types removed: there is no type checking, and `enum`, `namespace` and constructor parameter properties are not supported (see [TypeScript cells](#typescript-cells)).
- **`readonly` notebooks** only have their editing controls hidden: keyboard shortcuts that change the notebook still work, and the server does not refuse changes from other tools (see [Readonly notebooks](#readonly-notebooks)).
- **Data table:** resizing a chart selection after it has been made, and the ⋮ column menu of the original, are not implemented.
- **Export:** local modules (`import … from "./helpers.js"`) are not embedded in an exported page; use `npm:` imports in notebooks you want to export. Data files are only embedded when `FileAttachment` is called with a literal file name. A cell that reads a table by its `name` may show a short "is not defined" message while the table is still loading. Legacy `application/x-datatable` cells are left out of an export.
- **Undo in the browser version** exists only for deleting a cell (the Undo message, Cmd/Ctrl+Z, and the Deleted cells list); there is no undo or redo for other cell operations such as moving, merging or resizing. The browser's own undo works inside a code editor. (In VS Code, undo and redo work on the whole file, because every change is an edit of the document.)
- **Side-by-side cells:** the notebook's `width` (used by charts that fill the page) is the width of the whole notebook, not of the cell, so give a chart in a narrow cell an explicit width. A cell leaves a row only by moving it up or down; there is no separate "split out of the row" button. The merge button builds rows of at most six cells, and dragging keeps each cell at least 10% wide; a file edited by hand can hold more or less. Rows whose widths do not add up to 100 are left as they are when a notebook is opened, and all rows are tidied (scaled to 100) the first time any cell is moved, merged or deleted.
- **Cells run in your browser** with the same reach as any page you open. Run only notebooks you trust.

## License

Copyright (c) 2026 pr-ju. LOP is free for noncommercial use, including education, research and personal use, under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- If you pass it on, or publish a changed version or a work based on it, keep the [LICENSE](LICENSE) and [NOTICE](NOTICE) and make clear that it comes from this project: [LOP, github.com/pr-ju/lop](https://github.com/pr-ju/lop).
- Commercial use needs the author's agreement: pr-ju@gmx-topmail.de.
- Bundled libraries keep their own licences: see [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).
- LOP is unofficial and not affiliated with Observable, Inc.
