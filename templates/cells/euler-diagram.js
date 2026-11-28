// Euler diagram — Circles whose areas are proportional to the sizes of the sets and of their overlaps
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed)
  // elements: the days of Seattle; sets: days that were rainy, windy or cold
  const sets = [
    {name: "rainy", test: (d) => d.precipitation > 0},
    {name: "windy", test: (d) => d.wind >= 4},
    {name: "cold", test: (d) => d.temp_min <= 3}
  ];
  const days = weather.filter((d) => d.location === "Seattle");
  sets.forEach((s) => { s.size = days.filter(s.test).length; });
  const overlap = (a, b) => d3.sum(days, (d) => (a.test(d) && b.test(d) ? 1 : 0));

  // a circle for every set (radius from its size), and the distance of two circles from the size of their overlap
  const scale = 1 / Math.sqrt(d3.max(sets, (s) => s.size) / Math.PI), radius = (s) => Math.sqrt(s.size / Math.PI) * scale;
  const lens = (r1, r2, d) => {   // the area in which two circles overlap
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    return a + b - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  };
  const distance = (a, b) => {   // found by bisection: the bigger the distance, the smaller the overlap
    const r1 = radius(a), r2 = radius(b), target = overlap(a, b) * scale * scale;   // the area of a circle is (number of days) * scale²
    let lo = Math.abs(r1 - r2), hi = r1 + r2;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (lens(r1, r2, mid) > target) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  const [A, B, C] = sets, dAB = distance(A, B), dAC = distance(A, C), dBC = distance(B, C);
  A.x = 0; A.y = 0; B.x = dAB; B.y = 0;   // A and B on a line; C from the two other distances (a triangle)
  C.x = (dAB * dAB + dAC * dAC - dBC * dBC) / (2 * dAB); C.y = Math.sqrt(Math.max(0, dAC * dAC - C.x * C.x));

  const pad = 70, minX = d3.min(sets, (s) => s.x - radius(s)), maxX = d3.max(sets, (s) => s.x + radius(s)), minY = d3.min(sets, (s) => s.y - radius(s)), maxY = d3.max(sets, (s) => s.y + radius(s));
  const k = 300 / Math.max(maxX - minX, maxY - minY), width = (maxX - minX) * k + 2 * pad + 100, height = (maxY - minY) * k + 2 * pad + 20;
  const color = d3.scaleOrdinal(sets.map((s) => s.name), d3.schemeTableau10);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  const g = svg.append("g").attr("transform", `translate(${pad + 50 - minX * k},${pad - minY * k})`);
  g.selectAll("circle").data(sets).join("circle").attr("cx", (s) => s.x * k).attr("cy", (s) => s.y * k).attr("r", (s) => radius(s) * k).attr("fill", (s) => color(s.name)).attr("fill-opacity", 0.3).attr("stroke", (s) => color(s.name)).attr("stroke-width", 2)
    .append("title").text((s) => `${s.name}: ${s.size} days`);
  const mx = d3.mean(sets, (s) => s.x), my = d3.mean(sets, (s) => s.y);   // the names stand outside, on the side away from the middle of the three circles
  const out = (s) => { const dx = s.x - mx, dy = s.y - my, l = Math.hypot(dx, dy) || 1; return {x: s.x * k + (dx / l) * (radius(s) * k + 12), y: s.y * k + (dy / l) * (radius(s) * k + 16), side: dx / l}; };
  g.selectAll("text").data(sets).join("text").attr("x", (s) => out(s).x).attr("y", (s) => out(s).y).attr("text-anchor", (s) => (Math.abs(out(s).side) < 0.3 ? "middle" : out(s).side < 0 ? "end" : "start")).attr("font-weight", "bold").attr("fill", (s) => color(s.name)).text((s) => `${s.name} (${s.size})`);
  svg.append("text").attr("x", 14).attr("y", height - 26).attr("font-size", 11).attr("fill", "#666").text("Areas are proportional to the numbers of days. The overlap of every two circles is exact;");
  svg.append("text").attr("x", 14).attr("y", height - 11).attr("font-size", 11).attr("fill", "#666").text("the area where all three meet is only approximate.");
  display(svg.node());
}
