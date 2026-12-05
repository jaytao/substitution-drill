// Drafts and checks pinyin with CC-CEDICT (CC BY-SA 4.0), downloaded once into .cache/.
// The dictionary is only used here, at writing time; the site never loads it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { root } from "../../paths.ts";

const URL_ = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz";
const cache = new URL(".cache/cedict/", root);
const archive = new URL("cedict.txt.gz", cache);

export interface Reading {
  /** Numbered syllables, like ["zhong1", "guo2"]. */
  syllables: string[];
  english: string[];
}

const UNHELPFUL = /^(variant of|old variant of|used in|surname|see )/;

export async function loadCedict() {
  if (!existsSync(archive)) {
    const response = await fetch(URL_);
    if (!response.ok) throw new Error(`CC-CEDICT download failed: ${response.status}`);
    mkdirSync(cache, { recursive: true });
    writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  }
  const entries = new Map<string, Reading[]>();
  for (const line of gunzipSync(readFileSync(archive)).toString("utf8").split(/\r?\n/)) {
    const match = line.match(/^\S+ (\S+) \[([^\]]+)\] \/(.+)\/$/);
    if (!match) continue;
    const [, simplified, pinyin, senses] = match;
    const english = senses.split("/").filter((s) => !UNHELPFUL.test(s) && !s.startsWith("CL:"));
    if (!english.length) continue;
    const readings = entries.get(simplified) ?? [];
    readings.push({ syllables: pinyin.replace(/u:/g, "ü").split(" "), english });
    entries.set(simplified, readings);
  }
  return entries;
}

const MARKS = ["\u0304", "\u0301", "\u030C", "\u0300"];

/** "zhong1" → "zhōng"; tone 5 is neutral and gets no mark. */
export function marked(syllable: string) {
  const tone = Number(syllable.at(-1));
  const base = /\d$/.test(syllable) ? syllable.slice(0, -1) : syllable;
  if (!(tone >= 1 && tone <= 4)) return base;
  const lower = base.toLowerCase();
  const at = /a/.test(lower) ? lower.indexOf("a")
    : /e/.test(lower) ? lower.indexOf("e")
    : lower.includes("ou") ? lower.indexOf("o")
    : Math.max(...[..."iouü"].map((v) => lower.lastIndexOf(v)));
  if (at < 0) return base;
  return (base.slice(0, at + 1) + MARKS[tone - 1] + base.slice(at + 1)).normalize("NFC");
}

/** Joins syllables into one word, with an apostrophe before a, e or o, as in Xī'ān. */
const join = (syllables: string[]) =>
  syllables.map((s, i) => (i && /^[aeoAEO]/.test(s) ? `'${s}` : s)).join("");

const tone = (s: string) => Number(s.at(-1)) || 5;
const setTone = (s: string, t: number) => s.replace(/\d$/, String(t));
const DIGIT = "[零一二三四五六七八九十百千两]";
const DIGITS = new RegExp(DIGIT);
/** A whole number together with other characters, like 二十一点 (blackjack). */
const NUMBER_AND_MORE = new RegExp(`[^${DIGIT.slice(1, -1)}].*${DIGIT}{2}|${DIGIT}{2}.*[^${DIGIT.slice(1, -1)}]`);

/**
 * Splits a word into the longest CC-CEDICT entries, right to left, so 做作业 is 做 + 作业.
 * Numbers stay together, so 十一点 is 十一 + 点.
 */
function segment(hanzi: string, cedict: Map<string, Reading[]>) {
  const parts: string[] = [];
  for (let end = hanzi.length; end > 0; ) {
    let digits = 0;
    while (digits < end && DIGITS.test(hanzi[end - 1 - digits])) digits++;
    if (digits > 1) {
      parts.unshift(hanzi.slice(end - digits, end));
      end -= digits;
      continue;
    }
    let length = Math.min(8, end);
    // An entry may not start inside a number, or hold a whole number with more.
    const usable = (part: string, before: string) =>
      cedict.has(part) && !(DIGITS.test(part[0]) && DIGITS.test(before)) && !NUMBER_AND_MORE.test(part);
    while (length > 1 && !usable(hanzi.slice(end - length, end), hanzi[end - length - 1] ?? "")) length--;
    parts.unshift(hanzi.slice(end - length, end));
    end -= length;
  }
  return parts;
}

export interface Draft {
  pinyin: string;
  /** Whether the word is a single CC-CEDICT entry with more than one reading, like 长. */
  ambiguous: boolean;
  /** Other readings worth a look, such as 长 cháng or zhǎng. */
  alternatives: string[];
  gloss: string;
  notes: string[];
}

/**
 * Drafts pinyin the way words.tsv writes it: syllables of a word joined, words spaced, 个 and the
 * place endings 上 and 里 in the neutral tone, and the tone changes of 一 and 不.
 */
export function draft(hanzi: string, cedict: Map<string, Reading[]>): Draft {
  const parts = segment(hanzi, cedict);
  const notes: string[] = [];
  const options = parts.map((part) => {
    const readings =
      part.length > 1 && [...part].every((c) => DIGITS.test(c))
        ? [{ syllables: [...part].map((c) => cedict.get(c)![0].syllables[0]), english: [part] }]
        : (cedict.get(part) ?? []);
    if (!readings.length) notes.push(`${part} isn't in CC-CEDICT`);
    // Prefer ordinary words to names, which CC-CEDICT capitalises.
    return [...readings].sort((a, b) => Number(/^[A-Z]/.test(a.syllables[0])) - Number(/^[A-Z]/.test(b.syllables[0])));
  });
  const choose = (pick: (readings: Reading[]) => Reading | undefined) => {
    const syllables = parts.map((part, i) => {
      const reading = pick(options[i]);
      let s = reading ? [...reading.syllables] : [part];
      if (parts.length > 1 && part === "个") s = ["ge5"];
      if (parts.length > 1 && i === parts.length - 1 && /^[上里]$/.test(part)) s = [setTone(s[0], 5)];
      return s;
    });
    // Tone changes, using the dictionary tone of the next syllable (个 counts as fourth).
    const flat = syllables.flat();
    const chars = parts.flatMap((part, i) => (syllables[i].length === part.length ? [...part] : syllables[i].map(() => "")));
    let k = 0;
    for (const group of syllables) {
      for (let j = 0; j < group.length; j++, k++) {
        const next = flat[k + 1];
        const nextTone = chars[k + 1] === "个" ? 4 : next ? tone(next) : 0;
        if (chars[k] === "不" && nextTone === 4) group[j] = "bu2";
        // Not inside a number, as in 十一, nor in a time like 一点 (one o'clock).
        if (chars[k] === "一" && next && !DIGITS.test(chars[k - 1] ?? "") && chars[k + 1] !== "点") {
          group[j] = nextTone === 4 ? "yi2" : "yi4";
        }
      }
    }
    return syllables.map((group) => join(group.map(marked))).join(" ");
  };
  const pinyin = choose((readings) => readings[0]);
  const alternatives = new Set<string>();
  options.forEach((readings, i) => {
    for (const reading of readings.slice(1)) {
      const other = choose((r) => (r === options[i] ? reading : r[0]));
      if (other !== pinyin && other.toLowerCase() !== pinyin.toLowerCase()) alternatives.add(other);
    }
  });
  if (/[一不]/.test(hanzi)) notes.push("check the tone of 一 or 不");
  const gloss = parts.map((part, i) => `${part} ${options[i][0]?.english[0] ?? "?"}`).join(" + ");
  return { pinyin, ambiguous: parts.length === 1 && alternatives.size > 0, alternatives: [...alternatives], gloss, notes };
}

const toneless = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\s']/g, "").toLowerCase();
const tones = (s: string) => [...s.normalize("NFD")].filter((c) => MARKS.includes(c)).map((c) => MARKS.indexOf(c));

/** Whether one list of tones is the other with some syllables made neutral. */
function neutralised(fewer: number[], more: number[]) {
  let i = 0;
  for (const t of more) if (t === fewer[i]) i++;
  return i === fewer.length;
}

/** Whether a pinyin spelling fits a draft, either way round on neutral tones (biérén or biéren). */
export function fits(pinyin: string, candidate: string) {
  if (toneless(pinyin) !== toneless(candidate)) return false;
  const [a, b] = [tones(pinyin), tones(candidate)];
  return a.length <= b.length ? neutralised(a, b) : neutralised(b, a);
}
