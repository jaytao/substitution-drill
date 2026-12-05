// Shows how many drills each setting has, against each level's target mix of structures,
// and which structure each level needs next: npm run status
import { DIFFICULTIES, type Difficulty } from "../src/drills.ts";
import { nextStructure, structureMix } from "../src/data/limits.ts";
import { load } from "./load.ts";

const { drills, words } = load();
const maxLevel = Math.max(...drills.map((d) => d.level));
const percent = (n: number) => `${Math.round(n * 100)}%`;

console.log(`${drills.length} drills, ${words.length} words, ${drills.filter((d) => d.source).length} from Tatoeba.`);
console.log("Each cell shows drills, then this level's share and its target share.\n");
console.log(["", ...DIFFICULTIES, "next"].map((s) => s.padEnd(18)).join(""));
// One row past the highest level, so a new level shows what to start with.
for (let level = 1; level <= maxLevel + 1; level++) {
  const counts = Object.fromEntries(
    DIFFICULTIES.map((d) => [d, drills.filter((x) => x.level === level && x.difficulty === d).length]),
  ) as Record<Difficulty, number>;
  const total = DIFFICULTIES.reduce((sum, d) => sum + counts[d], 0);
  const cells = DIFFICULTIES.map((d) =>
    `${counts[d]} (${total ? percent(counts[d] / total) : "-"}/${percent(structureMix(level)[d])})`.padEnd(18),
  );
  console.log(`HSK ${level}`.padEnd(18) + cells.join("") + nextStructure(level, counts));
}
