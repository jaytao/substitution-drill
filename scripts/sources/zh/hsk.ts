// The HSK 3.0 vocabulary from the November 2025 exam syllabus (《HSK考试大纲》, in effect from July 2026),
// as transcribed by uranbekanarbaev/hsk-3.0-vocabulary-dataset, downloaded once into .cache/. Levels are
// 1 to 6, and 7 for the combined 7–9 band. Used at writing time only, to set and check the levels in
// words.tsv; the site never loads them, and the lists aren't redistributed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { root } from "../../paths.ts";

const BASE = "https://raw.githubusercontent.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset/HEAD/data/by-level/";
const FILES = ["1", "2", "3", "4", "5", "6", "7-9"];
const cache = new URL(".cache/hsk3/", root);

// The syllabus's part-of-speech labels. A word with several, like 动、名, is filed under the first.
const KINDS: Record<string, string> = {
  名: "nouns", 动: "verbs", 形: "adjectives", 副: "adverbs", 量: "measure words", 代: "pronouns",
  数: "numbers", 连: "conjunctions", 介: "prepositions", 助: "particles", 叹: "interjections",
};

/** Every HSK 3.0 word at its lowest level, 1 to 7, with the kind of word it's listed as. */
export async function loadHskList() {
  const list: { word: string; level: number; kind: string }[] = [];
  const seen = new Set<string>();
  for (const [i, name] of FILES.entries()) {
    const file = new URL(`hsk-${name}.csv`, cache);
    if (!existsSync(file)) {
      const response = await fetch(`${BASE}hsk-${name}.csv`);
      if (!response.ok) throw new Error(`HSK ${name} list download failed: ${response.status}`);
      mkdirSync(cache, { recursive: true });
      writeFileSync(file, await response.text());
    }
    const [header, ...rows] = readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/);
    const columns = header.split(",");
    const [hanzi, pos] = [columns.indexOf("hanzi"), columns.indexOf("part_of_speech")];
    for (const row of rows) {
      const fields = row.split(",");
      const word = fields[hanzi]?.trim();
      if (!word || seen.has(word)) continue;
      seen.add(word);
      const first = fields[pos]?.trim().match(/\p{Script=Han}/u)?.[0] ?? "";
      list.push({ word, level: i + 1, kind: KINDS[first] ?? "other" });
    }
  }
  return list;
}

/** Every HSK 3.0 word with its lowest level, 1 to 7. */
export async function loadHsk() {
  return new Map((await loadHskList()).map(({ word, level }) => [word, level]));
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
