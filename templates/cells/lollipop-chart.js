// Lollipop chart — Values per category as dots on sticks
{
  // Olympians — generated sample in the style of the 2016 Olympic Games (replace with your own data)
  const olympians = (() => {
    const random = d3.randomLcg(5);
    const sports = ["Athletics", "Swimming", "Rowing", "Gymnastics", "Cycling"];
    const countries = ["USA", "GBR", "GER", "FRA", "JPN", "SWE", "BRA", "CHN", "AUS", "ITA", "NED", "KEN"];
    return d3.range(120).map((i) => ({
      name: `Athlete ${i + 1}`,
      sport: sports[Math.floor(random() * random() * sports.length)],
      country: countries[Math.floor(random() * random() * countries.length)],
      age: Math.round(18 + random() * 16),
      weight: Math.round(50 + random() * 50),
      medal: [null, null, null, "Bronze", "Silver", "Gold"][Math.floor(random() * 6)]
    }));
  })();

  const counts = d3.rollups(olympians, (v) => v.length, (d) => d.country).map(([country, n]) => ({country, n})).sort((a, b) => d3.descending(a.n, b.n));

  display(Plot.plot({
    title: "Lollipop chart: athletes per country",
    marginLeft: 50,
    x: {grid: true, label: "athletes →"},
    y: {domain: counts.map((d) => d.country), label: null},
    marks: [Plot.ruleY(counts, {y: "country", x1: 0, x2: "n"}), Plot.dot(counts, {x: "n", y: "country", r: 5, fill: "currentColor", tip: true})]
  }));
}
