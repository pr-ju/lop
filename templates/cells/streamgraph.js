// Streamgraph — Stacked areas around a moving center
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

  display(Plot.plot({
    title: "Streamgraph: monthly sales per product",
    width: 800,
    y: {axis: null},
    color: {legend: true},
    marks: [Plot.areaY(pizza, {x: "date", y: "sales", fill: "product", offset: "wiggle", order: "inside-out", curve: "basis", tip: true})]
  }));
}
