import type { Difficulty, Drill } from "./drills.ts";
import type { History } from "./history.ts";

/** Picks the next drill at the chosen level: new ones first, then the ones not seen for longest. */
export function chooseDrill(
  drills: Drill[], difficulty: Difficulty, level: number, history: History, random = Math.random,
): Drill {
  const lastUsed = (d: Drill) => history.lastUsed[d.id] ?? 0;
  const options = drills
    .filter((d) => d.difficulty === difficulty && d.level === level)
    .sort((a, b) => lastUsed(a) - lastUsed(b));
  const unseen = options.filter((d) => !lastUsed(d));
  const pool = unseen.length ? unseen : options.slice(0, Math.ceil(options.length / 2));

  // Prefer drills with words that were missed or looked up.
  const score = (d: Drill) => {
    const words = new Set(d.steps.flatMap((s) => s.after.words));
    return [...words].filter((w) => history.words[w]?.need).length + random();
  };
  return pool.map((d) => ({ d, s: score(d) })).sort((a, b) => b.s - a.s)[0].d;
}
