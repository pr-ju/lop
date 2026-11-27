// Search — Full-text search of tabular data
const found = view(Inputs.search([
  {species: "Adelie", island: "Torgersen", body_mass_g: 3750},
  {species: "Adelie", island: "Biscoe", body_mass_g: 3400},
  {species: "Chinstrap", island: "Dream", body_mass_g: 3900},
  {species: "Gentoo", island: "Biscoe", body_mass_g: 5700}
], {label: "Search"}));
