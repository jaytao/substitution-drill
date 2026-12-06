// Tidies a target language's data files: npm run format
// words.tsv is sorted by level, and drills.txt by level and then structure, where a level has them, keeping the order within each.
import { readFileSync, writeFileSync } from "node:fs";
import { DIFFICULTIES } from "../src/drills.ts";
import { drillsFile, wordsFile } from "./load.ts";

function formatWords(text: string) {
  const lines = text.split("\n").filter((line) => line.trim());
  const header = lines.filter((line) => line.startsWith("#"));
  const entries = lines
    .filter((line) => !line.startsWith("#"))
    .map((line) => line.split("\t").map((field) => field.trim()));
  entries.sort((a, b) => Number(a[0]) - Number(b[0]));
  return [...header, ...entries.map((fields) => fields.join("\t"))].join("\n") + "\n";
}

function formatSentence(line: string) {
  const trimmed = line.trim();
  if (trimmed.startsWith("//")) return trimmed;
  // The sentence, then each translation, separated by " | ".
  const [sentence, ...translations] = trimmed.split("|").map((part) => part.trim().replace(/\s+/g, " "));
  return [sentence, ...(translations.length ? translations : [""])].join(" | ");
}

function formatDrills(text: string) {
  const at = text.search(/^# /m);
  const header = text.slice(0, at).trim();
  const blocks = text
    .slice(at)
    .split(/^(?=# )/m)
    .map((block) => {
      const [heading, ...lines] = block.trim().split("\n");
      const [level, ...rest] = heading.slice(2).trim().split(/\s+/);
      return {
        level: Number(level),
        // Mixed levels name no structure, so their drills keep their order.
        order: DIFFICULTIES.indexOf(rest[0] as (typeof DIFFICULTIES)[number]),
        text: [["#", level, ...rest].join(" "), ...lines.filter((l) => l.trim()).map(formatSentence)].join("\n"),
      };
    });
  blocks.sort((a, b) => a.level - b.level || a.order - b.order);
  return `${header}\n\n${blocks.map((b) => b.text).join("\n\n")}\n`;
}

for (const [file, format] of [[wordsFile, formatWords], [drillsFile, formatDrills]] as const) {
  const before = readFileSync(file, "utf8");
  const after = format(before);
  const name = file.pathname.split("/").at(-1);
  if (after === before) console.log(`${name}: already tidy`);
  else {
    writeFileSync(file, after);
    console.log(`${name}: tidied`);
  }
}
