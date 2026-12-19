// Linear diagram (Lop) — Sets as lines: an element belongs to a set where its line is drawn, built from Plot's own marks
// After: J. Rodgers, G. Stapleton and P. Chapman: Visualizing Sets with Linear Diagrams. ACM Transactions on Computer-Human Interaction 22(6), 2015.
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed); the elements are nations
  // Lop.linear is a mark like Plot.areaY, and it takes part in a Coordinator like the other Lop Charts. The sets are defined as in Lop.upset and Lop.burger. Options:
  //   sets      what the sets are: columns with true / false (["fencing", "golf"]), an object of tests, [{name, test}], or one column that lists the sets of every row
  //   attr      instead of sets (never both): categorical columns; every value is a set
  //   fill      a column (or a function): the elements get its colour (a run ends where the value changes); or a CSS colour. Without it every set has a colour of Plot's colour scale
  //   order     the order of the columns: "pattern" (default: by the first set, then the next, which gives long lines), "size", "degree" or "sets"
  //   title     the name of an element (a column or a function): under the columns (up to 100) and in the tooltip
  //   minSize, limit, labels ({column: "name to show"}), tip: true for tooltips
  // Every row is a column of the diagram, so a row must be an element (a nation, not an athlete). Rows in no set are left out.
  // Click a line: its rows; click a column: the elements of that combination; click a set name: all rows in the set; Shift / Ctrl / Cmd adds or takes away.
  // Give a Coordinator instead of the data (const co = Coordinator(nations)) and other charts and the Data table show the selection.
  const sports = ["fencing", "golf", "judo", "rowing", "sailing", "shooting", "tennis"];
  const nations = d3.rollups(olympians.filter((d) => sports.includes(d.sport)), (v) => ({athletes: v.length, sports: new Set(v.map((d) => d.sport))}), (d) => d.nationality)
    .sort((a, b) => d3.descending(a[1].athletes, b[1].athletes)).slice(0, 60)
    .map(([nation, v]) => ({nation, athletes: v.athletes, ...Object.fromEntries(sports.map((s) => [s, v.sports.has(s)]))}));

  display(Plot.plot({
    title: "Linear diagram: which nations sent athletes to which sports",
    color: {legend: true},
    marks: [Lop.linear(nations, {sets: sports, title: "nation", tip: true})]
  }));

  // The same with categorical columns: every value of species, island and sex is a set, every penguin a column, coloured by species
  display(Plot.plot({
    title: "Linear diagram: penguins",
    color: {legend: true},
    marks: [Lop.linear(penguins, {attr: ["species", "island", "sex"], fill: "species", tip: true})]
  }));
}
