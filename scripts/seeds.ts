// Prints random Tatoeba sentences to start new drills from: npm run seeds -- [level] [count] [pattern]
// The optional pattern is a regular expression the sentence must match, such as 尽管 or 不管.*都.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseDrills, parseWords } from "../src/drills.ts";

const EXPORTS = "https://downloads.tatoeba.org/exports/per_language/cmn/";
const root = new URL("../", import.meta.url);
const cache = new URL(".cache/tatoeba/", root);
const read = (file: string) => readFileSync(new URL(`src/data/${file}`, root), "utf8");

const level = Number(process.argv[2] ?? 1);
const count = Number(process.argv[3] ?? 15);
const pattern = process.argv[4] ? new RegExp(process.argv[4]) : undefined;

// Downloads a Tatoeba export once, then reads it from the cache.
async function tatoeba(name: string, file: string) {
  const archive = new URL(file, cache);
  if (!existsSync(archive)) {
    const response = await fetch(EXPORTS + name);
    if (!response.ok) throw new Error(`Tatoeba download failed: ${response.status}`);
    mkdirSync(cache, { recursive: true });
    writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  }
  return execFileSync("bunzip2", ["-c", archive.pathname], { encoding: "utf8", maxBuffer: 1e9 });
}
const sentences = await tatoeba("cmn_sentences_detailed.tsv.bz2", "cmn.tsv.bz2");

// Tatoeba adds a traditional (Hant) transcription only to sentences written in simplified characters.
const simplified = new Set(
  (await tatoeba("cmn_transcriptions.tsv.bz2", "cmn_transcriptions.tsv.bz2"))
    .split("\n")
    .map((line) => line.split("\t"))
    .filter(([, , script]) => script === "Hant")
    .map(([id]) => id),
);

const known = new Set(
  parseWords(read("words.tsv")).filter((w) => w.level <= level).flatMap((w) => [...w.hanzi]),
);
const used = new Set(parseDrills(read("drills.txt")).map((d) => d.source?.id));

// Short simplified sentences with few characters missing from the dictionary at this level. Levels
// the dictionary barely covers yet allow more, since their words haven't been added.
const levelWords = parseWords(read("words.tsv")).filter((w) => w.level === level).length;
const allowed = levelWords < 300 ? 3 : 1;
const options = sentences
  .split("\n")
  .map((line) => line.split("\t"))
  .filter(([id, , text = "", author]) => {
    const hanzi = [...text].filter((c) => /\p{Script=Han}/u.test(c));
    const unknown = hanzi.filter((c) => !known.has(c)).length;
    return (
      author && author !== "\\N" && simplified.has(id) && !used.has(id) && !/[a-z0-9]/i.test(text) &&
      hanzi.length >= 5 && hanzi.length <= 18 && unknown <= allowed && (!pattern || pattern.test(text))
    );
  });

console.log(`${options.length} unused sentences fit HSK ${level}. Format: id, author, sentence.`);
for (let i = 0; i < count && options.length; i++) {
  const [[id, , text, author]] = options.splice(Math.floor(Math.random() * options.length), 1);
  console.log(`${id}\t${author}\t${text}`);
}
