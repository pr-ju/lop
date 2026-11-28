// KPI cards — Big numbers with a change and a sparkline
{
  // Pizza Paradise — generated sample of monthly sales per product (replace with your own data)
  const pizza = (() => {
    const random = d3.randomLcg(3);
    const products = [["Margherita", "Classic"], ["Pepperoni", "Meat"], ["Veggie", "Vegetarian"], ["Hawaii", "Meat"], ["Funghi", "Vegetarian"], ["Diavola", "Meat"]];
    return d3.cross(d3.range(12), products).map(([month, [product, category]], i) => {
      const sales = Math.round(220 + 70 * Math.sin(((month - 2) / 12) * 2 * Math.PI) + (i % 6) * 15 + random() * 80);
      return {date: new Date(2026, month, 1), product, category, sales, units: Math.round(sales / 11)};
    });
  })();

  const {html} = htl;
  const monthly = d3.rollups(pizza, (v) => ({sales: d3.sum(v, (d) => d.sales), units: d3.sum(v, (d) => d.units)}), (d) => +d.date).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const best = d3.greatest(d3.rollups(pizza, (v) => d3.sum(v, (d) => d.sales), (d) => d.product), (d) => d[1])[0];
  const series = (product) => d3.rollups(pizza.filter((d) => d.product === product), (v) => d3.sum(v, (d) => d.sales), (d) => +d.date).sort((a, b) => a[0] - b[0]).map((d) => d[1]);

  // one card per series: the big number is its latest value, the change compares it with the value before
  const cards = [
    {label: "Sales this month", values: monthly.map((d) => d.sales), format: d3.format(",.0f")},
    {label: "Units sold", values: monthly.map((d) => d.units), format: d3.format(",.0f")},
    {label: "Sales per unit", values: monthly.map((d) => d.sales / d.units), format: d3.format(".2f")},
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
