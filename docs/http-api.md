---
title: "12. HTTP API"
nav_order: 13
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 12. HTTP API
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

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
