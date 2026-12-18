---
title: "10. The notebook file format"
nav_order: 11
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 10. The notebook file format
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

A notebook is a plain HTML file. Cells are `<script>` elements inside `<notebook>`:

```html
<!doctype html>
<notebook theme="air">
  <title>Hello, notebook</title>
  <script id="1" type="text/markdown">
    # Hello, notebook
  </script>
  <script id="2" type="module" pinned>
    const n = view(Inputs.range([1, 20], {label: "Bars", value: 8}));
  </script>
</notebook>
```

- `type` is the cell type; it defaults to `module`.
- `pinned` means the cell's code is open in the editor.
- `hidden` means the cell's output is hidden.
- `width` is a percentage between 1 and 99: the cell's share of a row, so that cells can sit side by side (`width="50"` twice is two half-width cells). No `width`, or 100, means a row of its own. Cells with a width are placed left to right in file order until their widths add up to 100; the next one starts a new row. See *Cells side by side* in section 2.
- Any other attribute on a cell is read and written back unchanged.
- A Markdown cell with a Text layout is saved as the Markdown inside a `<div class="lop-text" style="…">` (see [Cells and their gutter](a-tour-of-the-editor.html#cells-and-their-gutter)); it is part of the cell's text, not an attribute.
- The `theme` of `<notebook>` is preserved.
- A literal `</script>` inside a cell's source is escaped when saving and restored when loading. Cell sources are indented by four spaces in the file and unindented on load.
- A notebook's name is its path in the notebooks folder without `.html`, for example `intro` or `lectures/week1/intro`. No part of the path may be empty or start with a dot.
