---
title: "2. A tour of the editor"
nav_order: 3
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 2. A tour of the editor
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

## The header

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

<img src="screenshots/deleted-cells.png" alt="The list of deleted cells with Restore buttons" width="640">

**Search.** When you type into the search field, every cell whose code contains the text gets an **orange left border** while its code is closed, and the number of matching cells is shown beside the field. Open a matching cell (its border turns blue as usual) and the matched words are highlighted in orange inside the code. Searching never opens or closes a cell for you and never changes what is saved. Press **Esc** in the field, or empty it, to clear everything.

<img src="screenshots/search.png" alt="Searching for “bins”: matching cells get an orange border, the matches in an open cell are highlighted" width="100%">

### Header controls in action

**Outline.** The panel slides in from the right and lists every cell with its kind and a one-line preview. Click an entry to jump to that cell:

<img src="screenshots/outline.png" alt="The Outline panel lists every cell of the notebook" width="560">

**View.** The sliders button opens the settings of the page: Theme, Style, Cell Marker, Toolbar and Text size, and a link to the documentation site.

<img src="screenshots/view-panel.png" alt="The View panel: theme, cell marker, toolbar and text size" width="320">

## Cells and their gutter

A cell's code is **open** or **closed**. A closed cell shows only its output, or the first line of its code in grey if it has no output yet. An open cell also shows its code and has a blue left border. Whether a cell is open is saved in the file as the `pinned` attribute, so a notebook reopens as you left it.

When the mouse is over a cell, a column of small buttons appears in its left margin. The buttons right next to the cell are for everyday use. Two of them open a **second level** further left: **⋯** opens the *cell tools*, and the four-way arrow below it opens the *layout tools*. Both levels use the same space, so only one is open at a time: clicking the button of the other level switches to it, and clicking the same button again closes it.

<img src="screenshots/cell-gutter.png" alt="The gutter of a cell with the cell tools open (left) and with the layout tools open (right)" width="100%">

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

<img src="screenshots/quick-look-code.png" alt="The Edit Stage with the code area and the console open below the chart" width="100%">

The title bar of the frame says **Stage**, or **Edit Stage** while the code area is open, followed by the cell number. To the left of the title is a small toolbar with the same kind of buttons as the cell gutter:

| Button | What it does |
|---|---|
| **▶** Run | Runs the cell. The output in the frame follows every run. |
| **‹›** Code | Opens the cell's code in an editor **below** the output, so you can change the cell and see the result without leaving the frame. This is the **Edit Stage** (the programming mode): while the code is open, a click outside the frame, **Esc** and **Space** no longer close the Stage (Space and Esc belong to the editor), and only the **✕** on the right does. **Shift+Enter** runs the cell and stays in the frame. It is the cell's own editor (highlighting, completion, saving), moved into the frame: when you close the Edit Stage it goes back into the cell with everything you typed. |
| **Console** | Shows the cell's console (see *Console of a cell* below) below the output (and under the code). It is only there for JavaScript and TypeScript cells. Turning it on runs the cell again. |
| **Type** (`JS`, `MD`, …) | The cell type menu, as in the gutter. The toolbar follows the new type. Not shown for Data tables. |
| **Text layout** | For Markdown cells only: the width and columns menu (see *Text layout* below); the text in the frame changes while you drag the slider. |


**Console of a cell.** `console.log` and its relatives normally write only to the browser's developer tools, which a notebook user rarely has open (and in VS Code they are hidden). To see the messages in the notebook, turn on the console button of a cell: a **Console** strip appears under its output, and the cell runs again with a `console` of its own. The strip shows what *this* cell logs, one row per call: `log`, `info`, `debug` (grey), `warn` (yellow) and `error` (red), objects and arrays as expandable trees, `%s %d %f` placeholders, `count`, `time` / `timeEnd`, `group` / `groupEnd` (indented), `assert`, `table` (as a tree) and `clear`. An error of the cell is added as a line as well. The messages are still sent to the browser's console too. Each run starts with an empty strip, and **Clear** empties it by hand. Turning the button off removes the strip; the cell is not run again. Whether the console is on is not saved in the file. Cells that use `import.meta` cannot get their own console; their messages reach the browser's console only (the strip says so).

<img src="screenshots/cell-console.png" alt="A cell with the console turned on: the Console strip with three messages sits under the chart, the console button is highlighted in the cell tools of the gutter" width="100%">

**Undo a deletion.** When you delete a cell, a message "Cell N deleted · **Undo**" appears at the bottom left for 12 seconds. Its **Undo** button puts the cell back at its old position, and so does **Cmd/Ctrl+Z** when the cursor is not in a text field. Pressing it again restores the cell deleted before that, up to 50 cells. Both only know the cells deleted since the page was opened; older deletions are in **Deleted cells** at the end of the notebook (see above), which also survives reloads. In the VS Code version the editor's own **Edit ▸ Undo** (Cmd+Z) brings a deleted cell back as well, because deleting a cell is an ordinary edit of the file.

**Cell numbers.** The number beside a cell is its id, saved in the file as `<script id="…">`. A cell keeps its number for good, and a new cell gets the next free one, so the numbers don't have to be in order. The order of the cells is their order in the `.onb.html` file.

**Cells side by side.** Cells can share a row. For that, a cell gets a **width**, a percentage that is saved as the `width` attribute (`<script id="2" type="module" width="50">`). Cells with a width are placed next to each other, from left to right, until their widths add up to 100; a cell that does not fit starts the next row. A cell without a width, or with 100, has a row of its own. You rarely set a width by hand, because the layout tools do it for you:

<img src="screenshots/side-by-side.png" alt="Three cells side by side (34 / 33 / 33), with the layout tools of the middle cell open in the gap" width="100%">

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

## Light and dark

<img src="screenshots/overview-dark.png" alt="The same notebook in the dark theme" width="100%">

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

## Adding cells

Between any two cells, and above the first and below the last, there is a thin bar with buttons for adding a cell at that place. **+** opens the [Add cell menu](the-add-cell-menu.html) with every kind of cell, and **+ Example Chart** opens the same menu at the charts. **+ Data Table** inserts a Data table, and **+ Data File** adds a data file like the header's **Add Data File**. **+ Code**, **+ Markdown** and **+ HTML** insert an empty cell of that type.

## Keyboard shortcuts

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

## Editing aids

The code editor highlights syntax and completes names. Completion knows every name declared in *any* cell of the notebook, the Observable standard library, and the usual JavaScript globals. Highlighting colours names that other cells define, so you can see at a glance which identifiers are notebook variables.

## Errors in a cell

When a cell fails, three things show it:

- **The cell** gets a dark red line at its left edge, and its output shows the error message.
- **A banner** above the notebook lists the different errors once, with the numbers of the cells that have them. Click its ✗ to hide it; it comes back when the set of errors changes. Fixing or deleting the cell clears banner and line.
- **The place in the code** is marked for JavaScript cells: under the message the output says *Line 3, column 15* with a **Show in code** link, and in the code the failing line has a pink background and the exact token a darker one with a wavy red underline. The link opens the code of the cell and puts the cursor on the token.

The place is the first of these that applies: for a **syntax error** the token the compiler stopped at; for an error **thrown while the cell runs**, the top-most call in this cell's own code (an error inside a function that another cell defines points at the call in the cell that failed, not into the other cell); for **`x is not defined`**, the first use of `x`. The marks disappear as soon as you edit the cell, and when it runs without an error. Cells of other types (Markdown, HTML, …) only show the message.

## Exporting and previewing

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

## Printing and saving as PDF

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

## Captions and references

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

## LaTeX export

**Export ▸ LaTeX** makes a `.zip` from the notebook as it is open, so nothing runs again and the results of R and Python are included.

| File | Content |
|---|---|
| `main.tex` | The text of the Markdown and HTML cells, the formulas, and the figures and tables with their captions. `@label` becomes `\ref`. |
| `figures/` | One vector PDF per chart. A chart with letters that the PDF's standard font doesn't have, such as Greek ones, becomes a PNG. |
| `tables/` | One `booktabs` table per file. |

A file is named after its label, or else after the id of its cell, such as `cell-12.pdf`. The id is the number beside the cell. A cell keeps it when cells are moved, added or deleted, so both kinds of name stay the same. Upload the folder to Overleaf or compile it with your own LaTeX. When you export again after you have edited `main.tex`, copy only `figures/` and `tables/`.

Inputs are left out, and code is included only where its area is open. A Data table gives the rows that are visible. The export loads its PDF libraries from the CDN, so it needs an internet connection. In VS Code, the `.zip` goes through a save dialog.

## Readonly notebooks

A notebook whose `<notebook>` tag has the `readonly` attribute (`<notebook theme="air" readonly>`, as defined by the Notebook Kit format) opens in a mode for reading and running, which is useful for lecture material you hand out. Add or remove the word in the file; the page checks it when it opens the notebook.

- **Marked:** a violet **READ ONLY** label sits in the header, in the place of the *Saved* label (nothing is saved).
- **Still works:** *Run all*, the ‹› button, *Stage*, the cell console, search, the outline, the View menu, export, *Fork* (it makes an editable copy), and sorting and filtering in a Data table.
- **Hidden:** the `+` rows between cells, *Example Chart*, *Chart Collection*, *Add Data File*, *Deleted cells*, the ✕ buttons in the notebook list, and in the cell gutter the layout tools, the cell type, *hide output* and *delete*. In a Data table the *Save*, column **+** and source buttons are hidden.
- **Locked:** the title and the text of every cell. The code can be selected and copied, but not typed into.

This is a first version, and it only hides things:

- Keyboard shortcuts that change the notebook still work, for example Cmd/Ctrl+Enter (insert a cell) and the delete, split, merge and move shortcuts.
- The server does not refuse a change that comes from another tool, so the file itself is not protected. Use the file system's permissions for that.
- The VS Code extension has not been checked for it.
