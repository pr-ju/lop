// Google/Microsoft file pickers are not connected in this local app.
// Use a public or pre-signed download link instead.
const cloudData = await d3.csv("https://example.com/shared/data.csv", d3.autoType); // replace the link
display(Inputs.table(cloudData));
