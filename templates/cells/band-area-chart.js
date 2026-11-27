// Band area chart — Values over time as filled areas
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

  const monthly = d3.rollups(
    pizza,
    (v) => ({low: d3.min(v, (d) => d.sales), high: d3.max(v, (d) => d.sales), mean: d3.mean(v, (d) => d.sales)}),
    (d) => +d.date
  ).map(([t, v]) => ({date: new Date(t), ...v}));

  display(Plot.plot({
    title: "Band area chart",
    y: {grid: true, label: "sales"},
    marks: [
      Plot.areaY(monthly, {x: "date", y1: "low", y2: "high", fillOpacity: 0.3}),
      Plot.lineY(monthly, {x: "date", y: "mean", tip: true})
    ]
  }));
}
