import { DIFFICULTIES, type Dictionary, type Difficulty, type Drill } from "../drills.ts";
import type { TargetLanguage } from "../languages/types.ts";

/**
 * How many drills may use the same cue word. The limits grow with the bank, so a cue can appear
 * in roughly one drill in ten at a setting, and one in fifteen overall.
 */
export const maxDrillsPerCue = (drills: number) => Math.max(4, Math.ceil(drills / 15));
export const maxDrillsPerCueInSetting = (drills: number) => Math.max(2, Math.ceil(drills / 10));

/**
 * How many drills may use the same word anywhere in their sentences, cued or not, overall and
 * within one level. A language's free words, like pronouns and particles, don't count, and nor
 * does a word in a drill above its own level, where it's familiar scaffolding rather than
 * something the drill teaches.
 */
export const MAX_DRILLS_PER_WORD = 8;
export const MAX_DRILLS_PER_WORD_IN_LEVEL = 5;

/** A drill's setting: its level, and its structure at levels that have them. */
export const settingOf = (d: Drill) => (d.difficulty ? `${d.level} ${d.difficulty}` : `${d.level}`);

/** Every cue word with the settings of the drills that use it, counting each drill once. */
export function cueUses(drills: Drill[]) {
  const uses = new Map<string, string[]>();
  for (const d of drills) {
    for (const cue of new Set(d.steps.map((s) => s.cue))) {
      uses.set(cue, [...(uses.get(cue) ?? []), settingOf(d)]);
    }
  }
  return uses;
}

/**
 * Every counted word with the levels of the drills that use it anywhere, counting each drill once.
 * Uses in drills above the word's own level are left out.
 */
export function wordUses(drills: Drill[], language: TargetLanguage, dictionary: Dictionary) {
  const free = new Set(language.freeWords);
  const uses = new Map<string, number[]>();
  for (const d of drills) {
    const words = new Set([d.steps[0].before, ...d.steps.map((s) => s.after)].flatMap((s) => s.words));
    for (const w of words) {
      if (free.has(w) || [...w].every((c) => language.punctuation.includes(c))) continue;
      if ((dictionary.get(w)?.level ?? d.level) < d.level) continue;
      uses.set(w, [...(uses.get(w) ?? []), d.level]);
    }
  }
  return uses;
}

/** Whether a word's uses have reached a limit, overall or at a level. */
export const wordIsFull = (levels: number[], level: number) =>
  levels.length >= MAX_DRILLS_PER_WORD || levels.filter((l) => l === level).length >= MAX_DRILLS_PER_WORD_IN_LEVEL;

/** How many of a drill's cues may come from lower levels. */
export const maxBelowLevel = (language: TargetLanguage, cues: number) => Math.floor(cues * language.maxBelowShare);

/** Whether a level splits its drills by sentence structure. */
export const isStructured = (language: TargetLanguage, level: number) => level <= language.structuredLevels;

/** A structured level's target share of drills in each structure. */
export const structureMix = (language: TargetLanguage, level: number) =>
  language.structureMix[Math.min(level, language.structureMix.length) - 1];

/** The structure that a level's next drill should use, to move towards its mix. */
export function nextStructure(language: TargetLanguage, level: number, counts: Record<Difficulty, number>): Difficulty {
  const total = DIFFICULTIES.reduce((sum, d) => sum + counts[d], 0) + 1;
  const mix = structureMix(language, level);
  return DIFFICULTIES.reduce((best, d) => (mix[d] * total - counts[d] > mix[best] * total - counts[best] ? d : best));
}
