import type { Difficulty } from "../drills.ts";

/** A language code for the base language of cues, translations and the interface, like "en". */
export type BaseCode = string;

/**
 * Everything the app needs to know about a target language, the one being drilled. Adding a
 * language means writing one of these, a data folder in src/data/, and a sources module in
 * scripts/sources/. See "Adding a language" in the README.
 */
export interface TargetLanguage {
  /** The code used for the data folder, saved history and settings, like "zh". */
  code: string;
  /** The HTML language tag for sentences, so browsers pick the right font, like "zh-Hans". */
  lang: string;
  /** A short label for the cue-language button, in the language itself, like "中". */
  short: string;
  /** The reading shown above each word, from the reading column of words.tsv. */
  reading: "pinyin" | "furigana" | "none";
  /** Whether words are shown with spaces between them. */
  spaced: boolean;
  /** Every punctuation mark the drills use. Punctuation isn't a word and needs no entry. */
  punctuation: string;
  /** The full stop added to a sentence that doesn't end in one of `endings`. */
  stop: string;
  endings: string;
  /** How a level is shown, like "HSK 3". Levels are numbered from 1, easiest first. */
  levelLabel: (level: number) => string;
  /**
   * Levels up to this one split their drills by sentence structure, so beginners can start with
   * short sentences. Later levels mix every structure in one group, and their drills name none.
   */
  structuredLevels: number;
  /** The share of each structured level's drills to aim for in each structure, one row per level. */
  structureMix: Record<Difficulty, number>[];
  /** The most words a step may change: the cue and words that change with it, like a measure word. */
  maxChangedWords: number;
  /**
   * How many cues a drill may have. Each cue should teach something, so a drill stops when the
   * level runs out of words that fit the sentence rather than padding with easy ones.
   */
  cues: { min: number; max: number };
  /** The largest share of a drill's cues that may come from lower levels (level 2 and up), rounded down. */
  maxBelowShare: number;
  /**
   * Words that may appear in any number of drills: pronouns, particles, measure words, numbers and
   * the most basic verbs. Every other word counts towards the limits on repeating words across drills.
   */
  freeWords: string[];
  /** Base languages with complete translations and glosses. The first is used for untagged ones. */
  bases: BaseCode[];
  /** What each structure means for this language, with an example, in each base language. */
  structureHints: Record<BaseCode, Record<Difficulty, string>>;
}
