import type { Dictionary, Sentence as Text, Word } from "../drills.ts";
import type { BaseCode, TargetLanguage } from "../languages/types.ts";

interface Props {
  language: TargetLanguage;
  base: BaseCode;
  dictionary: Dictionary;
  sentence: Text;
  /** The words to highlight, as [start, end). */
  marked: readonly [number, number];
  reading: boolean;
  translation: boolean;
  onLookup: (word: Word) => void;
}

export function Sentence({ language, base, dictionary, sentence, marked, reading, translation, onLookup }: Props) {
  return (
    <>
      <p className={language.spaced ? "sentence spaced" : "sentence"} lang={language.lang}>
        {sentence.words.map((text, i) => {
          const word = dictionary.get(text);
          if (!word) return null;
          const next = sentence.words[i + 1];
          return (
            // Punctuation stays with the word before it, so it never starts a line.
            <span key={i} className="unit">
              <button
                className={i >= marked[0] && i < marked[1] ? "word marked" : "word"}
                onClick={() => onLookup(word)}
              >
                {reading && language.reading !== "none" && <span className="reading">{word.reading}</span>}
                {text}
              </button>
              {next && !dictionary.has(next) && next}
            </span>
          );
        })}
      </p>
      {translation && <p className="translation" lang={base}>{sentence.translations[base]}</p>}
    </>
  );
}
