// Waffle chart — Parts of a whole as a grid of 100 squares
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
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
