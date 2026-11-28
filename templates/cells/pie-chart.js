// Pie / donut chart — Parts of a whole as angles
{
  // Penguins — generated sample in the style of the Palmer Station data (replace with your own data)
  const penguins = (() => {
    const random = d3.randomLcg(7), normal = (mu, sigma) => d3.randomNormal.source(random)(mu, sigma)();
    const species = [
      ["Adelie", ["Torgersen", "Biscoe", "Dream"], 38.8, 18.3, 190, 3700],
      ["Chinstrap", ["Dream"], 48.8, 18.4, 196, 3730],
      ["Gentoo", ["Biscoe"], 47.5, 15.0, 217, 5080]
    ];
    return species.flatMap(([name, islands, bill, depth, flipper, mass]) => d3.range(30).map((i) => ({
      species: name,
      island: islands[i % islands.length],
      bill_length_mm: +normal(bill, 2.8).toFixed(1),
      bill_depth_mm: +normal(depth, 1.1).toFixed(1),
      flipper_length_mm: Math.round(normal(flipper, 6)),
      body_mass_g: Math.round(normal(mass, 400) / 25) * 25,
      sex: i % 2 ? "Female" : "Male"
    })));
  })();

  const data = d3.rollups(penguins, (v) => v.length, (d) => d.species).map(([name, value]) => ({name, value}));
  const width = 420, height = 300, radius = 125;
  const color = d3.scaleOrdinal(data.map((d) => d.name), d3.schemeTableau10);
  const arcs = d3.pie().sort(null).value((d) => d.value)(data);
  const arc = d3.arc().innerRadius(0).outerRadius(radius);   // innerRadius(60) makes it a donut chart
  const label = d3.arc().innerRadius(radius * 0.65).outerRadius(radius * 0.65);
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 12);
  const g = svg.append("g").attr("transform", `translate(${radius + 20},${height / 2})`);
  g.selectAll("path").data(arcs).join("path").attr("fill", (d) => color(d.data.name)).attr("stroke", "white").attr("d", arc).append("title").text((d) => `${d.data.name}: ${d.data.value}`);
  g.selectAll("text").data(arcs).join("text").attr("transform", (d) => `translate(${label.centroid(d)})`).attr("text-anchor", "middle").attr("fill", "white").attr("font-weight", "bold").text((d) => d.data.value);
  const legend = svg.append("g").attr("transform", `translate(${2 * radius + 60},${height / 2 - 30})`);
  data.forEach((d, i) => {
    legend.append("rect").attr("y", i * 22).attr("width", 14).attr("height", 14).attr("fill", color(d.name));
    legend.append("text").attr("x", 20).attr("y", i * 22 + 12).text(d.name);
  });
  display(svg.node());
}
