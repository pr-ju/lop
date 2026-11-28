// Waffle chart — Parts of a whole as a grid of 100 squares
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

  const counts = d3.rollups(penguins, (v) => v.length, (d) => d.species), total = d3.sum(counts, (d) => d[1]);
  const squares = []; let acc = 0;
  for (const [species, n] of counts) { acc += n; const end = Math.round((acc / total) * 100); while (squares.length < end) squares.push({species}); }
  squares.forEach((d, i) => { d.x = i % 10; d.y = Math.floor(i / 10); });

  display(Plot.plot({
    title: "Waffle chart: 1 square = 1% of the penguins",
    width: 340,
    aspectRatio: 1,
    x: {type: "band", axis: null},
    y: {type: "band", axis: null, reverse: true},
    color: {legend: true},
    marks: [Plot.cell(squares, {x: "x", y: "y", fill: "species", inset: 1.5, rx: 3, tip: true})]
  }));
}
