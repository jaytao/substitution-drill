// Prints random Tatoeba sentences to start new drills from: npm run seeds -- [level] [count] [pattern]
// The optional pattern is a regular expression the sentence must match, such as 尽管 or 不管.*都.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { args, language, load, root, sources } from "./load.ts";

const { tatoeba, keep, units, length: [shortest, longest], reject } = sources.seeds;
const EXPORTS = `https://downloads.tatoeba.org/exports/per_language/${tatoeba}/`;
const cache = new URL(".cache/tatoeba/", root);

const level = Number(args[0] ?? 1);
const count = Number(args[1] ?? 15);
const pattern = args[2] ? new RegExp(args[2]) : undefined;

// Downloads a Tatoeba export once, then reads it from the cache.
async function download(name: string) {
  const archive = new URL(name, cache);
  if (!existsSync(archive)) {
    const response = await fetch(EXPORTS + name);
    if (!response.ok) throw new Error(`Tatoeba download failed: ${response.status}`);
    mkdirSync(cache, { recursive: true });
    writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  }
  return execFileSync("bunzip2", ["-c", archive.pathname], { encoding: "utf8", maxBuffer: 1e9 });
}
const sentences = await download(`${tatoeba}_sentences_detailed.tsv.bz2`);
const kept = keep ? await keep(download) : () => true;

const { words, drills } = load();
const known = new Set(words.filter((w) => w.level <= level).flatMap((w) => units(w.word)));
const used = new Set(drills.map((d) => d.source?.id));

// Short sentences with few units missing from the word list at this level. Levels the list barely
// covers yet allow more, since their words haven't been added.
const levelWords = words.filter((w) => w.level === level).length;
const allowed = levelWords < 300 ? 3 : 1;
const options = sentences
  .split("\n")
  .map((line) => line.split("\t"))
  .filter(([id, , text = "", author]) => {
    const parts = units(text);
    const unknown = parts.filter((u) => !known.has(u)).length;
    return (
      author && author !== "\\N" && kept(id) && !used.has(id) && !(reject && reject.test(text)) &&
      parts.length >= shortest && parts.length <= longest && unknown <= allowed && (!pattern || pattern.test(text))
    );
  });

console.log(`${options.length} unused sentences fit ${language.levelLabel(level)}. Format: id, author, sentence.`);
for (let i = 0; i < count && options.length; i++) {
  const [[id, , text, author]] = options.splice(Math.floor(Math.random() * options.length), 1);
  console.log(`${id}\t${author}\t${text}`);
}
