// Tidy tree — Tree diagram with Plot
{
  // Hierarchy — small sample tree (replace with your own data)
  const hierarchy = {
    name: "Notebook",
    children: [
      {name: "Data", children: [{name: "Tables", value: 4}, {name: "Files", value: 4}]},
      {name: "Plots", children: [{name: "Statistical", value: 12}, {name: "Maps", value: 1}, {name: "Networks", value: 8}]},
      {name: "Inputs", children: [{name: "Controls", value: 13}, {name: "Text", value: 10}]}
    ]
  };

  const root = d3.tree().nodeSize([30, 120])(d3.hierarchy(hierarchy));
  const nodes = root.descendants();

  display(Plot.plot({
    title: "Tidy tree",
    axis: null,
    height: 300,
    marginRight: 100,
    marks: [
      Plot.link(root.links(), {x1: (d) => d.source.y, y1: (d) => d.source.x, x2: (d) => d.target.y, y2: (d) => d.target.x}),
      Plot.dot(nodes, {x: (d) => d.y, y: (d) => d.x, r: 4}),
      Plot.text(nodes, {x: (d) => d.y, y: (d) => d.x, text: (d) => d.data.name, dx: 8, textAnchor: "start"})
    ]
  }));
}
