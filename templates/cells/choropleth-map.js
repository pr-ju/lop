// Choropleth map — Countries colored by a value
import * as topojson from "npm:topojson-client@3";

{
  const world = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json").then((r) => r.json());
  const countries = topojson.feature(world, world.objects.countries);
  // Sample values — made up from the country name (replace with your own numbers, one per country name)
  const value = (name) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 1000; return h / 10; };

  display(Plot.plot({
    title: "Choropleth map",
    width: 760,
    projection: "equal-earth",
    color: {scheme: "blues", legend: true, label: "sample value"},
    marks: [
      Plot.sphere({fill: "#eef3fb"}),
      Plot.geo(countries, {fill: (d) => value(d.properties.name), stroke: "white", strokeWidth: 0.4, tip: true, title: (d) => `${d.properties.name}: ${value(d.properties.name).toFixed(1)}`}),
      Plot.sphere({stroke: "#999"})
    ]
  }));
}
