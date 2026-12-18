---
title: "7. Customising the template catalogue"
nav_order: 8
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 7. Customising the template catalogue
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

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
| `type` | The cell type to insert (see [Cell types](how-cells-work.html#cell-types)). |
| `d3` | Set to `true` to show a grey **D3** badge beside the name: the template is drawn with D3 instead of Plot. |
| `run` | Set to `false` if the cell needs your input first. It is inserted but not run. |

The extension of the source file follows the type: `module` → `.js`, `text/markdown` → `.md`, `text/html` → `.html`, `application/x-tex` → `.tex`, `text/vnd.graphviz` → `.dot`, `application/x-datatable` → `.json`; any other type uses `.js`. An entry whose source file is missing or empty inserts an empty cell of that type.

### Adding a template step by step

This is how a new example gets into the Add cell menu and into the Chart Collection. The example is a *Rose chart* with the id `rose-chart`.

1. **Write the cell** as `templates/cells/rose-chart.js` (the extension follows the cell type, see above). Develop it first in a scratch notebook, then copy it. The conventions of the shipped templates:
   - The first line is `// Rose chart — Cyclical values as wedges of different lengths`: name, a dash, a short description. The menu does not read it, but it is what the inserted cell shows first.
   - If the cell cites a method or a paper, put an `// After: authors, title, venue, year` line under it.
   - Wrap the code in a `{ … }` block, so that the names it declares (`const data = …`) stay local and cannot clash with the notebook's other cells.
   - Use a [built-in sample dataset](the-add-cell-menu.html#sample-data) (`penguins`, `weather`, `pizza`, …) as a plain variable: no data cell, no file. Say which one in a comment (`// weather: the Notebook Kit's built-in sample dataset`). Real data has gaps (missing values, `NaN`), so filter them where they would break the code.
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
6. **Ship it.** In this repository, add a row for the entry to the catalogue tables of this README (and keep the counts in [Using the menu](the-add-cell-menu.html#using-the-menu) right). The VS Code extension copies `templates/` when it is built (`npm run package` in `vscode/`), so a new template reaches the extension with the next build.


## Info notebooks

An info notebook explains one chart of the catalogue: what it shows, how to read it, an example, the first papers and important links. It is an ordinary notebook file, `templates/info/<id>.onb.html`, named after the id of its entry in `menu.json`. If the file exists, the entry gets the **ⓘ** symbol in the Chart Collection; nothing else needs to be registered.

Info notebooks are read only for everyone. The server refuses to change them, they never appear in the notebook list or the project folder, and their address is `#@info/<id>`. The bar above the cells offers **← Back** to the notebook you came from, and **Fork** makes a changeable copy in the project folder.

To write or change one, work on a normal notebook and copy it into place:

1. **Start from a copy:** open the info notebook and click **Fork**, or start a new notebook.
2. **Edit it** like any notebook. The shipped ones are concise: an introduction, the example, *How to read it*, a variant, *Strengths and limits*, *Papers* (with DOI links) and *Links*.
3. **Copy it into place** as `templates/info/<id>.onb.html` and add the word `readonly` to its `<notebook>` tag (`<notebook theme="air" readonly>`). The title in the file is the one shown, so remove the " Fork" that the fork added.

Info notebooks run in the browser like any notebook, but R and Python cells do not run in them. The VS Code extension ships them with its copy of `templates/`.

**Shared sample data (optional).** `menu.json` may also contain a `datasets` object, and items may list the names they `needs`. LOP then inserts the dataset cell in front of the template if no cell defines that name yet. The shipped catalogue does not use it: its templates use the Notebook Kit's built-in sample datasets.

---
