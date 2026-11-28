const fs = require("fs");
const p = "lib/templates.ts";
let t = fs.readFileSync(p, "utf8");

const oldBlock = [
  "          applicationHeader(",
  "            values.company,",
  "            values.managerName,",
  "            values.applicantName,",
  "          ),",
].join("\n");

const newBlock = [
  "          applicationHeader(",
  "            values.company,",
  "            values.managerName,",
  "            values.applicantName,",
  "            values.applicantPosition,",
  "          ),",
].join("\n");

// Only replace the single occurrence that belongs to the hire case: it is the
// only header block whose next lines begin the "ПРИЙНЯТТЯ НА РОБОТУ" title.
const caseKey = "case \"zayava-na-pryjom-na-robotu\"";
const caseIdx = t.indexOf(caseKey);
if (caseIdx === -1) throw new Error("hire case not found");
const head = t.slice(0, caseIdx);
const tail = t.slice(caseIdx);
const first = tail.indexOf(oldBlock);
if (first === -1) throw new Error("header block not found");
const updated = tail.slice(0, first) + newBlock + tail.slice(first + oldBlock.length);
fs.writeFileSync(p, head + updated, "utf8");
console.log("patched hire applicationHeader");
