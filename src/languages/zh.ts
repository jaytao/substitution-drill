import type { TargetLanguage } from "./types.ts";

export const zh: TargetLanguage = {
  code: "zh",
  lang: "zh-Hans",
  short: "中",
  reading: "pinyin",
  spaced: false,
  punctuation: "，。？！",
  stop: "。",
  endings: "。？！",
  levelLabel: (level) => `HSK ${level}`,
  structureMix: [
    { simple: 0.4, medium: 0.4, complex: 0.2 },
    { simple: 0.3, medium: 0.4, complex: 0.3 },
    { simple: 0.2, medium: 0.4, complex: 0.4 },
    { simple: 0.15, medium: 0.35, complex: 0.5 },
    { simple: 0.1, medium: 0.3, complex: 0.6 },
  ],
  // One word, plus its measure word if it has one.
  maxChangedWords: 2,
  maxBelowLevel: 4,
  bases: ["en"],
  structureHints: {
    en: {
      simple: "One short clause, like 我想喝茶。",
      medium: "Adds time, place or comparison, like 我明天去学校。",
      complex: "Several clauses, 把 and 被, like 请把书放在桌子上。",
    },
  },
};
