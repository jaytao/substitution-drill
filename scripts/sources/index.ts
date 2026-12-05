// Each target language's sources. Add a new target's module here.
import type { Sources } from "./types.ts";
import { sources as zh } from "./zh/index.ts";

export const sources: Record<string, Sources> = { zh };
