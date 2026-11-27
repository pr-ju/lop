// Require library — Load legacy JS libraries from npm
const stats = await require("simple-statistics@7");

display(stats.mean([1, 2, 3, 4]));
