// Chord diagram — Flows between groups around a circle
{
  // Flows between regions — made-up sample matrix, row = from, column = to (replace with your own data)
  const names = ["North", "East", "South", "West", "Center"];
  const matrix = [[0, 12, 6, 4, 9], [10, 0, 7, 3, 5], [5, 8, 0, 11, 6], [3, 2, 12, 0, 8], [8, 6, 5, 9, 0]];
  const size = 440, outer = size / 2 - 60, inner = outer - 14;
  const color = d3.scaleOrdinal(names, d3.schemeTableau10);
  const chords = d3.chordDirected().padAngle(0.05).sortSubgroups(d3.descending)(matrix);
  const svg = d3.create("svg").attr("viewBox", [-size / 2, -size / 2, size, size]).attr("width", size).attr("height", size).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  svg.append("g").attr("fill-opacity", 0.65).selectAll("path").data(chords).join("path").attr("d", d3.ribbonArrow().radius(inner - 1)).attr("fill", (d) => color(names[d.source.index])).attr("stroke", "white").append("title").text((d) => `${names[d.source.index]} → ${names[d.target.index]}: ${d.source.value}`);
  const group = svg.append("g").selectAll("g").data(chords.groups).join("g");
  group.append("path").attr("d", d3.arc().innerRadius(inner).outerRadius(outer)).attr("fill", (d) => color(names[d.index]));
  group.append("text").attr("transform", (d) => { const a = (d.startAngle + d.endAngle) / 2; return `rotate(${(a * 180) / Math.PI - 90}) translate(${outer + 8})${a > Math.PI ? " rotate(180)" : ""}`; })
    .attr("text-anchor", (d) => ((d.startAngle + d.endAngle) / 2 > Math.PI ? "end" : "start")).attr("dy", "0.35em").text((d) => names[d.index]);
  display(svg.node());
}
