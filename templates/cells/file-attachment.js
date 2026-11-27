// Put data.csv into the files/ folder next to server.js (or next to the notebook), then run this cell.
const attachment = await FileAttachment("data.csv").csv({typed: true});
display(Inputs.table(attachment));
