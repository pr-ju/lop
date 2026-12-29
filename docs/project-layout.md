---
title: "14. Project layout"
nav_order: 15
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 14. Project layout
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

| File or folder | Purpose |
|---|---|
| `server.js` | The HTTP server: static routes, file and module serving; the API itself comes from `core.js`. |
| `session.js` | The language sessions of `--rlang` and `--python`: one process per notebook, requests one after the other, plots collected as SVG. Only the server uses it. |
| `rlang.js`, `pylang.js` | The driver scripts (and serialisers) of the R and the Python process. `pylang.js` also finds the Python environment `.venv-lop`. |
| `tools/setup-python.mjs` | `npm run setup:python`: makes `.venv-lop` and installs pandas, matplotlib and numpy into it. |
| `core.js` | What the page asks of "the other side", independent of how it is reached: the API routes, cell compilation, data files, templates, fork. Used by `server.js` and by the VS Code extension. |
| `tools/libs.mjs` | Downloads the page's libraries (runtime, d3, Plot, …) for offline use; the extension's build uses it. |
| `vscode/` | The VS Code extension ([Using it in VS Code](using-it-in-vs-code.html)): `src/extension.js`, `build.mjs`, tests. Its `dist/` and `media/` folders are build output. |
| `index.html` | The entire user interface: cells, gutter, Add cell menu, runtime, search, saving. |
| `lop-marks.js` | The Lop Charts (`createLop(Plot, d3)`) and the `Coordinator` for linked charts, with `Lop.highlight` and `Lop.brush`. |
| `lop-data.js` | LOP's own sample data (`titanic`). |
| `course.js` | Reads the content file `course.md` of a course ([Course Material](course-material.html)). |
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
| `templates/` | The Add cell menu catalogue ([Customising the template catalogue](customising-the-template-catalogue.html)). |
| `notebooks/` | Your notebooks. Created on first start. |
| `files/` | Your data files and local modules. Created on first start. |
