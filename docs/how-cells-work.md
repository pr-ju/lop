---
title: "3. How cells work"
nav_order: 4
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 3. How cells work
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

## Cell types

| `type` attribute | Badge | Contents |
|---|---|---|
| `module` (the default) | JS | JavaScript, evaluated with the Notebook Kit rules described below. |
| `text/markdown` | MD | Markdown. `${…}` interpolation of notebook variables works. |
| `text/html` | HTML | HTML, with `${…}` interpolation. |
| `application/x-tex` | TeX | A TeX formula, typeset as a block. |
| `text/vnd.graphviz` | DOT | A Graphviz diagram written in DOT. |
| `text/x-typescript` | TS | TypeScript: the same as a JavaScript cell, with type annotations allowed. The types are removed, not checked. See [TypeScript cells](#typescript-cells). |
| `text/x-r` | R | An R cell (the Notebook Kit's own type); with the `#JSHR>` first line an R JS Hybrid (badge HR). Only with `node server.js --rlang`; see [R](data-integration-with-r-and-python.html#r-optional). |
| `text/x-python` | Py | A Python cell (the Notebook Kit's own type); with the `#JSHR>` first line a Python JS Hybrid (badge HP). Only with `node server.js --python`; see [Python](data-integration-with-r-and-python.html#python-optional). |
| `application/vnd.observable.javascript` | OJS | Classic Observable JavaScript, such as `name = expression`. See [Known limitations](known-limitations.html). |
| `application/x-datatable` | DT | The legacy stand-alone Data table cell. It is kept only so that older notebooks still open. New tables are made with `DataTable(…)` in a JS cell. |

Markdown and HTML cells render when you leave them. Use the cell's ‹› button to show their source again.

## JavaScript cells

A JavaScript cell is the body of an ES module. The rules that matter in day-to-day use:

- **Variables are shared and reactive.** Top-level `const`, `let`, `function` and `class` declarations become *notebook variables*. Other cells can use them, in any order. When a variable changes, every cell that uses it runs again automatically.
- **Showing results.** A cell that consists of a single expression, such as `1 + 1` or `Plot.plot({…})`, shows its value. In a cell with statements, call `display(value)` for everything you want to show, because the value of the last expression is not shown on its own.
- **Inputs.** `const n = view(Inputs.range([1, 20]))` shows the input and makes its current value the variable `n`.
- **State.** `const count = Mutable(0)` creates a variable that the *declaring* cell can assign with `count.value = 1`. Other cells see each new value.
- **Blocks.** A cell that only contains a `{ … }` block keeps its local variables private. This is why the sample-chart templates are wrapped in braces: they do not leak names such as `penguins` into your notebook.
- **Standard library.** `d3`, `Plot`, `Inputs`, `htl`, `html`, `md`, `tex`, `mermaid`, `require`, `Generators`, `width` and the rest of the Observable standard library are available without importing. `width` follows the width of the cell column.

## TypeScript cells

A **TS** cell (`type="text/x-typescript"`; choose *TypeScript* in the cell's type menu) is a JavaScript cell in which you may write TypeScript syntax: type annotations, `interface` and `type` declarations, generics, `as` and `satisfies`, the non-null `!` and `import type`. Everything else works as described for [JavaScript cells](#javascript-cells): variables are shared with the other cells (a JS cell can use a name from a TS cell and the other way round), `display()` shows results, `npm:` imports work, and the cell has a console.

LOP uses the Notebook Kit's own TypeScript mode for this, which **removes the types** and runs what is left. There is no TypeScript compiler in LOP, so:

- **Types are not checked.** `const s: string = 42` runs without a message, and the editor shows no type errors and offers no completion based on types.
- **Syntax that produces code is not supported:** `enum`, `namespace` and constructor parameter properties (`constructor(public x: number)`) give the error *unsupported syntax*. Use a `const` object, a plain object or an ordinary field instead.
- **Positions:** a syntax error is marked in the code like in a JavaScript cell. For an error that happens while the cell runs, the message does not point to a place in the code.
- The editor colours TypeScript keywords (`interface`, `type`, `as`, the type names `string`, `number`, …), but it is the JavaScript highlighter, so complex type expressions look plain.

**R and Python cells** (types `text/x-r` and `text/x-python`) are described in [Data Integration with R and Python](data-integration-with-r-and-python.html).

## Files and imports

- **`FileAttachment("data.csv")`** reads a file and offers `.csv()`, `.tsv()`, `.json()`, `.text()`, `.blob()`, `.arrayBuffer()`, `.image()`, `.xml()`, `.html()`, `.xlsx()` and `.url()`. Pass `{typed: true}` to `.csv()` or `.tsv()` to get numbers and dates instead of strings. `.xlsx()` returns a workbook with `.sheetNames` and `.sheet(nameOrIndex, {headers: true})` (rows as objects, or arrays with `headers: false`). A full `https://…` address is fetched as it is. A local name is looked up next to the notebook first (for a notebook in a subfolder), then in the `files/` folder, then in the notebooks folder; if it is not found there, a file of the same name in any of their subfolders is used. The notebook `.html` files themselves are never served.
- **`import`** declarations are rewritten so that they work in the browser:
  - `import * as d3array from "npm:d3-array"` loads from jsDelivr (`/+esm`); a bare name such as `"d3-array"` is treated the same way. Packages that jsDelivr cannot bundle fall back to esm.sh.
  - `jsr:` specifiers load through esm.sh, and `https://…` URLs are used unchanged.
  - Relative paths such as `"./helpers.js"` load a local module from `files/`. `npm:` imports inside such modules work as well.
- **`await require("pkg@version")`** loads a legacy (UMD) library from npm.
