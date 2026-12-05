import { expect, it } from "vitest";
import { drills } from "./data/index.ts";
import { chooseDrill } from "./drill.ts";
import {
  DEFAULT_SETTINGS, emptyHistory, recordDrill, recordScore, recordWord, suggestDifficulty,
} from "./history.ts";

it("shows every drill before repeating, then never the same one twice in a row", () => {
  const total = drills.filter((d) => d.difficulty === "simple" && d.level === 3).length;
  let history = emptyHistory();
  const order: string[] = [];
  for (let n = 0; n < total * 3; n++) {
    const { id } = chooseDrill(drills, "simple", 3, history);
    expect(id).not.toBe(order.at(-1));
    order.push(id);
    history = recordDrill(history, id);
  }
  expect(new Set(order.slice(0, total)).size).toBe(total);
});

it("only uses drills at the chosen level", () => {
  let history = emptyHistory();
  for (let n = 0; n < 20; n++) {
    const drill = chooseDrill(drills, "medium", 2, history);
    expect(drill.level).toBe(2);
    history = recordDrill(history, drill.id);
  }
});

it("prefers drills with missed words", () => {
  const history = recordWord(emptyHistory(), "跳舞", "missed");
  const { steps } = chooseDrill(drills, "simple", 2, history);
  expect(steps.some((s) => s.after.words.includes("跳舞"))).toBe(true);
});

it("suggests harder or easier sentences after three drills", () => {
  const after = (score: number, difficulty: "simple" | "medium") => {
    const settings = { ...DEFAULT_SETTINGS, difficulty };
    let history = emptyHistory();
    for (let n = 0; n < 3; n++) history = recordScore(history, settings, score);
    return suggestDifficulty(history, settings);
  };
  expect(after(1, "simple")).toBe("medium");
  expect(after(0.3, "medium")).toBe("simple");
  expect(after(0.7, "medium")).toBeUndefined();
  expect(after(0.3, "simple")).toBeUndefined();
});
