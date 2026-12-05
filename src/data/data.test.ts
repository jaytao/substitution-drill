import { describe, expect, it } from "vitest";
import { courses } from "./index.ts";
import { checks } from "./rules.ts";

// Every target language's data must pass every rule.
describe.each(Object.keys(courses))("%s", (code) => {
  it.each(Object.entries(checks))("%s", (_, check) => {
    expect(check(courses[code])).toEqual([]);
  });
});
