// Data table — Filter, sort and summarize tabular data
display(DataTable(
  // 1st argument: the data, an array of objects (here: `penguins`, the Notebook Kit's built-in sample dataset;
  // use your own variable or `await FileAttachment("data.csv").csv({typed: true})`).
  penguins,
  // 2nd argument: options. Everything is optional; remove or add lines as you like.
  // The Save button of the table writes filters, sort, columns, slice, types and widths into this object,
  // the "+" button adds new columns to `derive`, and the name field writes `name`.
  {
    // ---- data -------------------------------------------------------------------------------
    // name: "pens",                 // other cells can use the shown rows (with derived columns, filters,
    //                               // sort, search...) as the variable `pens`
    // derive: {                     // extra columns: (row, index) => value, or an expression string
    //   difference: (row) => row.column_a - row.column_b,    // column_a, column_b: replace with columns of your data
    //   ratio: "row.column_a / row.column_b"                 // `row` (or `d`), `index`; other cells' names work too
    // },                            // (the "+" button in the table adds columns here by itself)

    // ---- starting state (also what Save writes) -------------------------------------------
    // filters: [{col: "species", op: "is", value: "Adelie"}],   // ops: string "is", "is not", "contains", "does not contain",
    //                                                    //   "is in", "is not in", "is null", "is not null"
    //                                                    // number: "=", "≠", "<", ">", "<=", ">=", "is in", ...
    //                                                    // date: "is before", "is after", "is on or before", "is on or after"
    //                                                    // boolean: "=", "≠", "is null", "is not null"
    // sort: [{col: "body_mass_g", dir: "desc"}],            // dir: "asc" | "desc"; several entries = tie-breakers
    // columns: ["species", "island", "body_mass_g"],      // show only these columns (in the data order)
    // slice: [0, 100],                                   // show rows from (included) to (excluded); null = to the end
    // types: {species: "string", island: "string"},            // override the detected type: "string", "number", "integer",
    //                                                    //   "date", "boolean", "object"
    // widths: {island: 200},                              // column widths in px (columns you resized)

    // ---- appearance (all sizes in px) -------------------------------------------------------
    height: 400,                     // maximum height of the table body, it scrolls beyond that (default 620)
    // profileHeight: 30,            // height of the summary charts in the column headers
    // rowHeight: 20,                // height of a table row
    // lineHeight: 1.2,              // line-height factor of the cell text (default: the row height)
    // columnWidth: 150,             // default width of a column
    // minColumnWidth: 70,           // narrowest / widest a column may be (also when dragging)
    // maxColumnWidth: 400,
    // indexColumnWidth: 44,         // width of the row-number column
    // rootFontSize: 13,             // font size of the cells and headers
    // columnLabelFontSize: 13,      // font size of the column names
    // color: "#333",                // text colour of the cells
    // fontFamily: "Inter, sans-serif",
    // toolbar: false,               // hide the Filter / Columns / Sort / Slice bar
  }
));
