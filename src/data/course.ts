// A target language's words and drills, parsed from its data folder. Used by the site and the scripts.
import { parseDrills, parseWords, type Dictionary, type Drill, type Word } from "../drills.ts";
import type { TargetLanguage } from "../languages/types.ts";

export interface Course {
  language: TargetLanguage;
  words: Word[];
  dictionary: Dictionary;
  drills: Drill[];
  maxLevel: number;
}

export function buildCourse(language: TargetLanguage, wordText: string, drillText: string): Course {
  const words = parseWords(wordText);
  const drills = parseDrills(drillText, language);
  return {
    language,
    words,
    dictionary: new Map(words.map((w) => [w.word, w])),
    drills,
    maxLevel: Math.max(...drills.map((d) => d.level)),
  };
}
