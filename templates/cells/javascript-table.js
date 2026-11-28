// JavaScript table — Shows rows from a tabular dataset
{
  // cars: the Notebook Kit's built-in sample dataset (no data cell needed)
  display(Inputs.table(cars, {
    columns: ["name", "cylinders", "power (hp)", "economy (mpg)"],
    sort: "economy (mpg)",
    reverse: true
  }));
}
