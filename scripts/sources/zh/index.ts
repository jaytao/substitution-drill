// Chinese sources: CC-CEDICT for pinyin and glosses, the HSK 3.0 syllabus (2025) for levels, and Tatoeba's
// Mandarin sentences in simplified characters.
import type { Sources } from "../types.ts";
import { draft, fits, loadCedict } from "./cedict.ts";
import { hskLevel, loadHskList } from "./hsk.ts";

export const sources: Sources = {
  async dictionary() {
    const cedict = await loadCedict();
    return {
      glossBase: "en",
      mismatchNote: "一 and 不 tone changes and neutral tones are usually fine.",
      draft(word) {
        const { pinyin, ...rest } = draft(word, cedict);
        return { reading: pinyin, ...rest };
      },
      mismatch(word, reading) {
        const d = draft(word, cedict);
        const readings = [d.pinyin, ...d.alternatives];
        return readings.some((p) => fits(reading, p)) ? undefined : readings;
      },
    };
  },

  async levels() {
    const list = await loadHskList();
    const hsk = new Map(list.map(({ word, level }) => [word, level]));
    return { name: "HSK 3.0", level: (word) => hskLevel(word, hsk), list };
  },

  seeds: {
    tatoeba: "cmn",
    // Tatoeba adds a traditional (Hant) transcription only to sentences written in simplified characters.
    async keep(download) {
      const simplified = new Set(
        (await download("cmn_transcriptions.tsv.bz2"))
          .split("\n")
          .map((line) => line.split("\t"))
          .filter(([, , script]) => script === "Hant")
          .map(([id]) => id),
      );
      return (id) => simplified.has(id);
    },
    units: (text) => [...text].filter((c) => /\p{Script=Han}/u.test(c)),
    length: [5, 18],
    reject: /[a-z0-9]/i,
  },
};
