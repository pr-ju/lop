// Table with sparklines — A table with a small trend line in each row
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

  const rows = d3.rollups(pizza, (v) => ({category: v[0].category, total: d3.sum(v, (d) => d.sales), trend: v.sort((a, b) => a.date - b.date).map((d) => d.sales)}), (d) => d.product)
    .map(([product, r]) => ({product, ...r}));

  // a tiny line chart without axes; the dot marks the last value
  const sparkline = (values) => Plot.plot({
    width: 150, height: 28, margin: 2, axis: null,
    y: {domain: [0, d3.max(values) * 1.05]},
    marks: [Plot.lineY(values, {stroke: "steelblue", strokeWidth: 1.5}), Plot.dot([values.length - 1], {x: (i) => i, y: (i) => values[i], r: 2.5, fill: "steelblue", stroke: "none"})]
  });

  display(Inputs.table(rows, {
    columns: ["product", "category", "total", "trend"],
    header: {total: "Total sales", trend: "Monthly sales"},
    format: {total: d3.format(",.0f"), trend: sparkline},
    width: {trend: 170},
    sort: "total",
    reverse: true
  }));
}
