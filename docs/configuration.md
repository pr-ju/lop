---
title: "11. Configuration"
nav_order: 12
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 11. Configuration
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

Everything is configured through environment variables, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | The port to listen on. |
| `HOST` | `127.0.0.1` | The address to bind. Keep it local; see the security note in [Quick start](quick-start.html). |
| `NOTEBOOKS` | `./notebooks` | The folder with the notebook `.html` files. |
| `FILES` | `./files` | The folder for data files and local modules used by `FileAttachment` and `import`. |
| `TEMPLATES` | `./templates` | The folder with the Add cell menu catalogue. |
| `COURSES` | `./notebooks/courses` (the `courses` folder inside `NOTEBOOKS`) | The folder with your courses (see [Course Material](course-material.html)). The Course button shows only if it holds a course. |
| `RSCRIPT` | `Rscript` | The R to use for R cells (only with the `--rlang` flag; see [R](data-integration-with-r-and-python.html#r-optional)). |

Two command-line flags switch on the optional languages: **`--rlang`** for R cells (if R is installed) and **`--python`** for Python cells (after `npm run setup:python`). You can combine them.

```sh
NOTEBOOKS=~/analysis FILES=~/analysis/data PORT=4000 npm start
```
