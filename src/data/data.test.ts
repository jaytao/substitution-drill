import { expect, it } from "vitest";
import { parseWords } from "../drills.ts";
import { dictionary, drills } from "./index.ts";
import { checks } from "./rules.ts";
import wordText from "./words.tsv?raw";

const data = { words: parseWords(wordText), dictionary, drills };

it.each(Object.entries(checks))("%s", (_, check) => {
  expect(check(data)).toEqual([]);
});
