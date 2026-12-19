---
title: "4. The Add cell menu"
nav_order: 5
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 4. The Add cell menu
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

The **+** button on the bar between two cells opens the Add cell menu. It is modelled on the menu of the same name in Observable: a compact panel with a filter field at the top and a list of cell types below, grouped into labelled sections. Each entry has an icon, a name and a one-line description.

## Using the menu

<img src="screenshots/add-cell-menu.png" alt="The Add cell menu with its filter field and sections" width="360">

- **Open it** with the **+** button of the bar where the new cell should go. A second click on the same **+** closes it again. The menu opens below the button, or above it when there is more room there.
- **Add an example chart** with the blue text button **+ Example Chart** in the bar, right after the **+**. It opens the same menu, already scrolled down to the *Plot* section, so every other entry is still one scroll away. Filtering, keyboard use and what happens on a choice are identical. While it is open the button is highlighted.
- **More examples:** the entry *More examples* (before *Inputs*) opens a second menu to the right of the main one, with 45 further chart types in five groups: *Basic charts* (grouped and stacked bars, heatmap, pie/donut, lollipop, bubble, scatterplot matrix (D3 and Lop), KPI cards), *Distribution and statistics* (violin, ridgeline, strip, ECDF, Q–Q, error bars), *Time and sequence* (line chart (Lop), calendar heatmap, slope chart, streamgraph, rose chart, candlestick, Gantt), *Multivariate and flow* (parallel coordinates and parallel sets (each D3 and Lop), star plot (Lop), mosaic plot (Plot and Lop), linear diagram (Plot and Lop), burger chart and UpSet plot (each D3 and Lop), Venn and Euler diagram, dendrogram, radar, Sankey, chord, adjacency matrix, waffle) and *Maps* (choropleth, symbol map). Hover the entry, click it, or press **→** or **Enter** on it to open the second menu; **↑ / ↓** move in it, **←** or **Esc** go back. Entries drawn with D3 instead of Plot carry a grey **D3** badge and the Lop Charts a grey **Lop** badge (in both menus; the entry names in the templates still end in “(Lop)”). While you filter, the matching entries of the second menu are listed in the main menu under *More examples: …*. The Sankey diagram and the two maps load d3-sankey, topojson-client and the world-atlas map data from the internet (jsDelivr) when they run.
- **Filter it** by typing. Every word you type must appear somewhere in an entry's name, description, section title or id, so `bar` finds all the bar charts and `time line` finds the line charts that mention time. The first match is selected automatically.
- **Choose an entry** with the mouse, or move the selection with **↑ / ↓** and press **Enter**.
- **Close it** with **Esc**, by clicking outside, by scrolling the page, or by resizing the window.

## What a choice does

The new cell is inserted where the **+** was clicked, with the type of the template. A few details make the new cells easy to work with:

- **Templates run immediately** so that you see a result right away. Four entries are inserted but *not* run, because they need something from you first: *SQL query*, *File attachment*, *Cloud file* and *Import notebook*.
- **Templates use the built-in sample datasets.** The Notebook Kit provides 12 sample datasets as ready-made variables (`penguins`, `cars`, `olympians`, `pizza`, `aapl`, `flare`, `miserables`, …), and LOP adds `titanic` (see *Sample data* below). A template therefore needs no data cell and no file; it simply uses the variable. The datasets are real data. In the browser version the Kit's datasets are loaded from the internet the first time a cell uses one; the VS Code extension has them built in and needs no connection. Replace the variable with your own data to adapt an example. A few examples use small hand-made data, which the catalogue mentions (Gantt chart, Symbol map, Mermaid, Graphviz).
- **No name clashes.** Input templates declare a variable such as `checkbox`. If a cell with that name already exists, the new one is called `checkbox2`, then `checkbox3`, and so on.
- **The Data table is inserted with its code closed**, so you see the table first. Every other JavaScript template is inserted with its code open.
- **Edits to the catalogue are picked up without a restart**: the templates are read from disk every time the menu opens (see [Customising the template catalogue](customising-the-template-catalogue.html)).

## The Chart Collection

The **Chart Collection** button in the header (next to **Add Example Chart**) shows the same examples as a visual overview. It is a wide panel that sorts them **by topic** in several columns, so you see at a glance which charts exist for which kind of data.

<img src="screenshots/chart-collection.png" alt="The Chart Collection: topics in several columns, each with its examples and their icons" width="100%">

- **Topics:** *Add Data*, *Sample Data*, *Tables*, *Basic Graphics*, *UI Elements*, *Text Elements*, *Basic Plots*, *Statistics*, *Multi-Attribute*, *Set-Based*, *Trees and Hierarchies*, *Node-Link and Graphs*, *Map-Based*, *Time Series*, *Glyph-Based* and *Misc*. One example can stand under several topics: the Chord diagram is under *Set-Based* and under *Node-Link and Graphs*, for example. Entries drawn with D3 instead of Plot carry the grey **D3** badge.
- **Insert an example** by clicking it. It is inserted after the cell you last worked in, or at the end of the notebook, exactly like with **Add Example Chart**, and the menu closes. What a choice does is described above.
- **Open and close topics** by clicking their heading. **Expand all** and **Collapse all** in the header open or close every topic. *Text Elements* starts closed; what you open or close yourself is remembered in the browser. The number on the right of a heading is the number of its examples.
- **Filter** with the field at the top right. Every word must appear in an example's name, description, topic or id, and while you filter every topic with a match is open. **↑ / ↓** move through the matches and **Enter** inserts the selected one.
- **Info notebooks:** an entry with an **ⓘ** symbol (after its name) has an info notebook. Click the symbol to open it in place of your notebook: it explains the chart, shows an example, and lists the first papers and important links. An info notebook is read only and is not part of your notebook folder. **Fork** copies it into your folder as a notebook you can change, and **← Back** in the bar above its cells returns to your notebook. All nine Lop Charts have one. See [Info notebooks](customising-the-template-catalogue.html#info-notebooks) for how to write them.
- **Close** the menu with the ✕, with **Esc**, or by clicking outside.
- **Change the topics** in the `lecture` list of `templates/menu.json` (see [Customising the template catalogue](customising-the-template-catalogue.html)): a topic has a title, a list of entry ids, and optionally `"collapsed": true` to start closed.

## The catalogue

The main menu has 89 entries in 12 sections, and the entry *More examples* opens a second menu with 43 more, in five groups.

### Basic cells

| Entry | Inserts |
|---|---|
| JavaScript | An empty JavaScript cell. |
| Markdown | An empty Markdown cell. |
| HTML | An empty HTML cell. |

### Data

| Entry | Inserts |
|---|---|
| SQL query | A JavaScript cell that loads `penguins` into a DuckDB client and queries it with SQL. It needs the DuckDB client of the standard library; there is no database connection in this app. Not run automatically. |
| File attachment | `await FileAttachment("data.csv").csv({typed: true})` shown in a table. Put `data.csv` into `files/` and run the cell. Not run automatically. |
| Image file | Opens a file dialog for one or more pictures (PNG, JPEG, GIF, SVG, WebP). Each is copied into `files/images/` (an existing file is never overwritten: `sketch.png` becomes `sketch-2.png`) and gets a JavaScript cell: `display(await FileAttachment("images/sketch.png").image());`. The `await` is needed: `.image()` returns a promise, and `display` alone would show `Promise {}`. |
| Cloud file | A `d3.csv(url, d3.autoType)` example with a placeholder link, as a replacement for Google/Microsoft file pickers, which are not available locally. Not run automatically. |
| Fetch from URL | A `fetch()` of a public JSON API (the latest Observable Plot releases from GitHub) shown in a table. Needs internet. |

### Tables

| Entry | Inserts |
|---|---|
| Data table | A `DataTable(data, options)` cell with a fully commented options object. See [The Data table](the-data-table.html). |
| Basic statistics | A `Stats(data, options)` cell: mean, median, standard deviation… per column and group. See [Statistics](the-data-table.html#statistics-statsdata-options). |
| JavaScript table | `Inputs.table(cars)` with a few columns: a plain sortable table without profile charts. |
| Table with sparklines | `Inputs.table(rows)` over the Pizza Paradise sales with a `trend` column whose `format` function draws a small Plot line per row (a sparkline with a dot on the last value). |
| Markdown table | A small pipe table in a Markdown cell. |
| HTML table | A hand-written `<table>` in an HTML cell. |

### Plot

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

### Maps

| Entry | Shows |
|---|---|
| Interactive map | A point map of three cities drawn with Plot's Mercator projection. (The menu text says "Leaflet", but the shipped template uses Plot; replace it with Leaflet if you need a tiled, zoomable map.) |

### Trees and networks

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

### More examples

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

### Inputs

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

### Text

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

### Graphics

| Entry | Shows |
|---|---|
| D3 starter | Scales, axes, margins and a line: a typical starting point for D3 charts. |
| SVG | A hand-written SVG graphic. |
| Canvas | Drawing on an HTML canvas. |

### Sample data

The Notebook Kit provides 12 of these datasets as ready-made variables, in every notebook and without any import (see [its system guide](https://observablehq.github.io/notebook-kit/system-guide)). They are real data, from the npm package `@observablehq/sample-datasets`, and are loaded from the internet the first time a cell uses one. LOP adds a 13th, `titanic`, which is built in. Each entry inserts a cell that shows the variable in a [Data table](the-data-table.html); the other templates use the variables directly.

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

### Imports

| Entry | Inserts |
|---|---|
| Import notebook | Comments only. Importing from other Observable notebooks is not supported here; the comments show how to import your own module from `files/` instead. Not run automatically. |
| Import library | `import * as d3array from "npm:d3-array"` followed by a use of it. |
| Require library | `const stats = await require("simple-statistics@7")` for legacy libraries. |
