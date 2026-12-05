// Shows which cue words are used up, so new drills can avoid them: npm run cues -- [level] [structure]
import { cueUses, maxDrillsPerCue, maxDrillsPerCueInSetting, settingOf } from "../src/data/limits.ts";
import { args, language, load } from "./load.ts";

const { drills, words } = load();
const levels = new Map(words.map((w) => [w.word, w.level]));
const level = Number(args[0] ?? 1);
const setting = `${level} ${args[1] ?? "simple"}`;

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
console.log(`\n${language.levelLabel(level)} words never cued yet: ${unused.join(" ")}`);
