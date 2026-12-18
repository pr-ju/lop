---
title: "9. Course Material"
nav_order: 10
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 9. Course Material
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

LOP can serve as the home of a course. If you teach with it, you put your slides, exercises, videos and notebooks into a **course folder**, and a **Course** button in the toolbar gives your students one panel that lists all of it, lecture by lecture. The button is there only if you have set up a course. Without one, LOP looks exactly as before.

## Setting up a course

A course is a folder inside the `courses/` folder of your project folder. It has a content file, `course.md`, and a `material/` folder with the files that the content file names:

```
courses/
├── infovis/
│   ├── course.md                       the content file
│   └── material/
│       ├── 01-introduction.pdf
│       ├── 01-scatterplots.onb.html    a notebook, read only
│       └── ex1.pdf
└── python/
    ├── course.md
    └── material/
```

You can keep several courses next to each other. The folder name does not matter to the students: the panel shows the title from the content file. If you want the `courses/` folder somewhere else, name it with the environment variable `COURSES` (the browser version) or the setting `lop.coursesFolder` (the VS Code extension); see [Configuration](configuration.html) and [Using it in VS Code](using-it-in-vs-code.html).

The Course button appears right of the **Notebooks** button as soon as `courses/` holds a folder with a `course.md`. LOP reads the course again every time the panel opens, so you can edit the content file while the server is running.

## The content file

`course.md` is a Markdown file that you edit like any text. Its `#` heading is the title of the course, every `##` heading is one lecture, and under a lecture you write one `key: value` line for each thing that belongs to it:

```markdown
# InfoVis 2026

Welcome to the course. Questions go to the forum.

## 1. Introduction
notes: Data types and the visualization pipeline
slides: 01-introduction.pdf
video: https://example.org/videos/lecture-01
exercise: [Exercise 1](ex1.pdf)
notebook: 01-scatterplots.onb.html
reading: [Tufte, The Visual Display of Quantitative Information](https://example.org/tufte)

## 2. Perception and colour
slides: 02-perception.pdf
slides: 02-extra.pdf
assignment: [Assignment 1: colour](https://moodle.example.org/assign/1)
```

- **Keys:** `slides`, `video`, `exercise`, `assignment`, `notebook`, `reading`, `data` and `link`. A key only decides the small label in front of an entry, so you can use any other word as a key as well. Every key is optional.
- **Notes:** `notes` is a line of text that is shown under the title of the lecture. A line without a key is a note too. Text between the `#` heading and the first lecture is shown at the top of the panel.
- **Several entries:** repeat the key on another line, as with `slides` above.
- **Label:** an entry is a file name, a web address or a notebook, optionally written as a Markdown link, `[label](target)`. Without a label, LOP shows the file name, the title of the notebook or the host name of the web address.
- **What an entry points to:** an address that starts with `https://` or `http://` is a web link and opens in a new tab. A file name ending in `.html` is a notebook. Everything else is a file. LOP looks for files and notebooks in the `material/` folder first and then in your project folder, so a notebook that lives in your project folder needs no copy.
- **Mistakes:** an entry whose file does not exist is shown greyed out and struck through, so a typo is easy to find. Files in `material/` that the content file does not mention are listed at the end under *More material*, so a forgotten entry never hides a file.

## What your students see

The **Course** button (a university building) opens a wide panel, like the Chart Collection. With more than one course, the course titles are tabs at the top, and the panel remembers the last one you used. Every lecture is one row: its title and notes on the left, and right next to them its entries as small buttons. A symbol in front of each entry shows what it is (slides, video, exercise, assignment, notebook, reading, data or link), and hovering shows the same in words.

- **Files** (slides, exercises, data) open in a new tab. A PDF shows in the browser's viewer, from where students can also save it. In the VS Code extension, files open in their usual program.
- **Web links** (videos, readings, assignments) open in a new tab.
- **Notebooks** from `material/` open in place of the notebook you were working in. They are read only, with a bar above the cells and **← Back** to return, like the [info notebooks](customising-the-template-catalogue.html#info-notebooks). **Fork** copies one into the student's project folder as a notebook they can change. A notebook from the project folder opens like any other notebook.

The notebooks in the `courses/` folder are not part of the student's own notebook list and project panel.

## Handing a course out

Everything is in the `courses/` folder, so you hand it out by copying that folder, for example in a zip file. If the folder is missing or has no `course.md`, the button does not show.

For the VS Code extension there is a second way: you build the course **into the extension file**, so your students install one file and get the Course button without a folder of their own, and without seeing where the material is stored. See [Shipping a course with the extension](using-it-in-vs-code.html#shipping-a-course-with-the-extension).

LOP never puts your course material into the repository: every folder named `courses/` is git-ignored.

## Writing the material notebooks

A notebook in `material/` is an ordinary notebook file. As with the [info notebooks](customising-the-template-catalogue.html#info-notebooks), you write it in LOP, copy it into the `material/` folder, and add the word `readonly` to its `<notebook>` tag (`<notebook theme="air" readonly>`). The info notebooks of the Lop Charts are part of LOP and open from the Chart Collection, so you do not need to copy them into a course.

---
