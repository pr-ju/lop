// UpSet plot — Set intersections as a matrix, with their sizes as bars
// After: A. Lex, N. Gehlenborg, H. Strobelt, R. Vuillemot and H. Pfister: UpSet: Visualization of Intersecting Sets. IEEE Transactions on Visualization and Computer Graphics 20(12), 2014.
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed)
  // elements: the days of Seattle; sets: days that were rainy, windy, warm, cold or sunny
  const sets = [
    {name: "rainy", test: (d) => d.precipitation > 0},
    {name: "windy", test: (d) => d.wind >= 4},
    {name: "warm", test: (d) => d.temp_max >= 20},
    {name: "cold", test: (d) => d.temp_min <= 3},
    {name: "sunny", test: (d) => d.weather === "sun"}
  ];
  const days = weather.filter((d) => d.location === "Seattle");
  sets.forEach((s) => { s.size = days.filter(s.test).length; });

  // an intersection = the days that are in exactly the same sets; the 20 biggest, ordered by size
  const count = d3.rollup(days, (v) => v.length, (d) => sets.map((s) => (s.test(d) ? 1 : 0)).join(""));
  const intersections = [...count].filter(([key]) => key.includes("1")).map(([key, size]) => ({key, size, rows: [...key].map((c, i) => (c === "1" ? i : -1)).filter((i) => i >= 0)}))
    .sort((a, b) => d3.descending(a.size, b.size)).slice(0, 20);

  const cell = 24, left = 150, barH = 160, top = 24, width = left + intersections.length * cell + 20, height = top + barH + 10 + sets.length * cell + 10;
  const x = (i) => left + i * cell + cell / 2, y = (k) => top + barH + 10 + k * cell + cell / 2;
  const yBar = d3.scaleLinear([0, d3.max(intersections, (d) => d.size)], [top + barH, top + 14]);
  const xSet = d3.scaleLinear([0, d3.max(sets, (s) => s.size)], [0, 62]);

  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  sets.forEach((s, k) => {   // the matrix rows, the names and the sizes of the sets (bars to the left)
    if (k % 2 === 0) svg.append("rect").attr("x", 0).attr("y", y(k) - cell / 2).attr("width", width).attr("height", cell).attr("fill", "#f3f3f3");
    svg.append("rect").attr("x", 96 - xSet(s.size)).attr("y", y(k) - 6).attr("width", xSet(s.size)).attr("height", 12).attr("fill", "#555");
    svg.append("text").attr("x", 102).attr("y", y(k)).attr("dy", "0.35em").text(s.name);
    svg.append("text").attr("x", 96 - xSet(s.size) - 4).attr("y", y(k)).attr("dy", "0.35em").attr("text-anchor", "end").attr("font-size", 10).attr("fill", "#666").text(s.size);
  });
  svg.append("text").attr("x", 6).attr("y", top + barH + 4).attr("font-size", 10).attr("fill", "#666").text("days in the set");
  intersections.forEach((d, i) => {
    svg.append("rect").attr("x", x(i) - 7).attr("y", yBar(d.size)).attr("width", 14).attr("height", yBar(0) - yBar(d.size)).attr("fill", "#555").append("title").text(`${d.rows.map((r) => sets[r].name).join(" + ")}: ${d.size} days`);
    svg.append("text").attr("x", x(i)).attr("y", yBar(d.size) - 3).attr("text-anchor", "middle").attr("font-size", 10).attr("fill", "#333").text(d.size);
    svg.append("line").attr("x1", x(i)).attr("x2", x(i)).attr("y1", y(d.rows[0])).attr("y2", y(d.rows.at(-1))).attr("stroke", "#222").attr("stroke-width", 3);
    sets.forEach((s, k) => svg.append("circle").attr("cx", x(i)).attr("cy", y(k)).attr("r", 6).attr("fill", d.rows.includes(k) ? "#222" : "#d9d9d9"));
  });
  svg.append("text").attr("x", left).attr("y", 14).attr("font-size", 11).attr("fill", "#666").text("↑ days in this exact combination of sets");
  display(svg.node());
}
