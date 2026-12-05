// Official HSK 2.0 word lists (2012 edition, from glxxyz/hskhsk.com, MIT), downloaded once into .cache/.
// Used at writing time only, to set and check the levels in words.tsv; the site never loads them.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { root } from "../../paths.ts";

const BASE = "https://raw.githubusercontent.com/glxxyz/hskhsk.com/main/cidian/data/HSK%20Official%20With%20Definitions%202012%20L";
const cache = new URL(".cache/hsk/", root);

/** Suffixes the lists leave out but that phrases need, such as 们 in 你们. */
const AFFIXES = new Map([["们", 1]]);

/** Every HSK 2.0 word with its lowest level, 1 to 6. */
export async function loadHsk() {
  const levels = new Map(AFFIXES);
  for (let level = 1; level <= 6; level++) {
    const file = new URL(`${level}.txt`, cache);
    if (!existsSync(file)) {
      const response = await fetch(`${BASE}${level}.txt`);
      if (!response.ok) throw new Error(`HSK ${level} list download failed: ${response.status}`);
      mkdirSync(cache, { recursive: true });
      writeFileSync(file, await response.text());
    }
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const word = line.split("\t")[0].replace(/^﻿/, "").trim();
      if (word && !levels.has(word)) levels.set(word, level);
    }
  }
  return levels;
}

/**
 * A word's HSK level and the listed words it's made of. A listed word gets its own level. Otherwise
 * it's split into listed words in the way that keeps the highest part lowest, so 我丈夫 is
 * 我 + 丈夫 and 十分钟 is 十 + 分钟, and gets that part's level. Words that can't be split, like
 * names, get no level and need a judgment call.
 */
export function hskLevel(hanzi: string, hsk: Map<string, number>): { level?: number; parts: string[] } {
  const listed = hsk.get(hanzi);
  if (listed) return { level: listed, parts: [hanzi] };
  // best[i] is the best split of the first i characters: lowest top level, then fewest parts.
  const best: ({ level: number; parts: string[] } | undefined)[] = [{ level: 0, parts: [] }];
  for (let i = 1; i <= hanzi.length; i++) {
    for (let j = 0; j < i; j++) {
      const part = hanzi.slice(j, i);
      const level = hsk.get(part);
      const before = best[j];
      if (!level || !before) continue;
      const candidate = { level: Math.max(before.level, level), parts: [...before.parts, part] };
      const current = best[i];
      if (!current || candidate.level < current.level ||
          (candidate.level === current.level && candidate.parts.length < current.parts.length)) {
        best[i] = candidate;
      }
    }
  }
  return best[hanzi.length] ?? { parts: [] };
}
