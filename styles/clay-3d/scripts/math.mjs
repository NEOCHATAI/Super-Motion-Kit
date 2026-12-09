// node scripts/math.mjs : every number in SCRIPT.md. Rule: floor space grows 1% a day, compounded, from 1,000 sq ft.
const A = (n) => 1000 * 1.01 ** n, SQMI = 5280 ** 2, ACRE = 43560;
for (const [label, n] of [["day 1", 1], ["10 weeks", 70], ["year 1", 365], ["year 2", 730], ["year 3", 1095], ["year 5 (1,825 d)", 1825], ["year 5 (1,826 d)", 1826], ["year 7 (2,555 d)", 2555], ["year 7 (2,557 d)", 2557], ["year 8", 2922], ["day 2,948", 2948]])
  console.log(label.padEnd(18), "sqft", Math.round(A(n)).toLocaleString("en-US"), "| acres", (A(n) / ACRE).toFixed(1), "| sq mi", (A(n) / SQMI).toFixed(2), "| square side mi", Math.sqrt(A(n) / SQMI).toFixed(1));
const earth = (4 * Math.PI * 6371 ** 2) / 2.589988110336;
console.log("earth surface sq mi", Math.round(earth).toLocaleString("en-US"));
for (const [name, sqft] of [["double", 2000], ["Pentagon 29 ac", 29 * ACRE], ["Central Park", 843 * ACRE], ["Delaware", 2489 * SQMI], ["United States", 3796742 * SQMI], ["Earth", earth * SQMI]])
  console.log("passes", name.padEnd(16), "on day", Math.ceil(Math.log(sqft / 1000) / Math.log(1.01)), "=", (Math.log(sqft / 1000) / Math.log(1.01) / 365.25).toFixed(2), "years");
console.log("ratios: field", (A(365) / 57600).toFixed(2), "(goal-to-goal", (A(365) / 48000).toFixed(2) + ")", "| park", (A(1095) / ACRE / 843).toFixed(2), "| DE", (A(1825) / SQMI / 2489).toFixed(2), "| US", (A(2555) / SQMI / 3796742).toFixed(2), "| 1.01^365", (1.01 ** 365).toFixed(2));
