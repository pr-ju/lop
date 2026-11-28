// Parallel coordinates — Many measurements as lines across axes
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

  const dims = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"];
  const width = 700, height = 340, m = {top: 34, right: 60, bottom: 14, left: 60};
  const x = d3.scalePoint(dims, [m.left, width - m.right]);
  const y = new Map(dims.map((k) => [k, d3.scaleLinear(d3.extent(penguins, (d) => d[k]), [height - m.bottom, m.top])]));
  const species = [...new Set(penguins.map((d) => d.species))], color = d3.scaleOrdinal(species, d3.schemeTableau10);
  const line = d3.line().x(([k]) => x(k)).y(([k, v]) => y.get(k)(v));
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif");
  svg.append("g").attr("fill", "none").attr("stroke-width", 1.2).attr("stroke-opacity", 0.5).selectAll("path").data(penguins).join("path")
    .attr("stroke", (d) => color(d.species)).attr("d", (d) => line(dims.map((k) => [k, d[k]]))).append("title").text((d) => d.species);
  svg.selectAll("g.axis").data(dims).join("g").attr("class", "axis").attr("transform", (k) => `translate(${x(k)},0)`)
    .each(function (k) { d3.select(this).call(d3.axisLeft(y.get(k)).ticks(5)); })
    .call((g) => g.append("text").attr("y", 16).attr("text-anchor", "middle").attr("fill", "currentColor").attr("font-weight", "bold").text((k) => k.replace(/_/g, " ")));
  display(Plot.legend({color: {domain: species, range: color.range()}}));
  display(svg.node());
}
