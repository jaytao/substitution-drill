// Fills in missing words and checks readings and levels against the target language's sources
// (for Chinese: CC-CEDICT and the HSK 3.0 syllabus).
//   npm run words              list words the drills use that words.tsv lacks, with drafts
//   npm run words -- --add     add those drafts to words.tsv, with TODO in each gloss to finish
//   npm run words -- --verify  list words whose reading doesn't match the dictionary
//   npm run words -- --levels  list words whose level doesn't match the official lists
// New words get their official level, or the level of the listed words they're made of.
import { writeFileSync } from "node:fs";
import { wordColumns } from "../src/drills.ts";
import { args, language, load, sources, wordsFile } from "./load.ts";

const { wordText, words, dictionary, drills } = load();
const mode = args[0];
const levels = await sources.levels();

if (mode === "--levels") {
  // Listed words should match exactly. Phrases only get a note, since 我丈夫 can fairly be easier
  // than its hardest part suggests, and many tokens are names or words the lists leave out.
  const listed: string[] = [];
  const phrases: string[] = [];
  for (const word of words) {
    const { level, parts } = levels.level(word.word);
    if (level === undefined || level === word.level) continue;
    const line = `${word.level} → ${level}\t${word.word}\t${word.glosses[language.bases[0]]}`;
    if (parts.length === 1) listed.push(line);
    else if (level > word.level) phrases.push(`${line}\t(${parts.join(" + ")})`);
  }
  console.log(listed.length ? `Words at a different level in ${levels.name}:\n${listed.join("\n")}` : `Every listed word matches ${levels.name}.`);
  if (phrases.length) console.log(`\nPhrases whose hardest part is above their level:\n${phrases.join("\n")}`);
  if (listed.length || phrases.length) {
    console.log("\nFix the level in words.tsv, then npm run -s check: a cue moved above its drill's level needs replacing.");
  }
} else if (mode === "--verify") {
  const source = await sources.dictionary();
  let count = 0;
  for (const word of words) {
    const expected = source.mismatch(word.word, word.reading);
    if (!expected) continue;
    count++;
    console.log(`${word.word}\t${word.reading}\tdictionary: ${expected.join(" or ")}`);
  }
  console.log(count ? `\n${count} to look at. ${source.mismatchNote ?? ""}`.trimEnd() : "All readings match the dictionary.");
} else {
  const source = await sources.dictionary();
  // The lowest level of a drill that uses each missing word.
  const missing = new Map<string, number>();
  for (const d of drills) {
    for (const w of d.steps.flatMap((s) => [...s.before.words, ...s.after.words])) {
      if (language.punctuation.includes(w) || dictionary.has(w)) continue;
      missing.set(w, Math.min(missing.get(w) ?? Infinity, d.level));
    }
  }
  if (!missing.size) {
    console.log("No missing words.");
  } else {
    const columns = wordColumns(wordText);
    const lines = [...missing].map(([word, drillLevel]) => {
      const d = source.draft(word);
      const official = levels.level(word);
      const level = official.level ?? drillLevel;
      const note = official.level === undefined ? `not in ${levels.name} lists, so check the level`
        : official.parts.length > 1 ? `${language.levelLabel(official.level)} from ${official.parts.join(" + ")}` : "";
      const extra = [...d.notes, ...(d.ambiguous ? [`or ${d.alternatives.join(", ")}`] : []), ...(note ? [note] : [])];
      console.log(`${level}\t${word}\t${d.reading}\t${d.gloss}${extra.length ? `\t(${extra.join("; ")})` : ""}`);
      // Fill each column by name; every gloss starts as TODO, with the dictionary's gloss where it has one.
      const field = (column: string) =>
        column === "level" ? String(level) : column === "word" ? word : column === "reading" ? d.reading
        : column === source.glossBase ? `TODO ${d.gloss}` : "TODO";
      return columns.map(field).join("\t");
    });
    if (mode === "--add") {
      writeFileSync(wordsFile, `${wordText.trimEnd()}\n${lines.join("\n")}\n`);
      console.log(`\nAdded ${lines.length} words. Replace each TODO with a short cue, check any level marked, then npm run format.`);
    } else {
      console.log(`\n${missing.size} missing. Columns: ${levels.name} level (or the lowest drill level using it), word, reading, dictionary gloss.`);
      console.log("Run npm run words -- --add to add them.");
    }
  }
}
