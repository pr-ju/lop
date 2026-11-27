// Bar chart — Values by category as bars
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

  display(Plot.plot({
    title: "Bar chart",
    marks: [Plot.barY(olympians, Plot.groupX({y: "count"}, {x: "sport", tip: true})), Plot.ruleY([0])]
  }));
}
