// Fills in missing words and checks pinyin against CC-CEDICT.
//   npm run words            list words the drills use that words.tsv lacks, with drafts
//   npm run words -- --add   add those drafts to words.tsv, with TODO in the English to finish
//   npm run words -- --verify  list words whose pinyin doesn't match CC-CEDICT
//   npm run words -- --levels  list words whose level doesn't match the official HSK 2.0 lists
// New words get their HSK 2.0 level, or the level of the listed words they're made of.
import { writeFileSync } from "node:fs";
import { PUNCTUATION } from "../src/data/rules.ts";
import { draft, fits, loadCedict } from "./cedict.ts";
import { hskLevel, loadHsk } from "./hsk.ts";
import { load, wordsFile } from "./load.ts";

const { wordText, words, dictionary, drills } = load();
const mode = process.argv[2];
const hsk = await loadHsk();
const cedict = mode === "--levels" ? new Map() : await loadCedict();

if (mode === "--levels") {
  // Listed words should match exactly. Phrases only get a note, since 我丈夫 can fairly be easier
  // than its hardest part suggests, and many tokens are names or words the lists leave out.
  const listed: string[] = [];
  const phrases: string[] = [];
  for (const word of words) {
    const { level, parts } = hskLevel(word.hanzi, hsk);
    if (level === undefined || level === word.level) continue;
    const line = `${word.level} → ${level}\t${word.hanzi}\t${word.english}`;
    if (parts.length === 1) listed.push(line);
    else if (level > word.level) phrases.push(`${line}\t(${parts.join(" + ")})`);
  }
  console.log(listed.length ? `Words at a different level in HSK 2.0:\n${listed.join("\n")}` : "Every listed word matches HSK 2.0.");
  if (phrases.length) console.log(`\nPhrases whose hardest part is above their level:\n${phrases.join("\n")}`);
  if (listed.length || phrases.length) {
    console.log("\nFix the level in words.tsv, then npm run -s check: a cue moved above its drill's level needs replacing.");
  }
} else if (mode === "--verify") {
  let count = 0;
  for (const word of words) {
    const d = draft(word.hanzi, cedict);
    if ([d.pinyin, ...d.alternatives].some((p) => fits(word.pinyin, p))) continue;
    count++;
    console.log(`${word.hanzi}\t${word.pinyin}\tCC-CEDICT: ${[d.pinyin, ...d.alternatives].join(" or ")}`);
  }
  console.log(count ? `\n${count} to look at. 一 and 不 tone changes and neutral tones are usually fine.` : "All pinyin matches CC-CEDICT.");
} else {
  // The lowest level of a drill that uses each missing word.
  const missing = new Map<string, number>();
  for (const d of drills) {
    for (const w of d.steps.flatMap((s) => [...s.before.words, ...s.after.words])) {
      if (PUNCTUATION.includes(w) || dictionary.has(w)) continue;
      missing.set(w, Math.min(missing.get(w) ?? Infinity, d.level));
    }
  }
  if (!missing.size) {
    console.log("No missing words.");
  } else {
    const lines = [...missing].map(([hanzi, drillLevel]) => {
      const d = draft(hanzi, cedict);
      const official = hskLevel(hanzi, hsk);
      const level = official.level ?? drillLevel;
      const source = official.level === undefined ? "not in HSK lists, so check the level"
        : official.parts.length > 1 ? `HSK ${official.level} from ${official.parts.join(" + ")}` : "";
      const extra = [...d.notes, ...(d.ambiguous ? [`or ${d.alternatives.join(", ")}`] : []), ...(source ? [source] : [])];
      console.log(`${level}\t${hanzi}\t${d.pinyin}\t${d.gloss}${extra.length ? `\t(${extra.join("; ")})` : ""}`);
      return `${level}\t${hanzi}\t${d.pinyin}\tTODO ${d.gloss}`;
    });
    if (mode === "--add") {
      writeFileSync(wordsFile, `${wordText.trimEnd()}\n${lines.join("\n")}\n`);
      console.log(`\nAdded ${lines.length} words. Replace each TODO with a short English cue, check any level marked, then npm run format.`);
    } else {
      console.log(`\n${missing.size} missing. Columns: HSK 2.0 level (or the lowest drill level using it), word, pinyin, CC-CEDICT gloss.`);
      console.log("Run npm run words -- --add to add them.");
    }
  }
}
