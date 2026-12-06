// Lists every problem in a target language's word list and drills, in plain language: npm run check
import { checks, warnings } from "../src/data/rules.ts";
import { load } from "./load.ts";

const data = load();
let total = 0;
for (const [name, check] of Object.entries(checks)) {
  const problems = check(data);
  if (!problems.length) continue;
  total += problems.length;
  console.log(`\n✗ ${name}`);
  for (const problem of problems) console.log(`  ${problem}`);
}
let warned = 0;
for (const [name, warning] of Object.entries(warnings)) {
  const problems = warning(data);
  if (!problems.length) continue;
  warned += problems.length;
  console.log(`\n! ${name} (older drills may break this; new ones may not)`);
  for (const problem of problems) console.log(`  ${problem}`);
}
if (warned) console.log(`\n${warned} warnings.`);
console.log(total ? `\n${total} problems.` : `All good: ${data.drills.length} drills, ${data.words.length} words.`);
process.exitCode = total ? 1 : 0;
