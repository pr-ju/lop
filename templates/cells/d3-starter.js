// D3 starter — Scales, axes, margins, and a line
{
  const width = 540, height = 280;
  const margin = {top: 20, right: 40, bottom: 30, left: 40};
  const data = d3.range(20).map((i) => ({x: i, y: 20 + 15 * Math.sin(i / 2)}));
  const x = d3.scaleLinear([0, 19], [margin.left, width - margin.right]);
  const y = d3.scaleLinear([0, 40], [height - margin.bottom, margin.top]);
  const svg = d3.create("svg").attr("viewBox", [0, 0, 540, 280]).attr("width", 540).attr("height", 280).style("max-width", "100%").style("height", "auto");
  svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x));
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));
  svg.append("path").datum(data).attr("fill", "none").attr("stroke", "#4269d0").attr("stroke-width", 2)
    .attr("d", d3.line().x((d) => x(d.x)).y((d) => y(d.y)));
  display(svg.node());
}
