import { DIFFICULTIES, type Difficulty, type Drill } from "../drills.ts";

/** At most this many of a drill's cues may come from levels below the drill's own (HSK 2 and up). */
export const MAX_BELOW_LEVEL = 4;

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

/**
 * The share of each level's drills to aim for in each structure. Higher levels lean towards
 * complex sentences and taper off simple ones. Levels past the table use its last row.
 */
const STRUCTURE_MIX: Record<Difficulty, number>[] = [
  { simple: 0.4, medium: 0.4, complex: 0.2 },
  { simple: 0.3, medium: 0.4, complex: 0.3 },
  { simple: 0.2, medium: 0.4, complex: 0.4 },
  { simple: 0.15, medium: 0.35, complex: 0.5 },
  { simple: 0.1, medium: 0.3, complex: 0.6 },
];
export const structureMix = (level: number) => STRUCTURE_MIX[Math.min(level, STRUCTURE_MIX.length) - 1];

/** The structure that a level's next drill should use, to move towards its mix. */
export function nextStructure(level: number, counts: Record<Difficulty, number>): Difficulty {
  const total = DIFFICULTIES.reduce((sum, d) => sum + counts[d], 0) + 1;
  const mix = structureMix(level);
  return DIFFICULTIES.reduce((best, d) => (mix[d] * total - counts[d] > mix[best] * total - counts[best] ? d : best));
}
