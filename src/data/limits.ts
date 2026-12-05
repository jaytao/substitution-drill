import { DIFFICULTIES, type Difficulty, type Drill } from "../drills.ts";
import type { TargetLanguage } from "../languages/types.ts";

/**
 * How many drills may use the same cue word. The limits grow with the bank, so a cue can appear
 * in roughly one drill in ten at a setting, and one in fifteen overall.
 */
export const maxDrillsPerCue = (drills: number) => Math.max(4, Math.ceil(drills / 15));
export const maxDrillsPerCueInSetting = (drills: number) => Math.max(2, Math.ceil(drills / 10));

export const settingOf = (d: Drill) => `${d.level} ${d.difficulty}`;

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

/** A level's target share of drills in each structure. Levels past the language's table use its last row. */
export const structureMix = (language: TargetLanguage, level: number) =>
  language.structureMix[Math.min(level, language.structureMix.length) - 1];

/** The structure that a level's next drill should use, to move towards its mix. */
export function nextStructure(language: TargetLanguage, level: number, counts: Record<Difficulty, number>): Difficulty {
  const total = DIFFICULTIES.reduce((sum, d) => sum + counts[d], 0) + 1;
  const mix = structureMix(language, level);
  return DIFFICULTIES.reduce((best, d) => (mix[d] * total - counts[d] > mix[best] * total - counts[best] ? d : best));
}
