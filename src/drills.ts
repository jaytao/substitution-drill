import type { BaseCode, TargetLanguage } from "./languages/types.ts";

export const DIFFICULTIES = ["simple", "medium", "complex"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface Word {
  level: number;
  /** The word as written in the target language. */
  word: string;
  /** Its reading, such as pinyin, or empty for languages without one. */
  reading: string;
  /** Its meaning in each base language. The part before the first semicolon is the cue. */
  glosses: Record<BaseCode, string>;
}

export type Dictionary = Map<string, Word>;

export interface Sentence {
  /** Words and punctuation, in order. */
  words: string[];
  /** The sentence in each base language. */
  translations: Record<BaseCode, string>;
}

export interface Step {
  cue: string;
  before: Sentence;
  after: Sentence;
}

export interface Drill {
  /** The starting sentence, which identifies the drill in saved history. */
  id: string;
  level: number;
  /** The sentence structure, at levels that split drills by structure. */
  difficulty?: Difficulty;
  /** The Tatoeba sentence the drill started from, if any. */
  source?: { id: string; author: string };
  steps: Step[];
}

/** The columns words.tsv has when it doesn't name them in a `#cols` line. */
const DEFAULT_COLUMNS = ["level", "word", "reading", "en"];

/** The column names in a words.tsv, from its `#cols` line. Any column besides these three is a gloss. */
export function wordColumns(tsv: string) {
  const line = tsv.split("\n").find((l) => l.startsWith("#cols"));
  return line ? line.split("\t").slice(1).map((c) => c.trim()) : DEFAULT_COLUMNS;
}

export function parseWords(tsv: string): Word[] {
  const columns = wordColumns(tsv);
  return tsv
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => {
      const fields = Object.fromEntries(line.split("\t").map((value, i) => [columns[i], value]));
      const { level, word, reading = "", ...glosses } = fields;
      return { level: Number(level), word, reading, glosses };
    });
}

/**
 * The translations after the sentence, split on "|". Each may start with a base language code,
 * like "es: …"; an untagged one belongs to the target's first base language.
 */
function parseTranslations(parts: string[], language: TargetLanguage) {
  const translations: Record<BaseCode, string> = {};
  for (const part of parts) {
    const tag = part.match(/^([a-zA-Z-]+):\s*(.*)$/);
    if (tag && language.bases.includes(tag[1])) translations[tag[1]] = tag[2];
    else translations[language.bases[0]] = part;
  }
  return translations;
}

export function parseDrills(text: string, language: TargetLanguage): Drill[] {
  const blocks = text.replace(/^\/\/.*$/gm, "").split(/^# /m).slice(1);
  return blocks.map((block) => {
    const [heading, ...lines] = block.trim().split("\n");
    // "# level [structure] [tatoeba-id author]": the structure is left out at mixed levels.
    const [level, ...rest] = heading.trim().split(/\s+/);
    const difficulty = DIFFICULTIES.find((d) => d === rest[0]);
    const [tatoebaId, author] = difficulty ? rest.slice(1) : rest;
    const sentences = lines
      .filter((line) => line.trim())
      .map((line) => {
        const [sentence, ...translations] = line.split("|").map((part) => part.trim());
        const words = sentence.replace(/[[\]]/g, "").split(/\s+/);
        return {
          cue: sentence.match(/\[(.+?)\]/)?.[1] ?? "",
          words: language.endings.includes(words.at(-1)!) ? words : [...words, language.stop],
          translations: parseTranslations(translations, language),
        };
      });
    return {
      id: sentences[0].words.join(""),
      level: Number(level),
      difficulty,
      source: tatoebaId ? { id: tatoebaId, author } : undefined,
      steps: sentences.slice(1).map(({ cue, ...after }, i) => ({ cue, before: sentences[i], after })),
    };
  });
}

/** The part that differs between two sentences, as [start, end) in each. */
export function changed({ before, after }: Step) {
  const a = before.words;
  const b = after.words;
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return { before: [start, a.length - end], after: [start, b.length - end] } as const;
}

/** A word's cue in a base language: its gloss up to the first semicolon. */
export const cueGloss = (word: Word, base: BaseCode) => (word.glosses[base] ?? "").split(";")[0];

/** A sentence as text: words run together, or spaced with punctuation kept on the word before. */
export function joinWords(words: string[], language: TargetLanguage) {
  if (!language.spaced) return words.join("");
  return words.reduce((text, w) => (!text || language.punctuation.includes(w) ? text + w : `${text} ${w}`), "");
}
