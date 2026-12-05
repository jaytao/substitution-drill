import { DIFFICULTIES, type Difficulty } from "./drills.ts";

export interface Settings {
  level: number;
  difficulty: Difficulty;
  cueLanguage: "english" | "chinese";
  pinyin: boolean;
  /** Show each sentence's English translation. */
  translation: boolean;
  /** Highlight the part of the sentence that changes. */
  highlight: boolean;
}

export interface History {
  /** `need` rises when a word is missed or looked up, and falls when it is answered correctly. */
  words: Record<string, { seen: number; need: number }>;
  /** When each drill was last used, as a running drill count. */
  lastUsed: Record<string, number>;
  drills: number;
  /** Recent scores from 0 to 1, newest last, for each level and difficulty. */
  scores: Record<string, number[]>;
}

export const DEFAULT_SETTINGS: Settings = {
  level: 1,
  difficulty: "simple",
  cueLanguage: "english",
  pinyin: true,
  translation: true,
  highlight: true,
};

export const emptyHistory = (): History => ({ words: {}, lastUsed: {}, drills: 0, scores: {} });

const MAX_NEED = 3;

export function recordWord(history: History, hanzi: string, result: "right" | "missed" | "lookup"): History {
  const { seen, need } = history.words[hanzi] ?? { seen: 0, need: 0 };
  const word = {
    seen: result === "lookup" ? seen : seen + 1,
    need: result === "right" ? Math.max(0, need - 1) : Math.min(MAX_NEED, need + 1),
  };
  return { ...history, words: { ...history.words, [hanzi]: word } };
}

export function recordDrill(history: History, id: string): History {
  const drills = history.drills + 1;
  return { ...history, drills, lastUsed: { ...history.lastUsed, [id]: drills } };
}

const scoreKey = (s: Settings) => `${s.level}-${s.difficulty}`;

export function recordScore(history: History, settings: Settings, score: number): History {
  const key = scoreKey(settings);
  const recent = [...(history.scores[key] ?? []), score].slice(-3);
  return { ...history, scores: { ...history.scores, [key]: recent } };
}

/** Suggests another sentence structure after three clearly easy or hard drills. */
export function suggestDifficulty(history: History, settings: Settings): Difficulty | undefined {
  const recent = history.scores[scoreKey(settings)] ?? [];
  if (recent.length < 3) return undefined;
  const average = recent.reduce((a, b) => a + b, 0) / recent.length;
  const index = DIFFICULTIES.indexOf(settings.difficulty);
  if (average >= 0.9) return DIFFICULTIES[index + 1];
  if (average <= 0.5) return DIFFICULTIES[index - 1];
  return undefined;
}

export function load<T extends object>(key: string, fallback: T): T {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
  } catch {
    return fallback;
  }
}

export function save(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing can block storage. The drill still works without it.
  }
}
