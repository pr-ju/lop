// Sample datasets of LOP that are not part of the Notebook Kit's built-in ones. Every name here is a variable in every notebook, like `penguins`.

// titanic: the 2,201 people on board the RMS Titanic (passengers and crew): class, sex, age and whether they survived.
// Source: the Titanic table of R's `datasets` package, from Dawson, R. J. M. (1995), "The 'Unusual Episode' Data Revisited", Journal of Statistics
// Education 3(3). The table has the number of people for each combination; the rows below are made from it (one row per person).
const TITANIC = [   // class, sex, age, survived, number of people
  ["1st", "Male", "Child", "No", 0],
  ["2nd", "Male", "Child", "No", 0],
  ["3rd", "Male", "Child", "No", 35],
  ["Crew", "Male", "Child", "No", 0],
  ["1st", "Female", "Child", "No", 0],
  ["2nd", "Female", "Child", "No", 0],
  ["3rd", "Female", "Child", "No", 17],
  ["Crew", "Female", "Child", "No", 0],
  ["1st", "Male", "Adult", "No", 118],
  ["2nd", "Male", "Adult", "No", 154],
  ["3rd", "Male", "Adult", "No", 387],
  ["Crew", "Male", "Adult", "No", 670],
  ["1st", "Female", "Adult", "No", 4],
  ["2nd", "Female", "Adult", "No", 13],
  ["3rd", "Female", "Adult", "No", 89],
  ["Crew", "Female", "Adult", "No", 3],
  ["1st", "Male", "Child", "Yes", 5],
  ["2nd", "Male", "Child", "Yes", 11],
  ["3rd", "Male", "Child", "Yes", 13],
  ["Crew", "Male", "Child", "Yes", 0],
  ["1st", "Female", "Child", "Yes", 1],
  ["2nd", "Female", "Child", "Yes", 13],
  ["3rd", "Female", "Child", "Yes", 14],
  ["Crew", "Female", "Child", "Yes", 0],
  ["1st", "Male", "Adult", "Yes", 57],
  ["2nd", "Male", "Adult", "Yes", 14],
  ["3rd", "Male", "Adult", "Yes", 75],
  ["Crew", "Male", "Adult", "Yes", 192],
  ["1st", "Female", "Adult", "Yes", 140],
  ["2nd", "Female", "Adult", "Yes", 80],
  ["3rd", "Female", "Adult", "Yes", 76],
  ["Crew", "Female", "Adult", "Yes", 20],
];
const people = TITANIC.flatMap(([c, sex, age, survived, n]) => Array.from({length: n}, () => ({class: c, sex, age, survived})));
let seed = 2201;   // the rows in a fixed random order, like a list of people (the table above is sorted by combination)
const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
for (let i = people.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [people[i], people[j]] = [people[j], people[i]]; }
export const titanic = people;
