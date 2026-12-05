import { useState } from "react";
import type { Course } from "../data/course.ts";
import { changed, cueGloss, type Drill, type Word } from "../drills.ts";
import type { Settings } from "../history.ts";
import { bases, useI18n } from "../i18n/index.tsx";
import { Sentence } from "./Sentence.tsx";

interface Props {
  course: Course;
  drill: Drill;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onWord: (word: string, result: "right" | "missed" | "lookup") => void;
  onExit: () => void;
  onFinish: (right: number, total: number) => void;
}

export function DrillScreen({ course, drill, settings, onSettings, onWord, onExit, onFinish }: Props) {
  const { language, dictionary } = course;
  const { base, t, languageName } = useI18n();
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
  const inBase = settings.cueLanguage === "base";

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

  const toggle = (key: "reading" | "translation" | "highlight") =>
    onSettings({ ...settings, [key]: !settings[key] });
  const none = [0, 0] as const;

  const showWord = (word: Word) => {
    setLookup(word);
    onWord(word.word, "lookup");
  };

  return (
    <main>
      <header>
        <button onClick={onExit} aria-label={t("drill.end")}>✕</button>
        <span className="progress">
          {reviewing ? t("drill.missedLeft", { n: queue.length - index }) : t("drill.progress", { n: index + 1, total })}
        </span>
        <button
          onClick={() => onSettings({ ...settings, cueLanguage: inBase ? "target" : "base" })}
          aria-label={t("drill.cueLanguage", { language: languageName(inBase ? base : language.code) })}
        >
          {inBase ? bases[base].short : language.short}
        </button>
      </header>

      <div className="toggles">
        {language.reading !== "none" && (
          <button aria-pressed={settings.reading} onClick={() => toggle("reading")}>{t(`reading.${language.reading}`)}</button>
        )}
        <button aria-pressed={settings.translation} onClick={() => toggle("translation")}>{t("drill.translation")}</button>
        <button aria-pressed={settings.highlight} onClick={() => toggle("highlight")}>{t("drill.highlight")}</button>
      </div>

      <div className="content">
        <section className={revealed ? "faded" : undefined}>
          <Sentence
            language={language} base={base} dictionary={dictionary} sentence={step.before}
            marked={settings.highlight ? marked.before : none}
            reading={settings.reading} translation={settings.translation} onLookup={showWord}
          />
        </section>

        <section className="cue">
          <span className="hint">{t(settings.highlight ? "drill.replace" : "drill.change")}</span>
          <strong lang={inBase ? base : language.lang}>
            {inBase ? cueGloss(dictionary.get(step.cue)!, base) : step.cue}
          </strong>
        </section>

        {revealed && (
          <section aria-live="polite">
            <Sentence
              language={language} base={base} dictionary={dictionary} sentence={step.after}
              marked={settings.highlight ? marked.after : none}
              reading={settings.reading} translation={settings.translation} onLookup={showWord}
            />
          </section>
        )}
      </div>

      <footer>
        {lookup && (
          <button className="lookup" onClick={() => setLookup(undefined)} aria-label={t("drill.closeLookup")}>
            <b lang={language.lang}>{lookup.word}</b>
            {lookup.reading && <span>{lookup.reading}</span>}
            <span lang={base}>{lookup.glosses[base]}</span>
          </button>
        )}
        {revealed ? (
          <>
            <button onClick={() => answer(false)}>{t("drill.missed")}</button>
            <button className="primary" onClick={() => answer(true)}>{t("drill.got")}</button>
          </>
        ) : (
          <>
            <button onClick={() => setRevealed(true)}>{t("drill.show")}</button>
            <button className="primary" onClick={() => answer(true)}>{t("drill.got")}</button>
          </>
        )}
      </footer>
    </main>
  );
}
