// KPI cards — Big numbers with a change and a sparkline
{
  // pizza: the Notebook Kit's built-in sample dataset (one row per order line, 2020 to 2022; no data cell needed)
  const {html} = htl;
  const monthly = d3.rollups(pizza, (v) => ({revenue: d3.sum(v, (d) => d.revenue), orders: d3.sum(v, (d) => d.orders)}), (d) => +d3.utcMonth(d.order_date)).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const best = d3.greatest(d3.rollups(pizza, (v) => d3.sum(v, (d) => d.revenue), (d) => d.name), (d) => d[1])[0];
  const series = (name) => d3.rollups(pizza.filter((d) => d.name === name), (v) => d3.sum(v, (d) => d.revenue), (d) => +d3.utcMonth(d.order_date)).sort((a, b) => a[0] - b[0]).map((d) => d[1]);

  // one card per series: the big number is its latest value, the change compares it with the value before
  const cards = [
    {label: "Revenue this month", values: monthly.map((d) => d.revenue), format: d3.format(",.0f")},
    {label: "Orders this month", values: monthly.map((d) => d.orders), format: d3.format(",.0f")},
    {label: "Revenue per order", values: monthly.map((d) => d.revenue / d.orders), format: d3.format(".2f")},
    {label: `Best seller: ${best}`, values: series(best), format: d3.format(",.0f")}
  ];

  // a tiny line without axes; the dot marks the latest value
  const sparkline = (values, color) => Plot.plot({
    width: 140, height: 38, margin: 3, axis: null,
    y: {domain: [d3.min(values) * 0.9, d3.max(values) * 1.05]},
    marks: [Plot.lineY(values, {stroke: color, strokeWidth: 1.6}), Plot.dot([values.length - 1], {x: (i) => i, y: (i) => values[i], r: 3, fill: color, stroke: "none"})]
  });

  display(html`<div style="display:flex;flex-wrap:wrap;gap:14px;font-family:system-ui,sans-serif">${cards.map(({label, values, format}) => {
    const last = values.at(-1), change = last / values.at(-2) - 1, color = change >= 0 ? "#2a9d5c" : "#d14b4b";
    return html`<div style="flex:1 1 170px;min-width:170px;border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:12px 14px">
      <div style="font-size:12px;opacity:.65">${label}</div>
      <div style="font-size:30px;font-weight:600;line-height:1.2">${format(last)}</div>
      <div style="font-size:12px;color:${color}">${change >= 0 ? "▲" : "▼"} ${d3.format(".1%")(Math.abs(change))} vs previous month</div>
      <div style="margin-top:6px">${sparkline(values, color)}</div>
    </div>`;
  })}</div>`);
}
