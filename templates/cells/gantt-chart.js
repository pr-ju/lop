// Gantt chart — Tasks as bars on a timeline
{
  // Project plan — sample tasks (replace with your own data)
  const tasks = [
    ["Plan", "Team A", "2025-01-06", "2025-01-17"], ["Collect data", "Team A", "2025-01-13", "2025-02-07"], ["Clean data", "Team B", "2025-02-03", "2025-02-21"],
    ["Analyse", "Team B", "2025-02-17", "2025-03-21"], ["Visualize", "Team A", "2025-03-10", "2025-04-04"], ["Write report", "Team C", "2025-03-24", "2025-04-25"], ["Present", "Team C", "2025-04-21", "2025-04-30"]
  ].map(([task, team, start, end]) => ({task, team, start: new Date(start), end: new Date(end)}));

  display(Plot.plot({
    title: "Gantt chart: project plan",
    width: 800,
    marginLeft: 100,
    x: {grid: true, label: null},
    y: {domain: tasks.map((d) => d.task), label: null},
    color: {legend: true},
    marks: [Plot.barX(tasks, {x1: "start", x2: "end", y: "task", fill: "team", inset: 2, rx: 3, tip: true})]
  }));
}
