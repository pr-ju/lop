// Statistical test — choose by what you want to find out; the sentence in the cell holds your columns
display(StatTest(
  // 1st argument: the data, an array of objects (here: `penguins`, the Notebook Kit's built-in sample dataset;
  // use your own variable or `await FileAttachment("data.csv").csv({typed: true})`).
  penguins,
  // 2nd argument: your choices. The cell writes them here when you press Save.
  {
    goal: "two-groups",             // "two-groups", "many-groups", "pairs", "repeated", "before-after", "relation", "categories", "vs-value" or "each"
    value: "body_mass_g",           // the number to compare (two-groups, many-groups, vs-value)
    by: "species",                  // the column that makes the groups
    groups: ["Adelie", "Gentoo"]    // the two groups to compare (two-groups)
    // x: "flipper_length_mm", y: "body_mass_g",   // two columns (before-after, relation, categories)
    // subject: "participant",     // repeated: who or what was measured under every condition (the conditions are `by`)
    // goal "each" runs the question below once for every value of the column `each` (p-values are corrected):
    // question: "two-groups",      // "two-groups", "many-groups", "repeated", "before-after", "relation", "categories" or "vs-value"
    // each: "island",
    // mu: 4000,                    // the value you expect (vs-value)
    // alpha: 0.05,                 // a p-value below this counts as a clear result (0.10, 0.05 or 0.01)
    // name: "result",              // the result becomes the variable `result`, e.g. to show it in a sentence
  }
));
