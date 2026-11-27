// Fetch from URL — Request a file or API via an HTTP request
const response = await fetch("https://api.github.com/repos/observablehq/plot/releases?per_page=5");
const releases = await response.json();
display(Inputs.table(releases, {columns: ["tag_name", "name", "published_at"]}));
