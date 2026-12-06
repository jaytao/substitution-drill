import { expect, it, vi } from "vitest";
import { courses } from "./data/index.ts";
import { wordUses } from "./data/limits.ts";
import { chooseDrill } from "./drill.ts";
import {
  emptyHistory, historyKey, loadHistory, loadSettings, recordDrill, recordScore, recordWord, saveHistory,
  suggestDifficulty,
} from "./history.ts";

const { drills } = courses.zh;

it("shows every drill before repeating, then never the same one twice in a row", () => {
  const total = drills.filter((d) => d.difficulty === "simple" && d.level === 2).length;
  let history = emptyHistory();
  const order: string[] = [];
  for (let n = 0; n < total * 3; n++) {
    const { id } = chooseDrill(drills, ["simple"], [2], history);
    expect(id).not.toBe(order.at(-1));
    order.push(id);
    history = recordDrill(history, id);
  }
  expect(new Set(order.slice(0, total)).size).toBe(total);
});

it("only uses drills at the chosen level", () => {
  let history = emptyHistory();
  for (let n = 0; n < 20; n++) {
    const drill = chooseDrill(drills, ["medium"], [2], history);
    expect(drill.level).toBe(2);
    history = recordDrill(history, drill.id);
  }
});

it("picks at random, but drills with missed words more often", () => {
  // A fixed sequence of random numbers, so the test gives the same result every run.
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const uses = (d: { steps: { after: { words: string[] } }[] }) =>
    d.steps.some((s) => s.after.words.includes("跳舞"));
  const pool = drills.filter((d) => d.difficulty === "simple" && d.level === 2);
  const fair = pool.filter(uses).length / pool.length;

  const share = (history: ReturnType<typeof emptyHistory>) => {
    const picks = Array.from({ length: 1000 }, () => chooseDrill(drills, ["simple"], [2], history, random));
    return { hits: picks.filter(uses).length / picks.length, distinct: new Set(picks.map((d) => d.id)).size };
  };
  const plain = share(emptyHistory());
  expect(plain.distinct).toBe(pool.length);
  expect(plain.hits).toBeLessThan(fair * 2);
  expect(share(recordWord(emptyHistory(), "跳舞", "missed")).hits).toBeGreaterThan(fair * 2);
});

it("mixes the chosen levels and structures, and nothing else", () => {
  const seen = new Set<string>();
  let history = emptyHistory();
  for (let n = 0; n < 60; n++) {
    const drill = chooseDrill(drills, ["simple", "complex"], [1, 2], history);
    expect([1, 2]).toContain(drill.level);
    expect(["simple", "complex"]).toContain(drill.difficulty);
    seen.add(`${drill.level} ${drill.difficulty}`);
    history = recordDrill(history, drill.id);
  }
  expect(seen.size).toBe(4);
});

it("draws every drill at a mixed level, whatever structures are chosen", () => {
  const mixed = drills.filter((d) => d.level === 3);
  expect(mixed.length).toBeGreaterThan(0);
  expect(mixed.every((d) => d.difficulty === undefined)).toBe(true);
  let history = emptyHistory();
  const seen = new Set<string>();
  for (let n = 0; n < mixed.length + 20; n++) {
    const drill = chooseDrill(drills, ["simple"], [2, 3], history);
    if (drill.level === 2) expect(drill.difficulty).toBe("simple");
    else seen.add(drill.id);
    history = recordDrill(history, drill.id);
  }
  expect(seen.size).toBe(mixed.length);
});

/** Runs `run` with localStorage holding `stored`, and returns what's in it afterwards. */
function withStorage<T>(stored: Record<string, string>, run: () => T) {
  const items = new Map(Object.entries(stored));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  });
  try {
    return { result: run(), items };
  } finally {
    vi.unstubAllGlobals();
  }
}

it("carries over settings saved before there was a choice of languages", () => {
  const old = { level: 3, difficulty: "medium", pinyin: false, cueLanguage: "chinese" };
  const { result } = withStorage({ "drill-settings": JSON.stringify(old) }, () => loadSettings("drill-settings"));
  expect(result).toMatchObject({
    target: "zh", base: "en", levels: [3], difficulties: ["medium"], reading: false, cueLanguage: "target",
  });
  for (const gone of ["level", "difficulty", "pinyin"]) expect(result).not.toHaveProperty(gone);

  const english = withStorage({ "drill-settings": JSON.stringify({ cueLanguage: "english" }) }, () =>
    loadSettings("drill-settings"));
  expect(english.result.cueLanguage).toBe("base");
});

it("falls back to a language the site has", () => {
  const saved = JSON.stringify({ target: "xx", base: "yy" });
  const { result } = withStorage({ "drill-settings": saved }, () => loadSettings("drill-settings", ["fr-FR"]));
  expect(result).toMatchObject({ target: "zh", base: "en" });
});

it("moves Chinese history saved under the old key", () => {
  const old = recordDrill(emptyHistory(), "我想喝茶。");
  const { result, items } = withStorage({ "drill-history": JSON.stringify(old) }, () => {
    const history = loadHistory("zh");
    saveHistory("zh", history);
    return history;
  });
  expect(result.lastUsed["我想喝茶。"]).toBe(1);
  expect(JSON.parse(items.get(historyKey("zh"))!).lastUsed["我想喝茶。"]).toBe(1);
  expect(items.has("drill-history")).toBe(false);
});

it("suggests harder or easier sentences after three drills", () => {
  const after = (score: number, difficulty: "simple" | "medium") => {
    const settings = { level: 1, difficulty };
    let history = emptyHistory();
    for (let n = 0; n < 3; n++) history = recordScore(history, settings, score);
    return suggestDifficulty(history, settings);
  };
  expect(after(1, "simple")).toBe("medium");
  expect(after(0.3, "medium")).toBe("simple");
  expect(after(0.7, "medium")).toBeUndefined();
  expect(after(0.3, "simple")).toBeUndefined();

  // Mixed levels have no structure to suggest.
  let history = emptyHistory();
  for (let n = 0; n < 3; n++) history = recordScore(history, { level: 3 }, 1);
  expect(suggestDifficulty(history, { level: 3 })).toBeUndefined();
});

it("only counts a word towards the repeat limits in drills at or below its own level", () => {
  const { dictionary, language } = courses.zh;
  const uses = wordUses(drills, language, dictionary);
  for (const [word, levels] of uses) {
    const own = dictionary.get(word)?.level;
    if (own) expect(levels.every((l) => l <= own)).toBe(true);
  }
  // 公司 is an HSK 1 word that higher-level drills use freely.
  const inLaterDrills = drills.some((d) => d.level > 1 && d.steps[0].before.words.includes("公司"));
  expect(inLaterDrills).toBe(true);
  expect(uses.get("公司")?.every((l) => l === dictionary.get("公司")!.level)).toBe(true);
});
