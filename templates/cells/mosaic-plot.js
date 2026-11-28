// Mosaic plot — Two categorical dimensions as rectangles whose areas are the counts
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

  // column widths = the share of each island; inside a column, the heights = the share of each species on that island
  const xKey = "island", yKey = "species";
  const xs = d3.rollups(penguins, (v) => v.length, (d) => d[xKey]).sort((a, b) => d3.descending(a[1], b[1])), ys = [...new Set(penguins.map((d) => d[yKey]))];
  const rects = [], columns = [];
  let x0 = 0;
  for (const [x, nx] of xs) {
    let y0 = 0;
    for (const y of ys) {
      const n = penguins.filter((d) => d[xKey] === x && d[yKey] === y).length;
      if (n) { rects.push({[xKey]: x, [yKey]: y, n, x1: x0, x2: x0 + nx / penguins.length, y1: y0, y2: y0 + n / nx}); y0 += n / nx; }
    }
    columns.push({name: `${x} (${nx})`, x: x0 + nx / penguins.length / 2});
    x0 += nx / penguins.length;
  }

  display(Plot.plot({
    title: `Mosaic plot: ${yKey} within ${xKey}`,
    marginTop: 34,
    x: {domain: [0, 1], axis: null},
    y: {percent: true, label: `↑ share of ${yKey} within the ${xKey}`},
    color: {domain: ys, legend: true},
    marks: [
      Plot.rect(rects, {x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: yKey, inset: 1, tip: true, title: (d) => `${d[xKey]} · ${d[yKey]}: ${d.n} penguins`}),
      Plot.text(rects, {x: (d) => (d.x1 + d.x2) / 2, y: (d) => (d.y1 + d.y2) / 2, text: "n", fill: "white", fontWeight: "bold"}),
      Plot.text(columns, {x: "x", y: 1, text: "name", dy: -10, frameAnchor: "top"})
    ]
  }));
}
