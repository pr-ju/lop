// Dendrogram — Hierarchical clustering as a tree of merges
{
  // penguins: the Notebook Kit's built-in sample dataset (Palmer Archipelago; no data cell needed)
  const rows = penguins.filter((d) => Number.isFinite(d.body_mass_g));   // two penguins have no measurements
  // every 19th penguin, described by its four measurements (standardized, so each counts the same)
  const dims = ["culmen_length_mm", "culmen_depth_mm", "flipper_length_mm", "body_mass_g"];
  const sample = rows.filter((_, i) => i % 19 === 0).map((d, i) => ({...d, label: `${d.species} ${i + 1}`}));
  const stats = dims.map((k) => [d3.mean(sample, (d) => d[k]), d3.deviation(sample, (d) => d[k])]);
  const vec = sample.map((d) => dims.map((k, j) => (d[k] - stats[j][0]) / stats[j][1]));
  const dist = (a, b) => Math.hypot(...vec[a].map((v, j) => v - vec[b][j]));

  // average-linkage clustering: repeatedly merge the two closest clusters
  let clusters = sample.map((d, i) => ({leaf: d, members: [i], height: 0}));
  while (clusters.length > 1) {
    let best = [0, 1, Infinity];
    for (let i = 0; i < clusters.length; i++) for (let j = i + 1; j < clusters.length; j++) {
      const d = d3.mean(clusters[i].members.flatMap((a) => clusters[j].members.map((b) => dist(a, b))));
      if (d < best[2]) best = [i, j, d];
    }
    const [i, j, height] = best;
    clusters = [...clusters.filter((_, k) => k !== i && k !== j), {children: [clusters[i], clusters[j]], members: [...clusters[i].members, ...clusters[j].members], height}];
  }
  const root = clusters[0];

  // layout: leaves in a column, every merge halfway between its two children, its x = the distance at which they merged
  const step = 18, m = {top: 46, right: 110, bottom: 52, left: 10}, width = 620, height = m.top + m.bottom + step * (sample.length - 1);
  let row = 0;
  const place = (n) => { n.y = n.children ? d3.mean(n.children.map(place)) : m.top + step * row++; return n.y; };
  place(root);
  const x = d3.scaleLinear([root.height, 0], [m.left, width - m.right]);
  const color = d3.scaleOrdinal(["Adelie", "Chinstrap", "Gentoo"], d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 11);
  const path = [];
  (function walk(n) { for (const c of n.children ?? []) { path.push(`M${x(c.height)},${c.y}H${x(n.height)}`); walk(c); } if (n.children) path.push(`M${x(n.height)},${n.children[0].y}V${n.children[1].y}`); })(root);
  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-size", 13).attr("font-weight", "bold").text(`Clustering of ${sample.length} penguins by their measurements`);
  svg.append("text").attr("x", m.left).attr("y", 33).attr("fill", "#666").text(`${dims.map((k) => k.replace(/_/g, " ")).join(", ")} (each standardized) · Euclidean distance · average linkage`);
  svg.append("path").attr("d", path.join("")).attr("fill", "none").attr("stroke", "#888").attr("stroke-width", 1.4);
  (function leaves(n) { if (!n.children) svg.append("text").attr("x", x(0) + 6).attr("y", n.y).attr("dy", "0.35em").attr("fill", color(n.leaf.species)).text(n.leaf.label); else n.children.forEach(leaves); })(root);
  svg.append("g").attr("transform", `translate(0,${height - m.bottom + 8})`).call(d3.axisBottom(x).ticks(6)).call((g) => g.append("text").attr("x", width - m.right).attr("y", 30).attr("fill", "currentColor").attr("text-anchor", "end").text("← distance at which the clusters merge"));
  display(Plot.legend({color: {domain: color.domain(), range: color.range()}}));
  display(svg.node());
}
