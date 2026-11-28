// Rose chart — Cyclical values as wedges of different lengths
{
  // weather: the Notebook Kit's built-in sample dataset (no data cell needed)
  // one wedge per month: the precipitation in Seattle (2012 to 2015), stacked by the type of weather; the AREA of a wedge is proportional to its value
  const days = weather.filter((d) => d.location === "Seattle" && d.precipitation > 0);
  const types = [...new Set(days.map((d) => d.weather))].sort(d3.ascending);
  const months = d3.range(12);
  const data = months.map((m) => ({month: m, ...Object.fromEntries(types.map((t) => [t, d3.sum(days.filter((d) => d.date.getUTCMonth() === m && d.weather === t), (d) => d.precipitation)]))}));
  const stacks = d3.stack().keys(types)(data);

  const size = 560, inner = 30, outer = size / 2 - 50;
  const angle = d3.scaleBand(months, [0, 2 * Math.PI]).paddingInner(0.03);
  const radius = d3.scaleRadial([0, d3.max(stacks.at(-1), (d) => d[1])], [inner, outer]);   // scaleRadial: area-true, not length-true
  const color = d3.scaleOrdinal(types, d3.schemeTableau10);
  const arc = d3.arc().innerRadius((d) => radius(d[0])).outerRadius((d) => radius(d[1])).startAngle((d) => angle(d.data.month)).endAngle((d) => angle(d.data.month) + angle.bandwidth()).padAngle(0.01);
  const monthName = (m) => new Date(Date.UTC(2000, m, 1)).toLocaleString("en", {month: "short", timeZone: "UTC"});

  const svg = d3.create("svg").attr("viewBox", [-size / 2, -size / 2, size, size]).attr("width", size).attr("height", size).style("max-width", "100%").style("height", "auto").attr("font-family", "sans-serif").attr("font-size", 11);
  svg.append("g").selectAll("g").data(stacks).join("g").attr("fill", (d) => color(d.key)).selectAll("path").data((d) => d.map((v) => Object.assign(v, {key: d.key}))).join("path")
    .attr("d", arc).append("title").text((d) => `${monthName(d.data.month)}, ${d.key}: ${d3.format(",.0f")(d[1] - d[0])} mm`);
  const ticks = radius.ticks(3).filter((t) => t > 0);   // circles for the values
  svg.append("g").attr("fill", "none").attr("stroke", "#000").attr("stroke-opacity", 0.25).attr("stroke-dasharray", "2 3").selectAll("circle").data(ticks).join("circle").attr("r", radius);
  svg.append("g").attr("fill", "#666").attr("text-anchor", "middle").selectAll("text").data(months).join("text")
    .attr("transform", (m) => { const a = angle(m) + angle.bandwidth() / 2 - Math.PI / 2; return `translate(${Math.cos(a) * (outer + 18)},${Math.sin(a) * (outer + 18)})`; }).attr("dy", "0.35em").text(monthName);
  svg.append("g").attr("fill", "#444").attr("font-size", 10).selectAll("text").data(ticks).join("text").attr("y", (t) => -radius(t)).attr("dy", "-0.3em").attr("text-anchor", "middle").attr("paint-order", "stroke").attr("stroke", "white").attr("stroke-width", 3).text((t) => `${d3.format("~s")(t)} mm`);
  display(Plot.legend({color: {domain: types, range: color.range()}}));
  display(svg.node());
}
