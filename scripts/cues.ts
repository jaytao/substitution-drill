// Shows which cue words are used up, so new drills can avoid them: npm run cues -- [level] [structure]
import { readFileSync } from "node:fs";
import { parseDrills, parseWords } from "../src/drills.ts";
import { cueUses, maxDrillsPerCue, maxDrillsPerCueInSetting, settingOf } from "../src/data/limits.ts";

const read = (file: string) => readFileSync(new URL(`../src/data/${file}`, import.meta.url), "utf8");
const drills = parseDrills(read("drills.txt"));
const levels = new Map(parseWords(read("words.tsv")).map((w) => [w.hanzi, w.level]));
const level = Number(process.argv[2] ?? 1);
const setting = `${level} ${process.argv[3] ?? "simple"}`;

const inSetting = drills.filter((d) => settingOf(d) === setting).length;
const maxAll = maxDrillsPerCue(drills.length);
const maxSetting = maxDrillsPerCueInSetting(inSetting);
const full: string[] = [];
const used: string[] = [];
for (const [cue, settings] of cueUses(drills)) {
  if ((levels.get(cue) ?? 0) > level) continue;
  const here = settings.filter((s) => s === setting).length;
  if (settings.length >= maxAll || here >= maxSetting) full.push(cue);
  else if (here) used.push(cue);
}
const unused = [...levels].filter(([w, l]) => l === level && !cueUses(drills).has(w)).map(([w]) => w);

console.log(`${setting}: ${inSetting} drills. A cue may be in ${maxSetting} drills here and ${maxAll} overall.`);
console.log(`\nUsed up, don't cue: ${full.join(" ")}`);
console.log(`\nAlready cued at this setting, use sparingly: ${used.join(" ")}`);
console.log(`\nHSK ${level} words never cued yet: ${unused.join(" ")}`);
