// Box plot — Quantitative distributions as boxes
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  display(Plot.plot({
    title: "Box plot",
    marginLeft: 80,
    marks: [Plot.boxX(penguins, {x: "body_mass_g", y: "species"})]
  }));
}
