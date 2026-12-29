<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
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
> - **Data loader cells** of the `node` type. The `r` and `python` types run when you switch on R or Python (see [Data Integration with R and Python](#8-data-integration-with-r-and-python)).
>
> LOP runs these cells as JavaScript, so they fail with an error or do nothing. Because they stay unchanged in the file, you can still open such a notebook in LOP, edit it elsewhere and open it again.
>
> The `readonly` attribute of the `<notebook>` element is **only partly supported**. The browser version hides the controls that change a notebook, but keyboard shortcuts still work, and nothing stops another tool from changing the file. See [Readonly notebooks](#readonly-notebooks) and [Known limitations](#15-known-limitations).


<img src="docs/screenshots/overview.png" alt="A notebook in LOP: an input, two charts side by side and a Data table" width="100%">

### Designed for exploration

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

### Visual overviews of all charts and templates

LOP comes with a large catalogue of ready-to-run examples, so you can start from working code instead of a blank cell and a search through the documentation. The catalogue covers charts, maps and network diagrams, D3 graphics, tables and basic statistics, inputs, text elements, sample datasets, data files, imports and utilities. Each example is self-contained, editable and written for learning, so it serves as a starting point for real work rather than as a static example.

You can browse the catalogue in two ways, and both show an icon for every example. The **Add cell menu** opens from the **+** between two cells. It is a compact list with a filter field, and it inserts the example at that spot. The **Chart Collection** gives you the full picture. It shows all examples at once in a wide panel across the window, sorted **by topic** in several columns: *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and more, next to the tables, inputs and data tools. That way you see at a glance which charts exist for which kind of data, and a click on an example inserts it. Both the menu sections and the topics are defined in `templates/menu.json`, where you can change them. See [The Add cell menu](#4-the-add-cell-menu) and [The Chart Collection](#the-chart-collection).

<img src="docs/screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

### Data Table

A large part of analytical work happens before the final chart exists. For this phase LOP has a new **Data table**, inspired by the Data Table of classic Observable. It combines:

- filtering and sorting,
- profiling with summary charts for every column,
- derived columns,
- inspection of the data,
- reactive output that other cells can use.

The table keeps no hidden state. Its settings are written back into the cell's code, so the notebook itself remains a complete and readable record of the analysis.

The **Basic statistics** cell (`Stats(data, options)`, Add cell → Tables) complements the table. For the numeric columns it shows count, missing values, mean, standard deviation, median and quartiles, either for all the data or per group. See [Statistics](#statistics-statsdata-options).

### Lop Charts

**Lop** extends [Observable Plot](https://observablehq.com/plot/) with chart types that are essential for teaching and visual analytics: the scatterplot matrix (`Lop.splom`), parallel coordinates (`Lop.paracoords`), the star plot (`Lop.star`), the line chart (`Lop.line`), parallel sets (`Lop.parasets`), the mosaic plot (`Lop.mosaic`), the UpSet plot (`Lop.upset`) and the burger chart (`Lop.burger`) and the linear diagram (`Lop.linear`). Each one is not a separate drawing but a **mark**, like `Plot.dot` or `Plot.line`, that goes into the `marks` of an ordinary `Plot.plot`. As a result, the colour scale and legend, tooltips, the `fill` and `stroke` channels, titles and the other plot options work as in any Plot chart, and a Lop chart fits into the same notebook, theme and layout as the rest.

```js
Plot.plot({color: {legend: true}, marks: [Lop.paracoords(penguins, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]})
```

Each mark brings the plot settings it needs, such as hidden axes or the size of a matrix (`Lop.plot` is `Plot.plot` with these settings). You can reorder the attributes by dragging their names. Add cell → *More examples* has a ready-to-run entry for each chart, marked *(Lop)*. The code is in `lop-marks.js`, and `createLop(Plot, d3)` passes it the libraries of the notebook.

[Lop Charts](#5-lop-charts) describes all nine charts, their options and the two ways to give the sets of the set charts. The Lop charts are also the basis for linked charts: if you pass a Coordinator to a Lop mark instead of the data, the chart takes part in a shared selection.

### Linked Charts and Coordinated Interactions

Charts and the Data table of one dataset can work together through a **Coordinator**, which holds their shared state. You can brush rows in parallel coordinates or a scatterplot matrix, click a ribbon or category in parallel sets, or click a row in the table. The selection then shows in every chart and in the summary charts of the table. The row under the pointer is highlighted everywhere, and the charts can be coloured by a column. Plain `Plot.plot` charts can join in through two helpers, `Lop.highlight` and `Lop.brush`. The options of the Coordinator decide how selections combine (AND, OR, or the latest wins) and which interactions are on. See [Linked Charts and Coordinated Interactions](#linked-charts-and-coordinated-interactions-the-coordinator).

<img src="docs/screenshots/linked-charts-options.png" alt="Parallel coordinates, a scatterplot matrix and a Data table sharing one selection made with a Coordinator, whose code cell with its colour and other static options is shown: a brush on an axis selects rows in all of them" width="100%">

### Stage and Edit Stage

The **Stage** shows the output of one cell in a big frame over the page, where charts use the full width and tall ones scroll. To open it, press **Space** while the mouse is over a cell. The output on the Stage is the real one, not a picture, so charts, tables and inputs stay interactive. If you brush a Lop chart on the Stage, for example, the other charts and the Data table follow.

When you open the code with **‹›**, the Stage becomes the **Edit Stage**. The cell's code, and its console if you like, appear below the output, and every run (▶ or Shift+Enter) updates the output above. Because you are editing the cell's own code, your changes stay in the cell when you close the Edit Stage. While the code is open, only the **✕** closes it. The toolbar of the frame also offers the cell type and, for Markdown cells, the text layout. See [Cells and their gutter](#cells-and-their-gutter).

<img src="docs/screenshots/quick-look-code.png" alt="The Edit Stage: a chart with the code area and the console open below it" width="100%">

### Data Integration with R and Python

Optional R and Python cells run next to your JavaScript cells, in one session per notebook and language. That way, R or pandas can prepare and model the data, while Plot, the Data table and the Lop charts show it. JavaScript connects the languages. One call brings a result (a table, a value or a plot) into JavaScript, for example `await R.csv("cars")` or `await Py.json("x")`, and `R.set` and `Py.set` send JavaScript data back. You can write plain R or Python cells, hybrid cells that mix the language with JavaScript, or `R` and `Py` templates inside JavaScript cells. The printed output is coloured, with p-values green or red by significance, which makes statistics output easy to read. A result can also be shown as a real table with `R.table` or `Py.table`, for example the coefficients of a linear model. Both languages are off by default. You switch them on when you start the server (`npm run start:all`) or in the settings of the VS Code extension. See [Data Integration with R and Python](#8-data-integration-with-r-and-python).

### Course Material

If you teach with LOP, you can put the material of a course into a `courses/` folder: a content file lists the lectures, and a **Course** button gives your students one panel with the slides, videos, exercises, readings and notebooks of every lecture. The button appears only if the folder holds a course. See [Course Material](#9-course-material).

### VS Code extension

The project also contains a VS Code extension, so you can edit Notebook Kit files in VS Code as well (see [Using it in VS Code](#13-using-it-in-vs-code)). It is not yet on the VS Code Marketplace, but you can install it from source. It deliberately does not use VS Code's own notebook API, so that it can offer the features described above.

### Status and feedback

The source code of LOP is public, and LOP is free for noncommercial use (see [License](#license)). It is a side project, mainly for teaching information visualization, and it is still at an early stage of development. Feedback and bug reports are welcome as GitHub issues, although replies may take a while. If you would like to contribute or discuss future features, please contact the author via GitHub.


## Contents

1. [Quick start](#1-quick-start)
2. [A tour of the editor](#2-a-tour-of-the-editor)
3. [How cells work](#3-how-cells-work)
4. [The Add cell menu](#4-the-add-cell-menu)
5. [Lop Charts](#5-lop-charts)
6. [The Data table](#6-the-data-table)
7. [Customising the template catalogue](#7-customising-the-template-catalogue)
8. [Data Integration with R and Python](#8-data-integration-with-r-and-python)
9. [Course Material](#9-course-material)
10. [The notebook file format](#10-the-notebook-file-format)
11. [Configuration](#11-configuration)
12. [HTTP API](#12-http-api)
13. [Using it in VS Code](#13-using-it-in-vs-code)
14. [Project layout](#14-project-layout)
15. [Known limitations](#15-known-limitations)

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

**What happens on the first start.** The server creates the folders `notebooks/` and `files/` next to `server.js` if they do not exist yet. The repository ships a few example notebooks in `notebooks/`. Start with `hello.onb.html` ("Hello LOP"), a short tour of the editor. The others are:

- `penguin-explorer.onb.html`: a Data table, a scatterplot, a histogram with a slider for the bins, and a scatterplot matrix of the built-in `penguins` data.
- `coordinator-demo.onb.html`: several charts and a Data table that share one selection (see [Linked Charts](#linked-charts-and-coordinated-interactions-the-coordinator)).
- `R_in_LOP.onb.html` and `Python_in_LOP.onb.html`: the ways to use R and Python in a notebook. They need R or the Python environment, and the server flag `--rlang` or `--python`; see [R](#r-optional) and [Python](#python-optional).
- `LaTeX_in_LOP.onb.html`: a short report with captions, labels and references, ready for the [LaTeX export](#latex-export).

If the notebooks folder contains no notebook at all, for example because you pointed `NOTEBOOKS` at a new folder, the server writes a small `hello.html` into it. Its slider sets the number of bars in a chart in the next cell, and moving it shows the core idea of a reactive notebook: only the cells that depend on the slider run again. The notebook also has a LaTeX formula and a button that counts clicks in a `Mutable`.

> **A word on security.** A notebook cell is arbitrary JavaScript, and the server can read and write files in its folders. For that reason it only listens on `127.0.0.1`. Do not change `HOST` to expose it to a network, and only open notebooks you trust.

## 2. A tour of the editor

### The header

| Control | What it does |
|---|---|
| **Notebooks** (book icon) | Opens a list of the notebooks in the notebooks folder. Click one to open it. The **+** in the head of the list, which stays in view while the list scrolls, makes a new notebook: it asks for a title and names the file after it (`Rose Charts` becomes `Rose_Charts.onb.html`). Hover a row and click its **✕** to delete that notebook: the first click turns the button into a red **Delete?** (it disarms after three seconds or when the pointer leaves the row), the second click removes the file. The deletion is permanent. If you delete the notebook you are in, the editor switches to another one, or creates an empty `Untitled.onb.html` notebook if none is left. |
| **Add Example Chart** | Opens the chart and example chooser (the same menu as the **+ Example Chart** button in the bars between cells) and inserts the chosen cell after the cell you last clicked or typed in, or at the end of the notebook if you have not touched a cell yet. |
| **Chart Collection** (board icon) | Opens a wide menu with several columns that sorts the examples by topic: *Add Data*, *Sample Data*, *Tables*, *Basic Graphics*, *UI Elements*, *Text Elements*, *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and *Misc*. An example can appear under several topics. Click a topic's heading to close or open it (the header has **Expand all** and **Collapse all**; *Text Elements* starts closed, what you open or close is remembered, and while you filter, every topic with a match is open). Click an example, or press **Enter** after filtering, to insert it where **Add Example Chart** would; **Esc** closes the menu. The topics are the `lecture` list in `templates/menu.json`. |
| **Add Data File** | Choose one or more files (CSV, TSV, JSON, Excel, XML, images, …). They are copied into the `files/` folder (an existing file is never overwritten: `x.csv` becomes `x-2.csv`). CSV, TSV and JSON files appear as a **Data table** cell; Excel (`.xlsx`), XML and image files as a code cell that reads them; other files only get a message with the `FileAttachment("name")` line to use. The cell goes after the cell you last clicked in, or at the end. The **+ Data File** button in the bars between cells does the same at that place. |
| **Fork** (copy icon) | Makes a copy of the notebook and opens it, with the cursor in the title field so you can rename it right away. The copy's title is the old title plus ` Fork` (`Pre Post Lecture Fork`; `Fork 2`, `Fork 3`, … if that already exists). Its file name follows the rules of the title field (next row) and is a `.onb` notebook: `Pre_Post_Lecture_Fork.onb.html`. The copy is a plain file copy, so nothing else is shared with the original. |
| **Search** | Searches the *source code* of every cell (case-insensitive). See below. |
| **Title field** (centred) | The title of the notebook. It is stored as typed in the file's `<title>` and shown in the browser tab; spaces and most characters are fine. These are not accepted: `/ \ : * ? " < > | # %` and the dot `.` (the `.onb.html` ending is added to the file name automatically). A refused character never enters the title; it flashes in red in the field, where it was typed, and a small bubble below names it (for example “/” is not allowed in a title). The same applies to pasted text. When you finish editing (leave the field or press Enter), the notebook's **file is renamed** to match. The file name is made from the title: spaces and any character other than letters, digits, `_` and `-` become `_` (repeated `_` collapse, and `_` and `-` at the start and end are dropped), so `Penguin study (v2)` becomes `Penguin_study_v2.onb.html`. Every notebook gets the `.onb.html` ending, whether it is new, forked or renamed; an older notebook without it gets it at its next rename. The name is at most 100 characters. If a notebook with that name already exists, the file keeps its name and a message says so. |
| **Status** | A small ring with a symbol inside: a check mark when saved, a turning arc while a save is pending (`Saving…`), a red exclamation mark if something failed. Edits are saved automatically a moment after you stop typing. In VS Code the status is not shown, because VS Code's own editor shows what is saved. |
| **Export** | Exports the notebook file or a standalone HTML page (with a preview), or prints the notebook and saves it as PDF. See [Exporting and previewing](#exporting-and-previewing) and [Printing and saving as PDF](#printing-and-saving-as-pdf). |
| **Run all** (fast-forward icon) | Runs every cell. In a notebook that uses R or Python, the **▾** beside it offers *Restart R and run all* (and the same for Python), which stops the session first, so that no old variables are left. |
| **Code** (`<>` icon) | Opens the code of every cell. If any cell is open, it closes them all instead. |
| **View** (sliders icon) | A small panel with the settings of the page, remembered in this browser: **Theme** (Light, the default; Dark; Auto, which follows the system; in VS Code the page always follows the VS Code theme), **Style** (a dropdown: **Basic**, the default; **Soft cards**; **Paper**; **Graphite**; each in a light and a dark version, see [Light and dark](#light-and-dark); not in VS Code), **Cell Marker** (**Always**: the grey line at the left of every closed cell; **On hover**: no line until the pointer is over the cell; a blue line for open code stays in both), **Toolbar** (**Auto**: labels while they fit, icons when the window is narrow; **Icons + text**; **Icons**), and **Text size** (**A−** and **A+** change the base size of the text in Markdown cells in steps of 1 px, between 10 and 32 px; the headings, lists and code in them follow in proportion; the middle button shows the size and resets it to 16 px). At the bottom, **Help** has a link to the documentation site ([pr-ju.github.io/lop](https://pr-ju.github.io/lop/)), which opens in a new tab. Esc or a click outside closes it. |
| **Outline** | Slides a panel in from the right edge that lists **every cell** of the notebook in order. The panel lies *over* the notebook, so the cells underneath keep their width. Headings (Markdown `#` headings and HTML `<h1>`–`<h6>`) are shown as text, indented by level. Every other cell is shown under the heading it belongs to, with a badge naming its kind, and a one-line preview (a leading `//` comment if there is one, otherwise the first line). Every entry starts with the number of its cell. Badges: `MD`, `HTML`, `TeX`, `DOT`, `OJS` (classic Observable JavaScript cells), `JS` (plain code), `Chart` (uses Plot, D3, SVG, canvas, Mermaid), `Table` (`DataTable`, `Stats`), `Input` (`view(...)` and `Inputs.…`), `Data` (`FileAttachment`, `fetch`, `d3.csv`, …) and `Import`. Click an entry to scroll to it; the entry you are reading is marked, and the list updates while you type. Close it with **✕** or by clicking **Outline** again. |

At the end of every notebook, below a thin line, is the **Deleted cells** button. (The rabbit with "LOP - Local Observable Plot" at the right end of that line is decoration and not part of the notebook file.)

**Deleted cells** unfolds a list of every cell you deleted from this notebook, newest first, with the time of the deletion, the old position and the code. **Restore** puts a cell back at its old position (or at the end, if the notebook has become shorter) and runs it. The small **✕** removes an entry for good, and **Delete all** at the top right empties the list; like deleting a cell, it needs two clicks. The button, the ✕ in the list's title or Esc closes the list again.

The list is kept in a file, `notebooks/.trash/<notebook>.json` (the last 200 cells), so it survives reloads, and when you rename the notebook, the list moves with it. Entries older than **30 days** are removed: a few seconds after a notebook is shown, the page asks the server to check, and the server does this at most once every 6 hours. In the VS Code version the list is kept in the workspace's `.vscode/lop/trash/` instead.

<img src="docs/screenshots/deleted-cells.png" alt="The list of deleted cells with Restore buttons" width="640">

**Search.** When you type into the search field, every cell whose code contains the text gets an **orange left border** while its code is closed, and the number of matching cells is shown beside the field. Open a matching cell (its border turns blue as usual) and the matched words are highlighted in orange inside the code. Searching never opens or closes a cell for you and never changes what is saved. Press **Esc** in the field, or empty it, to clear everything.

<img src="docs/screenshots/search.png" alt="Searching for “bins”: matching cells get an orange border, the matches in an open cell are highlighted" width="100%">

#### Header controls in action

**Outline.** The panel slides in from the right and lists every cell with its kind and a one-line preview. Click an entry to jump to that cell:

<img src="docs/screenshots/outline.png" alt="The Outline panel lists every cell of the notebook" width="560">

**View.** The sliders button opens the settings of the page: Theme, Style, Cell Marker, Toolbar and Text size, and a link to the documentation site.

<img src="docs/screenshots/view-panel.png" alt="The View panel: theme, cell marker, toolbar and text size" width="320">

### Cells and their gutter

A cell's code is **open** or **closed**. A closed cell shows only its output, or the first line of its code in grey if it has no output yet. An open cell also shows its code and has a blue left border. Whether a cell is open is saved in the file as the `pinned` attribute, so a notebook reopens as you left it.

When the mouse is over a cell, a column of small buttons appears in its left margin. The buttons right next to the cell are for everyday use. Two of them open a **second level** further left: **⋯** opens the *cell tools*, and the four-way arrow below it opens the *layout tools*. Both levels use the same space, so only one is open at a time: clicking the button of the other level switches to it, and clicking the same button again closes it.

<img src="docs/screenshots/cell-gutter.png" alt="The gutter of a cell with the cell tools open (left) and with the layout tools open (right)" width="100%">

| Button | Where | Action |
|---|---|---|
| ▶ | next to the cell | Run this cell. While the cell runs, the button turns into a spinner and stays visible even when the mouse is elsewhere. |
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

**Stage and Edit Stage.** The **Stage** shows the output of one cell large, in a frame over the page that takes about 95% of its width and height. To open it, press **Space** while the mouse is over the cell (and you are not typing in a field), press **Alt+Space** while you edit the cell's code, or click the Stage button in the cell tools. Charts always use the full width of the frame; a tall chart scrolls instead of shrinking, and so do tables and other HTML. The frame shows a *copy* of the output, so inputs and other controls in it do not work, and a tooltip that was showing is left out. A cell without output does not open the Stage. **Esc**, **Space**, a click outside the frame or the ✕ closes it.

<img src="docs/screenshots/quick-look-code.png" alt="The Edit Stage with the code area and the console open below the chart" width="100%">

The title bar of the frame says **Stage**, or **Edit Stage** while the code area is open, followed by the cell number. To the left of the title is a small toolbar with the same kind of buttons as the cell gutter:

| Button | What it does |
|---|---|
| **▶** Run | Runs the cell. The output in the frame follows every run. |
| **‹›** Code | Opens the cell's code in an editor **below** the output, so you can change the cell and see the result without leaving the frame. This is the **Edit Stage** (the programming mode): while the code is open, a click outside the frame, **Esc** and **Space** no longer close the Stage (Space and Esc belong to the editor), and only the **✕** on the right does. **Shift+Enter** runs the cell and stays in the frame. It is the cell's own editor (highlighting, completion, saving), moved into the frame: when you close the Edit Stage it goes back into the cell with everything you typed. |
| **Console** | Shows the cell's console (see *Console of a cell* below) below the output (and under the code). It is only there for JavaScript and TypeScript cells. Turning it on runs the cell again. |
| **Type** (`JS`, `MD`, …) | The cell type menu, as in the gutter. The toolbar follows the new type. Not shown for Data tables. |
| **Text layout** | For Markdown cells only: the width and columns menu (see *Text layout* below); the text in the frame changes while you drag the slider. |


**Console of a cell.** `console.log` and its relatives normally write only to the browser's developer tools, which a notebook user rarely has open (and in VS Code they are hidden). To see the messages in the notebook, turn on the console button of a cell: a **Console** strip appears under its output, and the cell runs again with a `console` of its own. The strip shows what *this* cell logs, one row per call: `log`, `info`, `debug` (grey), `warn` (yellow) and `error` (red), objects and arrays as expandable trees, `%s %d %f` placeholders, `count`, `time` / `timeEnd`, `group` / `groupEnd` (indented), `assert`, `table` (as a tree) and `clear`. An error of the cell is added as a line as well. The messages are still sent to the browser's console too. Each run starts with an empty strip, and **Clear** empties it by hand. Turning the button off removes the strip; the cell is not run again. Whether the console is on is not saved in the file. Cells that use `import.meta` cannot get their own console; their messages reach the browser's console only (the strip says so).

<img src="docs/screenshots/cell-console.png" alt="A cell with the console turned on: the Console strip with three messages sits under the chart, the console button is highlighted in the cell tools of the gutter" width="100%">

**Undo a deletion.** When you delete a cell, a message "Cell N deleted · **Undo**" appears at the bottom left for 12 seconds. Its **Undo** button puts the cell back at its old position, and so does **Cmd/Ctrl+Z** when the cursor is not in a text field. Pressing it again restores the cell deleted before that, up to 50 cells. Both only know the cells deleted since the page was opened; older deletions are in **Deleted cells** at the end of the notebook (see above), which also survives reloads. In the VS Code version the editor's own **Edit ▸ Undo** (Cmd+Z) brings a deleted cell back as well, because deleting a cell is an ordinary edit of the file.

**Cell numbers.** The number beside a cell is its id, saved in the file as `<script id="…">`. A cell keeps its number for good, and a new cell gets the next free one, so the numbers don't have to be in order. The order of the cells is their order in the `.onb.html` file.

**Cells side by side.** Cells can share a row. For that, a cell gets a **width**, a percentage that is saved as the `width` attribute (`<script id="2" type="module" width="50">`). Cells with a width are placed next to each other, from left to right, until their widths add up to 100; a cell that does not fit starts the next row. A cell without a width, or with 100, has a row of its own. You rarely set a width by hand, because the layout tools do it for you:

<img src="docs/screenshots/side-by-side.png" alt="Three cells side by side (34 / 33 / 33), with the layout tools of the middle cell open in the gap" width="100%">

- **Merge:** the merge buttons of the layout tools move the cell into the row above (or, with the other button, into the row below), and all cells of that row get the same width: two cells 50 / 50, three 34 / 33 / 33, then 25 each, up to six per row. If the cell was in the middle of its own row it jumps to the end of the row above; the cells it leaves share its width.
- **Resize:** hover a cell's left border where it touches the cell before it: the pointer becomes ↔. Drag it to move the line between the two cells; their total stays the same (minimum 10% each). A click on that border without dragging still shows or hides the code.
- **Space between cells:** every cell keeps a strip of 90 px at its left for its buttons, so in a row the buttons of the second cell appear in the gap between the two cells. Because every cell has this strip, cells of equal width also have equal room for their content.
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

### Light and dark

<img src="docs/screenshots/overview-dark.png" alt="The same notebook in the dark theme" width="100%">

The editor has a light and a dark theme, which you choose under **View → Theme**: *Light* (the default), *Dark*, or *Auto*. *Auto* follows the system setting (`prefers-color-scheme`) and switches live when the system does. In **VS Code** the page always follows the VS Code theme: it takes the editor's own background and text colours, so it matches any theme (dark, light, high contrast) and changes when you switch themes.

The **Style** under **View → Style** sets the look of the buttons, toolbars and cells; the theme then picks its light or dark version:

- **Basic** (the default): white, with grey outlined buttons.
- **Soft cards**: every cell is a white card on a light grey page; the buttons have no borders, and Add Example Chart is solid blue.
- **Paper**: a warm off-white page, the title in an italic serif, thin rules between the cells and a terracotta accent.
- **Graphite**: cool greys, buttons and cells with thin outlines, and blue as the only accent.

The style is remembered in this browser. In VS Code the editor always uses Basic, in the colours of the VS Code theme.

- Charts drawn with Plot, the inspector's object output, Inputs, KaTeX and the Data table all follow the theme. Plot's default marks use the text colour (light on dark); give a mark an explicit `fill` to choose its own.
- Libraries that draw their own white background (Vega-Lite, Mermaid, Graphviz) keep it.
- **For developers:** every colour in `index.html`'s stylesheet and in the Data table's stylesheet is written `var(--c-rrggbb, #rrggbb)`: the light value is the fallback, and `:root.dark` redefines each `--c-…` with a dark value. A new colour written plainly (`#abc`) stays the same in dark mode; write it as `var(--c-aabbcc, #abc)` and add a dark value to the `:root.dark` block to make it follow the theme. In VS Code (`:root.vst`) the greys are mixed from `--vscode-editor-background` and `--vscode-editor-foreground`. The exported HTML pages stay light.

### Adding cells

Between any two cells, and above the first and below the last, there is a thin bar with buttons for adding a cell at that place. **+** opens the [Add cell menu](#4-the-add-cell-menu) with every kind of cell, and **+ Example Chart** opens the same menu at the charts. **+ Data Table** inserts a Data table, and **+ Data File** adds a data file like the header's **Add Data File**. **+ Code**, **+ Markdown** and **+ HTML** insert an empty cell of that type.

### Keyboard shortcuts

The shortcuts follow [Observable's](https://observablehq.github.io/documentation/misc/keyboard-shortcuts). Keys for features that only LOP has are marked *LOP*. **Mod** is Cmd on a Mac and Ctrl elsewhere. Browsers keep some keys for themselves (for example Cmd-1 / 2 / 3 switch browser tabs in Chrome); inside VS Code the editor may do the same.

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

The **Export** menu in the header hands the notebook on: as it is, to work on in LOP, or as a page or PDF for readers, or as LaTeX for a paper. It has four entries:

- **Notebook file** downloads the notebook itself, `<notebook name>.onb.html`. It holds the cells, not the data files they read.
- **Standalone HTML page** downloads a page for readers as `<notebook name>.html`. This file is self-contained, with the data files in it: you can send it to someone, put it on a web server, or open it from disk. The **preview** link on the same line opens the page in a new tab, so you can check it first.
- **Print / Save as PDF…** opens the page laid out on paper; see [Printing and saving as PDF](#printing-and-saving-as-pdf).
- **LaTeX** downloads the notebook as a `.zip` for a LaTeX project; see [LaTeX export](#latex-export).

The notebook is saved first, so the page always shows the current state. What the page contains:

- **Only results and controls.** Every visualization, table, Markdown/HTML/TeX block and input (sliders, selects, buttons, …) is there, and the inputs still drive the cells that depend on them. Cells that produce *no output*, such as helper code and plain definitions like `const x = 42`, are hidden completely.
- **No editor chrome.** There is no header, no gutter with buttons, no **+** bars, no code, and no coloured line at the left of the cells. Cells whose output you hid with the eye button stay hidden. Errors are shown, so a broken cell is not silently dropped.
- **Data tables** can still be filtered, sorted, searched and sliced, their columns can be chosen, and the **Export** button downloads the current table as CSV, so readers can take the data with them. The controls that edit code (name field, data source, **+** and **Save**) are removed.
- **Data files.** A downloaded file *embeds* every data file that a cell reads with `FileAttachment("…")` (when the name is a literal string), so it works without the server. The preview reads the files from the running server instead, so it opens faster.

The page loads the Observable runtime, the standard library and any `npm:` imports from the CDN when it is opened, so the viewer needs an internet connection. Everything else is in the file.

### Printing and saving as PDF

**Export ▸ Print / Save as PDF…** opens a print preview in a new tab. The notebook runs there once, and its pages are laid out as they will be printed, with the options in a panel on the left. **Print…** opens the browser's print dialog; choose *Save as PDF* as the printer to get a PDF file. The browser's own margins and headers don't apply, because the page sets them itself.

What goes on paper is what you see in the editor:

- **Results only, without controls.** Toolbars, buttons and inputs such as sliders are left out; the charts show the state they are in. Cells that print nothing are dropped.
- **Code** is printed only for the cells whose code area is open in the editor (this can be changed, see below).
- **R and Python cells** don't run in the preview, just as in the exported page, so their results are missing.
- **Data tables** print the rows that are visible in their scroll area, with the current filters, sorting and selection. `Inputs.table` and HTML tables print as they are.
- **Page breaks** don't cut a chart, a formula, a short table, cells that sit side by side, or a chart from its code. A short text before a chart moves to the next page with the chart.

The options in the panel:

| Option | Choices |
|---|---|
| **Cells side by side** | Keep them side by side, or stack them one below the other. |
| **Chart size** | *Fit the page* draws the notebook for the width of the paper; charts with a fixed size keep it, and one that is taller than a page is shrunk to fit. *Paper width* scales every chart to the full width of its cell, also small ones (a row of its own is the full text width). *As on screen* draws the notebook as wide as in the editor and scales it down, so it keeps its look but gets smaller text. |
| **Paper** | A4 or Letter. |
| **Orientation** | Portrait or landscape. |
| **Code** | *As on screen* (the open code areas), *None*, or *All cells* (all code cells, not the Markdown source). |
| **Charts with their text** | *Keep together* moves a short text to the page of the chart that follows it; *Fill pages* lets the break fall in between. |
| **Title and page numbers** | The notebook title at the bottom left and *page / pages* at the bottom right of every page, or nothing. |

The choices are remembered per notebook in the browser. The preview loads its page layout library ([Paged.js](https://pagedjs.org)) from the CDN, so it needs an internet connection.

### Captions and references

A chart, a table or a formula gets a caption and a label from comment lines in its cell:

```js
//| label: penguins
//| caption: Body mass against **flipper** length.
Plot.dot(penguins, {x: "flipper_length_mm", y: "body_mass_g"}).plot()
```

R and Python cells use `#|`, and TeX cells use `%| label: growth`. In a hybrid cell, the lines go into the JavaScript part, next to `R.table` or `Py.table`. An indented line `//|   …` continues the caption.

A table or an image in a Markdown or HTML cell takes the same two keys, in comments directly above it:

```markdown
<!--| label: sizes -->
<!--| caption: Body sizes by species. -->
| Species | Mass |
|---------|-----:|
| Adelie  | 3701 |
```

- The caption appears below the output, numbered in the order of the cells: *Figure 1: Body mass against flipper length.* Figures, tables and equations are counted separately.
- Without a caption comment, the title of a plot serves as the caption.
- **`@penguins`** in a Markdown cell or in a caption becomes *Figure 1*. Type `@` to choose from the labels of the notebook. Labels consist of lowercase letters, digits and hyphens. An unknown label stays as it is written, and so do code and email addresses.
- One cell has one caption. A cell that shows a chart and a table gives the caption to the chart.

### LaTeX export

**Export ▸ LaTeX** makes a `.zip` from the notebook as it is open, so nothing runs again and the results of R and Python are included.

| File | Content |
|---|---|
| `main.tex` | The text of the Markdown and HTML cells, the formulas, and the figures and tables with their captions. `@label` becomes `\ref`. |
| `figures/` | One vector PDF per chart. A chart with letters that the PDF's standard font doesn't have, such as Greek ones, becomes a PNG. |
| `tables/` | One `booktabs` table per file. |

A file is named after its label, or else after the id of its cell, such as `cell-12.pdf`. The id is the number beside the cell. A cell keeps it when cells are moved, added or deleted, so both kinds of name stay the same. Upload the folder to Overleaf or compile it with your own LaTeX. When you export again after you have edited `main.tex`, copy only `figures/` and `tables/`.

Inputs are left out, and code is included only where its area is open. A Data table gives the rows that are visible. The export loads its PDF libraries from the CDN, so it needs an internet connection. In VS Code, the `.zip` goes through a save dialog.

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
| `text/x-python` | Py | A Python cell (the Notebook Kit's own type); with the `#JSHR>` first line a Python JS Hybrid (badge HP). Only with `node server.js --python`; see [Python](#python-optional). |
| `application/vnd.observable.javascript` | OJS | Classic Observable JavaScript, such as `name = expression`. See [Known limitations](#15-known-limitations). |
| `application/x-datatable` | DT | The legacy stand-alone Data table cell. It is kept only so that older notebooks still open. New tables are made with `DataTable(…)` in a JS cell. |

Markdown and HTML cells render when you leave them. Use the cell's ‹› button to show their source again.

### JavaScript cells

A JavaScript cell is the body of an ES module. The rules that matter in day-to-day use:

- **Variables are shared and reactive.** Top-level `const`, `let`, `function` and `class` declarations become *notebook variables*. Other cells can use them, in any order. When a variable changes, every cell that uses it runs again automatically.
- **Showing results.** A cell that consists of a single expression, such as `1 + 1` or `Plot.plot({…})`, shows its value. In a cell with statements, call `display(value)` for everything you want to show, because the value of the last expression is not shown on its own.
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

- **`FileAttachment("data.csv")`** reads a file and offers `.csv()`, `.tsv()`, `.json()`, `.text()`, `.blob()`, `.arrayBuffer()`, `.image()`, `.xml()`, `.html()`, `.xlsx()` and `.url()`. Pass `{typed: true}` to `.csv()` or `.tsv()` to get numbers and dates instead of strings. `.xlsx()` returns a workbook with `.sheetNames` and `.sheet(nameOrIndex, {headers: true})` (rows as objects, or arrays with `headers: false`). A full `https://…` address is fetched as it is. A local name is looked up next to the notebook first (for a notebook in a subfolder), then in the `files/` folder, then in the notebooks folder; if it is not found there, a file of the same name in any of their subfolders is used. The notebook `.html` files themselves are never served.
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
- **Add an example chart** with the blue text button **+ Example Chart** in the bar, right after the **+**. It opens the same menu, already scrolled down to the *Plot* section, so every other entry is still one scroll away. Filtering, keyboard use and what happens on a choice are identical. While it is open the button is highlighted.
- **More examples:** the entry *More examples* (before *Inputs*) opens a second menu to the right of the main one, with 45 further chart types in five groups: *Basic charts* (grouped and stacked bars, heatmap, pie/donut, lollipop, bubble, scatterplot matrix (D3 and Lop), KPI cards), *Distribution and statistics* (violin, ridgeline, strip, ECDF, Q–Q, error bars), *Time and sequence* (line chart (Lop), calendar heatmap, slope chart, streamgraph, rose chart, candlestick, Gantt), *Multivariate and flow* (parallel coordinates and parallel sets (each D3 and Lop), star plot (Lop), mosaic plot (Plot and Lop), linear diagram (Plot and Lop), burger chart and UpSet plot (each D3 and Lop), Venn and Euler diagram, dendrogram, radar, Sankey, chord, adjacency matrix, waffle) and *Maps* (choropleth, symbol map). Hover the entry, click it, or press **→** or **Enter** on it to open the second menu; **↑ / ↓** move in it, **←** or **Esc** go back. Entries drawn with D3 instead of Plot carry a grey **D3** badge and the Lop Charts a grey **Lop** badge (in both menus; the entry names in the templates still end in “(Lop)”). While you filter, the matching entries of the second menu are listed in the main menu under *More examples: …*. The Sankey diagram and the two maps load d3-sankey, topojson-client and the world-atlas map data from the internet (jsDelivr) when they run.
- **Filter it** by typing. Every word you type must appear somewhere in an entry's name, description, section title or id, so `bar` finds all the bar charts and `time line` finds the line charts that mention time. The first match is selected automatically.
- **Choose an entry** with the mouse, or move the selection with **↑ / ↓** and press **Enter**.
- **Close it** with **Esc**, by clicking outside, by scrolling the page, or by resizing the window.

### What a choice does

The new cell is inserted where the **+** was clicked, with the type of the template. A few details make the new cells easy to work with:

- **Templates run immediately** so that you see a result right away. Four entries are inserted but *not* run, because they need something from you first: *SQL query*, *File attachment*, *Cloud file* and *Import notebook*.
- **Templates use the built-in sample datasets.** The Notebook Kit provides 12 sample datasets as ready-made variables (`penguins`, `cars`, `olympians`, `pizza`, `aapl`, `flare`, `miserables`, …), and LOP adds `titanic` (see *Sample data* below). A template therefore needs no data cell and no file; it simply uses the variable. The datasets are real data. In the browser version the Kit's datasets are loaded from the internet the first time a cell uses one; the VS Code extension has them built in and needs no connection. Replace the variable with your own data to adapt an example. A few examples use small hand-made data, which the catalogue mentions (Gantt chart, Symbol map, Mermaid, Graphviz).
- **No name clashes.** Input templates declare a variable such as `checkbox`. If a cell with that name already exists, the new one is called `checkbox2`, then `checkbox3`, and so on.
- **The Data table is inserted with its code closed**, so you see the table first. Every other JavaScript template is inserted with its code open.
- **Edits to the catalogue are picked up without a restart**: the templates are read from disk every time the menu opens (see [Customising the template catalogue](#7-customising-the-template-catalogue)).

### The Chart Collection

The **Chart Collection** button in the header (next to **Add Example Chart**) shows the same examples as a visual overview. It is a wide panel that sorts them **by topic** in several columns, so you see at a glance which charts exist for which kind of data.

<img src="docs/screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

- **Topics:** *Add Data*, *Sample Data*, *Tables*, *Basic Graphics*, *UI Elements*, *Text Elements*, *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and *Misc*. One example can stand under several topics: the Chord diagram is under *Set-Based* and under *Node-Link and Graphs*, for example. Entries drawn with D3 instead of Plot carry the grey **D3** badge.
- **Insert an example** by clicking it. It is inserted after the cell you last worked in, or at the end of the notebook, exactly like with **Add Example Chart**, and the menu closes. What a choice does is described above.
- **Open and close topics** by clicking their heading. **Expand all** and **Collapse all** in the header open or close every topic. *Text Elements* starts closed; what you open or close yourself is remembered in the browser. The number on the right of a heading is the number of its examples.
- **Filter** with the field at the top right. Every word must appear in an example's name, description, topic or id, and while you filter every topic with a match is open. **↑ / ↓** move through the matches and **Enter** inserts the selected one.
- **Info notebooks:** an entry with an **ⓘ** symbol (after its name) has an info notebook. Click the symbol to open it in place of your notebook: it explains the chart, shows an example, and lists the first papers and important links. An info notebook is read only and is not part of your notebook folder. **Fork** copies it into your folder as a notebook you can change, and **← Back** in the bar above its cells returns to your notebook. All nine Lop Charts have one. See [Info notebooks](#info-notebooks) for how to write them.
- **Close** the menu with the ✕, with **Esc**, or by clicking outside.
- **Change the topics** in the `lecture` list of `templates/menu.json` (see [Customising the template catalogue](#7-customising-the-template-catalogue)): a topic has a title, a list of entry ids, and optionally `"collapsed": true` to start closed.

### The catalogue

The main menu has 89 entries in 12 sections, and the entry *More examples* opens a second menu with 43 more, in five groups.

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

One entry, *More examples*, which opens a second menu with 45 further chart types in five groups (see [Using the menu](#using-the-menu)). Entries marked **D3** are drawn with D3 instead of Plot and carry a grey **D3** badge in the menu. Every template uses a built-in sample dataset (`penguins`, `pizza`, `olympians`, `aapl`, `miserables`, `flare`, …) and runs at once; replace the variable with your own data.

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
| Line chart (Lop) | The daily maximum temperature in Seattle and New York (`weather`, 2012 to 2015) as one line per city (`Lop.line`), coloured by a Coordinator, plus a second chart of the wind. Hover marks the row near the pointer, a drag across the time axis brushes a period in both charts. |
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
| Mosaic plot (Lop) | The Titanic's survivors, classes and sexes as nested rectangles (`Lop.mosaic`): the first column divides the area into bands, the next divides every band, and every tile is as big as the number of people on its path. Coloured by `survived`; click a tile or a category name to select rows in the other charts (Coordinator). |
| Mosaic plot | Species within island: column widths are the island shares, heights the species shares inside, so every rectangle's area is its count. Written in Plot. |
| Linear diagram (Lop) | The same sets as a Lop Chart (`Lop.linear`), here with the 60 nations as columns and the seven sports as lines, coloured by set, plus the 344 penguins with species, island and sex as sets, coloured by species (`attr`, `fill`). Click a run, a column or a set name to select; with a Coordinator the other charts follow. |
| Linear diagram (Plot) | Sets as lines (a *linear diagram*): the nations that sent athletes to seven sports (`olympians`). Every sport is a line, every nation a column; a line is drawn where the nation is in the set, and the nations are ordered by their pattern of memberships so that the lines are long. Written in Plot. |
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

The Notebook Kit provides 12 of these datasets as ready-made variables, in every notebook and without any import (see [its system guide](https://observablehq.github.io/notebook-kit/system-guide)). They are real data, from the npm package `@observablehq/sample-datasets`, and are loaded from the internet the first time a cell uses one. LOP adds a 13th, `titanic`, which is built in. Each entry inserts a cell that shows the variable in a [Data table](#6-the-data-table); the other templates use the variables directly.

| Entry | Variable | Rows and columns |
|---|---|---|
| Penguins | `penguins` | 344 penguins of the Palmer Archipelago: species, island, culmen length and depth, flipper length, body mass, sex. |
| Olympians | `olympians` | 11,538 athletes of the 2016 Olympic Games: name, nationality, sex, date of birth, height, weight, sport, gold, silver, bronze. |
| Cars | `cars` | 406 car models, 1970 to 1982: name, economy (mpg), cylinders, displacement, power, weight, 0-60 mph, year. |
| Titanic | `titanic` | The 2,201 people on board the RMS Titanic, passengers and crew: class, sex, age group, survived. Built into LOP. |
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
| `Lop.line` (line chart) | Values along an ordered axis, usually time; one line per series (`z`). Hover marks the row near the pointer, a band across the x axis brushes a period. | `x`, `y`, `z`, `stroke`, `brush` (`"x"`, `"y"`, `"xy"`, `false`), `curve`, `marker`, `tip` |
| `Lop.parasets` (parallel sets) | Categories as bars and ribbons for the paths of rows through them. | `attr`, `fill`, `layout` (`"tree"`, `"layer"`), `direction`, `curve`, `gap`, `order`, `tip` |
| `Lop.mosaic` (mosaic plot) | Categorical columns as nested rectangles: the first divides the area into bands, the next divides every band, and a tile is as big as the number of rows on its path. | `attr`, `split` (`"x"` or `"y"` for every column), `fill`, `order`, `gap`, `aspect`, `labels`, `tip` |
| `Lop.upset` (UpSet plot) | The combinations of sets as a matrix of dots, with bars for the size of every combination and of every set. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |
| `Lop.linear` (linear diagram) | The elements (rows) as narrow columns and every set as a line, drawn where the element is in the set; the columns are ordered so that the lines become long runs. | `sets` or `attr`, `fill`, `order` (`"pattern"`, `"size"`, `"degree"`, `"sets"`), `title`, `minSize`, `limit`, `tip` |
| `Lop.burger` (burger chart) | The same combinations as layered columns, as wide as the combination is big, one layer for every set in it. | `sets` or `attr`, `fill`, `order`, `minSize`, `limit`, `tip` |

Besides the charts there are two helpers for plain Plot charts, `Lop.highlight(co, mark)` and `Lop.brush(co, {x, y})` (see the Coordinator below), and `Lop.plot`, which is `Plot.plot` with the settings the Lop marks need.

### Set charts: UpSet plot and burger chart

`Lop.upset`, `Lop.burger` and `Lop.linear` show which combinations of sets the rows belong to: the UpSet plot as a matrix of dots with bars, the burger chart as columns as wide as the combination is big, with one layer for every set in it, and the linear diagram as one narrow column for every row and a line for every set. All three take the sets in one of two ways (never both in the same chart):

```js
// sets: every set is a test (or a true / false column, or a column that lists the sets of a row)
Lop.upset(days, {sets: {rainy: (d) => d.precipitation > 0, windy: (d) => d.wind >= 4, warm: (d) => d.temp_max >= 20}})

// attr: categorical columns; every value is a set, every column a group of sets
Lop.burger(penguins, {attr: ["species", "island", "sex"], fill: "species"})
```

With `attr` the sets are grouped by column, so the combinations are the paths through the columns. `fill` colours by a column: the bars of the UpSet plot are stacked by its values, and the sets whose rows all share one value (here the species) get that colour in the dots and the layers, while the others stay light grey; without `fill` the burger layers are coloured by their set. `order` ("size", "degree" or "sets"), `minSize`, `limit` and `tip` work in both. The linear diagram takes them too, with two differences: `fill` colours every element (a run ends where the value changes), and `order` also knows `"pattern"`, its default, which sorts the columns by the first set, then the next, so that the first lines are the longest. `title` (a column or a function) names the elements under the columns and in the tooltips. Click a combination or a set (Shift / Ctrl / Cmd adds or takes away): with a Coordinator, the whole column of every combination that holds selected or hovered rows lights up, the others fade, and the share of selected rows shows inside the bars and layers.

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

**Export.** The **Export** button next to **Save** downloads the table as a CSV file, named after the table's `name` (or `table.csv`). Where **Save** writes into the notebook, **Export** is external and writes nothing back. The file contains what you currently see, with all of these applied: the visible columns in table order (columns you excluded are left out, and derived columns are included with their computed values), every row that passes the filters, the search and the chart selections, in the current sort order. The slice is *not* applied, because it only limits what is shown, so the file contains all matching rows. Values are written as plain text without number formatting: numbers with full precision, dates as `YYYY-MM-DD` (with `HH:MM` when there is a time), booleans as `true`/`false`, nested objects as JSON, missing values as empty fields. Fields with commas, quotes or line breaks are quoted as usual, lines end with CRLF, and the file is UTF-8 without a byte order mark.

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

## 7. Customising the template catalogue

The Add cell menu is data, not code. Everything lives in the `templates/` folder, and the server reads it again every time the menu opens, so you can edit, add and remove entries while the server is running. Just close and reopen the menu.

```
templates/
├── menu.json            sections and entries
├── cells/<id>.<ext>     the source of each entry
├── icons/<id>.svg       the icon of each entry
├── info/<id>.onb.html   the info notebook of an entry (optional, see below)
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

The extension of the source file follows the type: `module` → `.js`, `text/markdown` → `.md`, `text/html` → `.html`, `application/x-tex` → `.tex`, `text/vnd.graphviz` → `.dot`, `application/x-datatable` → `.json`; any other type uses `.js`. An entry whose source file is missing or empty inserts an empty cell of that type.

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


### Info notebooks

An info notebook explains one chart of the catalogue: what it shows, how to read it, an example, the first papers and important links. It is an ordinary notebook file, `templates/info/<id>.onb.html`, named after the id of its entry in `menu.json`. If the file exists, the entry gets the **ⓘ** symbol in the Chart Collection; nothing else needs to be registered.

Info notebooks are read only for everyone. The server refuses to change them, they never appear in the notebook list or the project folder, and their address is `#@info/<id>`. The bar above the cells offers **← Back** to the notebook you came from, and **Fork** makes a changeable copy in the project folder.

To write or change one, work on a normal notebook and copy it into place:

1. **Start from a copy:** open the info notebook and click **Fork**, or start a new notebook.
2. **Edit it** like any notebook. The shipped ones are concise: an introduction, the example, *How to read it*, a variant, *Strengths and limits*, *Papers* (with DOI links) and *Links*.
3. **Copy it into place** as `templates/info/<id>.onb.html` and add the word `readonly` to its `<notebook>` tag (`<notebook theme="air" readonly>`). The title in the file is the one shown, so remove the " Fork" that the fork added.

Info notebooks run in the browser like any notebook, but R and Python cells do not run in them. The VS Code extension ships them with its copy of `templates/`.

**Shared sample data (optional).** `menu.json` may also contain a `datasets` object, and items may list the names they `needs`. LOP then inserts the dataset cell in front of the template if no cell defines that name yet. The shipped catalogue does not use it: its templates use the Notebook Kit's built-in sample datasets.

---

## 8. Data Integration with R and Python

R and Python run next to the JavaScript cells, on your computer, in one session per notebook and language. Their results (tables, values, plots) can go to JavaScript, and JavaScript data can go back to them. Both languages are optional and **off by default**. You switch them on with the flags `--rlang` and `--python` when you start the server, or with the settings `lop.r.enabled` and `lop.python.enabled` in the VS Code extension (see [Using it in VS Code](#13-using-it-in-vs-code)). Both offer the same three ways to write code (a plain cell, a hybrid cell that mixes the language with JavaScript, and a template inside a JavaScript cell) and the same methods to get results. The R section describes them in full; the Python section describes what is different.

### R (optional)

To use R, start the server with the flag `--rlang`:

```sh
node server.js --rlang          # or: npm run start:r
                                # or: npm start -- --rlang
```

The server looks for `Rscript` (set `RSCRIPT=/path/to/Rscript` to use another one) and prints `R 4.x enabled`. If R is not installed, it says so, and R stays off. With R on, the Add cell menu (the **+** between the cells) offers three more entries after HTML: **R**, **R JS Hybrid** and **R in JavaScript**. The cell type menu offers *R* and *R JS Hybrid* only in a cell that is already an R cell, so a new R cell always comes from the Add cell menu. The notebook `notebooks/R_in_LOP.onb.html` shows everything below with running examples.

**One R session per notebook.** All R code of a notebook runs in the same R process, so variables, loaded packages and models stay available from cell to cell. The session starts when the notebook first runs R code; a notebook that never uses R never starts R. It stops after 60 minutes without use, when the server stops, or when you restart it. The small **▾** next to *Run all* in the toolbar appears in a notebook that uses R and offers **Restart R and run all**: the variables are gone after a restart, so the cells run again to rebuild them. R's working directory is the folder of the notebook, so `read.csv("data.csv")` finds a file next to the notebook, but not one in `files/`.

You can write R in three ways, and all three share the session.

**1. An R cell** (type `text/x-r`, badge *R*) holds only R code and works like the R console: what the code prints appears below the cell, followed by the plots it draws.

The printed output of R and Python is **coloured**, which makes dense statistics output easier to read. Table headers are black above grey values, and row numbers and `[1]` are muted. `NA`, `NaN` and `None` are pink, negative numbers red, strings green, `TRUE` green and `FALSE` red, and the names of tests and corrections (Friedman, Wilcoxon, ANOVA, Greenhouse-Geisser, Shapiro-Wilk, Holm, …) blue. **P-values** are coloured by significance: green below 0.05, red otherwise. This applies to columns called `p`, `p.adj`, `p.value` or `Pr(>F)` and to text such as `p = 0.012` or `p-value = 0.03`. The significance stars of an ANOVA row take the colour of that row's p-value, and `yes` and `no` in a column called `significant` are green and red. LOP recognises tables by the shape of the text and finds a column by the position of its header, so an unusual output may be coloured imperfectly. The text itself is never changed.

<img src="docs/screenshots/r-output.png" alt="Printed R output: negative numbers red, an ANOVA table with a green p-value and its stars, a blue test name and a red p-value" width="560">

**2. An R JS Hybrid cell** (badge *HR*; Add cell → **R JS Hybrid**) combines R and JavaScript, so R can prepare the data and JavaScript can show it. The cell starts in R. A line `# JavaScript ----` switches to JavaScript, and a line `# R ----` switches back, as often as you like:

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

As a shortcut, you don't have to type the section lines. At the start of a line, type `#js` (or `#js>`, `#javascript`) for **`# JavaScript ----`** or `#r` for **`# R ----`**, and press Tab or Enter: LOP completes the line and moves to the next one. Esc closes the suggestion instead. A section line you type yourself may use any case and spacing (for example `#js ----`), but it must end with four dashes, so that a normal comment such as `# javascript is fun` stays a comment.

The JavaScript parts are ordinary JavaScript: `const` declares notebook variables, and `display` shows things. The cell runs from top to bottom, and it runs again as a whole when a notebook variable it uses changes. **JavaScript is in charge of the output of the whole cell**, so what R prints and plots is not shown on its own. You fetch it from the session and display it, as `display(await R.image())` does in the example above; `display(await R.show())` shows everything R printed and plotted. The editor colours each part as R or JavaScript. The cell type menu switches a cell between *R* and *R JS Hybrid*; when you switch back to *R*, the JavaScript lines are kept as comments.

**In the file**, a hybrid cell is an ordinary `text/x-r` cell. Its first line is `#JSHR> R and JavaScript in one cell (LOP)`, and every JavaScript line starts with `#JS> ` (an empty one with `#JS>`). To R, RStudio and the Notebook Kit these lines are comments, so the R part runs there unchanged. LOP hides the first line and the prefixes in the editor. A `text/x-r` cell without the `#JSHR>` line is a plain R cell, in which `#JS>` lines are only comments. LOP saves a Markdown cell with a text layout the same way: as a standard cell with a wrapper that only LOP reads.

**3. R in a JavaScript cell** (Add cell → **R in JavaScript**) is the shortest way to get one R result into JavaScript code. An `R` template literal runs the R code in the session, and the method you call on it decides what you get back. The editor colours the R code as R.

```js
const cars = await R`
  cars <- head(mtcars[, c("mpg", "cyl", "hp", "wt")], 12)
  cars
`.csv();
const m = await R`mean(mtcars$mpg[mtcars$cyl == ${n}])`.json();
```

A placeholder (a dollar sign and braces, as in any template literal) inserts a JavaScript value into the R code. It takes a number, text, boolean, date, array or plain object, and turns an array of objects into a `data.frame`. For larger data, `R.set` (below) keeps the code readable.

**What you can get back.** The methods of `R` read from the notebook's session; the same methods on an `R` template run that code and read its result:

| Call | Result |
|---|---|
| `R.csv("name")`, `R.tsv("name")` | The R variable `name` (a data frame, matrix, table or vector) as an array of objects, numbers and dates typed. |
| `R.json("name")`, `R.get("name")` | Any R value as JavaScript data: a data frame as an array of rows, a list as an object (named) or array, a vector as an array, one value as itself. Written without packages. |
| `R.table("name")` | The R object `name` as a finished table to `display`: data frames, matrices, `table()` counts, `lm` and `glm` models (coefficients and fit), `anova`, `aov`, `TukeyHSD` and tests such as `t.test`. Without a name, the value of the latest run's last expression. |
| `R.text()` | What R printed. |
| `R.image()`, `R.images()` | The plot (or all plots) the R code drew, as `<img>` elements (SVG). `R.image()` throws if nothing was drawn. |
| `R.show()` | What R printed and drew, as one element to `display`. |
| ``R`code`.csv()``, ``.tsv()``, ``.json()``, ``.get()``, ``.table()``, ``.text()``, ``.image()``, ``.images()``, ``.show()`` | The same for one piece of code. `.csv()`, `.tsv()`, `.json()` and `.get()` take the value of its last expression (or a variable name as the argument). Each call runs the code once. |

**Tables.** `R.table()` shows a result as a real table instead of printed text. In an R JS Hybrid cell it goes into the JavaScript part, so RStudio sees only a comment there:

```r
model <- lm(mpg ~ wt + hp, data = mtcars)

# JavaScript ----
display(await R.table("model"));
```

Numbers show four significant digits, and p-values below 0.001 show as `< 0.001`. The element's value is the rows as objects. A table of more than 200 rows shows the first 200. Another object, such as a mixed model, must be made into a data frame first, for example with `broom::tidy()`.

**Sending data into R.** Data can also go the other way: `R.set("name", value)` creates the variable `name` in the R session from a JavaScript value, so it is the counterpart of `R.csv("name")`. The data travels in the body of the request, so large tables are fine. Because any JavaScript cell can read from one language and write into the other, JavaScript also connects R and Python:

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

In an R JS Hybrid cell, and in a JavaScript cell that uses `R`, `R.image()` and `R.text()` return the plot and the printed output of **that cell's own** latest R code. `R.csv("name")`, by contrast, reads a variable from the session, so it works in any JavaScript cell, even if the R code that created the variable is in another cell.

**Order.** When several cells that use R run together (Run all, or opening a notebook), they run one after the other in the order of the notebook, each waiting for the one before it. A cell that needs a variable of another cell waits until that value exists. Running a single cell again runs only that cell, so the session reflects what the cells have done so far; when in doubt, restart R and run all cells.

**The Notebook Kit's own R cells** (`<script type="text/x-r" format="csv" output="df">`) are supported as well, so that notebooks written for the Kit open in LOP. In such a cell, what the code writes to stdout is the value of the cell, read according to its `format` (`text`, `csv`, `tsv`, `json`, `html`, `xml`, `svg`, `png`, `jpeg`, `gif`, `webp`, `blob`, `buffer`), and `output` also makes that value a notebook variable. The Kit itself runs each R cell as a separate `Rscript -` when it builds a page, with no shared session and without the JavaScript lines; LOP runs these cells in the shared session. New notebooks don't need these attributes.

**Limits and safety.** A value that is not a table, such as a model object, must be converted before `.csv()`, for example with `as.data.frame()`. Exported pages do not run R. R runs with your user's rights, and the server only accepts requests from its own page on `127.0.0.1` or `localhost`, so open only notebooks you trust.

### Python (optional)

Python works like R, with the same three ways to write it and the same methods; this section describes what is different. Python runs in an environment of its own, `.venv-lop`, so nothing is installed into your system Python. You set up the environment once and then start the server with `--python`:

```sh
npm run setup:python            # once: makes .venv-lop (in the project folder) with pandas, matplotlib and numpy
node server.js --python         # or: npm run start:py
                                # or: npm start -- --python
node server.js --rlang --python # both languages: npm run start:all
```

`npm run setup:python` needs Python 3.9 or newer (`python3`) and a network connection. It installs binary packages only (about 200 MB), and you can run it again to update them. `.venv-lop` is ignored by git, and you can delete it at any time. If the environment is missing, the server says so and Python stays off. If a package is missing, the server names it, and everything works except what needs that package: `pandas` for data frames, `matplotlib` for plots.

The notebook `notebooks/Python_in_LOP.onb.html` shows everything below with running examples.

**One Python session per notebook.** As with R, the session starts when the notebook first runs Python code, and it stops after 60 minutes without use, or when you choose **Restart Python and run all** in the **▾** next to *Run all*, or when the server stops. Variables and imports stay available from cell to cell. The session runs in the folder of the notebook, so modules next to the notebook can be imported.

- **A Python cell** (type `text/x-python`, badge *Py*; Add cell → **Python**) works like a Jupyter cell: what the code prints appears below the cell, followed by the value of its last expression (unless the line ends with `;`) and every matplotlib figure it draws.
- **A Python JS Hybrid cell** (badge *HP*; Add cell → **Python JS Hybrid**) works exactly like the R JS Hybrid, with `# Python ----` instead of `# R ----`; `#js` and `#py` complete the section lines. In the file it is a `text/x-python` cell whose first line is `#JSHR> Python and JavaScript in one cell (LOP)` and whose JavaScript lines start with `#JS> `, so Python and the Notebook Kit see only comments.
- **Python in a JavaScript cell** (Add cell → **Python in JavaScript**) uses a `Py` template literal. The editor colours the code as Python, and you can indent multi-line code to match the surrounding JavaScript, because LOP removes the common indentation before Python runs it.

```js
const cars = await Py`
  import pandas as pd
  pd.DataFrame({"x": range(1, 9), "y": [2, 3, 5, 4, 8, 9, 7, 12]})
`.csv();
const squares = await Py`[i * i for i in range(${n})]`.json();
```

A placeholder works as in R but produces Python: `null` becomes `None`, a date a `datetime`, and an array of objects a list of dicts.

**Tables.** `Py.table("name")` shows a result as a real table, like `R.table` in R. In a Python JS Hybrid cell it goes into the JavaScript part:

```python
import pandas as pd
cars = pd.DataFrame({"cyl": [4, 4, 6, 6], "mpg": [30.4, 22.8, 21.4, 19.2]})
summary = cars.groupby("cyl")["mpg"].agg(["count", "mean"])

# JavaScript ----
display(await Py.table("summary"));
```

It takes DataFrames, Series, NumPy arrays, lists and dictionaries, fitted statsmodels models (coefficients and fit) and SciPy test results. statsmodels and SciPy are not part of `npm run setup:python`, so install them into `.venv-lop` if you need them.

**Sending data into Python.** `Py.set("name", value)` creates the variable `name` from a JavaScript value, like `R.set` but with Python types: an array of objects becomes a **list of dicts**, an object a `dict`, an array a `list`, a `Date` a `datetime` (UTC), and `null` becomes `None`. If you want a pandas DataFrame instead of a list of dicts, add the option `{as: "dataframe"}`: `Py.set("df", rows, {as: "dataframe"})`.

**What you can get back** is the same as for R, with `Py` instead of `R`: `Py.csv("df")`, `Py.tsv("df")`, `Py.json("name")`, `Py.get("name")`, `Py.text()`, `Py.image()`, `Py.images()` and `Py.show()`, and the same methods on a template. There, `.csv()`, `.tsv()`, `.json()` and `.get()` take the value of the last expression or, if the code ends with an assignment, the assigned value; a variable name as the argument reads that variable instead. `csv` and `tsv` accept a pandas DataFrame or Series (a named index, as after `groupby`, becomes a column), a list of dicts, a dict of lists, a list of lists, a numpy array or a list of values. `json` also takes dicts, lists, numpy values and dates, and turns `NaN`, `NaT` and `None` into `null`. Plots arrive as SVG. The order of the cells and the Notebook Kit's own cells work as described for [R](#r-optional). A Python error shows its last line (the exception) first and the traceback below it.

**Limits and safety** are the same as for R: Python runs with your user's rights, the server only accepts requests from its own page, and exported pages do not run Python.

---

## 9. Course Material

LOP can serve as the home of a course. If you teach with it, you put your slides, exercises, videos and notebooks into a **course folder**, and a **Course** button in the toolbar gives your students one panel that lists all of it, lecture by lecture. The button is there only if you have set up a course. Without one, LOP looks exactly as before.

### Setting up a course

A course is a folder inside the `courses/` folder of your project folder. It has a content file, `course.md`, and a `material/` folder with the files that the content file names:

```
courses/
├── infovis/
│   ├── course.md                       the content file
│   └── material/
│       ├── 01-introduction.pdf
│       ├── 01-scatterplots.onb.html    a notebook, read only
│       └── ex1.pdf
└── python/
    ├── course.md
    └── material/
```

You can keep several courses next to each other. The folder name does not matter to the students: the panel shows the title from the content file. If you want the `courses/` folder somewhere else, name it with the environment variable `COURSES` (the browser version) or the setting `lop.coursesFolder` (the VS Code extension); see [Configuration](#11-configuration) and [Using it in VS Code](#13-using-it-in-vs-code).

The Course button appears right of the **Notebooks** button as soon as `courses/` holds a folder with a `course.md`. LOP reads the course again every time the panel opens, so you can edit the content file while the server is running.

### The content file

`course.md` is a Markdown file that you edit like any text. Its `#` heading is the title of the course, every `##` heading is one lecture, and under a lecture you write one `key: value` line for each thing that belongs to it:

```markdown
# InfoVis 2026

Welcome to the course. Questions go to the forum.

## 1. Introduction
notes: Data types and the visualization pipeline
slides: 01-introduction.pdf
video: https://example.org/videos/lecture-01
exercise: [Exercise 1](ex1.pdf)
notebook: 01-scatterplots.onb.html
reading: [Tufte, The Visual Display of Quantitative Information](https://example.org/tufte)

## 2. Perception and colour
slides: 02-perception.pdf
slides: 02-extra.pdf
assignment: [Assignment 1: colour](https://moodle.example.org/assign/1)
```

- **Keys:** `slides`, `video`, `exercise`, `assignment`, `notebook`, `reading`, `data` and `link`. A key only decides the small label in front of an entry, so you can use any other word as a key as well. Every key is optional.
- **Notes:** `notes` is a line of text that is shown under the title of the lecture. A line without a key is a note too. Text between the `#` heading and the first lecture is shown at the top of the panel.
- **Several entries:** repeat the key on another line, as with `slides` above.
- **Label:** an entry is a file name, a web address or a notebook, optionally written as a Markdown link, `[label](target)`. Without a label, LOP shows the file name, the title of the notebook or the host name of the web address.
- **What an entry points to:** an address that starts with `https://` or `http://` is a web link and opens in a new tab. A file name ending in `.html` is a notebook. Everything else is a file. LOP looks for files and notebooks in the `material/` folder first and then in your project folder, so a notebook that lives in your project folder needs no copy.
- **Mistakes:** an entry whose file does not exist is shown greyed out and struck through, so a typo is easy to find. Files in `material/` that the content file does not mention are listed at the end under *More material*, so a forgotten entry never hides a file.

### What your students see

The **Course** button (a university building) opens a wide panel, like the Chart Collection. With more than one course, the course titles are tabs at the top, and the panel remembers the last one you used. Every lecture is one row: its title and notes on the left, and right next to them its entries as small buttons. A symbol in front of each entry shows what it is (slides, video, exercise, assignment, notebook, reading, data or link), and hovering shows the same in words.

- **Files** (slides, exercises, data) open in a new tab. A PDF shows in the browser's viewer, from where students can also save it. In the VS Code extension, files open in their usual program.
- **Web links** (videos, readings, assignments) open in a new tab.
- **Notebooks** from `material/` open in place of the notebook you were working in. They are read only, with a bar above the cells and **← Back** to return, like the [info notebooks](#info-notebooks). **Fork** copies one into the student's project folder as a notebook they can change. A notebook from the project folder opens like any other notebook.

The notebooks in the `courses/` folder are not part of the student's own notebook list and project panel.

### Handing a course out

Everything is in the `courses/` folder, so you hand it out by copying that folder, for example in a zip file. If the folder is missing or has no `course.md`, the button does not show.

For the VS Code extension there is a second way: you build the course **into the extension file**, so your students install one file and get the Course button without a folder of their own, and without seeing where the material is stored. See [Shipping a course with the extension](#shipping-a-course-with-the-extension).

LOP never puts your course material into the repository: every folder named `courses/` is git-ignored.

### Writing the material notebooks

A notebook in `material/` is an ordinary notebook file. As with the [info notebooks](#info-notebooks), you write it in LOP, copy it into the `material/` folder, and add the word `readonly` to its `<notebook>` tag (`<notebook theme="air" readonly>`). The info notebooks of the Lop Charts are part of LOP and open from the Chart Collection, so you do not need to copy them into a course.

---

## 10. The notebook file format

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
- A notebook's name is its path in the notebooks folder without `.html`, for example `intro` or `lectures/week1/intro`. No part of the path may be empty or start with a dot.

## 11. Configuration

Everything is configured through environment variables, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | The port to listen on. |
| `HOST` | `127.0.0.1` | The address to bind. Keep it local; see the security note in [Quick start](#1-quick-start). |
| `NOTEBOOKS` | `./notebooks` | The folder with the notebook `.html` files. |
| `FILES` | `./files` | The folder for data files and local modules used by `FileAttachment` and `import`. |
| `TEMPLATES` | `./templates` | The folder with the Add cell menu catalogue. |
| `COURSES` | `./notebooks/courses` (the `courses` folder inside `NOTEBOOKS`) | The folder with your courses (see [Course Material](#9-course-material)). The Course button shows only if it holds a course. |
| `RSCRIPT` | `Rscript` | The R to use for R cells (only with the `--rlang` flag; see [R](#r-optional)). |

Two command-line flags switch on the optional languages: **`--rlang`** for R cells (if R is installed) and **`--python`** for Python cells (after `npm run setup:python`). You can combine them.

```sh
NOTEBOOKS=~/analysis FILES=~/analysis/data PORT=4000 npm start
```

## 12. HTTP API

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
| `GET /api/courses` | The courses of the courses folder with their lectures and entries (read again on every request). `GET /course-files/<course>/<file>` serves a file of a course, from its `material/` folder or else from the project folder. |
| `GET /api/export/:name` | The notebook as a stand-alone page (the preview). With `?download=1` the data files are embedded and the page is sent as a file. |
| `GET /files/<path>` | A data file or local module for `FileAttachment` and `import`. With `?nb=<notebook name>` the folder of that notebook is searched first. |

## 13. Using it in VS Code

The editor also exists as a VS Code extension (folder `vscode/`). It opens files that end in **`.onb.html`** or **`.onb`** in the same notebook editor, inside an editor tab; every other `.html` file opens as usual. There is no server: the page and the extension talk by messages, and the extension answers them with the same code (`core.js`) that `server.js` uses.

<img src="docs/screenshots/vscode_extension_light.png" alt="The LOP notebook editor inside VS Code, light theme" width="100%">

<img src="docs/screenshots/vscode_extension_dark.png" alt="The same notebook in VS Code with a dark theme" width="100%">

**Build and install**

```sh
npm install                 # once, in the project root
cd vscode && npm install    # once: the test tooling
npm run package             # builds vscode/lop-<version>.vsix
```

Then *Extensions → … → Install from VSIX…*. For development, open the `vscode/` folder in VS Code and press F5.

To build **course material** into the file for your students, set `LOP_COURSES` to your courses folder: `LOP_COURSES=~/teaching/courses npm run package`. See [Shipping a course with the extension](#shipping-a-course-with-the-extension).

**Opening a notebook.** The extension is the default editor for `*.onb.html` and `*.onb` files: double-click one. *Reopen Editor With… → Text Editor* always shows the raw file. To be asked every time instead, set `"priority": "option"` in `vscode/package.json` and rebuild. Existing `.html` notebooks need `.onb` in their name (`hello.html` → `hello.onb.html`) to be offered the editor.

### Shipping a course with the extension

To give your students the Course button together with your slides, exercises and notebooks, build the extension with your courses folder. It has the same layout as in the [Course Material](#9-course-material) chapter, with one folder per course:

```sh
cd vscode
LOP_COURSES=~/teaching/courses npm run package
```

The folders are copied into the extension (`media/courses`), so the file `lop-<version>.vsix` contains the course. As soon as a student installs it, the Course button appears in every notebook. The students do not need a `courses/` folder, and they do not see where the files are stored. PDFs and other files open in the computer's usual program, and notebooks open in the LOP editor. A new version of the course is a new build: change your folder and run the command again.

- **Without the variable,** `vscode/courses/` is used if it exists, and otherwise no course is built in. Both places are git-ignored, and so is the `.vsix` file.
- **Which courses show:** the setting `lop.coursesFolder`, if a student has set it, wins. Otherwise the built-in courses are used, and if there are none, the folder `courses` of the workspace. The built-in and the workspace courses are not mixed.
- **Checking the result:** `unzip -l lop-<version>.vsix | grep courses` lists the files that went in.

**How it differs from the browser version**

| | Browser (`npm start`) | VS Code |
|---|---|---|
| Opening, renaming, deleting, listing notebooks | ☰ Notebooks, the title field | VS Code's Explorer and tabs. The ☰ button is hidden and the title field is only a title. |
| Saving | Autosave to the file | Edits go into the VS Code document (dirty marker, **Cmd/Ctrl+S**, auto save, undo/redo, Source Control diff). Saving first collects what the page has not sent yet. |
| Fork | Copy next to the original, renamed with the title | Same copy, opened in a new tab. |
| Data table **Export** (CSV) | Browser download | A *Save As* dialog. |
| Page **Export** | **Export** in the header | **Export ▸ Notebook file** saves a copy; **Export ▸ Standalone HTML page** or the command **LOP: Export as HTML Page…** (no preview link) |
| Print / Save as PDF | **Export ▸ Print / Save as PDF…** | The same entry, or the command **LOP: Print / Save as PDF…**. The preview opens in your default browser. |
| LaTeX | **Export ▸ LaTeX** downloads a `.zip`. | The same entry, with a save dialog. |
| Editing the file elsewhere | – | Changes from the text editor, undo/redo or git appear in the notebook after a moment. |
| R and Python cells | Flags `--rlang` and `--python` | Settings `lop.r.enabled` and `lop.python.enabled` (and `lop.r.path`, `lop.python.path`), plus the commands *Check R*, *Check Python environment* and *Set up Python environment*; see [vscode/README.md](vscode/README.md#r-and-python-cells-optional). |
| Data folder | `FILES` | Setting `lop.filesFolder` (default `files`, relative to the workspace folder); the notebook's own folder is searched too. |
| Courses folder | `COURSES` | Courses built into the extension, else the setting `lop.coursesFolder` (default `courses`, relative to the workspace folder); see [Shipping a course with the extension](#shipping-a-course-with-the-extension) and [Course Material](#9-course-material). |

**Commands:** *New LOP Notebook*, *Export as HTML Page…*, *Show Log* (errors from the page are written there), *Check R*, *Check Python environment*, *Set up Python environment*.

**Worth knowing.** The extension is switched off in untrusted workspaces, because cells are programs. The runtime, the editor, the page font (Poppins) and the standard library's packages (d3, Plot, Inputs, htl, lodash, Arquero, Arrow, topojson, KaTeX, Graphviz, Mermaid, Vega / Vega-Lite, SQLite, Leaflet, JSZip, ExcelJS) are bundled, so notebooks that use only these work offline. Still loaded from the CDN, so they need a connection: `npm:` / `jsr:` imports, your own `require("package")` calls for other packages, and DuckDB. A local module in `files/` is loaded as it is: an `npm:` import *inside* it is not rewritten.

**Tests.** `cd vscode && npm test` starts a real VS Code with a temporary profile and checks, among others: rendering (chart, input, `FileAttachment`, a local module, the Data table), CSV export, edits, saving, undo and redo, changes from outside, fork, *New Notebook* and *Export as HTML*. `node test/shots.mjs <folder>` writes screenshots of the window in a light and a dark theme.

## 14. Project layout

| File or folder | Purpose |
|---|---|
| `server.js` | The HTTP server: static routes, file and module serving; the API itself comes from `core.js`. |
| `session.js` | The language sessions of `--rlang` and `--python`: one process per notebook, requests one after the other, plots collected as SVG. Only the server uses it. |
| `rlang.js`, `pylang.js` | The driver scripts (and serialisers) of the R and the Python process. `pylang.js` also finds the Python environment `.venv-lop`. |
| `tools/setup-python.mjs` | `npm run setup:python`: makes `.venv-lop` and installs pandas, matplotlib and numpy into it. |
| `core.js` | What the page asks of "the other side", independent of how it is reached: the API routes, cell compilation, data files, templates, fork. Used by `server.js` and by the VS Code extension. |
| `tools/libs.mjs` | Downloads the page's libraries (runtime, d3, Plot, …) for offline use; the extension's build uses it. |
| `vscode/` | The VS Code extension ([Using it in VS Code](#13-using-it-in-vs-code)): `src/extension.js`, `build.mjs`, tests. Its `dist/` and `media/` folders are build output. |
| `index.html` | The entire user interface: cells, gutter, Add cell menu, runtime, search, saving. |
| `lop-marks.js` | The Lop Charts (`createLop(Plot, d3)`) and the `Coordinator` for linked charts, with `Lop.highlight` and `Lop.brush`. |
| `lop-data.js` | LOP's own sample data (`titanic`). |
| `course.js` | Reads the content file `course.md` of a course ([Course Material](#9-course-material)). |
| `datatable.js` | The Data table: type detection, profile charts, selections, toolbar, derived columns and `DataTable()` and `Stats()`. |
| `dtcode.js` | Rewrites the options and first argument of a `DataTable(…)` call in a cell's source while preserving the rest of the code and its comments. |
| `editor.js` | Syntax highlighting and completion sources. Pure logic with no DOM, so it can be tested in Node. |
| `export.js`, `exportclient.js` | Build the stand-alone page for **Export**: `export.js` compiles the cells and writes the HTML, `exportclient.js` is the small runtime that is inlined into it. |
| `refs.js` | Captions, labels and `@` references, in the editor and in the exported page. |
| `latex.js` | The **LaTeX** export: `main.tex`, the figures and the tables, packed into a `.zip` in the browser. |
| `exportprint.js` | The print preview for **Print / Save as PDF**: the options panel, the copy of the notebook prepared for paper, and the page layout with Paged.js. It is inlined into the export page only when printing. |
| `format.js` | Reads and writes the Notebook Kit HTML format. |
| `ojs.js` | Converts classic Observable JavaScript cells to the Notebook Kit syntax. |
| `imports.js` | Rewrites `import` declarations (`npm:`, `jsr:`, URLs, local modules). |
| `templates/` | The Add cell menu catalogue ([Customising the template catalogue](#7-customising-the-template-catalogue)). |
| `notebooks/` | Your notebooks. Created on first start. |
| `files/` | Your data files and local modules. Created on first start. |

## 15. Known limitations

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
