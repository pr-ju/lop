// Chord diagram — Flows between groups around a circle
{
  // miserables: the Notebook Kit's built-in sample dataset (co-appearances of the characters of Les Misérables; no data cell needed)
  // the strength of the connections between the character groups (inside a group: the diagonal)
  const group = new Map(miserables.nodes.map((d) => [d.id, d.group]));
  const names = [...new Set(miserables.nodes.map((d) => d.group))].sort(d3.ascending);
  const matrix = names.map(() => names.map(() => 0));
  for (const l of miserables.links) {
    const a = names.indexOf(group.get(l.source)), b = names.indexOf(group.get(l.target));
    matrix[a][b] += l.value; if (a !== b) matrix[b][a] += l.value;
  }
  const size = 440, outer = size / 2 - 60, inner = outer - 14;
  const color = d3.scaleOrdinal(names, d3.schemeTableau10);
  const chords = d3.chord().padAngle(0.05).sortSubgroups(d3.descending)(matrix);
  const svg = d3.create("svg").attr("viewBox", [-size / 2, -size / 2, size, size]).attr("width", size).attr("height", size).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  svg.append("g").attr("fill-opacity", 0.65).selectAll("path").data(chords).join("path").attr("d", d3.ribbon().radius(inner - 1)).attr("fill", (d) => color(names[d.source.index])).attr("stroke", "white")
    .append("title").text((d) => `group ${names[d.source.index]} – group ${names[d.target.index]}: ${d.source.value}`);
  const arcs = svg.append("g").selectAll("g").data(chords.groups).join("g");
  arcs.append("path").attr("d", d3.arc().innerRadius(inner).outerRadius(outer)).attr("fill", (d) => color(names[d.index]));
  arcs.append("text").attr("transform", (d) => { const a = (d.startAngle + d.endAngle) / 2; return `rotate(${(a * 180) / Math.PI - 90}) translate(${outer + 8})${a > Math.PI ? " rotate(180)" : ""}`; })
    .attr("text-anchor", (d) => ((d.startAngle + d.endAngle) / 2 > Math.PI ? "end" : "start")).attr("dy", "0.35em").text((d) => `group ${names[d.index]}`);
  display(svg.node());
}
