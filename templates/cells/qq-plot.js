// Q–Q plot — Do the values follow a normal distribution?
{
  // Penguins — generated sample in the style of the Palmer Station data (replace with your own data)
  const penguins = (() => {
    const random = d3.randomLcg(7), normal = (mu, sigma) => d3.randomNormal.source(random)(mu, sigma)();
    const species = [
      ["Adelie", ["Torgersen", "Biscoe", "Dream"], 38.8, 18.3, 190, 3700],
      ["Chinstrap", ["Dream"], 48.8, 18.4, 196, 3730],
      ["Gentoo", ["Biscoe"], 47.5, 15.0, 217, 5080]
    ];
    return species.flatMap(([name, islands, bill, depth, flipper, mass]) => d3.range(30).map((i) => ({
      species: name,
      island: islands[i % islands.length],
      bill_length_mm: +normal(bill, 2.8).toFixed(1),
      bill_depth_mm: +normal(depth, 1.1).toFixed(1),
      flipper_length_mm: Math.round(normal(flipper, 6)),
      body_mass_g: Math.round(normal(mass, 400) / 25) * 25,
      sex: i % 2 ? "Female" : "Male"
    })));
  })();

  // inverse of the normal distribution function (Abramowitz & Stegun 26.2.23)
  const qnorm = (p) => {
    const q = p < 0.5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q));
    const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
    return p < 0.5 ? -z : z;
  };
  const values = penguins.filter((d) => d.species === "Adelie").map((d) => d.body_mass_g).sort(d3.ascending);
  const mu = d3.mean(values), sigma = d3.deviation(values);
  const points = values.map((v, i) => ({theoretical: qnorm((i + 0.5) / values.length), sample: v}));

  display(Plot.plot({
    title: "Q–Q plot: Adelie body mass against the normal distribution",
    grid: true,
    inset: 10,
    x: {label: "theoretical quantiles →"},
    y: {label: "↑ sample quantiles (g)"},
    marks: [
      Plot.line([{x: -2.5, y: mu - 2.5 * sigma}, {x: 2.5, y: mu + 2.5 * sigma}], {x: "x", y: "y", stroke: "#999"}),
      Plot.dot(points, {x: "theoretical", y: "sample", tip: true})
    ]
  }));
}
