---
title: "12. Using it in VS Code"
nav_order: 13
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 12. Using it in VS Code
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

The editor also exists as a VS Code extension (folder `vscode/`). It opens files that end in **`.onb.html`** or **`.onb`** in the same notebook editor, inside an editor tab; every other `.html` file opens as usual. There is no server: the page and the extension talk by messages, and the extension answers them with the same code (`core.js`) that `server.js` uses.

<img src="screenshots/vscode_extension_light.png" alt="The LOP notebook editor inside VS Code, light theme" width="100%">

<img src="screenshots/vscode_extension_dark.png" alt="The same notebook in VS Code with a dark theme" width="100%">

**Build and install**

```sh
npm install                 # once, in the project root
cd vscode && npm install    # once: the test tooling
npm run package             # builds vscode/lop-<version>.vsix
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
| Page **Export** | **Export ▾** in the header | Command **LOP: Export as HTML Page…** (the button is hidden) |
| Editing the file elsewhere | – | Changes from the text editor, undo/redo or git appear in the notebook after a moment. |
| R and Python cells | Flags `--rlang` and `--python` | Settings `lop.r.enabled` and `lop.python.enabled` (and `lop.r.path`, `lop.python.path`), plus the commands *Check R*, *Check Python environment* and *Set up Python environment*; see [vscode/README.md](https://github.com/pr-ju/lop/blob/main/vscode/README.md#r-and-python-cells-optional). |
| Data folder | `FILES` | Setting `lop.filesFolder` (default `files`, relative to the workspace folder); the notebook's own folder is searched too. |

**Commands:** *New LOP Notebook*, *Export as HTML Page…*, *Show Log* (errors from the page are written there), *Check R*, *Check Python environment*, *Set up Python environment*.

**Worth knowing.** The extension is switched off in untrusted workspaces, because cells are programs. The runtime, the editor, the page font (Poppins) and the standard library's packages (d3, Plot, Inputs, htl, lodash, Arquero, Arrow, topojson, KaTeX, Graphviz, Mermaid, Vega / Vega-Lite, SQLite, Leaflet, JSZip, ExcelJS) are bundled, so notebooks that use only these work offline. Still loaded from the CDN, so they need a connection: `npm:` / `jsr:` imports, your own `require("package")` calls for other packages, and DuckDB. A local module in `files/` is loaded as it is: an `npm:` import *inside* it is not rewritten.

**Tests.** `cd vscode && npm test` starts a real VS Code with a temporary profile and checks, among others: rendering (chart, input, `FileAttachment`, a local module, the Data table), CSV export, edits, saving, undo and redo, changes from outside, fork, *New Notebook* and *Export as HTML*. `node test/shots.mjs <folder>` writes screenshots of the window in a light and a dark theme.
