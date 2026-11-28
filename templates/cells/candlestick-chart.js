// Candlestick chart — Open, high, low and close per day
{
  // aapl: the Notebook Kit's built-in sample dataset (daily prices of the Apple share, 2013 to 2018; no data cell needed)
  const data = aapl.filter((d) => d.Date >= new Date("2017-01-01") && d.Date < new Date("2017-04-01")).map((d) => ({date: d.Date, open: d.Open, close: d.Close, high: d.High, low: d.Low}));

  display(Plot.plot({
    title: "Candlestick chart: Apple share, first quarter of 2017",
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
