// Lists every problem in a target language's word list and drills, in plain language: npm run check
import { checks } from "../src/data/rules.ts";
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
console.log(total ? `\n${total} problems.` : `All good: ${data.drills.length} drills, ${data.words.length} words.`);
process.exitCode = total ? 1 : 0;
