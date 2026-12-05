// Reads a target language's word list and drills for the scripts, which run in Node rather than Vite.
// Every script takes `--target CODE` to work on another target language; the default is Chinese.
import { readFileSync } from "node:fs";
import { buildCourse } from "../src/data/course.ts";
import { DEFAULT_TARGET, targets } from "../src/languages/index.ts";
import { root } from "./paths.ts";
import { sources as allSources } from "./sources/index.ts";

export { root };

const argv = process.argv.slice(2);
const at = argv.indexOf("--target");
export const target = at >= 0 ? argv[at + 1] : DEFAULT_TARGET;
/** The script's arguments, without `--target CODE`. */
export const args = at >= 0 ? [...argv.slice(0, at), ...argv.slice(at + 2)] : argv;

if (!targets[target]) {
  console.error(`No target language "${target}". Available: ${Object.keys(targets).join(", ")}.`);
  process.exit(1);
}
export const language = targets[target];
export const sources = allSources[target];
export const dataFolder = new URL(`src/data/${target}/`, root);
export const wordsFile = new URL("words.tsv", dataFolder);
export const drillsFile = new URL("drills.txt", dataFolder);

export function load() {
  const wordText = readFileSync(wordsFile, "utf8");
  const drillText = readFileSync(drillsFile, "utf8");
  return { wordText, drillText, ...buildCourse(language, wordText, drillText) };
}
