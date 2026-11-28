const fs = require("fs");
const t = fs.readFileSync("lib/templates.ts", "utf8");
for (const s of ["pretenziya-tovar-nalezhnoi-yakosti", "pretenziya-tovar-nenalezhnoi-yakosti"]) {
  const i = t.indexOf('case "' + s);
  console.log(t.slice(i, i + 2400));
  console.log("-----");
}
