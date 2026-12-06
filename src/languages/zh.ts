import type { TargetLanguage } from "./types.ts";

export const zh: TargetLanguage = {
  code: "zh",
  lang: "zh-Hans",
  short: "中",
  reading: "pinyin",
  spaced: false,
  punctuation: "，。？！",
  stop: "。",
  endings: "。？！",
  // HSK 3.0 levels 1–6, then the combined 7–9 band as level 7.
  levelLabel: (level) => (level >= 7 ? "HSK 7–9" : `HSK ${level}`),
  // From HSK 3 the structures add little, so each level is one mixed group.
  structuredLevels: 2,
  structureMix: [
    { simple: 0.4, medium: 0.4, complex: 0.2 },
    { simple: 0.3, medium: 0.4, complex: 0.3 },
  ],
  // One word, plus its measure word if it has one.
  maxChangedWords: 2,
  cues: { min: 5, max: 10 },
  // One in five: 2 of 10 cues, 1 of 5 to 9.
  maxBelowShare: 0.2,
  freeWords: (
    "我 你 他 她 它 我们 你们 他们 她们 大家 自己 " +
    "的 了 着 过 得 地 吗 呢 吧 啊 很 太 真 非常 都 也 就 才 还 又 再 只 不 没 没有 别 " +
    "一 两 几 个 位 本 件 条 双 张 杯 瓶 碗 次 家 辆 块 些 " +
    "这 那 这个 那个 这里 那里 在 是 有 去 来 想 要 会 能 可以 应该 " +
    "把 被 比 跟 和 对 给 让 从 到 为 吃 喝 看 做 买 说 喜欢 觉得 知道 " +
    "因为 所以 虽然 但是 如果 时候 一边"
  ).split(" "),
  bases: ["en"],
  structureHints: {
    en: {
      simple: "One short clause, like 我想喝茶。",
      medium: "Adds time, place or comparison, like 我明天去学校。",
      complex: "Several clauses, 把 and 被, like 请把书放在桌子上。",
    },
  },
};
