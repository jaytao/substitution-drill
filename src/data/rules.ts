// The rules the word list and drills must follow. The tests and `npm run check` both use these.
import { changed, DIFFICULTIES, type Dictionary, type Drill, type Word } from "../drills.ts";
import { cueUses, MAX_BELOW_LEVEL, maxDrillsPerCue, maxDrillsPerCueInSetting, settingOf } from "./limits.ts";

export const PUNCTUATION = "，。？！";
/** Every level and structure needs at least this many drills. */
export const MIN_DRILLS_PER_SETTING = 3;

export interface Data {
  words: Word[];
  dictionary: Dictionary;
  drills: Drill[];
}

const start = (d: Drill) => d.steps[0].before.words.join("");
const text = (words: string[]) => words.join("");

/** Each check returns a list of problems, empty when the data is fine. */
export const checks: Record<string, (data: Data) => string[]> = {
  "words are listed once": ({ words }) => {
    const seen = words.map((w) => w.hanzi);
    return [...new Set(seen.filter((h, i) => seen.indexOf(h) !== i))].map((h) => `${h} is listed twice`);
  },

  "words have a level, pinyin and English": ({ words }) =>
    words.flatMap((w) =>
      !(w.level >= 1 && w.hanzi && w.pinyin && w.english) ? [`${w.hanzi || "?"} is incomplete`]
      : /TODO/.test(w.english) ? [`${w.hanzi} still has a drafted English: ${w.english}`]
      : []),

  "drills start with different sentences": ({ drills }) => {
    const ids = drills.map((d) => d.id);
    return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map((id) => `${id} starts two drills`);
  },

  "every setting has enough drills": ({ drills }) => {
    const maxLevel = Math.max(...drills.map((d) => d.level));
    const problems: string[] = [];
    for (let level = 1; level <= maxLevel; level++) {
      for (const difficulty of DIFFICULTIES) {
        const count = drills.filter((d) => d.level === level && d.difficulty === difficulty).length;
        if (count < MIN_DRILLS_PER_SETTING) {
          problems.push(`HSK ${level} ${difficulty} has ${count}, needs ${MIN_DRILLS_PER_SETTING}`);
        }
      }
    }
    return problems;
  },

  "drills only use listed words": ({ drills, dictionary }) => {
    const used = drills.flatMap((d) => d.steps.flatMap((s) => [...s.before.words, ...s.after.words]));
    return [...new Set(used.filter((w) => !PUNCTUATION.includes(w) && !dictionary.has(w)))].map(
      (w) => `${w} is missing from words.tsv`,
    );
  },

  "drills have 10 clear cues": ({ drills, dictionary }) =>
    drills.flatMap((d) => {
      const problems = d.steps.length === 10 ? [] : [`${start(d)} has ${d.steps.length} cues, needs 10`];
      for (const step of d.steps) {
        const label = `${text(step.after.words)} (drill ${start(d)})`;
        const { before, after } = changed(step);
        const word = dictionary.get(step.cue);
        if (!step.after.english) problems.push(`${label} has no English`);
        if (!step.cue) problems.push(`${label} has no [cue]`);
        // One word changes, plus its measure word if it has one.
        if (before[1] - before[0] < 1) problems.push(`${label} adds words instead of replacing one`);
        if (before[1] - before[0] > 2 || after[1] - after[0] > 2) problems.push(`${label} changes more than two words`);
        if (step.cue && !step.after.words.slice(...after).includes(step.cue)) {
          problems.push(`${label}: the cue ${step.cue} isn't in the changed part`);
        }
        if (word && word.level > d.level) problems.push(`${label}: the cue ${step.cue} is HSK ${word.level}`);
      }
      return problems;
    }),

  "every cue brings in a new word": ({ drills }) =>
    drills.flatMap((d) => {
      const seen = new Set(d.steps[0].before.words);
      const problems: string[] = [];
      for (const { cue, after } of d.steps) {
        if (seen.has(cue)) problems.push(`${cue} is already in drill ${start(d)}, at ${text(after.words)}`);
        after.words.forEach((w) => seen.add(w));
      }
      return problems;
    }),

  "cues are mostly at the drill's level": ({ drills, dictionary }) =>
    drills
      .filter((d) => d.level > 1)
      .flatMap((d) => {
        const below = d.steps.map((s) => s.cue).filter((c) => (dictionary.get(c)?.level ?? d.level) < d.level);
        return below.length > MAX_BELOW_LEVEL
          ? [`${start(d)} has ${below.length} cues below HSK ${d.level} (at most ${MAX_BELOW_LEVEL}): ${below.join(" ")}`]
          : [];
      }),

  "cues rarely repeat across drills": ({ drills }) => {
    const perSetting = new Map<string, number>();
    for (const d of drills) perSetting.set(settingOf(d), (perSetting.get(settingOf(d)) ?? 0) + 1);
    const maxAll = maxDrillsPerCue(drills.length);
    return [...cueUses(drills)].flatMap(([cue, settings]) => {
      const crowded = [...new Set(settings)].filter(
        (s) => settings.filter((t) => t === s).length > maxDrillsPerCueInSetting(perSetting.get(s)!),
      );
      return settings.length > maxAll || crowded.length
        ? [`${cue} is cued in ${settings.length} drills (${settings.join(", ")})`]
        : [];
    });
  },
};
