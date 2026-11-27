// Stacked area chart — Values over time as filled areas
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

  const rows = d3.flatRollup(pizza, (v) => d3.sum(v, (d) => d.sales), (d) => +d.date, (d) => d.category)
    .map(([t, category, sales]) => ({date: new Date(t), category, sales}));

  display(Plot.plot({
    title: "Stacked area chart",
    color: {legend: true},
    y: {grid: true},
    marks: [Plot.areaY(rows, {x: "date", y: "sales", fill: "category", tip: true}), Plot.ruleY([0])]
  }));
}
