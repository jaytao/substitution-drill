import { parseDrills, parseWords, type Dictionary } from "../drills.ts";
import drillText from "./drills.txt?raw";
import wordText from "./words.tsv?raw";

export const dictionary: Dictionary = new Map(parseWords(wordText).map((w) => [w.hanzi, w]));
export const drills = parseDrills(drillText);
export const MAX_LEVEL = Math.max(...drills.map((d) => d.level));
