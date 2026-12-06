// Checks a draft of new drills against the rules and the existing bank before they're added:
//   npm run lint                 checks .cache/draft.txt
//   npm run lint -- FILE         checks another draft file
//   npm run lint -- --append     checks, then moves the draft to the end of drills.txt if it passes
// It prints each draft drill's cue levels, every rule the draft would break, and the words that
// `npm run words -- --add` will need to add. Words missing from words.tsv aren't errors here, but a
// new cue whose official level is above the drill's is.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { joinWords, parseDrills, type Drill } from "../src/drills.ts";
import { maxBelowLevel } from "../src/data/limits.ts";
import { checks, warnings } from "../src/data/rules.ts";
import { args, drillsFile, language, load, root, sources } from "./load.ts";

const append = args.includes("--append");
const file = args.find((a) => !a.startsWith("--")) ?? new URL(".cache/draft.txt", root).pathname;
if (!existsSync(file)) {
  console.error(`No draft at ${file}. Write the new drills there, in the drills.txt format.`);
  process.exit(1);
}

const draftText = readFileSync(file, "utf8");
const draft = parseDrills(draftText, language);
if (!draft.length) {
  console.error(`${file} has no drills. Each one starts with a heading like "# 4 123456 author", or "# 2 medium 123456 author" at a level split by structure.`);
  process.exit(1);
}

const data = load();
const levels = await sources.levels();
const combined = { ...data, drills: [...data.drills, ...draft] };
const start = (d: Drill) => (d.steps[0] ? joinWords(d.steps[0].before.words, language) : "(empty)");

// Each draft drill's cues, grouped by level, so it's clear whether enough are at the drill's level.
console.log(`${draft.length} draft drills in ${file}\n`);
const newWords = new Set<string>();
const tooHard: string[] = [];
for (const d of draft) {
  const at: string[] = [];
  const below: string[] = [];
  const unknown: string[] = [];
  for (const { cue } of d.steps) {
    // Listed words use their level in words.tsv; new ones use the official lists, marked with *.
    const listed = data.dictionary.get(cue)?.level;
    const level = listed ?? levels.level(cue).level;
    const name = `${cue}${listed ? "" : "*"}`;
    if (level === undefined) unknown.push(cue);
    else if (level > d.level) {
      // A listed word above the level is reported by the checks below, so only new ones go here.
      if (listed === undefined) {
        tooHard.push(`${start(d)}: ${cue} is ${language.levelLabel(level)} (${levels.level(cue).parts.join(" + ")})`);
      }
    }
    else if (level < d.level) below.push(`${name}${level}`);
    else at.push(name);
  }
  for (const w of d.steps.flatMap((s) => [s.before.words, s.after.words]).flat()) {
    if (!language.punctuation.includes(w) && !data.dictionary.has(w)) newWords.add(w);
  }
  const flag = d.level > 1 && below.length > maxBelowLevel(language, d.steps.length) ? " ✗" : "";
  console.log(`${d.level} ${(d.difficulty ?? "").padEnd(7)} ${start(d)}`);
  console.log(`  at level: ${at.join(" ") || "-"}`);
  console.log(`  below: ${below.join(" ") || "-"}${flag}`);
  if (unknown.length) console.log(`  not in ${levels.name} lists, so judge their level: ${unknown.join(" ")}`);
}

// Only report problems the draft introduces: run every rule with and without it and compare.
const NOT_YET = "drills only use listed words";
let total = tooHard.length;
if (tooHard.length) {
  console.log(`\n✗ new cues above the drill's level in ${levels.name}`);
  for (const problem of tooHard) console.log(`  ${problem}`);
}
for (const [name, check] of Object.entries({ ...checks, ...warnings })) {
  if (name === NOT_YET) continue;
  const before = new Set(check(data));
  const problems = check(combined).filter((p) => !before.has(p));
  if (!problems.length) continue;
  total += problems.length;
  console.log(`\n✗ ${name}`);
  for (const problem of problems) console.log(`  ${problem}`);
}

if (newWords.size) {
  console.log(`\n${newWords.size} words aren't in words.tsv yet. Prefer plain words that are already listed;`);
  console.log(`these will each need a level and a gloss after the draft is added:`);
  console.log(`  ${[...newWords].join(" ")}`);
}

if (total) {
  console.log(`\n${total} problems. Fix the draft and run this again.`);
  process.exitCode = 1;
} else if (append) {
  appendFileSync(drillsFile, `\n${draftText.trim()}\n`);
  writeFileSync(file, "");
  console.log(`\nNo problems. Added ${draft.length} drills to drills.txt and emptied the draft.`);
  console.log(`Next: npm run -s words -- --add, then fill in each TODO.`);
} else {
  console.log(`\nNo problems. Add it with: npm run -s lint -- --append`);
}
