<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/logo-dark.png">
    <img alt="LOP: Local Observable Plot" src="images/logo-light.png" width="420">
  </picture>
</p>

# LOP: Local Observable Plot, for VS Code

Opens Observable Notebook Kit notebooks — files ending in **`.onb.html`** or **`.onb`** — in a notebook editor inside VS Code: reactive cells, charts, inputs, Markdown / HTML / TeX / DOT cells, and the Data table.

The file stays plain Notebook Kit HTML, so saving, undo/redo, the dirty marker, Source Control diffs and "Reopen Editor With… → Text Editor" all work as for any other file.

## Use

1. Install the `.vsix` (Extensions view → `…` → *Install from VSIX…*).
2. Open a `*.onb.html` or `*.onb` file. The extension is the default editor for both; **Reopen Editor With… → Text Editor** shows the raw file.
3. Command Palette → **Create: New LOP Notebook** (also in File ▸ New File… and the Explorer's folder menu) creates `Untitled-1.onb.html` in the workspace folder and opens it.

Commands: *New LOP Notebook*, *Export as HTML Page…* (a stand-alone page with the data files embedded), *Print / Save as PDF…*, *Show Log*. The last two are also in the **Export** menu of the notebook (the HTML page as **Standalone HTML page**), which can save a copy of the **Notebook file** too. *Print / Save as PDF…* writes a print preview to a temporary file and opens it in your default browser, where you choose the layout and print or save a PDF; it needs an internet connection. **LaTeX** in the same menu saves a `.zip` with `main.tex`, the figures and the tables; it loads its PDF libraries from the internet.

## Cells: buttons, side by side, undo

The cell buttons are the same as in the browser version (the page is shared; the main `README.md` describes them in full). Hover the left margin of a cell: next to the cell are **Run**, **show / hide code** and **⋯**; **⋯** opens a second column to its left with **output** on/off, the cell **type**, **move up / down**, **merge with the row above** and **delete** (first click arms it, the cell's border turns red, the second click deletes).

- **Side by side.** A cell can have a **width** in percent (`<script id="2" type="module" width="50">` in the file). Cells with a width sit next to each other until their widths add up to 100; the next one starts a new row. No width, or 100, is a row of its own. The **merge** button moves a cell into the row above and splits the row evenly (50 / 50, then 34 / 33 / 33, then 25 each, up to six); dragging a cell's **left border** (the pointer becomes ↔) moves the line between it and the cell before it. A click on that border still shows or hides the code. *Export as HTML Page…* keeps the layout.
- **Undo a deletion.** After a delete, "Cell N deleted · **Undo**" appears at the bottom left for 12 seconds; its button restores the cell (and its row) at its old position. VS Code's own **Edit ▸ Undo** (Cmd/Ctrl+Z) brings a deleted cell back as well, because deleting a cell is an ordinary edit of the file.
- **Deleted cells list.** Every deleted cell is kept in the workspace folder, in `.vscode/lop/trash/` (one small `.json` file per notebook, in a subfolder named after the notebook's folder), and listed under the button **Deleted cells** at the end of the notebook, newest first, with **Restore**, a ✕ per entry and **Delete all** (two clicks). A few seconds after a notebook is shown (never while it opens), entries older than **30 days** are removed for real; a file left empty, and its folder, go too. This check runs at most once every 6 hours. The files are small, so it does not matter if they end up in git. A notebook that is in no workspace folder keeps its list in a `.vscode/lop/trash/` next to the notebook. (VS Code's own Edit ▸ Undo also brings a deleted cell back, but then its entry stays in the list until you remove it with its ✕.)

## Theme

The editor page follows your **VS Code theme**: it uses the editor's own background and text colours, so it matches dark, light and high-contrast themes, and it changes when you switch themes. (Libraries that draw their own white background, such as Vega-Lite or Mermaid, keep it.)

## Data files and modules

`FileAttachment("x.csv")`, the Data table's file source and `import … from "./x.js"` look in the **`lop.filesFolder`** folder (default `files`, relative to the workspace folder) and in the notebook's own folder.

## R and Python cells (optional)

Both are **off by default**; they run code on your computer, so you switch them on yourself. Everything works as in the web app (see the main README: [R](../README.md#r-optional), [Python](../README.md#python-optional)), except that the settings replace the command-line flags, and the Add menu offers the cells only when they are on. Open the notebook again after changing a setting.

| Setting | What it does |
|---|---|
| `lop.r.enabled` | Switch on R cells. |
| `lop.r.path` | The `Rscript` program. Empty: LOP looks on the PATH and in the usual install places. |
| `lop.python.enabled` | Switch on Python cells. |
| `lop.python.path` | A virtual environment (its folder) or a Python program. Empty: see below. |

Three commands in the Command Palette help with the set-up:

- **LOP: Check R** looks for R and says what it found. If there is none, it gives install advice for your system (it never installs anything) and lets you point to an `Rscript`.
- **LOP: Check Python environment** lists every Python it can find (the setting, LOP's own environment, a `.venv` of the workspace, the system Python) with its version and whether pandas, matplotlib and numpy are there. Pick one to use it, or choose a virtual environment yourself.
- **LOP: Set up Python environment** first checks the same places. If nothing complete is there, you can use an existing virtual environment (nothing is installed), or let LOP create its own in the extension's storage folder; it says first that this downloads about 200 MB, once, and leaves your system Python alone.

Without a setting, LOP uses its own environment, then a complete environment it finds (a `.venv`, `venv` or `env` folder of the workspace, then the system Python). A Python you named in the setting is used even when packages are missing: plain Python works, data frames need pandas and plots need matplotlib. A language session lives as long as its notebook is open (or until the cell's *Restart* button). R and Python run only in a trusted workspace, in desktop VS Code.

## Building and installing

See `HOWTO.md` in the `vscode/` folder: `npm install` in the project root, then `npm run package` here, then install the `.vsix`.

## Where the code lives

Only the extension-specific part is in this folder. The rest is shared with the browser app in the project root, and the build pulls it in.

**In `vscode/`:**

| File | What it is |
|---|---|
| `src/extension.js` | The extension: custom editor, messages to the page, saving, commands |
| `package.json` | Manifest, commands, settings |
| `build.mjs` | Build script |
| `test/` | Extension tests (`npm test`) |
| `HOWTO.md`, `README.md` | Docs |
| `dist/`, `media/`, `*.vsix` | Generated by the build |

**In the project root (shared with the browser app):**

| File | What it is |
|---|---|
| `core.js` | API logic, also used by `server.js`. Imports `format.js`, `ojs.js`, `imports.js`, `export.js` |
| `format.js` | Reads and writes Notebook Kit HTML (also imported by `extension.js`) |
| `index.html`, `editor.js`, `datatable.js`, `dtcode.js`, `exportclient.js` | The page shown in the webview |
| `templates/` | The "Add cell" menu and its examples |

`build.mjs` bundles the root JS modules into `dist/extension.cjs` and copies the page files and templates into `media/`. The `.vsix` contains the finished result and works on its own.

This folder alone is not buildable: `extension.js` imports `../../core.js`, and the build reads the page files from the parent folder. Changes to the editor or `datatable.js` apply to both versions, but the extension only picks them up after you rebuild.

## Good to know

- Cells are programs. The extension is disabled in untrusted workspaces.
- Works offline for everything in Observable's standard library: the runtime, the editor, the page font and the packages behind `d3`, `Plot`, `Inputs`, `htl`, `_` (lodash), `aq` (Arquero), `Arrow`, `topojson`, `tex` (KaTeX), `dot` (Graphviz), `mermaid`, `vl` (Vega-Lite), `SQLite`, `L` (Leaflet) and `JSZip` are files inside the extension (about 8 MB; `vscode/media/lib`). Each build downloads the newest release with the same major version as the runtime expects; `media/versions.json` lists them. The runtime's 12 **built-in sample datasets** (`penguins`, `cars`, `olympians`, `pizza`, …, used by many examples) are bundled as well (about 6 MB; `vscode/media/datasets`): the page answers the runtime's requests to Observable's file host from these copies, and the runtime itself is not changed. The exceptions are the Sankey and map examples: they are fetched from the internet when a cell first uses them, so those examples need a connection (the rest of the extension does not).
- Needs an internet connection: `npm:` and `jsr:` imports, your own `require("package")` of anything else, and DuckDB (tens of MB of WebAssembly, so not bundled). *Export as HTML Page…* also makes a page that loads the runtime from the CDN when it is opened.
- Local `.js` modules are loaded as they are: an `npm:` import *inside* such a module is not rewritten (it is in the browser version).
- Requires a local (non-virtual, non-web) VS Code window.

## License

Copyright (c) 2026 pr-ju. Free for noncommercial use, including education, research and personal use, under the [PolyForm Noncommercial License 1.0.0](LICENSE). If you pass it on or publish a changed version, keep the license and notice and make clear that it comes from [LOP, github.com/pr-ju/lop](https://github.com/pr-ju/lop). Commercial use needs the author's agreement: pr-ju@gmx-topmail.de. Bundled libraries keep their own licences: see [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).
