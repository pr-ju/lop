// SQL query — Query a database
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  // Needs the DuckDB client from the Observable standard library.
  const db = await DuckDBClient.of({penguins});
  const summary = await db.sql`SELECT species, COUNT(*) AS n, AVG(body_mass_g) AS mean_mass FROM penguins GROUP BY species`;
  display(Inputs.table(summary));
}
