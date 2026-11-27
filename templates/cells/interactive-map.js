// Interactive map — Zoomable map with Leaflet
{
  const cities = [
    {city: "Stockholm", lon: 18.0686, lat: 59.3293},
    {city: "Jönköping", lon: 14.1618, lat: 57.7826},
    {city: "Gothenburg", lon: 11.9746, lat: 57.7089}
  ];
  display(Plot.plot({
    title: "Geographic point map",
    projection: {type: "mercator", domain: {type: "MultiPoint", coordinates: cities.map((d) => [d.lon, d.lat])}, inset: 60},
    marks: [
      Plot.graticule(),
      Plot.dot(cities, {x: "lon", y: "lat", r: 5, fill: "#4269d0", tip: true, title: "city"}),
      Plot.text(cities, {x: "lon", y: "lat", text: "city", dy: -12})
    ]
  }));
}
