// D3 starter — Scales, axes, margins, and a line
{
  // aapl: the Notebook Kit's built-in sample dataset (daily prices of the Apple share, 2013 to 2018; no data cell needed)
  const width = 540, height = 280;
  const margin = {top: 20, right: 40, bottom: 30, left: 40};
  const data = aapl.filter((d) => d.Date >= new Date("2017-01-01")).map((d) => ({x: d.Date, y: d.Close}));
  const x = d3.scaleUtc(d3.extent(data, (d) => d.x), [margin.left, width - margin.right]);
  const y = d3.scaleLinear(d3.extent(data, (d) => d.y), [height - margin.bottom, margin.top]).nice();
  const svg = d3.create("svg").attr("viewBox", [0, 0, 540, 280]).attr("width", 540).attr("height", 280).style("max-width", "100%").style("height", "auto");
  svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x).ticks(6));
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));
  svg.append("path").datum(data).attr("fill", "none").attr("stroke", "#4269d0").attr("stroke-width", 2)
    .attr("d", d3.line().x((d) => x(d.x)).y((d) => y(d.y)));
  display(svg.node());
}
