---
title: "1. Quick start"
nav_order: 2
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 1. Quick start
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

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
- `coordinator-demo.onb.html`: several charts and a Data table that share one selection (see [Linked Charts](the-data-table.html#linked-charts-and-coordinated-interactions-the-coordinator)).
- `R_in_LOP.onb.html` and `Python_in_LOP.onb.html`: the ways to use R and Python in a notebook. They need R or the Python environment, and the server flag `--rlang` or `--python`; see [R](data-integration-with-r-and-python.html#r-optional) and [Python](data-integration-with-r-and-python.html#python-optional).
- `LaTeX_in_LOP.onb.html`: a short report with captions, labels and references, ready for the [LaTeX export](a-tour-of-the-editor.html#latex-export).

If the notebooks folder contains no notebook at all, for example because you pointed `NOTEBOOKS` at a new folder, the server writes a small `hello.html` into it. Its slider sets the number of bars in a chart in the next cell, and moving it shows the core idea of a reactive notebook: only the cells that depend on the slider run again. The notebook also has a LaTeX formula and a button that counts clicks in a `Mutable`.

> **A word on security.** A notebook cell is arbitrary JavaScript, and the server can read and write files in its folders. For that reason it only listens on `127.0.0.1`. Do not change `HOST` to expose it to a network, and only open notebooks you trust.
