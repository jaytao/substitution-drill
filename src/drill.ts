import type { Difficulty, Drill } from "./drills.ts";
import type { History } from "./history.ts";

/** How much more likely a drill is for each point of need among its words, as a weight on top of 1. */
const NEED_WEIGHT = 3;

/**
 * Picks the next drill at random from the chosen levels, and the chosen structures at levels that have them: from the new ones if any
 * are left, otherwise from the half not seen for longest. Drills with missed or looked-up words are
 * more likely.
 */
export function chooseDrill(
  drills: Drill[], difficulties: Difficulty[], levels: number[], history: History, random = Math.random,
): Drill {
  const lastUsed = (d: Drill) => history.lastUsed[d.id] ?? 0;
  const options = drills
    .filter((d) => levels.includes(d.level) && (!d.difficulty || difficulties.includes(d.difficulty)))
    .sort((a, b) => lastUsed(a) - lastUsed(b));
  const unseen = options.filter((d) => !lastUsed(d));
  const pool = unseen.length ? unseen : options.slice(0, Math.ceil(options.length / 2));

  const weight = (d: Drill) => {
    const words = new Set(d.steps.flatMap((s) => s.after.words));
    const need = [...words].reduce((sum, w) => sum + (history.words[w]?.need ?? 0), 0);
    return 1 + NEED_WEIGHT * need;
  };
  const weights = pool.map(weight);
  let pick = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    pick -= weights[i];
    if (pick < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
