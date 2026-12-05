// Reads the word list and drills for the scripts, which run in Node rather than Vite.
import { readFileSync } from "node:fs";
import { parseDrills, parseWords } from "../src/drills.ts";

export const root = new URL("../", import.meta.url);
export const wordsFile = new URL("src/data/words.tsv", root);
export const drillsFile = new URL("src/data/drills.txt", root);

export function load() {
  const wordText = readFileSync(wordsFile, "utf8");
  const drillText = readFileSync(drillsFile, "utf8");
  const words = parseWords(wordText);
  return { wordText, drillText, words, dictionary: new Map(words.map((w) => [w.hanzi, w])), drills: parseDrills(drillText) };
}
