// Chart — Quick plots without code
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    marks: [Plot.auto(penguins, {x: "flipper_length_mm", y: "body_mass_g", color: "species"})]
  }));
}
