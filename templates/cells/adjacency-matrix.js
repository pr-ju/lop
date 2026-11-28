// Adjacency matrix — A network as a grid of connections
{
  // Network — generated sample of 16 nodes in 3 groups (replace with your own data)
  const random = d3.randomLcg(3);
  const nodes = d3.range(16).map((i) => ({id: `N${String(i + 1).padStart(2, "0")}`, group: "ABC"[i % 3]})).sort((a, b) => d3.ascending(a.group, b.group) || d3.ascending(a.id, b.id));
  const links = d3.range(40).map(() => [nodes[Math.floor(random() * 16)], nodes[Math.floor(random() * 16)]]).filter(([a, b]) => a !== b);
  const pairs = links.flatMap(([a, b]) => [[a, b], [b, a]]).map(([a, b]) => ({source: a.id, target: b.id, kind: a.group === b.group ? `inside group ${a.group}` : "between groups"}));
  const order = nodes.map((d) => d.id);

  display(Plot.plot({
    title: "Adjacency matrix",
    aspectRatio: 1,
    marginLeft: 40,
    marginBottom: 40,
    padding: 0,
    x: {domain: order, label: null, tickRotate: -90},
    y: {domain: order, label: null},
    color: {legend: true, domain: ["inside group A", "inside group B", "inside group C", "between groups"], range: ["#4269d0", "#efb118", "#3ca951", "#bbb"]},
    marks: [Plot.frame(), Plot.cell(pairs, {x: "source", y: "target", fill: "kind", inset: 0.5, tip: true})]
  }));
}
