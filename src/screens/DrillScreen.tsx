import { useState } from "react";
import { changed, cueEnglish, type Dictionary, type Drill, type Word } from "../drills.ts";
import type { Settings } from "../history.ts";
import { Sentence } from "./Sentence.tsx";

interface Props {
  dictionary: Dictionary;
  drill: Drill;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onWord: (hanzi: string, result: "right" | "missed" | "lookup") => void;
  onExit: () => void;
  onFinish: (right: number, total: number) => void;
}

export function DrillScreen({ dictionary, drill, settings, onSettings, onWord, onExit, onFinish }: Props) {
  const { steps } = drill;
  const total = steps.length;
  // Missed cues are added to the end of the queue until they are answered correctly.
  const [queue, setQueue] = useState(steps);
  const [index, setIndex] = useState(0);
  const [missed, setMissed] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [lookup, setLookup] = useState<Word>();

  const step = queue[index];
  const marked = changed(step);
  const reviewing = index >= total;
  const inEnglish = settings.cueLanguage === "english";

  const answer = (right: boolean) => {
    onWord(step.cue, right ? "right" : "missed");
    const misses = missed + (right || reviewing ? 0 : 1);
    const next = right ? queue : [...queue, step];
    if (index + 1 === next.length) return onFinish(total - misses, total);
    setMissed(misses);
    setQueue(next);
    setIndex(index + 1);
    setRevealed(false);
    setLookup(undefined);
  };

  const toggle = (key: "pinyin" | "translation" | "highlight") =>
    onSettings({ ...settings, [key]: !settings[key] });
  const none = [0, 0] as const;

  const showWord = (word: Word) => {
    setLookup(word);
    onWord(word.hanzi, "lookup");
  };

  return (
    <main>
      <header>
        <button onClick={onExit} aria-label="End drill">✕</button>
        <span className="progress">
          {reviewing ? `Missed cues: ${queue.length - index} left` : `${index + 1} of ${total}`}
        </span>
        <button
          onClick={() => onSettings({ ...settings, cueLanguage: inEnglish ? "chinese" : "english" })}
          aria-label={`Cues in ${inEnglish ? "English" : "Chinese"}. Switch language.`}
        >
          {inEnglish ? "EN" : "中"}
        </button>
      </header>

      <div className="toggles">
        <button aria-pressed={settings.pinyin} onClick={() => toggle("pinyin")}>Pinyin</button>
        <button aria-pressed={settings.translation} onClick={() => toggle("translation")}>Translation</button>
        <button aria-pressed={settings.highlight} onClick={() => toggle("highlight")}>Highlight</button>
      </div>

      <div className="content">
        <section className={revealed ? "faded" : undefined}>
          <Sentence
            dictionary={dictionary} sentence={step.before}
            marked={settings.highlight ? marked.before : none}
            pinyin={settings.pinyin} translation={settings.translation} onLookup={showWord}
          />
        </section>

        <section className="cue">
          <span className="hint">{settings.highlight ? "Replace the highlighted part with" : "Change the sentence to use"}</span>
          <strong lang={inEnglish ? "en" : "zh-Hans"}>
            {inEnglish ? cueEnglish(dictionary.get(step.cue)!) : step.cue}
          </strong>
        </section>

        {revealed && (
          <section aria-live="polite">
            <Sentence
              dictionary={dictionary} sentence={step.after}
              marked={settings.highlight ? marked.after : none}
              pinyin={settings.pinyin} translation={settings.translation} onLookup={showWord}
            />
          </section>
        )}
      </div>

      <footer>
        {lookup && (
          <button className="lookup" onClick={() => setLookup(undefined)} aria-label="Close definition">
            <b lang="zh-Hans">{lookup.hanzi}</b>
            <span>{lookup.pinyin}</span>
            <span>{lookup.english}</span>
          </button>
        )}
        {revealed ? (
          <>
            <button onClick={() => answer(false)}>Missed it</button>
            <button className="primary" onClick={() => answer(true)}>Got it</button>
          </>
        ) : (
          <>
            <button onClick={() => setRevealed(true)}>Show answer</button>
            <button className="primary" onClick={() => answer(true)}>Got it</button>
          </>
        )}
      </footer>
    </main>
  );
}
