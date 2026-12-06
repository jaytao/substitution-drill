// What the scripts need from outside sources for each target language: a dictionary to draft
// readings and glosses, official levels, and how to pick Tatoeba sentences. Each target has a
// module in this folder that provides these.

export interface Draft {
  reading: string;
  /** Whether the word is a single dictionary entry with more than one reading. */
  ambiguous: boolean;
  /** Other readings worth a look. */
  alternatives: string[];
  /** A rough gloss to start the cue from, in the source's gloss language. */
  gloss: string;
  /** Things to check by hand, like a tone change. */
  notes: string[];
}

export interface DictionarySource {
  /** The base language the drafted glosses are in. */
  glossBase: string;
  draft(word: string): Draft;
  /** What usually explains a mismatch, shown after the list of them. */
  mismatchNote?: string;
  /** The readings the dictionary gives, if `reading` fits none of them; otherwise undefined. */
  mismatch(word: string, reading: string): string[] | undefined;
}

export interface LevelSource {
  /** The lists' name, like "HSK 3.0". */
  name: string;
  /** A word's official level, and the listed words it was worked out from. */
  level(word: string): { level?: number; parts: string[] };
  /** Every listed word with its level and the kind of word it is, like "nouns", if the lists say. */
  list?: { word: string; level: number; kind: string }[];
}

export interface SeedSource {
  /** Tatoeba's code for the language, like "cmn". */
  tatoeba: string;
  /** Which sentence ids to keep, such as only those in simplified characters. */
  keep?: (download: (file: string) => Promise<string>) => Promise<(id: string) => boolean>;
  /** The units a sentence is measured in and matched against the word list, like characters. */
  units: (text: string) => string[];
  /** The fewest and most units a starting sentence may have. */
  length: [number, number];
  /** Sentences to skip, such as ones containing Latin letters or digits. */
  reject?: RegExp;
}

export interface Sources {
  /** Loaded only when needed, since a dictionary can take a while to read. */
  dictionary: () => Promise<DictionarySource>;
  levels: () => Promise<LevelSource>;
  seeds: SeedSource;
}
