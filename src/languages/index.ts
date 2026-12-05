// The target languages the site offers. Add a new one here once its data folder passes the checks.
import type { TargetLanguage } from "./types.ts";
import { zh } from "./zh.ts";

export const targets: Record<string, TargetLanguage> = { zh };
export const DEFAULT_TARGET = "zh";
/** The base language used when the browser's own language isn't available. */
export const DEFAULT_BASE = "en";
export type { BaseCode, TargetLanguage } from "./types.ts";
