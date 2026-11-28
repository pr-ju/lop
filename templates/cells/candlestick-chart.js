// Candlestick chart — Open, high, low and close per day
{
  // Prices — generated random walk (replace with your own data)
  const random = d3.randomLcg(11);
  let price = 100;
  const data = d3.utcDays(new Date("2025-01-01"), new Date("2025-04-01")).filter((d) => d.getUTCDay() % 6).map((date) => {
    const open = price, close = open + (random() - 0.48) * 6;
    price = close;
    return {date, open, close, high: Math.max(open, close) + random() * 3, low: Math.min(open, close) - random() * 3};
  });

  display(Plot.plot({
    title: "Candlestick chart",
    width: 800,
    inset: 6,
    grid: true,
    y: {label: "↑ price"},
    color: {domain: [-1, 0, 1], range: ["#d14b4b", "#bbb", "#2a9d5c"]},
    marks: [
      Plot.ruleX(data, {x: "date", y1: "low", y2: "high"}),
      Plot.ruleX(data, {x: "date", y1: "open", y2: "close", stroke: (d) => Math.sign(d.close - d.open), strokeWidth: 4, strokeLinecap: "butt", tip: true, title: (d) => `${d.date.toISOString().slice(0, 10)}\nopen ${d.open.toFixed(1)}  close ${d.close.toFixed(1)}\nlow ${d.low.toFixed(1)}  high ${d.high.toFixed(1)}`})
    ]
  }));
}
