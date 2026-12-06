// Shows which words are used up, so new drills can avoid them: npm run cues -- [level] [structure]
// The structure only applies at levels split by structure.
import {
  cueUses,
  isStructured,
  MAX_DRILLS_PER_WORD,
  MAX_DRILLS_PER_WORD_IN_LEVEL,
  maxDrillsPerCue,
  maxDrillsPerCueInSetting,
  settingOf,
  wordIsFull,
  wordUses,
} from "../src/data/limits.ts";
import { args, language, load } from "./load.ts";

const { drills, words, dictionary } = load();
const levels = new Map(words.map((w) => [w.word, w.level]));
const level = Number(args[0] ?? 1);
const setting = isStructured(language, level) ? `${level} ${args[1] ?? "simple"}` : `${level}`;

const inSetting = drills.filter((d) => settingOf(d) === setting).length;
const maxAll = maxDrillsPerCue(drills.length);
const maxSetting = maxDrillsPerCueInSetting(inSetting);
const uses = wordUses(drills, language, dictionary);
const cues = cueUses(drills);
const full: string[] = [];
const used: string[] = [];
for (const [word, wordLevels] of uses) {
  if ((levels.get(word) ?? 0) > level) continue;
  const settings = cues.get(word) ?? [];
  const here = settings.filter((s) => s === setting).length;
  if (wordIsFull(wordLevels, level) || settings.length >= maxAll || here >= maxSetting) full.push(word);
  else if (here || wordLevels.filter((l) => l === level).length >= 3) used.push(word);
}
const unused = [...levels].filter(([w, l]) => l === level && !uses.has(w) && !cues.has(w)).map(([w]) => w);

console.log(`${setting}: ${inSetting} drills. A cue may be in ${maxSetting} drills here and ${maxAll} overall.`);
console.log(
  `Any word, cued or not, may be in ${MAX_DRILLS_PER_WORD_IN_LEVEL} ${language.levelLabel(level)} drills and ${MAX_DRILLS_PER_WORD} overall; pronouns, particles and other free words don't count, and nor do words from lower levels.`,
);
console.log(`\nUsed up, don't use anywhere in a new drill: ${full.join(" ")}`);
console.log(`\nAlready common at this level or setting, use sparingly: ${used.join(" ")}`);
console.log(`\n${language.levelLabel(level)} words in no drill yet: ${unused.join(" ")}`);
