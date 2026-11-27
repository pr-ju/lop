// Tick chart — Quantitative distributions as lines
{
  // Cars — generated sample in the style of the 1983 ASA Data Exposition (replace with your own data)
  const cars = (() => {
    const random = d3.randomLcg(11);
    return d3.range(60).map((i) => {
      const origin = ["USA", "Europe", "Japan"][Math.floor(random() * 3)];
      const horsepower = Math.round(60 + random() * 140);
      return {
        name: `Car ${i + 1}`,
        origin,
        horsepower,
        weight: Math.round(1500 + horsepower * 13 + random() * 600),
        mpg: +(38 - horsepower * 0.13 + (random() - 0.5) * 6 + (origin === "USA" ? -3 : 2)).toFixed(1),
        year: new Date(1970 + Math.floor(random() * 13), 0, 1)
      };
    });
  })();

  display(Plot.plot({
    title: "Tick chart",
    color: {legend: true},
    marks: [Plot.tickX(cars, {x: "mpg", stroke: "origin"})]
  }));
}
