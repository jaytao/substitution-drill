import { expect, it, vi } from "vitest";
import { drills } from "./data/index.ts";
import { chooseDrill } from "./drill.ts";
import {
  emptyHistory, loadSettings, recordDrill, recordScore, recordWord, suggestDifficulty,
} from "./history.ts";

it("shows every drill before repeating, then never the same one twice in a row", () => {
  const total = drills.filter((d) => d.difficulty === "simple" && d.level === 3).length;
  let history = emptyHistory();
  const order: string[] = [];
  for (let n = 0; n < total * 3; n++) {
    const { id } = chooseDrill(drills, ["simple"], [3], history);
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
    const drill = chooseDrill(drills, ["simple", "complex"], [3, 4], history);
    expect([3, 4]).toContain(drill.level);
    expect(["simple", "complex"]).toContain(drill.difficulty);
    seen.add(`${drill.level} ${drill.difficulty}`);
    history = recordDrill(history, drill.id);
  }
  expect(seen.size).toBe(4);
});

it("keeps settings saved when only one level and structure could be chosen", () => {
  const saved = JSON.stringify({ level: 3, difficulty: "medium", pinyin: false });
  vi.stubGlobal("localStorage", { getItem: () => saved });
  const settings = loadSettings("drill-settings");
  vi.unstubAllGlobals();
  expect(settings.levels).toEqual([3]);
  expect(settings.difficulties).toEqual(["medium"]);
  expect(settings.pinyin).toBe(false);
  expect(settings).not.toHaveProperty("level");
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
});
