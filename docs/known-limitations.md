---
title: "15. Known limitations"
nav_order: 16
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 15. Known limitations
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

- **Classic `viewof` and `mutable` cells** are not supported. Rewrite them as `const x = view(Inputs.…)` and `const x = Mutable(…)` in a JavaScript cell.
- **Importing from other Observable notebooks** (`import … from "@user/notebook"`) is not supported. Use an `npm:` import, or put a module into `files/`.
- **Not supported yet (Notebook Kit format):** **SQL cells** (`application/sql`, `application/sql+view`, `database`) and **data loader cells** of the `node` type (the `r` type works with `--rlang`, see [R](data-integration-with-r-and-python.html#r-optional), the `python` type with `--python`, see [Python](data-integration-with-r-and-python.html#python-optional)). They are read and written back unchanged, but LOP runs them as JavaScript, so they fail or do nothing. There is no *Convert to SQL* either, and the *SQL query* template only provides sample data. Google and Microsoft cloud-file pickers are not available.
- **TypeScript cells** only have their types removed: there is no type checking, and `enum`, `namespace` and constructor parameter properties are not supported (see [TypeScript cells](how-cells-work.html#typescript-cells)).
- **`readonly` notebooks** only have their editing controls hidden: keyboard shortcuts that change the notebook still work, and the server does not refuse changes from other tools (see [Readonly notebooks](a-tour-of-the-editor.html#readonly-notebooks)).
- **Data table:** resizing a chart selection after it has been made, and the ⋮ column menu of the original, are not implemented.
- **Export:** local modules (`import … from "./helpers.js"`) are not embedded in an exported page; use `npm:` imports in notebooks you want to export. Data files are only embedded when `FileAttachment` is called with a literal file name. A cell that reads a table by its `name` may show a short "is not defined" message while the table is still loading. Legacy `application/x-datatable` cells are left out of an export.
- **Undo in the browser version** exists only for deleting a cell (the Undo message, Cmd/Ctrl+Z, and the Deleted cells list); there is no undo or redo for other cell operations such as moving, merging or resizing. The browser's own undo works inside a code editor. (In VS Code, undo and redo work on the whole file, because every change is an edit of the document.)
- **Side-by-side cells:** the notebook's `width` (used by charts that fill the page) is the width of the whole notebook, not of the cell, so give a chart in a narrow cell an explicit width. A cell leaves a row only by moving it up or down; there is no separate "split out of the row" button. The merge button builds rows of at most six cells, and dragging keeps each cell at least 10% wide; a file edited by hand can hold more or less. Rows whose widths do not add up to 100 are left as they are when a notebook is opened, and all rows are tidied (scaled to 100) the first time any cell is moved, merged or deleted.
- **Cells run in your browser** with the same reach as any page you open. Run only notebooks you trust.
