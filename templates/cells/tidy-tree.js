// Tidy tree — Tree diagram with Plot
{
  // flare: the Notebook Kit built-in sample dataset (the class hierarchy of the Flare visualization toolkit; no data cell needed)
  const hierarchy = d3.stratify().path((d) => d.name.replace(/\./g, "/"))(flare);   // "flare.vis.operator.Operator" -> "flare/vis/operator/Operator"
  const label = (d) => d.data.name.split(".").pop();
  // the whole tree has 252 nodes: show the first two levels below the root
  const shown = hierarchy.copy();
  shown.each((d) => { if (d.depth >= 2) d.children = undefined; });

  const root = d3.tree().nodeSize([13, 150])(shown);
  const nodes = root.descendants();

  display(Plot.plot({
    title: "Tidy tree: the packages of the Flare toolkit",
    axis: null,
    height: d3.max(nodes, (d) => d.x) - d3.min(nodes, (d) => d.x) + 40,
    marginRight: 140,
    marks: [
      Plot.link(root.links(), {x1: (d) => d.source.y, y1: (d) => d.source.x, x2: (d) => d.target.y, y2: (d) => d.target.x}),
      Plot.dot(nodes, {x: (d) => d.y, y: (d) => d.x, r: 3}),
      Plot.text(nodes, {x: (d) => d.y, y: (d) => d.x, text: label, dx: 7, textAnchor: "start", fontSize: 10})
    ]
  }));
}
