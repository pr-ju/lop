---
title: "8. Data Integration with R and Python"
nav_order: 9
---
<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->

# 8. Data Integration with R and Python
{: .no_toc }

<details open markdown="block">
  <summary>On this page</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

R and Python run next to the JavaScript cells, on your computer, in one session per notebook and language. Their results (tables, values, plots) can go to JavaScript, and JavaScript data can go back to them. Both languages are optional and **off by default**. You switch them on with the flags `--rlang` and `--python` when you start the server, or with the settings `lop.r.enabled` and `lop.python.enabled` in the VS Code extension (see [Using it in VS Code](using-it-in-vs-code.html)). Both offer the same three ways to write code (a plain cell, a hybrid cell that mixes the language with JavaScript, and a template inside a JavaScript cell) and the same methods to get results. The R section describes them in full; the Python section describes what is different.

## R (optional)

To use R, start the server with the flag `--rlang`:

```sh
node server.js --rlang          # or: npm run start:r
                                # or: npm start -- --rlang
```

The server looks for `Rscript` (set `RSCRIPT=/path/to/Rscript` to use another one) and prints `R 4.x enabled`. If R is not installed, it says so, and R stays off. With R on, the Add cell menu (the **+** between the cells) offers three more entries after HTML: **R**, **R JS Hybrid** and **R in JavaScript**. The cell type menu offers *R* and *R JS Hybrid* only in a cell that is already an R cell, so a new R cell always comes from the Add cell menu. The notebook `notebooks/R_in_LOP.onb.html` shows everything below with running examples.

**One R session per notebook.** All R code of a notebook runs in the same R process, so variables, loaded packages and models stay available from cell to cell. The session starts when the notebook first runs R code; a notebook that never uses R never starts R. It stops after 60 minutes without use, when the server stops, or when you restart it. The small **▾** next to *Run all* in the toolbar appears in a notebook that uses R and offers **Restart R and run all**: the variables are gone after a restart, so the cells run again to rebuild them. R's working directory is the folder of the notebook, so `read.csv("data.csv")` finds a file next to the notebook, but not one in `files/`.

You can write R in three ways, and all three share the session.

**1. An R cell** (type `text/x-r`, badge *R*) holds only R code and works like the R console: what the code prints appears below the cell, followed by the plots it draws.

The printed output of R and Python is **coloured**, which makes dense statistics output easier to read. Table headers are black above grey values, and row numbers and `[1]` are muted. `NA`, `NaN` and `None` are pink, negative numbers red, strings green, `TRUE` green and `FALSE` red, and the names of tests and corrections (Friedman, Wilcoxon, ANOVA, Greenhouse-Geisser, Shapiro-Wilk, Holm, …) blue. **P-values** are coloured by significance: green below 0.05, red otherwise. This applies to columns called `p`, `p.adj`, `p.value` or `Pr(>F)` and to text such as `p = 0.012` or `p-value = 0.03`. The significance stars of an ANOVA row take the colour of that row's p-value, and `yes` and `no` in a column called `significant` are green and red. LOP recognises tables by the shape of the text and finds a column by the position of its header, so an unusual output may be coloured imperfectly. The text itself is never changed.

<img src="screenshots/r-output.png" alt="Printed R output: negative numbers red, an ANOVA table with a green p-value and its stars, a blue test name and a red p-value" width="560">

**2. An R JS Hybrid cell** (badge *HR*; Add cell → **R JS Hybrid**) combines R and JavaScript, so R can prepare the data and JavaScript can show it. The cell starts in R. A line `# JavaScript ----` switches to JavaScript, and a line `# R ----` switches back, as often as you like:

```r
cars <- head(mtcars[, c("mpg", "cyl", "hp", "wt")], 12)
plot(mpg ~ wt, data = cars)

# JavaScript ----
const cars_r = await R.csv("cars");          // an R variable as an array of objects
display(await R.image());                    // the plot the R code drew
display(Inputs.table(cars_r));

# R ----
r2 <- summary(lm(mpg ~ wt, data = mtcars))$r.squared
# JavaScript ----
display("R squared: " + (await R.json("r2")).toFixed(2));
```

As a shortcut, you don't have to type the section lines. At the start of a line, type `#js` (or `#js>`, `#javascript`) for **`# JavaScript ----`** or `#r` for **`# R ----`**, and press Tab or Enter: LOP completes the line and moves to the next one. Esc closes the suggestion instead. A section line you type yourself may use any case and spacing (for example `#js ----`), but it must end with four dashes, so that a normal comment such as `# javascript is fun` stays a comment.

The JavaScript parts are ordinary JavaScript: `const` declares notebook variables, and `display` shows things. The cell runs from top to bottom, and it runs again as a whole when a notebook variable it uses changes. **JavaScript is in charge of the output of the whole cell**, so what R prints and plots is not shown on its own. You fetch it from the session and display it, as `display(await R.image())` does in the example above; `display(await R.show())` shows everything R printed and plotted. The editor colours each part as R or JavaScript. The cell type menu switches a cell between *R* and *R JS Hybrid*; when you switch back to *R*, the JavaScript lines are kept as comments.

**In the file**, a hybrid cell is an ordinary `text/x-r` cell. Its first line is `#JSHR> R and JavaScript in one cell (LOP)`, and every JavaScript line starts with `#JS> ` (an empty one with `#JS>`). To R, RStudio and the Notebook Kit these lines are comments, so the R part runs there unchanged. LOP hides the first line and the prefixes in the editor. A `text/x-r` cell without the `#JSHR>` line is a plain R cell, in which `#JS>` lines are only comments. LOP saves a Markdown cell with a text layout the same way: as a standard cell with a wrapper that only LOP reads.

**3. R in a JavaScript cell** (Add cell → **R in JavaScript**) is the shortest way to get one R result into JavaScript code. An `R` template literal runs the R code in the session, and the method you call on it decides what you get back. The editor colours the R code as R.

```js
const cars = await R`
  cars <- head(mtcars[, c("mpg", "cyl", "hp", "wt")], 12)
  cars
`.csv();
const m = await R`mean(mtcars$mpg[mtcars$cyl == ${n}])`.json();
```

A placeholder (a dollar sign and braces, as in any template literal) inserts a JavaScript value into the R code. It takes a number, text, boolean, date, array or plain object, and turns an array of objects into a `data.frame`. For larger data, `R.set` (below) keeps the code readable.

**What you can get back.** The methods of `R` read from the notebook's session; the same methods on an `R` template run that code and read its result:

| Call | Result |
|---|---|
| `R.csv("name")`, `R.tsv("name")` | The R variable `name` (a data frame, matrix, table or vector) as an array of objects, numbers and dates typed. |
| `R.json("name")`, `R.get("name")` | Any R value as JavaScript data: a data frame as an array of rows, a list as an object (named) or array, a vector as an array, one value as itself. Written without packages. |
| `R.table("name")` | The R object `name` as a finished table to `display`: data frames, matrices, `table()` counts, `lm` and `glm` models (coefficients and fit), `anova`, `aov`, `TukeyHSD` and tests such as `t.test`. Without a name, the value of the latest run's last expression. |
| `R.text()` | What R printed. |
| `R.image()`, `R.images()` | The plot (or all plots) the R code drew, as `<img>` elements (SVG). `R.image()` throws if nothing was drawn. |
| `R.show()` | What R printed and drew, as one element to `display`. |
| ``R`code`.csv()``, ``.tsv()``, ``.json()``, ``.get()``, ``.table()``, ``.text()``, ``.image()``, ``.images()``, ``.show()`` | The same for one piece of code. `.csv()`, `.tsv()`, `.json()` and `.get()` take the value of its last expression (or a variable name as the argument). Each call runs the code once. |

**Tables.** `R.table()` shows a result as a real table instead of printed text. In an R JS Hybrid cell it goes into the JavaScript part, so RStudio sees only a comment there:

```r
model <- lm(mpg ~ wt + hp, data = mtcars)

# JavaScript ----
display(await R.table("model"));
```

Numbers show four significant digits, and p-values below 0.001 show as `< 0.001`. The element's value is the rows as objects. A table of more than 200 rows shows the first 200. Another object, such as a mixed model, must be made into a data frame first, for example with `broom::tidy()`.

**Sending data into R.** Data can also go the other way: `R.set("name", value)` creates the variable `name` in the R session from a JavaScript value, so it is the counterpart of `R.csv("name")`. The data travels in the body of the request, so large tables are fine. Because any JavaScript cell can read from one language and write into the other, JavaScript also connects R and Python:

```js
const pens = await Py.csv("df");                  // Python -> JavaScript
await R.set("pens", pens);                        // JavaScript -> R
await R`summary(lm(mass ~ flipper, data = pens))`.show();
```

| JavaScript value | In R |
|---|---|
| array of objects (rows) | `data.frame` (a column of numbers, text, booleans or dates; missing values and `null` become `NA`) |
| array of numbers, text or booleans | vector |
| plain object | named `list` |
| number, text, boolean | a single value |
| `Date` | `POSIXct` (UTC) |
| `null`, `undefined` | `NA` in a table, otherwise `NULL` |

A text that only looks like a date stays text. A column that mixes numbers and text is refused with a message.

In an R JS Hybrid cell, and in a JavaScript cell that uses `R`, `R.image()` and `R.text()` return the plot and the printed output of **that cell's own** latest R code. `R.csv("name")`, by contrast, reads a variable from the session, so it works in any JavaScript cell, even if the R code that created the variable is in another cell.

**Order.** When several cells that use R run together (Run all, or opening a notebook), they run one after the other in the order of the notebook, each waiting for the one before it. A cell that needs a variable of another cell waits until that value exists. Running a single cell again runs only that cell, so the session reflects what the cells have done so far; when in doubt, restart R and run all cells.

**The Notebook Kit's own R cells** (`<script type="text/x-r" format="csv" output="df">`) are supported as well, so that notebooks written for the Kit open in LOP. In such a cell, what the code writes to stdout is the value of the cell, read according to its `format` (`text`, `csv`, `tsv`, `json`, `html`, `xml`, `svg`, `png`, `jpeg`, `gif`, `webp`, `blob`, `buffer`), and `output` also makes that value a notebook variable. The Kit itself runs each R cell as a separate `Rscript -` when it builds a page, with no shared session and without the JavaScript lines; LOP runs these cells in the shared session. New notebooks don't need these attributes.

**Limits and safety.** A value that is not a table, such as a model object, must be converted before `.csv()`, for example with `as.data.frame()`. Exported pages do not run R. R runs with your user's rights, and the server only accepts requests from its own page on `127.0.0.1` or `localhost`, so open only notebooks you trust.

## Python (optional)

Python works like R, with the same three ways to write it and the same methods; this section describes what is different. Python runs in an environment of its own, `.venv-lop`, so nothing is installed into your system Python. You set up the environment once and then start the server with `--python`:

```sh
npm run setup:python            # once: makes .venv-lop (in the project folder) with pandas, matplotlib and numpy
node server.js --python         # or: npm run start:py
                                # or: npm start -- --python
node server.js --rlang --python # both languages: npm run start:all
```

`npm run setup:python` needs Python 3.9 or newer (`python3`) and a network connection. It installs binary packages only (about 200 MB), and you can run it again to update them. `.venv-lop` is ignored by git, and you can delete it at any time. If the environment is missing, the server says so and Python stays off. If a package is missing, the server names it, and everything works except what needs that package: `pandas` for data frames, `matplotlib` for plots.

The notebook `notebooks/Python_in_LOP.onb.html` shows everything below with running examples.

**One Python session per notebook.** As with R, the session starts when the notebook first runs Python code, and it stops after 60 minutes without use, or when you choose **Restart Python and run all** in the **▾** next to *Run all*, or when the server stops. Variables and imports stay available from cell to cell. The session runs in the folder of the notebook, so modules next to the notebook can be imported.

- **A Python cell** (type `text/x-python`, badge *Py*; Add cell → **Python**) works like a Jupyter cell: what the code prints appears below the cell, followed by the value of its last expression (unless the line ends with `;`) and every matplotlib figure it draws.
- **A Python JS Hybrid cell** (badge *HP*; Add cell → **Python JS Hybrid**) works exactly like the R JS Hybrid, with `# Python ----` instead of `# R ----`; `#js` and `#py` complete the section lines. In the file it is a `text/x-python` cell whose first line is `#JSHR> Python and JavaScript in one cell (LOP)` and whose JavaScript lines start with `#JS> `, so Python and the Notebook Kit see only comments.
- **Python in a JavaScript cell** (Add cell → **Python in JavaScript**) uses a `Py` template literal. The editor colours the code as Python, and you can indent multi-line code to match the surrounding JavaScript, because LOP removes the common indentation before Python runs it.

```js
const cars = await Py`
  import pandas as pd
  pd.DataFrame({"x": range(1, 9), "y": [2, 3, 5, 4, 8, 9, 7, 12]})
`.csv();
const squares = await Py`[i * i for i in range(${n})]`.json();
```

A placeholder works as in R but produces Python: `null` becomes `None`, a date a `datetime`, and an array of objects a list of dicts.

**Tables.** `Py.table("name")` shows a result as a real table, like `R.table` in R. In a Python JS Hybrid cell it goes into the JavaScript part:

```python
import pandas as pd
cars = pd.DataFrame({"cyl": [4, 4, 6, 6], "mpg": [30.4, 22.8, 21.4, 19.2]})
summary = cars.groupby("cyl")["mpg"].agg(["count", "mean"])

# JavaScript ----
display(await Py.table("summary"));
```

It takes DataFrames, Series, NumPy arrays, lists and dictionaries, fitted statsmodels models (coefficients and fit) and SciPy test results. statsmodels and SciPy are not part of `npm run setup:python`, so install them into `.venv-lop` if you need them.

**Sending data into Python.** `Py.set("name", value)` creates the variable `name` from a JavaScript value, like `R.set` but with Python types: an array of objects becomes a **list of dicts**, an object a `dict`, an array a `list`, a `Date` a `datetime` (UTC), and `null` becomes `None`. If you want a pandas DataFrame instead of a list of dicts, add the option `{as: "dataframe"}`: `Py.set("df", rows, {as: "dataframe"})`.

**What you can get back** is the same as for R, with `Py` instead of `R`: `Py.csv("df")`, `Py.tsv("df")`, `Py.json("name")`, `Py.get("name")`, `Py.text()`, `Py.image()`, `Py.images()` and `Py.show()`, and the same methods on a template. There, `.csv()`, `.tsv()`, `.json()` and `.get()` take the value of the last expression or, if the code ends with an assignment, the assigned value; a variable name as the argument reads that variable instead. `csv` and `tsv` accept a pandas DataFrame or Series (a named index, as after `groupby`, becomes a column), a list of dicts, a dict of lists, a list of lists, a numpy array or a list of values. `json` also takes dicts, lists, numpy values and dates, and turns `NaN`, `NaT` and `None` into `null`. Plots arrive as SVG. The order of the cells and the Notebook Kit's own cells work as described for [R](#r-optional). A Python error shows its last line (the exception) first and the traceback below it.

**Limits and safety** are the same as for R: Python runs with your user's rights, the server only accepts requests from its own page, and exported pages do not run Python.

---
