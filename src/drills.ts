export const DIFFICULTIES = ["simple", "medium", "complex"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface Word {
  level: number;
  hanzi: string;
  pinyin: string;
  english: string;
}

export type Dictionary = Map<string, Word>;

export interface Sentence {
  /** Words and punctuation, in order. */
  words: string[];
  english: string;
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
  difficulty: Difficulty;
  /** The Tatoeba sentence the drill started from, if any. */
  source?: { id: string; author: string };
  steps: Step[];
}

export function parseWords(tsv: string): Word[] {
  return tsv
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => {
      const [level, hanzi, pinyin, english] = line.split("\t");
      return { level: Number(level), hanzi, pinyin, english };
    });
}

export function parseDrills(text: string): Drill[] {
  const blocks = text.replace(/^\/\/.*$/gm, "").split(/^# /m).slice(1);
  return blocks.map((block) => {
    const [heading, ...lines] = block.trim().split("\n");
    const [level, difficulty, tatoebaId, author] = heading.trim().split(" ");
    const sentences = lines
      .filter((line) => line.trim())
      .map((line) => {
        const [chinese, english = ""] = line.split("|").map((part) => part.trim());
        const words = chinese.replace(/[[\]]/g, "").split(/\s+/);
        return {
          cue: chinese.match(/\[(.+?)\]/)?.[1] ?? "",
          words: /[？！]/.test(words.at(-1)!) ? words : [...words, "。"],
          english,
        };
      });
    return {
      id: sentences[0].words.join(""),
      level: Number(level),
      difficulty: difficulty as Difficulty,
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

export const cueEnglish = (word: Word) => word.english.split(";")[0];
