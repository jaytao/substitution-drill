// The rules each target language's word list and drills must follow. The tests and
// `npm run check` both use these. Limits and wording come from the language's config.
import { changed, DIFFICULTIES, joinWords, type Drill } from "../drills.ts";
import type { TargetLanguage } from "../languages/types.ts";
import type { Course } from "./course.ts";
import {
  cueUses,
  isStructured,
  MAX_DRILLS_PER_WORD,
  MAX_DRILLS_PER_WORD_IN_LEVEL,
  maxDrillsPerCue,
  maxBelowLevel,
  maxDrillsPerCueInSetting,
  settingOf,
  wordUses,
} from "./limits.ts";

/** Every level, and every structure at levels split by structure, needs at least this many drills. */
export const MIN_DRILLS_PER_SETTING = 3;

export type Data = Omit<Course, "maxLevel">;

const start = (d: Drill, language: TargetLanguage) => joinWords(d.steps[0].before.words, language);
const text = (words: string[], language: TargetLanguage) => joinWords(words, language);

/** Each check returns a list of problems, empty when the data is fine. */
export const checks: Record<string, (data: Data) => string[]> = {
  "words are listed once": ({ words }) => {
    const seen = words.map((w) => w.word);
    return [...new Set(seen.filter((h, i) => seen.indexOf(h) !== i))].map((h) => `${h} is listed twice`);
  },

  "words have a level, reading and gloss": ({ words, language }) =>
    words.flatMap((w) => {
      const glosses = language.bases.map((base) => w.glosses[base]);
      return !(w.level >= 1 && w.word && (w.reading || language.reading === "none") && glosses.every(Boolean))
        ? [`${w.word || "?"} is incomplete`]
        : glosses.filter((g) => /TODO/.test(g)).map((g) => `${w.word} still has a drafted gloss: ${g}`);
    }),

  "drills start with different sentences": ({ drills }) => {
    const ids = drills.map((d) => d.id);
    return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map((id) => `${id} starts two drills`);
  },

  "every setting has enough drills": ({ drills, language }) => {
    const maxLevel = Math.max(...drills.map((d) => d.level));
    const problems: string[] = [];
    for (let level = 1; level <= maxLevel; level++) {
      for (const difficulty of isStructured(language, level) ? DIFFICULTIES : [undefined]) {
        const count = drills.filter((d) => d.level === level && d.difficulty === difficulty).length;
        if (count < MIN_DRILLS_PER_SETTING) {
          const setting = [language.levelLabel(level), difficulty].filter(Boolean).join(" ");
          problems.push(`${setting} has ${count}, needs ${MIN_DRILLS_PER_SETTING}`);
        }
      }
    }
    return problems;
  },

  "drills name a structure only at levels split by structure": ({ drills, language }) =>
    drills.flatMap((d) =>
      isStructured(language, d.level) && !d.difficulty
        ? [`${start(d, language)} needs a structure: ${language.levelLabel(d.level)} is split by structure`]
        : !isStructured(language, d.level) && d.difficulty
          ? [`${start(d, language)} shouldn't name a structure: ${language.levelLabel(d.level)} mixes them`]
          : [],
    ),

  "drills only use listed words": ({ drills, dictionary, language }) => {
    const used = drills.flatMap((d) => d.steps.flatMap((s) => [...s.before.words, ...s.after.words]));
    return [...new Set(used.filter((w) => !language.punctuation.includes(w) && !dictionary.has(w)))].map(
      (w) => `${w} is missing from words.tsv`,
    );
  },

  "every sentence is translated": ({ drills, language }) =>
    drills.flatMap((d) =>
      [d.steps[0].before, ...d.steps.map((s) => s.after)].flatMap((sentence) =>
        language.bases
          .filter((base) => !sentence.translations[base])
          .map((base) => `${text(sentence.words, language)} (drill ${start(d, language)}) has no ${base} translation`),
      ),
    ),

  "every base language describes the structures": ({ language }) =>
    language.bases.flatMap((base) =>
      DIFFICULTIES.filter((d) => !language.structureHints[base]?.[d]).map(
        (d) => `${language.code}.ts has no ${base} hint for ${d} sentences`,
      ),
    ),

  "drills have enough clear cues": ({ drills, dictionary, language }) =>
    drills.flatMap((d) => {
      const { min, max } = language.cues;
      const n = d.steps.length;
      const problems = n >= min && n <= max ? [] : [`${start(d, language)} has ${n} cues, needs ${min} to ${max}`];
      for (const step of d.steps) {
        const label = `${text(step.after.words, language)} (drill ${start(d, language)})`;
        const { before, after } = changed(step);
        const word = dictionary.get(step.cue);
        const most = language.maxChangedWords;
        if (!step.cue) problems.push(`${label} has no [cue]`);
        // The cue changes, plus any words that change with it, like a measure word.
        if (before[1] - before[0] < 1) problems.push(`${label} adds words instead of replacing one`);
        if (before[1] - before[0] > most || after[1] - after[0] > most) {
          problems.push(`${label} changes more than ${most === 2 ? "two" : most} words`);
        }
        if (step.cue && !step.after.words.slice(...after).includes(step.cue)) {
          problems.push(`${label}: the cue ${step.cue} isn't in the changed part`);
        }
        if (word && word.level > d.level) {
          problems.push(`${label}: the cue ${step.cue} is ${language.levelLabel(word.level)}`);
        }
      }
      return problems;
    }),

  "every cue brings in a new word": ({ drills, language }) =>
    drills.flatMap((d) => {
      const seen = new Set(d.steps[0].before.words);
      const problems: string[] = [];
      for (const { cue, after } of d.steps) {
        if (seen.has(cue)) problems.push(`${cue} is already in drill ${start(d, language)}, at ${text(after.words, language)}`);
        after.words.forEach((w) => seen.add(w));
      }
      return problems;
    }),

  "cues are mostly at the drill's level": ({ drills, dictionary, language }) =>
    drills
      .filter((d) => d.level > 1)
      .flatMap((d) => {
        const below = d.steps.map((s) => s.cue).filter((c) => (dictionary.get(c)?.level ?? d.level) < d.level);
        const most = maxBelowLevel(language, d.steps.length);
        return below.length > most
          ? [`${start(d, language)} has ${below.length} cues below ${language.levelLabel(d.level)} (at most ${most}): ${below.join(" ")}`]
          : [];
      }),

  "a lower-level cue only links two at-level ones": ({ drills, dictionary, language }) =>
    drills
      .filter((d) => d.level > 1)
      .flatMap((d) => {
        // An easier word may only bridge to a sentence that teaches one at the level, so it can't
        // end a drill or come before another easier word.
        const below = d.steps.map((s) => (dictionary.get(s.cue)?.level ?? d.level) < d.level);
        return d.steps
          .filter((_, i) => below[i] && (i === below.length - 1 || below[i + 1]))
          .map(({ cue }) => `${start(d, language)}: the lower-level cue ${cue} must be followed by a cue at ${language.levelLabel(d.level)}`);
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

/**
 * Rules the bank should follow but that older drills may still break. `npm run check` lists these
 * without failing, and `npm run lint` refuses a draft that adds to them.
 */
export const warnings: Record<string, (data: Data) => string[]> = {
  "words rarely repeat across drills": ({ drills, dictionary, language }) =>
    [...wordUses(drills, language, dictionary)].flatMap(([word, levels]) => {
      const problems: string[] = [];
      if (levels.length > MAX_DRILLS_PER_WORD)
        problems.push(`${word} is in ${levels.length} drills (at most ${MAX_DRILLS_PER_WORD})`);
      for (const level of new Set(levels)) {
        const here = levels.filter((l) => l === level).length;
        if (here > MAX_DRILLS_PER_WORD_IN_LEVEL)
          problems.push(`${word} is in ${here} ${language.levelLabel(level)} drills (at most ${MAX_DRILLS_PER_WORD_IN_LEVEL})`);
      }
      return problems;
    }),
};
