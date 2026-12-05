// Loads every target language's data folder into the site.
import { targets } from "../languages/index.ts";
import { buildCourse, type Course } from "./course.ts";

// Vite needs the options written out in each call.
const wordFiles = import.meta.glob<string>("./*/words.tsv", { query: "?raw", import: "default", eager: true });
const drillFiles = import.meta.glob<string>("./*/drills.txt", { query: "?raw", import: "default", eager: true });

export const courses: Record<string, Course> = Object.fromEntries(
  Object.values(targets).map((language) => {
    const words = wordFiles[`./${language.code}/words.tsv`];
    const drills = drillFiles[`./${language.code}/drills.txt`];
    if (words === undefined || drills === undefined) {
      throw new Error(`src/data/${language.code}/ needs words.tsv and drills.txt`);
    }
    return [language.code, buildCourse(language, words, drills)];
  }),
);
