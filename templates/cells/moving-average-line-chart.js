// Moving average line chart — Values over time as smoothed lines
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

  const monthly = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.sales), (d) => +d.date).map(([t, sales]) => ({date: new Date(t), sales}));
  const smoothed = monthly.map((d, i) => ({date: d.date, sales: d3.mean(monthly.slice(Math.max(0, i - 2), i + 1), (m) => m.sales)}));

  display(Plot.plot({
    title: "Moving average line chart (3 months)",
    y: {grid: true},
    marks: [
      Plot.lineY(monthly, {x: "date", y: "sales", strokeOpacity: 0.3}),
      Plot.lineY(smoothed, {x: "date", y: "sales", strokeWidth: 2.5, tip: true})
    ]
  }));
}
