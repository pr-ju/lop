// Symbol map — Circles sized by a value on a world map
import * as topojson from "npm:topojson-client@3";

{
  const world = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then((r) => r.json());
  const land = topojson.feature(world, world.objects.land);
  // Cities — a few with approximate populations in millions (replace with your own data)
  const cities = [
    ["Tokyo", 139.7, 35.7, 37], ["Delhi", 77.2, 28.6, 32], ["Shanghai", 121.5, 31.2, 29], ["São Paulo", -46.6, -23.6, 22], ["Mexico City", -99.1, 19.4, 22],
    ["Cairo", 31.2, 30.0, 21], ["New York", -74.0, 40.7, 19], ["Lagos", 3.4, 6.5, 15], ["London", -0.1, 51.5, 9.5], ["Sydney", 151.2, -33.9, 5.3], ["Stockholm", 18.1, 59.3, 1.6]
  ].map(([name, lon, lat, pop]) => ({name, lon, lat, pop}));

  display(Plot.plot({
    title: "Symbol map: city population (millions)",
    width: 760,
    projection: "equal-earth",
    r: {range: [3, 24]},
    marks: [
      Plot.sphere({fill: "#eef3fb"}),
      Plot.geo(land, {fill: "#e3e3e3"}),
      Plot.sphere({stroke: "#999"}),
      Plot.dot(cities, {x: "lon", y: "lat", r: "pop", fill: "#e34f4f", fillOpacity: 0.5, stroke: "#a12", tip: true, title: (d) => `${d.name}: ${d.pop}M`})
    ]
  }));
}
