// Basic statistics — mean, median, standard deviation… per column and, if you like, per group
display(Stats(
  // 1st argument: the data, an array of objects (here: `penguins`, the Notebook Kit's built-in sample dataset;
  // use your own variable or `await FileAttachment("data.csv").csv({typed: true})`).
  penguins,
  // 2nd argument: options. Everything is optional; remove or add lines as you like.
  {
    columns: ["culmen_length_mm", "flipper_length_mm", "body_mass_g"],   // what to describe (default: every numeric column)
    by: "species",                  // one group per value of this column (remove the line for the whole data)
    measures: ["n", "missing", "mean", "sd", "min", "median", "max"],
    //   the default list; also available: "unique", "sum", "se" (standard error), "variance", "cv" (sd / mean),
    //   "q1", "q3" (quartiles), "iqr" (q3 − q1), "range" (max − min)
    // digits: 2,                    // decimals shown (default 3)
    // name: "summary",              // the result rows become the variable `summary`, e.g. for a Plot in another cell
  }
));
