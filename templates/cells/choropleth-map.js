// Choropleth map — Countries colored by a value
import * as topojson from "npm:topojson-client@3";

{
  const world = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json").then((r) => r.json());
  const countries = topojson.feature(world, world.objects.countries);
  // the data here: the area of every country, computed from its shape (replace with your own numbers, one per country name)
  const R = 6371, area = new Map(countries.features.map((d) => [d.properties.name, d3.geoArea(d) * R * R]));   // km², from steradians

  display(Plot.plot({
    title: "Choropleth map: area of each country (km²)",
    width: 760,
    projection: "equal-earth",
    color: {type: "log", scheme: "blues", legend: true, label: "area (km²)"},
    marks: [
      Plot.sphere({fill: "#eef3fb"}),
      Plot.geo(countries, {fill: (d) => area.get(d.properties.name), stroke: "white", strokeWidth: 0.4, tip: true, title: (d) => `${d.properties.name}: ${d3.format(",.0f")(area.get(d.properties.name))} km²`}),
      Plot.sphere({stroke: "#999"})
    ]
  }));
}
