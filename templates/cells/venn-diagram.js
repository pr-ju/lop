// Venn diagram — All combinations of three sets, with the number of elements in each region
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed)
  // elements: the days of Seattle; sets: days that were rainy, windy or cold
  const sets = [
    {name: "rainy", test: (d) => d.precipitation > 0, cx: 190, cy: 150},
    {name: "windy", test: (d) => d.wind >= 4, cx: 290, cy: 150},
    {name: "cold", test: (d) => d.temp_min <= 3, cx: 240, cy: 235}
  ];
  const days = weather.filter((d) => d.location === "Seattle");
  const count = d3.rollup(days, (v) => v.length, (d) => sets.map((s) => (s.test(d) ? 1 : 0)).join(""));
  const at = (key) => count.get(key) ?? 0;
  // the label of every region: the pattern of the sets it is in, and where to write it
  const regions = [["100", 148, 120], ["010", 332, 120], ["001", 240, 288], ["110", 240, 112], ["101", 196, 205], ["011", 284, 205], ["111", 240, 162]];

  const r = 88, width = 480, height = 360, color = d3.scaleOrdinal(sets.map((s) => s.name), d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("rect").attr("x", 1).attr("y", 1).attr("width", width - 2).attr("height", height - 2).attr("rx", 8).attr("fill", "none").attr("stroke", "#ccc");   // the universe: all days
  svg.append("text").attr("x", 14).attr("y", 24).attr("font-size", 12).attr("fill", "#666").text(`none of the three: ${at("000")} days`);
  svg.append("g").selectAll("circle").data(sets).join("circle").attr("cx", (s) => s.cx).attr("cy", (s) => s.cy).attr("r", r).attr("fill", (s) => color(s.name)).attr("fill-opacity", 0.3).attr("stroke", (s) => color(s.name)).attr("stroke-width", 2);
  svg.append("g").attr("font-weight", "bold").attr("font-size", 15).selectAll("text").data(sets).join("text")
    .attr("x", (s) => s.cx + (s.cx < 240 ? -r * 0.78 : s.cx > 240 ? r * 0.78 : 0)).attr("y", (s) => s.cy + (s.cy > 200 ? r + 22 : -r - 8)).attr("text-anchor", "middle").attr("fill", (s) => color(s.name)).text((s) => `${s.name} (${days.filter(s.test).length})`);
  svg.append("g").attr("text-anchor", "middle").attr("font-size", 17).selectAll("text").data(regions).join("text").attr("x", (d) => d[1]).attr("y", (d) => d[2]).attr("dy", "0.35em").text((d) => at(d[0]))
    .append("title").text((d) => `${[...d[0]].map((c, i) => (c === "1" ? sets[i].name : null)).filter(Boolean).join(" + ")}: ${at(d[0])} days`);
  display(svg.node());
}
