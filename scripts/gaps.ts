// Lists a level's official words that no drill cues yet, grouped by kind of word, so a new drill can
// start from a group of related words and pick a sentence with a slot for them: npm run gaps -- [level]
import { cueUses, wordIsFull, wordUses } from "../src/data/limits.ts";
import { args, language, load, sources } from "./load.ts";

const level = Number(args[0] ?? 1);
const label = language.levelLabel(level);
const { list, name } = await sources.levels();
if (!list) {
  console.error(`The ${name} lists don't give their words, so there's nothing to compare against.`);
  process.exit(1);
}

const { drills, dictionary } = load();
const cued = cueUses(drills);
// Whether a word is in any drill at all, and whether it has reached the limits on repeating words.
const uses = wordUses(drills, language, new Map());
const limited = wordUses(drills, language, dictionary);
const official = list.filter((w) => w.level === level);

// Words that slot into a sentence, which a drill can swap, and words that shape one, which belong in
// the starting sentence instead.
const SLOTS = ["nouns", "verbs", "adjectives", "measure words", "pronouns", "numbers"];

const gaps = official.filter((w) => !cued.has(w.word));
const full = gaps.filter((w) => wordIsFull(limited.get(w.word) ?? [], level));
const open = gaps.filter((w) => !full.includes(w));
const count = (n: number) => `${n} (${Math.round((100 * n) / official.length)}%)`;

console.log(`${label}: ${official.length} ${name} words.`);
console.log(`  cued in a drill:          ${count(official.length - gaps.length)}`);
console.log(`  in a drill, never cued:   ${count(gaps.filter((w) => uses.has(w.word)).length)}`);
console.log(`  in no drill:              ${count(gaps.filter((w) => !uses.has(w.word)).length)}`);

const show = (kinds: string[], heading: string) => {
  console.log(`\n${heading}`);
  for (const kind of kinds) {
    const words = open.filter((w) => w.kind === kind);
    if (!words.length) continue;
    // A * marks words already in a drill, usually in a starting sentence, but never cued.
    console.log(`\n${kind} (${words.length}): ${words.map((w) => w.word + (uses.has(w.word) ? "*" : "")).join(" ")}`);
  }
};
show(SLOTS, "Never cued. Pick 5 to 10 that fit one slot and one topic, then find a sentence for them.");
const rest = [...new Set(open.map((w) => w.kind))].filter((k) => !SLOTS.includes(k));
show(rest, "Structure words, never cued. These work better in a starting sentence than as cues.");
if (full.length) console.log(`\nNever cued but in too many drills already: ${full.map((w) => w.word).join(" ")}`);
console.log(`\n* already in a drill without being cued.`);
console.log(`Find starting sentences for a group with: npm run seeds -- ${level} 20 'word|word|word'`);
