import { expect, it } from "vitest";
import { joinWords, parseDrills, parseWords } from "./drills.ts";
import type { Key, Strings } from "./i18n/index.tsx";
import { zh } from "./languages/zh.ts";

const twoBases = { ...zh, bases: ["en", "es"] };

it("reads translations tagged with a base language, and untagged ones as the first base", () => {
  const [drill] = parseDrills(
    [
      "# 1 simple",
      "我 想 喝 茶 | I want to drink tea.",
      "我 想 喝 [水] | en: I want to drink water. | es: Quiero beber agua.",
      "[他] 想 喝 水 | es: Él quiere beber agua. | He wants to drink water.",
    ].join("\n"),
    twoBases,
  );
  expect(drill.steps[0].before.translations).toEqual({ en: "I want to drink tea." });
  expect(drill.steps[0].after.translations).toEqual({ en: "I want to drink water.", es: "Quiero beber agua." });
  expect(drill.steps[1].after.translations).toEqual({ en: "He wants to drink water.", es: "Él quiere beber agua." });
});

it("only treats a known base language as a tag", () => {
  const [drill] = parseDrills("# 1 simple\n好 | OK: fine\n[对] | Note: right", zh);
  expect(drill.steps[0].before.translations).toEqual({ en: "OK: fine" });
});

it("adds the language's full stop unless the sentence already ends in one", () => {
  const [drill] = parseDrills("# 1 simple\n你 好 | Hello.\n你 好 吗 ？ | How are you?\n[我] 好 。 | I'm well.", zh);
  expect(drill.steps[0].before.words.at(-1)).toBe("。");
  expect(drill.steps[0].after.words.at(-1)).toBe("？");
  expect(drill.steps[1].after.words.filter((w) => w === "。")).toHaveLength(1);
});

it("reads words.tsv columns by the names in its header, in any order", () => {
  const tsv = "# A comment\n#cols\ten\tword\tlevel\treading\tes\nI\t我\t1\twǒ\tyo\n";
  expect(parseWords(tsv)).toEqual([{ level: 1, word: "我", reading: "wǒ", glosses: { en: "I", es: "yo" } }]);
  // Without a header, the columns are level, word, reading and English.
  expect(parseWords("1\t我\twǒ\tI")).toEqual([{ level: 1, word: "我", reading: "wǒ", glosses: { en: "I" } }]);
});

it("joins words with spaces only for spaced languages, keeping punctuation on the word before", () => {
  expect(joinWords(["我", "想", "喝", "茶", "。"], zh)).toBe("我想喝茶。");
  const spaced = { ...zh, spaced: true, punctuation: ",.?!" };
  expect(joinWords(["Yo", "como", "pan", "."], spaced)).toBe("Yo como pan.");
});

it("needs every interface string in every base language", () => {
  // @ts-expect-error A base language missing any key doesn't compile.
  const incomplete: Strings = { "app.title": "Drill de substitución" };
  const key: Key = "app.title";
  expect(incomplete[key]).toBeTruthy();
});
