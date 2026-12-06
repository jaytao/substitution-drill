import { DIFFICULTIES, type Difficulty } from "./drills.ts";
import { DEFAULT_BASE, DEFAULT_TARGET, targets, type BaseCode } from "./languages/index.ts";

export interface Settings {
  /** The language being drilled. */
  target: string;
  /** The language of cues, translations and the interface. */
  base: BaseCode;
  /** Levels to draw drills from; at least one. */
  levels: number[];
  /** Sentence structures to draw drills from, at levels that split by structure; at least one. */
  difficulties: Difficulty[];
  /** Whether cues are glosses in the base language, or words in the target language. */
  cueLanguage: "base" | "target";
  /** Show readings, such as pinyin, above the words. */
  reading: boolean;
  /** Show each sentence's translation. */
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
  target: DEFAULT_TARGET,
  base: DEFAULT_BASE,
  levels: [1],
  difficulties: ["simple"],
  cueLanguage: "base",
  reading: true,
  translation: true,
  highlight: true,
};

export const emptyHistory = (): History => ({ words: {}, lastUsed: {}, drills: 0, scores: {} });

const MAX_NEED = 3;

export function recordWord(history: History, word: string, result: "right" | "missed" | "lookup"): History {
  const { seen, need } = history.words[word] ?? { seen: 0, need: 0 };
  const entry = {
    seen: result === "lookup" ? seen : seen + 1,
    need: result === "right" ? Math.max(0, need - 1) : Math.min(MAX_NEED, need + 1),
  };
  return { ...history, words: { ...history.words, [word]: entry } };
}

export function recordDrill(history: History, id: string): History {
  const drills = history.drills + 1;
  return { ...history, drills, lastUsed: { ...history.lastUsed, [id]: drills } };
}

/** Scores are kept per level and structure, those of the drill just done. */
interface Setting {
  level: number;
  difficulty?: Difficulty;
}

const scoreKey = (s: Setting) => (s.difficulty ? `${s.level}-${s.difficulty}` : `${s.level}`);

export function recordScore(history: History, setting: Setting, score: number): History {
  const key = scoreKey(setting);
  const recent = [...(history.scores[key] ?? []), score].slice(-3);
  return { ...history, scores: { ...history.scores, [key]: recent } };
}

/** Suggests another sentence structure after three clearly easy or hard drills. */
export function suggestDifficulty(history: History, setting: Setting): Difficulty | undefined {
  const recent = history.scores[scoreKey(setting)] ?? [];
  if (!setting.difficulty || recent.length < 3) return undefined;
  const average = recent.reduce((a, b) => a + b, 0) / recent.length;
  const index = DIFFICULTIES.indexOf(setting.difficulty);
  if (average >= 0.9) return DIFFICULTIES[index + 1];
  if (average <= 0.5) return DIFFICULTIES[index - 1];
  return undefined;
}

/** Settings saved before there was a choice of languages, which used these names. */
interface OldSettings {
  level?: number;
  difficulty?: Difficulty;
  cueLanguage?: "english" | "chinese" | Settings["cueLanguage"];
  pinyin?: boolean;
}

/** Saved settings, carrying over ones saved by earlier versions of the site. */
export function loadSettings(key: string, browserLanguages: readonly string[] = []): Settings {
  const saved = load<Partial<Omit<Settings, "cueLanguage">> & OldSettings>(key, {});
  const { level, difficulty, pinyin, cueLanguage, ...rest } = saved;
  const target = targets[saved.target ?? ""] ? saved.target! : DEFAULT_TARGET;
  const bases = targets[target].bases;
  const browserBase = browserLanguages.map((l) => l.split("-")[0]).find((l) => bases.includes(l));
  return {
    ...DEFAULT_SETTINGS,
    ...rest,
    target,
    base: saved.base && bases.includes(saved.base) ? saved.base : (browserBase ?? bases[0]),
    levels: saved.levels?.length ? saved.levels : level ? [level] : DEFAULT_SETTINGS.levels,
    difficulties: saved.difficulties?.length ? saved.difficulties
      : difficulty ? [difficulty] : DEFAULT_SETTINGS.difficulties,
    cueLanguage: cueLanguage === "chinese" || cueLanguage === "target" ? "target" : "base",
    reading: saved.reading ?? pinyin ?? DEFAULT_SETTINGS.reading,
  };
}

/** Where a target language's history is saved. */
export const historyKey = (target: string) => `drill-history-${target}`;
/** Where history was saved when Chinese was the only language, and that language's code. */
const OLD_HISTORY_KEY = "drill-history";
const OLD_HISTORY_TARGET = "zh";

/** A target language's saved history, including history saved under the old key. */
export function loadHistory(target: string): History {
  const key = localStorageHas(historyKey(target)) || target !== OLD_HISTORY_TARGET ? historyKey(target) : OLD_HISTORY_KEY;
  return load(key, emptyHistory());
}

/** Saves a target language's history, and clears the old key once its history has moved. */
export function saveHistory(target: string, history: History) {
  save(historyKey(target), history);
  if (target === OLD_HISTORY_TARGET && localStorageHas(historyKey(target))) {
    try {
      localStorage.removeItem(OLD_HISTORY_KEY);
    } catch {
      // Storage may be blocked; the old key is then simply left.
    }
  }
}

function localStorageHas(key: string) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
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
