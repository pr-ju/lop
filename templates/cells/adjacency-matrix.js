// Adjacency matrix — A network as a grid of connections
{
  // miserables: the Notebook Kit's built-in sample dataset (co-appearances of the characters of Les Misérables; no data cell needed)
  const nodes = [...miserables.nodes].sort((a, b) => d3.ascending(a.group, b.group) || d3.ascending(a.id, b.id));
  const group = new Map(nodes.map((d) => [d.id, d.group]));
  const pairs = miserables.links.flatMap((l) => [[l.source, l.target, l.value], [l.target, l.source, l.value]]).map(([source, target, value]) => ({source, target, value, group: group.get(source) === group.get(target) ? `group ${group.get(source)}` : "between groups"}));
  const order = nodes.map((d) => d.id);

  display(Plot.plot({
    title: "Adjacency matrix: co-appearances in Les Misérables",
    aspectRatio: 1,
    width: 760,
    marginLeft: 80,
    marginBottom: 80,
    padding: 0,
    style: {fontSize: "8px"},
    x: {domain: order, label: null, tickRotate: -90},
    y: {domain: order, label: null},
    color: {legend: true, domain: [...new Set(nodes.map((d) => `group ${d.group}`)), "between groups"], range: [...d3.schemeTableau10, "#bbb"]},
    marks: [Plot.frame(), Plot.cell(pairs, {x: "source", y: "target", fill: "group", inset: 0.3, tip: true, title: (d) => `${d.source} – ${d.target}: ${d.value}`})]
  }));
}
