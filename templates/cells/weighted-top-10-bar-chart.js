// Weighted top 10 bar chart — Group and sort categories by value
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

  const top = d3.rollups(pizza, (v) => d3.sum(v, (d) => d.sales), (d) => d.product)
    .map(([product, sales]) => ({product, sales}))
    .sort((a, b) => d3.descending(a.sales, b.sales))
    .slice(0, 10);

  display(Plot.plot({
    title: "Weighted top 10 bar chart: total sales",
    marginLeft: 90,
    x: {grid: true},
    marks: [Plot.barX(top, {x: "sales", y: "product", sort: {y: "-x"}, tip: true}), Plot.ruleX([0])]
  }));
}
