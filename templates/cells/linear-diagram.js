// Linear diagram — Sets as lines: an element belongs to a set where its line is drawn
{
  // olympians: the Notebook Kit's built-in sample dataset (no data cell needed)
  // sets: seven sports; elements: nations. A nation is in the set of a sport if it sent an athlete to that sport.
  const sports = ["fencing", "golf", "judo", "rowing", "sailing", "shooting", "tennis"];
  const inSport = d3.rollup(olympians.filter((d) => sports.includes(d.sport)), (v) => new Set(v.map((d) => d.sport)), (d) => d.nationality);
  const athletes = d3.rollup(olympians.filter((d) => sports.includes(d.sport)), (v) => v.length, (d) => d.nationality);

  // the elements, here the 60 nations with the most athletes in these sports, ordered by their pattern of memberships:
  // elements with the same pattern stand side by side, so each set becomes a few long lines instead of many short ones
  const pattern = (name) => sports.map((s) => (inSport.get(name).has(s) ? 1 : 0)).join("");
  const elements = [...inSport.keys()].sort((a, b) => d3.descending(athletes.get(a), athletes.get(b))).slice(0, 60)
    .sort((a, b) => d3.descending(pattern(a), pattern(b)) || d3.ascending(a, b));

  // the runs of neighbouring elements that belong to a set
  const runs = sports.flatMap((set) => {
    const out = []; let start = null;
    elements.forEach((name, i) => {
      const member = inSport.get(name).has(set);
      if (member && start === null) start = i;
      if ((!member || i === elements.length - 1) && start !== null) { const end = member ? i + 1 : i; out.push({set, x1: start, x2: end, size: end - start}); start = null; }
    });
    return out;
  });

  display(Plot.plot({
    title: "Linear diagram: which nations sent athletes to which sports",
    width: 900,
    marginBottom: 50,
    marginLeft: 80,
    x: {domain: [0, elements.length], axis: null},
    y: {domain: sports, label: null},
    color: {domain: sports},
    marks: [
      Plot.ruleY(sports, {y: (d) => d, x1: 0, x2: elements.length, stroke: "#eee"}),
      Plot.ruleY(runs, {y: "set", x1: "x1", x2: "x2", stroke: "set", strokeWidth: 9, strokeLinecap: "butt", tip: true, title: (d) => `${d.set}: ${d.size} nations`}),
      Plot.text(elements, {x: (d, i) => i + 0.5, text: (d) => d, frameAnchor: "bottom", rotate: -90, textAnchor: "end", dy: 8, fontSize: 8})
    ]
  }));
}
